---
summary: The estate's dependency audit of December 2026 - how the hand audit of 2026-12-12 was done, the run of scripts/audit-dependencies.mjs over every checkout on 2026-12-14 with npm's count and the script's findings for each repo, how they compare with each repo's security brief, and what was still open that day.
updated: 2026-12-14
---

# Dependency audit, 2026-12

Brief 71 turned the hand audit of 2026-12-12 into `scripts/audit-dependencies.mjs`. How to run it, when a package
moves, overrides, accepted findings and the checklist of what it can't see are in the house-style skill's
[dependency-audit reference](../../skills/house-style/references/dependency-audit.md).

## The hand audit, 2026-12-12

It took a day and covered npm, Rust, Python, the base images and the programs on the server:

- **npm.** `npm audit --json --package-lock-only` on 43 lockfiles. For each finding, a walk from every workspace's
  `dependencies` through the lockfile said whether the running app reaches the package or only the build does.
- **Rust and Python.** The wayland host's `Cargo.lock` and every `requirements*.txt` pin through OSV's
  `querybatch`, with each advisory's record for the fixed version.
- **Node and the base images.** The Node in each image against nodejs.org's release list, which marks security
  releases, and the Debian and Alpine releases against endoflife.date.
- **Chromium.** The Chromium each locked Playwright downloads, from its browser list.
- **By hand.** The Go inside the server's Caddy build, the server's package sources and the images of other
  programs.
- **The fixes.** The audit tried each repo's set on a scratch copy with new versions,
  `npm install --package-lock-only`, `npm update` and `npm audit fix`, then installed, typechecked, tested and built
  it in a container on Node 26.15.0. The results became one security brief per repo.

## The script, 2026-12-14

One run of `node scripts/audit-dependencies.mjs` over the 29 checkouts in the estate's group folders, on npm
11.19.1. It left out Readarr, a fork exempt from estate sweeps, and a loose `requirements.txt` outside any checkout.
The run took 88 seconds and exited 1, with no failed source.

- **531 findings.** 497 npm advisory lines, 19 Node versions behind, 4 Debian releases out of support, 6 Chromiums
  more than six majors behind and 5 OSV advisories.
- **65 unchecked lines.** 33 requirements without an exact pin (32 in uni-master's coursework, 1 in
  master-thesis-research), 19 floating tags (a bare `-alpine`, `node:24-slim`, an `.nvmrc` of `24`) and 13
  `better-sqlite3` copies whose SQLite needs a hand check.
- **Nothing private left the machine.** The same run against a local server that records every request sent 3,098
  distinct package names to npm and OSV. None of them was one of the 172 root, workspace or linked package names in
  the 32 lockfiles, and the wayland host's own crate stayed out of the 130 OSV queries.
- **No advisory dropped.** A raw `npm audit --json` of each lockfile has 484 advisory entries, and each one has a
  line. All 66 distinct vulnerable ranges parse.

The npm column is npm's own count, the number the briefs quote. npm counts each vulnerable package once and adds the
packages that depend on one. The script prints one line per advisory and version, so its line count differs.

| Repo | npm audit | The script's other findings | Brief |
|---|---|---|---|
| almanac | 11 (1 critical, 10 moderate) | Node | almanac 22 |
| atrium | 52 (2 critical, 22 high, 28 moderate) | Node (image, `.nvmrc`), Debian 12, Chromium 149 | atrium 45 |
| brief-board | 12 (1 critical, 1 high, 10 moderate) | Node | brief-board 34 |
| comercial-website | 10, `backend/` 2, `frontend/` 3 | Node | comercial-website 52 |
| educational-platform | 8 (8 moderate) | | educational-platform 25 |
| gazette | 12 (1 critical, 2 high, 9 moderate) | Node, Debian 12, Chromium 148 | gazette 27 |
| lantern | 11 (1 critical, 10 moderate) | Node | lantern 33 |
| newspapper | 53 (2 critical, 24 high, 27 moderate) | Node, Debian 12, Chromium 148 | newspapper 31 |
| orangery | no lockfile | | |
| oriel | 11 (2 critical, 9 moderate) | `node:24-slim` unchecked | oriel 16 |
| postern | 19 (1 critical, 2 high, 15 moderate, 1 low) | | none, retired on 2026-12-10 |
| satchel | 17 (1 critical, 1 high, 14 moderate, 1 low) | Node, Chromium 151 | satchel 17 |
| shelfmark | 16 (1 critical, 14 moderate, 1 low) | Node (two stages), Debian 12 | shelfmark 34 |
| 3D-sandbox | 13 (1 critical, 3 high, 9 moderate) | | 3D-sandbox 37 |
| game-engine | 50 (17 critical, 4 high, 29 moderate) | Node | game-engine 62 |
| imbatranim-apps | 18 (1 critical, 3 high, 14 moderate) | | imbatranim-apps 25 |
| imbatranimOS | 75 (2 critical, 25 high, 47 moderate, 1 low) | Node (image, `.nvmrc`), 5 OSV in the wayland host | imbatranimOS 169 |
| vps-deploy | 0 | | vps-deploy 64 and 65 |
| just-a-bot | 53 (2 critical, 24 high, 27 moderate) | Node | just-a-bot 27 |
| libraries | 0 | | done, brief 72 |
| my-personal-skills | 0, in `house-style/` | | done, brief 70 |
| wicket | 11, `docs-site/` 43 | Node (image, stand-in compose), Chromium 151 | wicket 28 |
| wzd_auth | see its brief 13 | | wzd_auth 13 |
| master-thesis-research | no lockfile, 1 unpinned requirement | | |
| uni-master | 0, the DWH project | | done, brief 72 |
| gatehouse | 9 (1 critical, 8 moderate) | Node | gatehouse 19 |
| presentation-sites | 54, `churchix/` 52, the saloon bots 0 | | presentation-sites 45, churchix 10 |
| scoala-ramna theme | 0 | | |
| trips | 52 (2 critical, 25 high, 25 moderate) | | trips 32 |

