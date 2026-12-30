# Architecture

`kln` is a small TypeScript command-line tool. It works out where a repository should go, then hands the cloning to `git` or `gh`. This page explains how the code fits together and why, so you know where to make a change.

## What happens when you run `kln`

```mermaid
flowchart TD
    A["Parse arguments"] --> B["Validate the source and get the folder name"]
    B --> C["Load cloneRoot from the config file"]
    C --> D["Create the destination folder"]
    D --> E["Run git clone or gh repo clone"]
    E -->|Success| F["Print the path"]
    E -->|Failure or interrupt| G["Remove the folder if it is empty"]
    G --> H["Report the error"]
```

A failure in any earlier step goes straight to reporting the error. Nothing is written to disk until the arguments, source, and config have all passed.

The best place to start reading is `cloneRepository` in [`src/clone/index.ts`](src/clone/index.ts), which runs every step between parsing and output.

## Where things live

| Folder                       | Responsibility                                                     |
| ---------------------------- | ------------------------------------------------------------------ |
| [`src/main.ts`](src/main.ts) | Starts the program and sets the exit code                          |
| [`src/cli/`](src/cli)        | Connects the steps, and prints help, results, and errors           |
| [`src/args/`](src/args)      | Turns command-line arguments into a request                        |
| [`src/source/`](src/source)  | Decides whether a source is valid, its type, and its folder name   |
| [`src/config/`](src/config)  | Finds, reads, and checks the config file                           |
| [`src/clone/`](src/clone)    | Runs the clone from start to finish, including cleanup and signals |
| [`src/git/`](src/git)        | Starts `git` or `gh`                                               |
| [`src/error/`](src/error)    | Defines error codes, exit codes, and `KlnError`                    |
| [`src/shared/`](src/shared)  | Holds small helpers used by several folders                        |

### Imports between folders

Each feature folder has an `index.ts` that acts as its front door. Code in other folders imports from there, using an alias defined in `package.json`:

```ts
import { cloneSource } from "#git/index.ts"; // another folder
import { executeCommand } from "./command.ts"; // same folder
```

Imports that start with `../` fail `vp check`. This keeps each folder's internals free to change. `src/shared/` has no `index.ts`, so import its files directly.

## Design decisions

**Existing folders are never touched.** `kln` creates the destination itself, and that fails if anything is already there. Checking first and creating later would leave a gap in which another process could create the same folder.

**Cleanup never deletes files.** After a failed clone, `kln` removes the destination only if it is empty. Otherwise, it leaves the files and reports the path.

**Input is never run as shell code.** `git` and `gh` start directly, without a shell, and sources that could be mistaken for command options are rejected or passed after `--`.

**Git handles access.** `kln` stores no credentials and rejects URLs that contain a password. Sign-in is left to Git, SSH, and `gh`.

**Interrupts stop the clone cleanly.** The first Ctrl+C stops Git and runs the cleanup. A second one exits immediately, without cleanup.

**Errors have stable codes.** Expected failures are thrown as a `KlnError` with a code. Only `src/cli/` prints them, so plain text and `--json` always report the same error. Scripts and the agent skill rely on these codes, so avoid renaming them.

## Build

`vp pack` bundles the code and its libraries into one file, `dist/cli.js`. That is why every dependency is listed under `devDependencies`: nothing extra is installed at run time. `vp run build:bin` also packs Node.js in, producing the executable `build/cli`.

## Common changes

| To do this             | Start here                                                                                                                    |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Support a new source   | [`src/source/schema.ts`](src/source/schema.ts), then [`src/source/index.ts`](src/source/index.ts)                             |
| Add an option          | [`src/args/`](src/args), then the help text in [`src/cli/help.ts`](src/cli/help.ts)                                           |
| Add a config setting   | [`src/config/schema.ts`](src/config/schema.ts)                                                                                |
| Add an error code      | [`src/error/code.ts`](src/error/code.ts), then the [README table](README.md#troubleshooting) and [skill](skills/kln/SKILL.md) |
| Change the Git command | [`src/git/clone.ts`](src/git/clone.ts)                                                                                        |
