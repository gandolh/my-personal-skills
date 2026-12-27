import { houseStyle, restrictedSyntax } from "../house-style/eslint.config.js";

/** Claude Code draws these in the terminal itself, and takes them as a default export. */
const SURFACE_MODULES = [
  "*/hooks/pane/tab-strip.tsx",
  "*/hooks/features/terrarium/over.tsx",
  "*/hooks/features/terrarium/blocks/scene.tsx",
];

/** An upper bound above 500, the largest one that a pattern of the masking tries at many places of a line. */
const LARGE_BOUND = String.raw`/\{\d+,\s*(?:50[1-9]|5[1-9]\d|[6-9]\d\d|\d{4,})\}/`;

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
    name: "mods/masking",
    files: ["*/hooks/common/masking.ts"],
    rules: {
      // This replaces the house style's options for the rule, so they come first.
      "no-restricted-syntax": [
        "error",
        ...restrictedSyntax,
        {
          selector: `Literal[regex.pattern=${LARGE_BOUND}], TemplateElement[value.raw=${LARGE_BOUND}], Literal[value=${LARGE_BOUND}]`,
          message:
            "Keep a pattern's length bound at 500 or less: each place where the pattern starts reads up to its bound, so a larger one makes every long line slow, and no test sees it.",
        },
      ],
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
