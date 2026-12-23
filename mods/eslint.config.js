import { houseStyle } from "../house-style/eslint.config.js";

/** Claude Code draws these in the terminal itself, and takes them as a default export. */
const SURFACE_MODULES = [
  "*/hooks/pane/tab-strip.tsx",
  "*/hooks/features/terrarium/over.tsx",
  "*/hooks/features/terrarium/blocks/scene.tsx",
];

export default [
  ...houseStyle({
    root: import.meta.dirname,
    vitest: false,
    typed: { project: ["*/tsconfig.json"] },
    defaultExports: SURFACE_MODULES,
    console: ["*.mjs", "*/screens/*"],
    env: ["*.mjs"],
    ignores: ["**/.claude-plugin/types/**", "**/screens/**"],
  }),
  {
    name: "mods/hooks",
    files: ["*/hooks/**/*.{ts,tsx}", "*/tests/**/*.{ts,tsx}"],
    rules: {
      "@typescript-eslint/consistent-type-imports": ["error", { fixStyle: "separate-type-imports" }],
      "@typescript-eslint/no-shadow": "error",
      // Claude Code awaits what an element's handler returns, whatever its type says.
      "@typescript-eslint/no-misused-promises": ["error", { checksVoidReturn: { attributes: false } }],
      eqeqeq: "error",
    },
  },
  {
    name: "mods/pixels",
    files: ["*/hooks/features/terrarium/picture/*.ts"],
    rules: {
      // Loops over fixed-size pixel arrays: an index in range is the loop's own business.
      "@typescript-eslint/no-non-null-assertion": "off",
    },
  },
];
