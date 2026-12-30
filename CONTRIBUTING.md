# Contributing to klone

Bug reports, fixes, and documentation improvements are welcome. For a new feature, please open an issue first so we can agree on the idea before you spend time on it.

## Set up the project

You need macOS or Linux, Git, and [Vite+](https://viteplus.dev/guide/) (`vp`). By default, Vite+ supplies the Node.js and pnpm versions pinned in [`package.json`](package.json).

```sh
git clone https://github.com/devharshthakur/klone.git
cd klone
vp install
vp pack
node dist/cli.js --help
```

`vp install` also sets up a pre-commit hook that checks your staged files and fixes what it can.

## Make a change

[ARCHITECTURE.md](ARCHITECTURE.md) explains where things live and the rules between folders. It is a short read and the best place to start.

| Command            | What it does                                                |
| ------------------ | ----------------------------------------------------------- |
| `vp run dev`       | Rebuild `dist/cli.js` whenever you save                     |
| `vp check`         | Check formatting, lint, and types                           |
| `vp check --fix`   | Fix formatting and lint problems where possible             |
| `vp test`          | Run the offline unit and CLI tests                          |
| `vp pack`          | Build `dist/cli.js`                                         |
| `vp run build:bin` | Build `build/cli`, an executable that does not need Node.js |

Keep `*.test.ts` files next to the source they test and import test APIs from `vite-plus/test`. The CLI tests use temporary config and clone folders and do not need network access.

For optional manual testing, build the CLI with `vp pack` and use a separate config to keep test clones away from your own repositories:

```sh
export XDG_CONFIG_HOME="$(mktemp -d)"
mkdir -p "$XDG_CONFIG_HOME/kln" "$XDG_CONFIG_HOME/clones"
echo "{\"cloneRoot\": \"$XDG_CONFIG_HOME/clones\"}" > "$XDG_CONFIG_HOME/kln/config.json"

node dist/cli.js https://github.com/octocat/Hello-World.git
```

This applies only to the current terminal. Try a failure too, such as running the same clone twice.

## Open a pull request

Before you open one, please check that:

- `vp check`, `vp test`, and `vp pack` pass. CI runs all three on Linux and macOS.
- The pull request covers one change and says how you tested it.
- Dependency versions in `package.json` are exact, without `^` or `~`.
- The [README](README.md) and [agent skill](skills/kln/SKILL.md) still match how `kln` behaves.

Commit messages start with a type, such as `feat:`, `fix:`, `docs:`, or `chore:`, followed by a short description. For example: `docs: explain the config file`.

## Report a bug

Check [Troubleshooting](README.md#troubleshooting) first. If that does not help, [open an issue](https://github.com/devharshthakur/klone/issues) with:

- the command you ran, what you expected, and what happened, including any error code
- your operating system, the output of `git --version` and `node --version`, and the `kln` version or commit you used
- for a failed clone, whether plain `git clone` works with the same URL

> [!WARNING]
> Remove passwords, tokens, and private repository URLs before you post.
