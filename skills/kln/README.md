# `kln` agent skill

This skill teaches a coding agent to clone repositories into your usual folder with `kln` and tell you where they landed.

## Before you start

You need:

- an agent that supports Agent Skills and can run shell commands
- `kln` [installed](../../README.md#installation) and [configured](../../README.md#configuration)
- for private repositories, Git access that works without a prompt, such as a key loaded in `ssh-agent`

## Install

Copy this folder into the skills folder your agent reads, and keep the name `kln`. For [OpenCode](https://opencode.ai/docs/skills), run this from the root of the klone repository:

```sh
mkdir -p ~/.config/opencode/skills
cp -R skills/kln ~/.config/opencode/skills/
```

To update the skill later, delete the installed `kln` folder and copy it again.

## Use

Ask in your own words:

> Clone `https://github.com/vitejs/vite.git` and tell me where it landed.

> Clone `git@codeberg.org:owner/repo.git` into my usual folder, then summarize its README.

If something goes wrong, the skill tells the agent to explain the problem and stop. It should not overwrite an existing folder or change your configuration unless you ask.

For a different destination, a shallow clone, or a specific branch, ask the agent to use `git clone` instead.

## Learn more

- [SKILL.md](SKILL.md): the instructions the agent follows
- [Output](../../README.md#output): the JSON format and exit codes
- [Troubleshooting](../../README.md#troubleshooting): what each error code means
