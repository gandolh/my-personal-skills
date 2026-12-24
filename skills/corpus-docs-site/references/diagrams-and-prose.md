# Diagrams and prose quality

Two companion skills finish the docs rather than duplicate them:

- **`archify` / `diagram-design`** — the narrative half of a docs site is where a
  diagram earns its place: architecture, data flow, lifecycle, decision trees.
  Keep the archify JSON in `diagrams/`, compile it with `build-diagrams.mjs`
  into `static/diagrams/`, and embed it with `<Diagram name title caption />`.
  Prefer one diagram that shows the real mechanism over three that restate the
  headings. Regenerate when `corpus/wiki/architecture.md` changes — a diagram that
  disagrees with the page it sits on is worse than no diagram.
- **`writing-guidelines`** — run over `docs/` and `src/pages/` before a docs
  release. Because the narrative is *generated from* `corpus/wiki/`, findings
  usually belong upstream: fix the wiki page, re-run the sync, don't patch the
  rendered output. Terminology findings in particular are a
  `corpus/wiki/glossary.md` problem.
