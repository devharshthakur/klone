---
name: kln
description: Clone a remote Git repository into the user's configured clone folder with the kln CLI. Use when the user asks to clone a repository and names no destination, or asks for their usual clone folder. Not for custom destinations, extra Git options such as --depth or --branch, or updating existing clones.
---

# Clone with `kln`

`kln` clones one repository into the user's `cloneRoot` folder and returns its absolute path. It accepts no destination and no Git options. If the user needs either, do not use this skill; use `git clone` as they asked.

## Run

Pass the source as one quoted argument, always with `--json`:

```sh
kln --json 'https://github.com/owner/repo.git'
```

| Source        | Form                           | Notes                                            |
| ------------- | ------------------------------ | ------------------------------------------------ |
| HTTPS URL     | `https://host/path/repo.git`   | Must not contain a username or password          |
| SSH URL       | `ssh://git@host/path/repo.git` | Must not contain a password                      |
| SSH shorthand | `git@host:owner/repo.git`      |                                                  |
| `OWNER/REPO`  | `owner/repo`                   | Runs `gh`, which must be installed and signed in |

- If the source is missing or unclear, ask for it. Do not guess an owner or host.
- Set a command timeout long enough for a large repository.
- `--json` hides Git output and turns off Git's terminal prompts. SSH and credential helpers can still prompt, so a command that hangs may be waiting for sign-in.

## Read the result

Parse the JSON object on stdout, even when the exit code is not `0`.

```json
{ "ok": true, "path": "/home/user/clone/repo" }
```

```json
{ "ok": false, "error": { "code": "CLONE_FAILED", "message": "...", "gitExitCode": 128 } }
```

- **`ok: true`:** the clone is complete. Report `path`, and use it as the repository root for any further work the user requested.
- **`ok: false`:** follow [Handle errors](#handle-errors).
- **No JSON:** report the shell error or timeout. If `kln` was not found, say it must be installed and on `PATH`. After a timeout, do not assume the clone succeeded or that the destination is empty.

## Handle errors

Report the problem and stop. Retry only after its cause is fixed.

| `error.code`                                     | Response                                                                                                                     |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `INVALID_ARGUMENTS`                              | Correct the command to one source plus `--json`, then run it again.                                                          |
| `INVALID_SOURCE`                                 | Ask for a source in one of the forms above.                                                                                  |
| `CONFIG_NOT_FOUND`, `CONFIG_INVALID`             | Report the config path in `message` and offer to fix the file. See [Configuration](#configuration).                          |
| `CLONE_ROOT_MISSING`, `CLONE_ROOT_NOT_DIRECTORY` | Report the path in `message`. Offer to create the missing folder or correct `cloneRoot`.                                     |
| `DESTINATION_EXISTS`                             | Report the path. Ask whether to use the existing folder as it is.                                                            |
| `DESTINATION_CREATE_FAILED`                      | Report the reason in `message`.                                                                                              |
| `GIT_NOT_FOUND`                                  | Say that Git must be on `PATH`.                                                                                              |
| `GH_NOT_FOUND`                                   | Say that `OWNER/REPO` needs the GitHub CLI. Offer to use the full HTTPS or SSH URL instead.                                  |
| `GIT_SPAWN_FAILED`, `GH_SPAWN_FAILED`            | Report the reason in `message`.                                                                                              |
| `CLONE_FAILED`                                   | Suggest checking the URL and access. For `OWNER/REPO`, also suggest `gh auth status`. Report any leftover path in `message`. |
| `INTERRUPTED`                                    | Report any leftover path in `message`.                                                                                       |
| `INTERNAL_ERROR` or an unknown code              | Report the code and `message`.                                                                                               |

## Limits

Do not do any of these unless the user explicitly asks:

- Move, delete, overwrite, or pull into an existing destination, or remove leftover files.
- Create or edit the config file, create `cloneRoot`, or pick a different folder.
- Switch to `git clone` to get around an error.

Never put credentials in a URL, repeat them in a report, or weaken SSH host key or TLS checks.

## Configuration

`kln` reads `$XDG_CONFIG_HOME/kln/config.json` if `XDG_CONFIG_HOME` is an absolute path, otherwise `~/.config/kln/config.json`:

```json
{ "cloneRoot": "~/clone" }
```

`cloneRoot` must be an existing directory, given as an absolute path or a path starting with `~/`. The user chooses the folder.