"Node" is 24.22.1, two security releases behind 24.24.0 (2026-11-10 and 2026-12-07). Debian 12 left regular
security support on 2026-07-11.

## Against the briefs

Every finding the open security briefs list shows up in the run, as a finding or, for oriel's floating Node tag, as
an unchecked line. The differences:

- **npm's counts.** They are unchanged for the 28 lockfiles still checked out and not yet updated. libraries,
  `house-style/` and the DWH project went to 0 with briefs 70 and 72. The hand audit didn't read presentation-sites'
  saloon bots lockfile, which is clean.
- **Package rows with no line of their own.** Some moves have no advisory behind them. `better-sqlite3` and its
  types move for SQLite and prebuilt bindings (an unchecked line here), the lint tools for house-style 1.9.0, and
  `image-size`, `serialize-javascript`, `postcss` and `source-map-js` ride along with the shared `npm update` list
  with no advisory in today's lockfiles. Other rows are parents whose finding npm puts on a dependency, and the
  script prints the dependency: `@fastify/static` (`glob`, `minimatch`), `@nestjs/platform-express` (`multer`),
  `concurrently` (`shell-quote`), `react-router-dom` (`react-router`). `playwright` and `@playwright/test` show up as
  the Chromium line on `playwright-core`.
- **Reach.** The `app` packages are the ones in the "What reaches the running app" section of almanac 22,
  brief-board 34, lantern 33, gazette 27 and game-engine 62.
- **Chromium.** gazette's and newspapper's Chromium 148 is eleven majors behind Chrome 159, the newest stable on
  endoflife.date. Their briefs say twelve, counting to Playwright 1.66.0's Chromium 160. The script also flags
  Playwright as a test tool (`build`) in atrium, satchel and wicket, which their briefs leave alone.
- **The wayland host.** Three `serde_json` 1.0.154 advisories are fixed by 1.0.157, as imbatranimOS 169 plans. Two
  more are on `cgmath` 0.18.0. One says it is unmaintained, which 169 accepts. The other, RUSTSEC-2026-0197, is an
  unsound `swap_columns` with two equal indices, and 169 doesn't name it.
- **oriel.** Its `node:24-slim` is a floating tag, printed as unchecked. A build pulls the newest 24, so only a
  cached image is behind. oriel 16 pins it to 24.24.0.
- **Outside the script.** vps-deploy 64 and 65 (the Go inside the Caddy build, the server's own package sources,
  three images of other programs) and atrium 45's Calibre 8.5 in the image. The checklist covers each.
- **postern.** It has 19 findings and no brief. It was retired on 2026-12-10, and only its checkout is left.
- **Gone since 2026-12-12.** SocialEvents, mini-projects, public-resource-map, ro-housing and sports-app, 12 of the
  hand audit's lockfiles, have no checkout now.

## Open on 2026-12-14

- Every security brief in the table is still in its repo's `briefs/todo/`. Done: house-style 1.9.0 (brief 70),
  libraries and the DWH project (brief 72).
- No repo has an `audit-accepted` line yet. imbatranimOS 169's `cgmath` and the `glob` and `dompurify` findings
  that briefs 25 and 169 expect to stay are the first candidates.
- imbatranimOS pins NixOS 26.05 in its Nix snapshot, and 26.05 leaves support on 2026-12-31. The script can't see
  that pin. The checklist's Nix line covers it.
