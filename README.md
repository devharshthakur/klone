# klone (`kln`)

**Clone Git repositories into one folder, from anywhere.**

Set your clone folder once. After that, `kln <url>` clones into that folder from any directory and prints the absolute path. It uses your installed Git, so it works with GitHub, GitLab, Codeberg, and self-hosted servers over HTTPS or SSH.

## Table of contents

- [Installation](#installation)
- [Configuration](#configuration)
- [Usage](#usage)
  - [Supported sources](#supported-sources)
  - [Output](#output)
- [Troubleshooting](#troubleshooting)
- [Agent skill](#agent-skill)
- [Contributing](#contributing)
- [License](#license)

## Installation

`kln` runs on macOS and Linux. It needs Git and Node.js 26 or newer on `PATH`.

```sh
npm install --global @devharshthakur/klone
```

Use the full package name. The `klone` package on npm is an unrelated project.

Check that it works:

```sh
kln --help
```

To build it yourself instead, see [CONTRIBUTING.md](CONTRIBUTING.md#set-up-the-project).

## Configuration

Create your clone folder and the config directory:

```sh
mkdir -p ~/clone ~/.config/kln
```

Then save this as `~/.config/kln/config.json`:

```json
{
  "cloneRoot": "~/clone"
}
```

`cloneRoot` must be an existing directory, given as an absolute path or a path starting with `~/`.

If `XDG_CONFIG_HOME` is set to an absolute path, `kln` reads `$XDG_CONFIG_HOME/kln/config.json` instead.

## Usage

```sh
kln <url> [--json]
```

For example, this clones into `~/clone/vite`:

```sh
kln https://github.com/vitejs/vite.git
```

The folder name comes from the last part of the URL. If that folder already exists, `kln` stops and leaves it unchanged.

| Option         | Effect                                      |
| -------------- | ------------------------------------------- |
| `--json`       | Print one JSON object instead of plain text |
| `-h`, `--help` | Show help                                   |

`kln` does not accept a destination path or extra Git options. Use `git clone` for those.

### Supported sources

| Source        | Example                              | Cloned with                           |
| ------------- | ------------------------------------ | ------------------------------------- |
| HTTPS URL     | `https://github.com/vitejs/vite.git` | Git                                   |
| SSH URL       | `ssh://git@example.com/team/app.git` | Git                                   |
| SSH shorthand | `git@codeberg.org:owner/repo.git`    | Git                                   |
| `OWNER/REPO`  | `vitejs/vite`                        | [GitHub CLI](https://cli.github.com/) |

`OWNER/REPO` needs `gh` installed and signed in (`gh auth login`).

URLs that contain a password, and HTTPS URLs that contain a username, are rejected. Use a Git credential helper or SSH keys instead.

### Output

On success, `kln` prints only the path to stdout, so you can use it in scripts:

```sh
dir="$(kln https://github.com/vitejs/vite.git)" && cd "$dir"
```

With `--json`, both success and failure print one object to stdout:

```json
{ "ok": true, "path": "/home/you/clone/vite" }
```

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

`--json` also hides Git's own output and turns off Git's terminal prompts.

| Exit code | Meaning                            |
| --------- | ---------------------------------- |
| `0`       | Success                            |
| `1`       | Configuration, file, or Git failed |
| `2`       | Invalid arguments or source        |

## Troubleshooting

Errors look like `kln: [CODE] message`. Find the code below.

| Error code                  | What to do                                                                                  |
| --------------------------- | ------------------------------------------------------------------------------------------- |
| `INVALID_ARGUMENTS`         | Pass one URL and, optionally, `--json`.                                                     |
| `INVALID_SOURCE`            | Use one of the [supported sources](#supported-sources).                                     |
| `CONFIG_NOT_FOUND`          | Create the config file at the path shown.                                                   |
| `CONFIG_INVALID`            | Check that the file is readable, is valid JSON, and has a valid `cloneRoot`.                |
| `CLONE_ROOT_MISSING`        | Create the `cloneRoot` directory or fix its permissions.                                    |
| `CLONE_ROOT_NOT_DIRECTORY`  | Point `cloneRoot` to a directory, not a file.                                               |
| `DESTINATION_EXISTS`        | Check the path shown. Move or remove it yourself if you want a new clone.                   |
| `DESTINATION_CREATE_FAILED` | Check that `cloneRoot` is writable and that the disk has space.                             |
| `GIT_NOT_FOUND`             | Install Git or add it to `PATH`.                                                            |
| `GH_NOT_FOUND`              | Install the GitHub CLI, or use a full URL.                                                  |
| `GIT_SPAWN_FAILED`          | Git could not start. Read the reason in the message.                                        |
| `GH_SPAWN_FAILED`           | The GitHub CLI could not start. Read the reason in the message.                             |
| `CLONE_FAILED`              | Check the URL and your access. Run without `--json` to see Git's own error.                 |
| `INTERRUPTED`               | The clone was stopped. Check the message for leftover files before you retry.               |
| `INTERNAL_ERROR`            | This is a bug. [Report it](CONTRIBUTING.md#report-a-bug), leaving out passwords and tokens. |

## Agent skill

The optional [`kln` agent skill](skills/kln/README.md) lets a coding agent clone into your configured folder.

## Contributing

- [CONTRIBUTING.md](CONTRIBUTING.md): set up the project, make a change, or report a bug.
- [ARCHITECTURE.md](ARCHITECTURE.md): how the code is organized and why.

## License

[MIT](LICENSE)
