import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, expect, it, vi } from "vite-plus/test";
import { loadCloneRoot } from "./index.ts";

let sandbox: string;
let home: string;
let xdg: string;
let configPath: string;
let cloneRoot: string;

beforeEach(() => {
  sandbox = mkdtempSync(join(tmpdir(), "klone-config-"));
  home = join(sandbox, "home");
  xdg = join(sandbox, "xdg");
  configPath = join(xdg, "kln", "config.json");
  cloneRoot = join(sandbox, "clones");
  mkdirSync(join(xdg, "kln"), { recursive: true });
  mkdirSync(join(home, ".config", "kln"), { recursive: true });
  mkdirSync(cloneRoot);
  vi.stubEnv("HOME", home);
  vi.stubEnv("XDG_CONFIG_HOME", xdg);
});

afterEach(() => {
  rmSync(sandbox, { recursive: true, force: true });
});

it("uses the absolute XDG config directory before the home config directory", async () => {
  writeFileSync(join(home, ".config", "kln", "config.json"), '{"cloneRoot":"~"}');
  writeFileSync(configPath, JSON.stringify({ cloneRoot }));
  await expect(loadCloneRoot()).resolves.toBe(cloneRoot);
});

it.each([{ xdgHome: undefined }, { xdgHome: "" }, { xdgHome: "relative" }])(
  "uses the home config directory when XDG_CONFIG_HOME is $xdgHome",
  async ({ xdgHome }) => {
    vi.stubEnv("XDG_CONFIG_HOME", xdgHome);
    writeFileSync(join(home, ".config", "kln", "config.json"), '{"cloneRoot":"~"}');
    await expect(loadCloneRoot()).resolves.toBe(home);
  },
);

it("expands ~/ in cloneRoot", async () => {
  mkdirSync(join(home, "my clones"));
  writeFileSync(configPath, '{"cloneRoot":"~/my clones"}');
  await expect(loadCloneRoot()).resolves.toBe(join(home, "my clones"));
});

it("reports a missing config with its expected path", async () => {
  await expect(loadCloneRoot()).rejects.toMatchObject({
    code: "CONFIG_NOT_FOUND",
    message: expect.stringContaining(configPath),
  });
});

it("reports an unreadable config", async () => {
  mkdirSync(configPath);
  await expect(loadCloneRoot()).rejects.toMatchObject({
    code: "CONFIG_INVALID",
    message: expect.stringContaining("Config file could not be read"),
  });
});

it("reports malformed JSON", async () => {
  writeFileSync(configPath, "{");
  await expect(loadCloneRoot()).rejects.toMatchObject({
    code: "CONFIG_INVALID",
    message: expect.stringContaining("Config file is not valid JSON"),
  });
});

it.each(["{}", "null", '{"cloneRoot":42}', '{"cloneRoot":""}', '{"cloneRoot":"relative"}'])(
  "rejects an invalid cloneRoot in %s",
  async (contents) => {
    writeFileSync(configPath, contents);
    await expect(loadCloneRoot()).rejects.toMatchObject({
      code: "CONFIG_INVALID",
      message: expect.stringContaining('must contain a valid "cloneRoot"'),
    });
  },
);

it("reports a missing clone root without creating it", async () => {
  const missing = join(cloneRoot, "missing");
  writeFileSync(configPath, JSON.stringify({ cloneRoot: missing }));
  await expect(loadCloneRoot()).rejects.toMatchObject({
    code: "CLONE_ROOT_MISSING",
    message: expect.stringContaining(missing),
  });
  expect(existsSync(missing)).toBe(false);
});

it("rejects a file as the clone root", async () => {
  const file = join(cloneRoot, "file");
  writeFileSync(file, "");
  writeFileSync(configPath, JSON.stringify({ cloneRoot: file }));
  await expect(loadCloneRoot()).rejects.toMatchObject({
    code: "CLONE_ROOT_NOT_DIRECTORY",
    message: expect.stringContaining(file),
  });
});
