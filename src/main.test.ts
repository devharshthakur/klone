import { spawn, spawnSync } from "node:child_process";
import {
  chmodSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { afterEach, beforeEach, expect, it } from "vite-plus/test";

const main = fileURLToPath(new URL("./main.ts", import.meta.url));
const gitSource = "https://example.test/demo.git";
const ghSource = "owner/demo";

interface CliResult {
  code: number | null;
  signal: NodeJS.Signals | null;
  stdout: string;
  stderr: string;
}

let sandbox: string;
let home: string;
let cloneRoot: string;
let destination: string;
let env: NodeJS.ProcessEnv;

beforeEach(() => {
  sandbox = mkdtempSync(join(tmpdir(), "klone-cli-"));
  home = join(sandbox, "home");
  cloneRoot = join(sandbox, "clone root");
  destination = join(cloneRoot, "demo");
  const bin = join(sandbox, "bin");
  const xdg = join(sandbox, "xdg");
  mkdirSync(home);
  mkdirSync(bin);
  mkdirSync(cloneRoot);
  mkdirSync(join(xdg, "kln"), { recursive: true });
  writeFileSync(join(xdg, "kln", "config.json"), JSON.stringify({ cloneRoot }));
  env = {
    HOME: home,
    XDG_CONFIG_HOME: xdg,
    TMPDIR: sandbox,
    PATH: bin,
    LC_ALL: "C",
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_ALLOW_PROTOCOL: "file",
    GIT_TERMINAL_PROMPT: "1",
  };
});

afterEach(() => {
  rmSync(sandbox, { recursive: true, force: true });
});

function fakeCommand(command: "git" | "gh", script: string, mode = 0o755): void {
  writeFileSync(join(sandbox, "bin", command), `#!/bin/sh\n${script}\n`, { mode });
}

function runCli(
  args: string[],
  options: { env?: NodeJS.ProcessEnv; interrupt?: "SIGINT" | "SIGTERM" } = {},
): Promise<CliResult> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [main, ...args], {
      cwd: sandbox,
      env: options.env ?? env,
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 8000,
    });
    let stdout = "";
    let stderr = "";
    let signaled = false;
    child.stdout.setEncoding("utf8").on("data", (chunk: string) => {
      stdout += chunk;
      if (options.interrupt && !signaled && stdout.includes("clone started\n")) {
        signaled = true;
        child.kill(options.interrupt);
      }
    });
    child.stderr.setEncoding("utf8").on("data", (chunk: string) => {
      stderr += chunk;
    });
    child.once("error", reject);
    child.once("close", (code, signal) => resolve({ code, signal, stdout, stderr }));
  });
}

function expectJson(result: CliResult, code: number, body: unknown): void {
  expect(result).toMatchObject({ code, signal: null, stderr: "" });
  expect(result.stdout).toMatch(/^[^\n]+\n$/);
  expect(JSON.parse(result.stdout)).toEqual(body);
}

it("prints help without loading config or running a clone", async () => {
  rmSync(join(sandbox, "xdg", "kln", "config.json"));
  const result = await runCli(["--unknown", "--json", "--help"]);
  expect(result).toMatchObject({ code: 0, signal: null, stderr: "" });
  expect(result.stdout).toContain("kln <url> [--json]");
  expect(result.stdout).toContain("-h, --help");
  expect(readdirSync(cloneRoot)).toEqual([]);
});

it("reports invalid arguments on stderr with exit code 2", async () => {
  expect(await runCli([])).toEqual({
    code: 2,
    signal: null,
    stdout: "",
    stderr: "kln: [INVALID_ARGUMENTS] Missing URL. Pass one URL and optionally --json.\n",
  });
  expect(readdirSync(cloneRoot)).toEqual([]);
});

it("reports invalid sources as JSON with exit code 2", async () => {
  const result = await runCli(["https://user:secret@example.test/demo.git", "--json"]);
  expectJson(result, 2, {
    ok: false,
    error: { code: "INVALID_SOURCE", message: expect.stringContaining("safe folder name") },
  });
  expect(result.stdout).not.toContain("secret");
  expect(readdirSync(cloneRoot)).toEqual([]);
});

it("clones a real repository offline and prints one JSON result", async () => {
  const origin = join(sandbox, "origin", "demo.git");
  mkdirSync(origin, { recursive: true });
  const gitEnv = { ...env, PATH: process.env.PATH };
  function git(...args: string[]): void {
    const result = spawnSync("git", ["-C", origin, ...args], {
      env: gitEnv,
      encoding: "utf8",
      timeout: 5000,
    });
    if (result.error) throw result.error;
    expect(result.status, result.stderr).toBe(0);
  }
  git("init", "--quiet", "--initial-branch=main", "--template=");
  writeFileSync(join(origin, "tracked.txt"), "from the local origin\n");
  git("add", "tracked.txt");
  git(
    "-c",
    "user.name=Klone Test",
    "-c",
    "user.email=klone@example.test",
    "commit",
    "-qm",
    "Fixture",
  );

  const result = await runCli([gitSource, "--json"], {
    env: {
      ...gitEnv,
      GIT_CONFIG_COUNT: "1",
      GIT_CONFIG_KEY_0: `url.${pathToFileURL(join(sandbox, "origin")).href}/.insteadOf`,
      GIT_CONFIG_VALUE_0: "https://example.test/",
    },
  });

  expectJson(result, 0, { ok: true, path: destination });
  expect(readFileSync(join(destination, "tracked.txt"), "utf8")).toBe("from the local origin\n");
});

