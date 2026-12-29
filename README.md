# klone (`kln`)

**Clone Git repositories into one folder, from anywhere.**

Set your clone folder once. After that, give `kln` a repository URL and it clones the repo into that folder and prints the absolute path. It uses your installed Git and works with GitHub, GitLab, Codeberg, and self-hosted Git servers over HTTPS or SSH.

## Table of contents

- [Quick start](#quick-start)
- [Installation](#installation)
- [Configuration](#configuration)
- [Usage](#usage)
- [Output](#output)
- [Troubleshooting](#troubleshooting)
- [Agent skill](#agent-skill)
- [Contributing](#contributing)
- [License](#license)

## Quick start

After [installing `kln`](#installation) and [setting `cloneRoot`](#configuration), run this from any directory:

```sh
kln "https://github.com/vitejs/vite.git"
```

If `cloneRoot` is `~/clone`, the repository goes into `~/clone/vite`. `kln` prints the absolute path on success and stops without touching the destination if it already exists.

## Installation

`kln` is designed for macOS and Linux. The npm and source installs need Git and Node.js 26 or newer on `PATH`.

### Install from npm (planned)

> [!IMPORTANT]
> This is a template, not a working install command. Wait for the project to announce its npm package name before replacing `<published-package-name>`. The existing `klone` package on npm is unrelated.

```sh
npm install --global '<published-package-name>'
```

### Install from source

Until the npm package is available, get a copy of this repository and install [Vite+](https://viteplus.dev/guide/) (`vp`) and pnpm `12.31.0`. From the repository root, build the CLI and link it into your user bin directory:

```sh
vp install
vp pack
mkdir -p "$HOME/.local/bin"
ln -s "$PWD/dist/cli.js" "$HOME/.local/bin/kln"
```

Make sure `$HOME/.local/bin` is on `PATH` and keep the checkout where you built it so the link still works. To try `kln` without linking it, run `node dist/cli.js --help` from the repository root.

### Verify your installation

From any directory, run:

```sh
kln --help
```

If the command prints usage information, [configure your clone folder](#configuration).

## Configuration

`kln` reads one per-user JSON file. It never creates or edits this file.

| Environment                   | Config file                        |
| ----------------------------- | ---------------------------------- |
| `XDG_CONFIG_HOME` is absolute | `$XDG_CONFIG_HOME/kln/config.json` |
| Otherwise (including unset)   | `~/.config/kln/config.json`        |

Create the clone folder and the config file's parent directory. For the default location:

```sh
mkdir -p ~/.config/kln ~/clone
```

Save this as `~/.config/kln/config.json`, or update `cloneRoot` in your existing file:

```json
{
  "cloneRoot": "~/clone"
}
```

If you use an absolute `XDG_CONFIG_HOME`, create the `kln` subdirectory there and save `config.json` in it instead. `cloneRoot` must be an existing directory. Use an absolute path or a path starting with `~/`; relative paths and `~user` are not supported. A symlink to a directory is allowed.

## Usage

```sh
kln "https://codeberg.org/forgejo/forgejo.git"
kln "ssh://git@git.example.com/team/service.git"
kln "git@codeberg.org:owner/repo.git"
kln --json "https://github.com/owner/repo.git"
kln --help
```

Pass exactly one URL for a clone. `--json` can go before or after it. Use `--help` or `-h` for help.

`kln` accepts `https://`, `ssh://`, and SSH shorthand (`[user@]host:path`). It rejects local paths, `http://`, `git://`, `file://`, and custom `::` transport helpers. Use `git clone` directly if you need a custom destination or additional Git flags such as `--depth` or `--branch`.

### Where clones go

The destination is always `<cloneRoot>/<repo-name>`. `kln` uses the last path segment, ignoring trailing slashes and stripping a final `.git`. For example, `https://gitlab.com/group/subgroup/tool.git` goes into `<cloneRoot>/tool`, without the group directories. This also means repositories with the same name share a destination even if they come from different hosts.

Names that are empty after stripping `.git`, equal to `.` or `..`, contain path separators or control characters, or exceed 255 UTF-8 bytes are rejected with `INVALID_SOURCE`. For HTTPS and `ssh://` URLs, `kln` decodes percent escapes in the last segment before validating the name.

### Destination safety

- An existing file, directory, or symlink, including a dangling symlink, causes `DESTINATION_EXISTS`. Git does not run.
- `kln` reserves a new destination with one atomic `mkdir`, so two runs cannot both claim it. It runs `git clone -- <source> <destination>` without a shell.
- If Git fails, `kln` attempts to remove only the empty directory it reserved. It does not delete partial clone files.

## Output

### Terminal mode

On success, stdout contains only the absolute destination path and a newline. Git uses the terminal for progress and credential prompts. On failure, `kln` prints `kln: [ERROR_CODE] message` to stderr and exits nonzero. `kln` does not include the source URL in its error messages, but Git's diagnostics may include it.

### JSON mode

For a clone with `--json`, `kln` writes one JSON object and a newline to stdout. It suppresses Git's output and writes nothing to stderr. Help remains plain text.

Success:

```json
{ "ok": true, "path": "/home/you/clone/repo" }
```

Failure:

```json
{
  "ok": false,
  "error": {
    "code": "CLONE_FAILED",
    "message": "Git clone failed with exit code 128. Removed the empty destination folder.",
    "gitExitCode": 128
  }
}
```

Use `ok` and `error.code` for decisions. `error.gitExitCode` and `error.gitSignal` are included only when available.

> [!NOTE]
> `--json` sets `GIT_TERMINAL_PROMPT=0`, but SSH and external credential helpers can still prompt. For unattended runs, use credentials that already work without interaction and set a command timeout.

### Exit codes

| Exit code | Meaning                                             |
| --------- | --------------------------------------------------- |
| `0`       | Clone succeeded or help was shown.                  |
| `1`       | Config, destination, Git, or other runtime failure. |
| `2`       | Invalid arguments or an unsupported or unsafe URL.  |

## Troubleshooting

| Error code                  | What to check                                                                                     |
| --------------------------- | ------------------------------------------------------------------------------------------------- |
| `INVALID_ARGUMENTS`         | Pass one URL and optionally `--json`. Do not pass `--`, extra Git flags, or a destination path.   |
| `INVALID_SOURCE`            | Use HTTPS or SSH without whitespace. Check that the URL ends in a safe folder name.               |
| `CONFIG_NOT_FOUND`          | Create the config file at the path in the error.                                                  |
| `CONFIG_INVALID`            | Check that the file is readable JSON with a valid `cloneRoot` string.                             |
| `CLONE_ROOT_MISSING`        | Check that the configured directory exists and is accessible.                                     |
| `CLONE_ROOT_NOT_DIRECTORY`  | Set `cloneRoot` to a directory, not a file.                                                       |
| `DESTINATION_EXISTS`        | Inspect the reported path. `kln` will not overwrite it, even if the directory is empty.           |
| `DESTINATION_CREATE_FAILED` | Check that `cloneRoot` is writable and that the file system has space.                            |
| `GIT_NOT_FOUND`             | Install Git or add it to `PATH`.                                                                  |
| `GIT_SPAWN_FAILED`          | Read the reported process error to see why Git could not start.                                   |
| `CLONE_FAILED`              | Check the URL and your Git access. See the message for whether the destination was left in place. |
| `INTERRUPTED`               | Check the message before retrying. Partial files may remain.                                      |
| `INTERNAL_ERROR`            | Report the error and steps to reproduce it, omitting secrets.                                     |

For Git's own diagnostics, run `kln` without `--json` after checking that it is safe to retry. Do not share output containing credentials.

## Agent skill

Install the optional [`kln` agent skill](skills/kln/README.md) to let a compatible coding agent use your configured clone folder. The skill uses `--json` so the agent can report the resulting path or a specific error.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) to set up a development checkout, check your changes, or report a bug.

## License

[MIT](LICENSE)
