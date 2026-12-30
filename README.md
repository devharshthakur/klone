# klone (`kln`)

**Clone Git repositories into one folder, from anywhere.**

Set your clone folder once. After that, give `kln` a repository URL and it clones the repo into that folder and prints the absolute path. It uses your installed Git and works with GitHub, GitLab, Codeberg, and self-hosted Git servers over HTTPS or SSH.

## Table of contents

- [Quick start](#quick-start)
- [Installation](#installation)
- [Configuration](#configuration)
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

## Troubleshooting

| Error code                  | What to check                                                                                                                                                |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `INVALID_ARGUMENTS`         | Pass one URL and optionally `--json`. Do not pass `--`, extra Git flags, or a destination path.                                                              |
| `INVALID_SOURCE`            | Use an HTTPS or SSH URL with a host and no whitespace, SSH shorthand (`[user@]host:path`), or GitHub `OWNER/REPO`. Check that it ends in a safe folder name. |
| `CONFIG_NOT_FOUND`          | Create the config file at the path in the error.                                                                                                             |
| `CONFIG_INVALID`            | Check that the file is readable JSON with a valid `cloneRoot` string.                                                                                        |
| `CLONE_ROOT_MISSING`        | Check that the configured directory exists and is accessible.                                                                                                |
| `CLONE_ROOT_NOT_DIRECTORY`  | Set `cloneRoot` to a directory, not a file.                                                                                                                  |
| `DESTINATION_EXISTS`        | Inspect the reported path. `kln` will not overwrite it, even if the directory is empty.                                                                      |
| `DESTINATION_CREATE_FAILED` | Check that `cloneRoot` is writable and that the file system has space.                                                                                       |
| `GIT_NOT_FOUND`             | Install Git or add it to `PATH`.                                                                                                                             |
| `GIT_SPAWN_FAILED`          | Read the reported process error to see why Git could not start.                                                                                              |
| `GH_NOT_FOUND`              | Install the GitHub CLI or add `gh` to `PATH`.                                                                                                                |
| `GH_SPAWN_FAILED`           | Read the reported process error to see why the GitHub CLI could not start.                                                                                   |
| `CLONE_FAILED`              | Check the URL and your Git access. See the message for whether the destination was left in place.                                                            |
| `INTERRUPTED`               | Check the message before retrying. Partial files may remain.                                                                                                 |
| `INTERNAL_ERROR`            | Report the error and steps to reproduce it, omitting secrets.                                                                                                |

For Git's own diagnostics, run `kln` without `--json` after checking that it is safe to retry. Do not share output containing credentials.

## Agent skill

Install the optional [`kln` agent skill](skills/kln/README.md) to let a compatible coding agent use your configured clone folder. The skill uses `--json` so the agent can report the resulting path or a specific error.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) to set up a development checkout, check your changes, or report a bug.

## License

[MIT](LICENSE)
