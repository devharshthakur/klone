---
name: kln
description: Use kln to clone an HTTPS or SSH Git repository into the user's configured clone folder. Use for new clones in the standard folder, not for custom destinations, extra Git options, or updates to existing clones.
---

# Clone with `kln`

Use this skill when the user asks to clone a remote repository into their usual clone folder (`cloneRoot`). If they ask for a custom path or extra Git options such as `--depth` or `--branch`, use `git clone` only as authorized by the request, outside this skill. Do not treat a request to clone as permission to update an existing checkout.

## Run the clone

1. Use the requested `https://` or `ssh://` URL, or SSH shorthand (`[user@]host:path`). If the source is missing or unclear, ask for it.
2. Run `kln --json` with the URL as one literal argument and no other arguments. If using a shell, quote the URL without allowing expansion. Set a bounded command timeout.

```sh
kln --json 'https://github.com/owner/repo.git'
kln --json 'git@codeberg.org:owner/repo.git'
```

`--json` suppresses Git output and sets `GIT_TERMINAL_PROMPT=0`. SSH and external credential helpers can still prompt. For unattended runs, use credentials that already work without interaction, such as keys loaded in `ssh-agent`. Do not disable SSH host key checks or weaken TLS settings.

## Report the result

For clone invocations, parse the JSON object on stdout even if the command exits nonzero.

- **Success:** `ok: true`, exit `0`. Report the absolute `path`. Use that path as the repository root for authorized follow-up commands.
- **Failure:** `ok: false`, exit `2` for invalid arguments or source, or exit `1` for runtime failures. Read `error.code`, `error.message`, and `error.gitExitCode` or `error.gitSignal` if present. Follow the table below.
- **No valid JSON:** Report the shell error or timeout. If `kln` is missing, tell the user it needs to be on the agent's `PATH`. If the outcome is unknown, do not assume the clone succeeded or that the destination is empty.

Redact credentials from any reported URLs or diagnostics. Do not retry runtime failures automatically.

## Handle errors

| `error.code`                                       | Response                                                                                                                                                                    |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `INVALID_ARGUMENTS`                                | Correct the invocation: one URL and `--json`, no destination or extra Git options.                                                                                          |
| `INVALID_SOURCE`                                   | Ask for a valid HTTPS or SSH repository URL if the source is unsupported or cannot yield a safe folder name. Do not fall back to cloning a local path unless the user asks. |
| `CONFIG_NOT_FOUND` or `CONFIG_INVALID`             | Report the config path in `message`. Create or edit it only with user approval.                                                                                             |
| `CLONE_ROOT_MISSING` or `CLONE_ROOT_NOT_DIRECTORY` | Report the configured path and the problem. Do not substitute another folder. Create the configured directory only when authorized.                                         |
| `DESTINATION_EXISTS`                               | Stop and report the occupied path. Never move, delete, overwrite, or pull into it to force the clone through. Do not change `cloneRoot` to bypass the collision.            |
| `DESTINATION_CREATE_FAILED`                        | Report why the destination could not be reserved. Do not escalate privileges on your own.                                                                                   |
| `GIT_NOT_FOUND`                                    | Tell the user Git must be available on the agent's `PATH`.                                                                                                                  |
| `GIT_SPAWN_FAILED`                                 | Report the process error. Do not assume the reserved directory was removed.                                                                                                 |
| `CLONE_FAILED` or `INTERRUPTED`                    | Report the failure and any destination where `message` says partial files may remain. Leave those files alone. For `CLONE_FAILED`, suggest checking the URL and access.     |
| `INTERNAL_ERROR`                                   | Report `message` and stop.                                                                                                                                                  |

If you do not recognize an error code, report it and stop.

The config file is `$XDG_CONFIG_HOME/kln/config.json` if `XDG_CONFIG_HOME` is absolute, otherwise `~/.config/kln/config.json`. Set `cloneRoot` to an absolute path or a path starting with `~/` that points to an existing directory. Do not choose a folder on the user's behalf.
