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

| Source                                                                                       | Role                                               |
| -------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| [`src/cli.ts`](src/cli.ts), [`src/run.ts`](src/run.ts)                                       | Entry point and one invocation                     |
| [`src/args.ts`](src/args.ts), [`src/help.ts`](src/help.ts), [`src/output.ts`](src/output.ts) | Arguments, help text, and terminal or JSON output  |
| [`src/clone.ts`](src/clone.ts)                                                               | Clone workflow                                     |
| [`src/config.ts`](src/config.ts), [`src/source.ts`](src/source.ts)                           | Config and URL validation                          |
| [`src/git.ts`](src/git.ts), [`src/errors.ts`](src/errors.ts)                                 | Destination safety, Git execution, and error codes |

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
