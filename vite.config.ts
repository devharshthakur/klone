import { defineConfig } from "vite-plus";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    unstubEnvs: true,
    restoreMocks: true,
  },
  pack: {
    entry: { cli: "src/main.ts" },
    outDir: "dist",
    format: ["esm"],
    platform: "node",
    clean: true,
    fixedExtension: false,
    deps: {
      alwaysBundle: [/.*/],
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
