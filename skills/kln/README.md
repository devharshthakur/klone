# `kln` agent skill

Ask your coding agent to clone a remote Git repository into your usual clone folder. The skill tells the agent to run `kln --json`, report the absolute path on success, and stop if the destination already exists.

## Table of contents

- [Prerequisites](#prerequisites)
- [Install the skill](#install-the-skill)
- [Example requests](#example-requests)
- [What to expect](#what-to-expect)
- [Reference](#reference)

## Prerequisites

- An agent that supports Agent Skills and can run shell commands.
- `kln` and `git` on the agent's `PATH`. See the [CLI installation guide](../../README.md#installation).
- A [configured `cloneRoot`](../../README.md#configuration) that already exists. For private repositories, make sure Git can authenticate without a prompt in the agent's environment.

## Install the skill

Copy or symlink the entire `skills/kln` directory into the skills folder your agent reads. Keep the directory named `kln` and `SKILL.md` inside it.

For example, with [OpenCode](https://opencode.ai/docs/skills), run this from the project root if you do not already have a `kln` skill installed:

```sh
mkdir -p ~/.config/opencode/skills
cp -R skills/kln ~/.config/opencode/skills/
```

If a `kln` skill is already installed, review it before replacing it.

## Example requests

> Use the `kln` skill to clone `https://github.com/vitejs/vite.git` into my usual clone folder. Tell me where it landed.

> Clone `git@codeberg.org:owner/repo.git` into my configured clone folder. If the destination exists, tell me where it is and stop.

Use the skill for HTTPS or SSH remotes going into your configured folder. For a custom destination, a shallow clone, or a particular branch, ask for `git clone` instead. The skill does not update existing clones.

## What to expect

- **Success:** The agent reports the absolute path and can use it as the repository root for any follow-up work you requested.
- **Destination exists:** The agent reports the occupied path. It does not merge, update, move, or delete anything there.
- **Setup or clone failure:** The agent explains what blocked the clone rather than changing your configuration or retrying automatically. If `kln` reports that partial files may remain, the agent reports the path.

## Reference

- [Agent instructions](SKILL.md)
- [CLI documentation](../../README.md)
- [JSON output and exit codes](../../README.md#output)
