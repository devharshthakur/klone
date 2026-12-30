# Contributing to klone

Use this guide to build and check `kln` locally or report a bug. If you only want to use the CLI, follow the [installation guide](README.md#installation).

## Table of contents

- [Development setup](#development-setup)
- [Check your changes](#check-your-changes)
- [Source layout](#source-layout)
- [Build a standalone binary](#build-a-standalone-binary)
- [Report a bug](#report-a-bug)

## Development setup

Use macOS or Linux with Git, [Vite+](https://viteplus.dev/guide/) (`vp`), Node.js `26.15.1`, and pnpm `12.31.0`. The checkout pins the Node.js and pnpm versions in [`package.json`](package.json). The `devEngines` field pins Node.js `26.15.1` for development. The `engines` field allows Node.js 26 or newer for users.

Run these commands from the repository root:

```sh
vp install
vp pack
node dist/cli.js --help
```

`vp pack` bundles the CLI into `dist/cli.js`. Use `vp run dev` to rebuild the bundle as you edit. You do not need to install `kln` globally to develop it.

## Check your changes

Run the repository checks and rebuild the CLI:

```sh
vp check
vp pack
```

`vp check` checks formatting, lint, and types. If your change affects CLI behavior, also exercise it with `node dist/cli.js` and the relevant arguments. For clone tests, use a dedicated `cloneRoot` so you do not mix test output with your existing repositories. See [Configuration](README.md#configuration).

Keep dependency versions exact in `package.json` (no `^` or `~`). Update the [CLI README](README.md) and [agent skill](skills/kln/README.md) if your change affects their instructions or examples.

## Source layout

Source lives in feature folders under `src/`. Each folder's `index.ts` is its public entry point; `package.json` `imports` maps one `#<folder>/*` alias per feature folder to `./src/<folder>/*`.

- Import across folders through the feature entry point (for example `import { cloneSource } from "#git/index.ts"`).
- Import within the same folder with relative paths that include `.ts` (for example `./schema.ts`). Never use `../` parent imports; `vp check` rejects them.
- Source validation belongs to `source/`. `git/` owns command execution and clone-option schemas, and `cli/` stays limited to argument dispatch, help, output, and error reporting.

| Source                                     | Role                                                                                                                                     |
| ------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| [`src/main.ts`](src/main.ts)               | Process entry point; runs `cli()` and sets `process.exitCode`                                                                            |
| [`src/args/`](src/args)                    | Argument parsing (`index.ts`), parser output validation (`schema.ts`), and raw-token checks (`tokens.ts`)                                |
| [`src/cli/`](src/cli)                      | Thin CLI wrapper: dispatch (`index.ts`), help text (`help.ts`), terminal/JSON output (`output.ts`)                                       |
| [`src/clone/`](src/clone)                  | Clone workflow (`index.ts`), destination reservation and empty-folder cleanup (`destination.ts`), SIGINT/SIGTERM handling (`signals.ts`) |
| [`src/config/`](src/config)                | `cloneRoot` config loading (`index.ts`) and config schema (`schema.ts`)                                                                  |
| [`src/source/`](src/source)                | Source classification (`index.ts`), source schemas (`schema.ts`), and folder-name helpers (`util.ts`)                                    |
| [`src/git/`](src/git)                      | Unified `cloneSource` (`clone.ts`), process spawning (`command.ts`), clone-option schema (`schema.ts`), entry point (`index.ts`)         |
| [`src/error/`](src/error)                  | `KlnError` and cause wrapping (`index.ts`), error codes and exit codes (`code.ts`)                                                       |
| [`src/shared/node.ts`](src/shared/node.ts) | Small shared Node.js helpers, such as `errorCode`                                                                                        |

## Build a standalone binary

To build an executable for use without Node.js installed on the target machine, run:

```sh
vp run build:bin
```

The executable is `build/cli`. To run it as `kln`, copy it to a directory on `PATH` under that name. It still needs Git.

## Report a bug

Check [Troubleshooting](README.md#troubleshooting) first. If the problem persists, open an issue in this repository and include:

- How you installed `kln`, and the version or commit you used.
- Your operating system and the output of `git --version` and, for a Node.js install, `node --version`.
- The smallest command and setup that reproduce the bug, including whether you used `--json`.
- What you expected, what happened, and any error code and message. For a clone failure, note whether `git clone` can access the same repository.

> [!WARNING]
> Remove credentials, private repository URLs, and other sensitive details before sharing commands, configuration, or Git output. If possible, reproduce the problem with a public repository.
