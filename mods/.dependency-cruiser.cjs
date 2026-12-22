/** The layers of a mod: see docs/architecture.md in the mod. */
module.exports = {
  forbidden: [
    {
      name: "no-circular",
      comment: "Two files that need each other are one file, or lack a third that both can use.",
      severity: "error",
      from: {},
      to: { circular: true },
    },
    {
      name: "not-to-unresolvable",
      severity: "error",
      from: {},
      to: { couldNotResolve: true, pathNot: "^claude-code(/|$)" },
    },
    {
      name: "shared-code-knows-no-feature",
      comment: "pane/, ui/ and common/ serve every feature, so they can't depend on one.",
      severity: "error",
      from: { path: "^[^/]+/hooks/(pane|ui|common)/", pathNot: "\\.test\\.tsx?$" },
      to: { path: "^[^/]+/hooks/features" },
    },
    {
      name: "features-are-listed-in-one-file",
      comment: "Only features.tsx names the features. register and the app controller go through it.",
      severity: "error",
      from: { path: "^[^/]+/hooks/(register|app\\.controller|settings)\\." },
      to: { path: "^[^/]+/hooks/features/" },
    },
    {
      name: "a-feature-keeps-its-insides",
      comment: "Another feature may use its services and plain helpers, never its views, hooks, presses or state.",
      severity: "error",
      from: { path: "^[^/]+/hooks/features/([^/]+)/", pathNot: "\\.test\\.tsx?$" },
      to: {
        path: "^[^/]+/hooks/features/[^/]+/.*\\.(view|controller|actions|repository|context)\\.",
        pathNot: "^[^/]+/hooks/features/$1/",
      },
    },
    {
      name: "a-feature-does-not-reach-up",
      severity: "error",
      from: { path: "^[^/]+/hooks/(features/|pane/|ui/|common/)" },
      to: { path: "^[^/]+/hooks/(register|app\\.controller|features)\\." },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    exclude: { path: "\\.claude-plugin/types/" },
    tsPreCompilationDeps: true,
    enhancedResolveOptions: { extensions: [".ts", ".tsx", ".js", ".mjs", ".d.ts"] },
  },
};