it.each([{ json: false }, { json: true }])(
  "passes exact arguments to gh and handles its output with json=$json",
  async ({ json }) => {
    fakeCommand(
      "gh",
      `printf '%s\\n' "$@" "$GIT_TERMINAL_PROMPT" > "$HOME/gh-args"
printf 'gh stdout\\n'
printf 'gh stderr\\n' >&2`,
    );

    const result = await runCli(json ? [ghSource, "--json"] : [ghSource]);

    expect(readFileSync(join(home, "gh-args"), "utf8")).toBe(
      `repo\nclone\n${ghSource}\n${destination}\n${json ? "0" : "1"}\n`,
    );
    if (json) {
      expectJson(result, 0, { ok: true, path: destination });
    } else {
      expect(result).toEqual({
        code: 0,
        signal: null,
        stdout: `gh stdout\n${destination}\n`,
        stderr: "gh stderr\n",
      });
    }
  },
);

it("leaves an existing destination untouched and does not run git", async () => {
  const marker = join(destination, "keep.txt");
  mkdirSync(destination);
  writeFileSync(marker, "keep this\n");
  fakeCommand("git", `printf 'called\\n' > "$HOME/git-called"`);

  expectJson(await runCli([gitSource, "--json"]), 1, {
    ok: false,
    error: { code: "DESTINATION_EXISTS", message: `Destination already exists: ${destination}.` },
  });
  expect(readFileSync(marker, "utf8")).toBe("keep this\n");
  expect(readdirSync(destination)).toEqual(["keep.txt"]);
  expect(existsSync(join(home, "git-called"))).toBe(false);
});

it.skipIf(process.getuid?.() === 0)("reports a destination that cannot be created", async () => {
  chmodSync(cloneRoot, 0o555);
  try {
    expectJson(await runCli([gitSource, "--json"]), 1, {
      ok: false,
      error: {
        code: "DESTINATION_CREATE_FAILED",
        message: expect.stringContaining(`Could not create the destination folder: ${destination}`),
      },
    });
    expect(readdirSync(cloneRoot)).toEqual([]);
  } finally {
    chmodSync(cloneRoot, 0o755);
  }
});

it("removes an empty destination after git fails and preserves the exit code in JSON", async () => {
  fakeCommand("git", `printf '%s\\n' "$@" > "$HOME/git-args"\nexit 7`);

  expectJson(await runCli([gitSource, "--json"]), 1, {
    ok: false,
    error: {
      code: "CLONE_FAILED",
      message: "Git clone failed with exit code 7. Removed the empty destination folder.",
      gitExitCode: 7,
    },
  });
  expect(readFileSync(join(home, "git-args"), "utf8")).toBe(
    `clone\n--\n${gitSource}\n${destination}\n`,
  );
  expect(existsSync(destination)).toBe(false);
});

it("keeps partial files and reports their location in plain output", async () => {
  fakeCommand("git", `printf 'partial\\n' > "$4/partial.txt"\nexit 9`);

  expect(await runCli([gitSource])).toEqual({
    code: 1,
    signal: null,
    stdout: "",
    stderr: `kln: [CLONE_FAILED] Git clone failed with exit code 9. Partial files may remain at ${destination}.\n`,
  });
  expect(readFileSync(join(destination, "partial.txt"), "utf8")).toBe("partial\n");
});

it.each([
  { command: "git", source: gitSource, code: "GIT", label: "Git" },
  { command: "gh", source: ghSource, code: "GH", label: "GitHub CLI (gh)" },
] as const)("reports missing and non-executable $command and cleans up", async (entry) => {
  const { command, source, code, label } = entry;
  expectJson(await runCli([source, "--json"]), 1, {
    ok: false,
    error: { code: `${code}_NOT_FOUND`, message: `${label} was not found on PATH.` },
  });
  expect(existsSync(destination)).toBe(false);

  fakeCommand(command, "exit 0", 0o644);
  expectJson(await runCli([source, "--json"]), 1, {
    ok: false,
    error: {
      code: `${code}_SPAWN_FAILED`,
      message: expect.stringContaining(`Failed to start ${label}`),
    },
  });
  expect(existsSync(destination)).toBe(false);
});

it("reports a signal that terminates git itself in JSON", async () => {
  fakeCommand("git", "kill -TERM $$");

  expectJson(await runCli([gitSource, "--json"]), 1, {
    ok: false,
    error: {
      code: "INTERRUPTED",
      message: "Git clone was interrupted by SIGTERM. Removed the empty destination folder.",
      gitSignal: "SIGTERM",
    },
  });
  expect(existsSync(destination)).toBe(false);
});

it.each(["SIGINT", "SIGTERM"] as const)(
  "handles %s during a clone and removes the empty destination",
  async (interrupt) => {
    fakeCommand("git", `printf 'clone started\\n'\nexec /bin/sleep 4`);

    expect(await runCli([gitSource], { interrupt })).toEqual({
      code: 1,
      signal: null,
      stdout: "clone started\n",
      stderr: `kln: [INTERRUPTED] Git clone was interrupted by ${interrupt}. Removed the empty destination folder.\n`,
    });
    expect(existsSync(destination)).toBe(false);
  },
  10000,
);
