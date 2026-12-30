# klone

ESM-only TypeScript CLI on Vite+ (`vp`) with pnpm. Source lives in feature folders under `src/` (entry `src/main.ts`, calling `cli()` in `src/cli/index.ts`).

- Verify with `vp check`. Build with `vp pack` to `dist/cli.js` (run: `node dist/cli.js`).
- Run the offline suite with `vp test`. Keep `*.test.ts` files next to the source they test and import test APIs from `vite-plus/test`.
- Keep `package.json` dependency versions exact (no `^` or `~`).
- Cross-folder imports use feature entry points through per-folder `package.json` `imports` aliases (for example `#git/index.ts`). Same-folder imports use `./name.ts`; `../` parent imports fail `vp check`.
