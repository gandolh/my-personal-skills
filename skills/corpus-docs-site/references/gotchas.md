# Gotchas, read when the thing happens

Each entry has the number of its line under "Gotchas" in `SKILL.md`.

## `docusaurus build` fails with `require.resolveWeak`

2. **No `"type": "module"` in the site package.** It breaks `docusaurus build`
   with `require.resolveWeak is not a function`.

## The site renders in Docusaurus blue

3. **Keep `browserslist` in the site package.** Without it, `future.v4`'s CSS
   cascade layers get polyfilled per file and Infima's tokens outrank every
   `--ifm-*` override in `custom.css`: the site renders Docusaurus-blue.

## `turbo docs` fails with `required arguments`

4. **`turbo docs` is ambiguous** — turbo reads `docs` as a subcommand and errors
   (`required arguments: <QUERY>`). Use **`turbo run docs`**.

## A synced title is wrong, or the docs plugin would read `corpus/` itself

5. **Corpus frontmatter ≠ Docusaurus frontmatter.** Corpus pages use
   `summary:`/`updated:`; the sync derives `title` from the first `# H1` (and
   strips it), maps `summary` → `description`, and adds a "rendered from" note.
   Don't point the docs plugin at `corpus/` directly.

## A corpus page fails to compile

6. **`markdown.format: 'detect'`, always.** As MDX, most real corpora fail on a
   bare `<` or `{` in prose.

## The sync warns about a link that leaves the repo

7. **Cross-repo corpus links fail the build** (`onBrokenMarkdownLinks: 'throw'`),
   so the sync reduces each one to its text with a warning. The fix is in the
   corpus: name the other repo instead of linking into its checkout. Leave
   `OTHER_REPOS` empty; a sibling mapped there ties the repo to the layout of
   the machine it was written on.

## A link to the generated reference or a diagram 404s

8. **Static HTML needs `pathname://`.** TypeDoc/Compodoc/archify output is not a
   Docusaurus route; a plain `/reference/core/` link goes through the router and
   404s. `pathname:///reference/core/` keeps the base and opens a new tab.

## TypeDoc rejects `typedoc.json`, or the barrel is documented now

10. **TypeDoc rejects unknown config keys** (no notes field in `typedoc.json` —
    put rationale in the README). Its coverage is **warnings** by default
    (`validation.notDocumented`); flip `treatWarningsAsErrors: true` only once
    the barrel is documented.

## The site is light only, or dark only, and has a generated reference

12. **The generated reference sub-sites have their own theming.** Compodoc's
    `material` theme is light; **TypeDoc follows the visitor's OS preference**.
    For a strict light-only site, inject a small `customCss` into TypeDoc that
    forces its light variables. Mention the trade-off rather than silently
    leaving a dark-mode escape.

## You restyle links or the "you are here" mark

13. **Styling hooks.** Underline prose links on `.markdown a`, not with
    `--ifm-link-decoration` (that also underlines the sidebar). Style "you are
    here" on `.menu__link[aria-current='page']`, not `.menu__link--active` (Infima
    also puts that on the parent category).

## The site is deployed with vps-deploy

14. **Deploying with vps-deploy:** hashed assets live under `<base>assets/`, so
    the site's `DocsStack` in `app.ts` takes `generator: "docusaurus"` (the
    default is still Starlight, which checks `_astro/`).

## The reference pages show a path from your machine

15. **Compodoc writes a source file's path relative to the folder it is started
    in**, and the absolute path for a file outside that folder. Started in the
    docs folder with `-p ../backend/tsconfig.json`, it publishes the home folder
    and the account name of the machine that built the site, in the pages,
    `llms.txt` and the search index. A site scaffolded before v0.106.2 has this.
    The fix is two lines of its `package.json`, with `check-reference-paths.mjs`
    copied into `scripts/`:

    ```json
    "ref:backend:gate": "node -e \"fs.rmSync('static/reference/backend', { recursive: true, force: true })\" && cd ../backend && compodoc -p tsconfig.json -d ../docs/static/reference/backend --coverageTest 35",
    "ref:backend": "npm run ref:backend:gate && (cd ../backend && compodoc -p tsconfig.json -d ../docs/static/reference/backend -n \"Backend API\" --hideGenerator --theme material) && node scripts/check-reference-paths.mjs",
    ```

    Keep the site's own coverage number and flags. `backend` and `docs` are the
    example's folder names, in the `cd` and in the `-d` path. Keep the
    parentheses: without them the check looks for `scripts/` in the backend's
    folder. Compodoc also reads `README.md` and `package.json` from the folder it
    is started in, so the overview and dependencies pages now come from the
    backend's. Compodoc only adds and overwrites, so the first line empties the
    folder before it runs; a site scaffolded before v0.106.3 takes that part too,
    or it goes on publishing the pages of deleted classes.
