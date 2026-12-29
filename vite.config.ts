import { defineConfig } from "vite-plus";

export default defineConfig({
  pack: {
    entry: ["src/cli.ts"],
    outDir: "dist",
    format: ["esm"],
    platform: "node",
    clean: true,
    fixedExtension: false,
    deps: {
      alwaysBundle: ["@bomb.sh/args", "magic-regexp", /^zod(\/|$)/],
      onlyBundle: false,
    },
  },
  lint: {
    ignorePatterns: ["dist/**", "node_modules/**"],
    plugins: ["unicorn", "typescript", "oxc", "import"],
    rules: {
      "import/no-relative-parent-imports": "error",
    },
    options: {
      typeAware: true,
      typeCheck: true,
    },
  },
  fmt: {
    ignorePatterns: ["dist/**", "node_modules/**", ".opencode/skills/tsdown/**"],
  },
  staged: {
    "*": "vp check --fix",
  },
});
