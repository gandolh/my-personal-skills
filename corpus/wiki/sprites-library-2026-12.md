---
summary: Research of 2026-12-29 behind tasks 159 to 162 - should the pixel characters of brief-board's Rooms page, Oriel's avatars and the session-panel terrarium come from one shared library? The three sprite systems side by side (what is drawn, at which size, from which source, how it reaches the screen, which states it shows), what they already share (grids of palette keys, one body with swappable colours, the same three creatures and marks in two of them) and what can't be shared (the sizes of 28, 24 and 11 to 19 pixels, the three ways to the screen, the scenes), a verdict for each piece, the choice of the libraries repository over this one with its matrix and its hedge, the library's shape (one bundle of grids and small functions, no images), the order of the briefs, and what is left to drawings (how a trade shows in the terrarium and on Oriel's strip). Read before changing the sprites library or drawing a character in any of the three.
updated: 2026-12-31
---

# One sprite library for three screens, researched 2026-12-29

**We learned** that the three screens share ideas and words but no pixel: their characters are 28, 24 and 11 to 19
pixels tall and reach the screen in three different ways. **You should** put the people of the Rooms page, the way a
look is laid over a body, the bake's checks and the timing of scenes into one library, `sprites`, in the libraries
repository, and let each screen keep its scene, its way to the screen and its own play.

The owner asked on 2026-12-29 for the typical gestures of each agent's trade on brief-board's Rooms page, then: "We
might want to make the sprites for it in libs or in my personal skills as a generic library for those assets and
re-use them through the claude mod and the oriel", and "we should pick the best from all 3 environments and keep
their specific stuffs in their projects". This is a choose question with an adopt-or-not list inside it. The trades
themselves are researched in brief-board, `corpus/wiki/research-rooms-trades-and-ways.md`.

Each claim is marked **[R]** read in the code, **[M]** measured, **[W]** worked out, or **UNVERIFIED**.

## The three, side by side

| | brief-board, Rooms | Oriel, avatars | session-panel, terrarium |
|---|---|---|---|
| Who is drawn | 14 people and a helper, one per agent type | walker, hopper, flyer in four tints, one per terminal session | the same three creatures, one per agent of the session |
| Size | 28 px tall in a 32x32 picture | a 24 px canvas, shown twice as large on a 48 px strip | 11, 15 or 19 px tall by distance, plus 6x6 blocks |
| View | angled rooms, 2:1 | from the side | from the side, with depth |
| Source | text grids in TypeScript, one character per pixel | `.grid.txt` files and a `palette.json`, first drawn by sprite-gen's pixel-draw | boxes drawn by rule from a few numbers per size; grids only for the blocks |
| One body, many characters | a look (slots for clothes, head, hat, skirt, thing) over one shared body | a ramp of three colours swapped for one of four tints | the same ramp, and seven things to wear |
| Way to the screen | baked at build time into two PNG sheets, day and night, moved by CSS | palette indexes in a generated file, painted on a canvas in the page | painted into its own canvas, then sent as PNG tiles to the terminal |
| Checks on the art | the bake refuses a 33rd colour, a strong colour outside a lamp, a lone pixel, a figure off its floor row | pixel-draw's own, one floor row per set | none on the art |
| What it knows | an open run or visit, stale, how a run ended, open questions | the session's state: working, blocked with its kind, done, error, idle | the agent's state, and its last tool call: file, command, net, think |
| What it shows | one gesture per agent at the project's object; sits, walks, sleeps | wander, work, blocked, done, error, sleep, with 11 marks over the head | work at a stump, wait, ask, done, fail, sleep, idle, with 10 marks and 5 faces |
| Its own play | walks along streets, a place at each object | drag and fall, meetings, rides, a cheer | a ball, a pond, petting, a look at the pointer |
| Limit | 80 KB for the page's first load | none recorded | no compiler: a call per pixel costs 30 to 67 times what it does in Node **[M, 2026-12-23]** |

All **[R]** but the last row's number, which is from
[session-panel-terrarium-2026-12.md](session-panel-terrarium-2026-12.md).

## What they share already

- **Grids of palette keys.** All three write a picture as rows of characters, each a colour's key.
- **One body, recoloured.** The Rooms' slots and the creatures' three-colour ramp are the same idea at two sizes.
- **The creatures and the marks exist twice.** The terrarium draws Oriel's three characters again by rule, and its ten
  marks are Oriel's eleven without the key.
- **The words.** Work, wait or blocked, ask, done, fail or error, sleep and idle mean the same in Oriel and in the
  terrarium. The Rooms page has only work and asleep, and lacks the rest.

## What can't be shared

- **Pixels.** A person of 28 px is too tall for Oriel's strip at twice the size (64 px against 48) and half again as
  tall as the terrarium's largest creature. A creature of 19 px has no arms to hold an easel.
- **The way to the screen.** A baked sheet, a canvas in the page and tiles in a terminal have nothing in common past
  the grid. The mod also can't afford a function call per pixel, so it copies whole runs.
- **The scenes and the play.** Rooms and objects, the strip with its drag and fall, the pond and the ball belong to
  one screen each. The owner said so: "keep their specific stuffs in their projects".

## Verdicts

| Piece | From | Verdict | Where it lands, and what it costs |
|---|---|---|---|
| The grid, the palette with a day and a night colour, the frame with its anchor | Rooms | adopt | the library's types. Nothing new to learn for brief-board |
| A look over a shared body | Rooms | adopt | `characterFrames`. A tint of the creatures is one slot, so both ideas fit |
| The bake's checks | Rooms | adopt | functions in the library. The other two get checks they never had |
| The people: body, 15 looks, their gestures | Rooms | adopt | the library's first content, moved as it is (task 159) |
| A scene as pictures with their times | Rooms (`Cycle`) | adopt | the library's `Scene`, and a repertoire of them per character (task 160) |
| One list of states | Oriel, terrarium | adopt | a type `Activity`. Each screen maps what it knows to it and may leave states out |
| Grids as data, painted where they are used | Oriel | adopt | the library ships no image. brief-board goes on baking sheets at build time, Oriel paints, the mod stamps |
| A page that plays every scene, to look at | Rooms' sample, Oriel's renders | adapt | one HTML file made by a script of the library (task 160). It is also what the owner says yes to |
| A map from an agent's type to a character | terrarium (`AgentNode.type`), Rooms (`visitorOf`) | adopt | `characterOf(type)` with the estate's names, and the helper for the rest |
| The creatures and the marks | Oriel, terrarium | not now | The terrarium's three sizes come from rules, and grids at one size can't replace them. Moving Oriel's grids alone gains one consumer. Look again when a second screen wants them as grids |
| Faces | terrarium | no | a person's head is 8 px wide and has no room for five faces |
| sprite-gen's grid files | Oriel | covered | pixel-draw can still draw a first version. The source of truth is the library's grid |
| Drag, fall, meetings, the ball, petting | Oriel, terrarium | no | play of one screen |

## Where the library lives

Hard gates: two web apps and a mod in a public repository can take a copy; a copy has a version; nothing personal is
in it; no registry and no CI. Both candidates pass.

| Want (weight) | libraries, `packages/sprites` | my-personal-skills, beside house-style |
|---|---|---|
| The apps already take copies from it (3) | 5: brief-board and Oriel have `web/vendor/` from it | 3: they take the house style from here, which is tooling, not code that ships |
| Versions and a changelog are enforced (3) | 5: a test holds the version in three places, and the vendor script refuses an edited copy | 2: a tag by hand |
| The mod can take it (2) | 3: one more vendored folder, and whether a mod loads it is **UNVERIFIED** | 5: same repository, plain files |
| Stays out of the plugin (2) | 5 | 2: a few hundred lines of art in every install of the plugin |
| Weighted | 46 | 29 |

- **Winner: the libraries repository.** Its briefs live in this corpus, as for `theme` and `push`.
- **Runner-up: this repository.** It wins if a mod can't load a vendored bundle and no other screen needs the people.
- **The case against the winner:** three consumers at three sizes may end up sharing only types and 40 lines of
  composing, and a library costs a version, a changelog and a vendor step for every change of a pixel. If after
  task 161 only brief-board uses the people, the move bought order and nothing else.
- **The hedge:** the bundle is data and small pure functions with no imports. Any screen can stop vendoring and keep
  its last copy as its own files.
- **Stale date:** 2027-06-30.

## The library's shape

One bundle, `sprites`, with no `node:` import and no React:

- types: `Grid`, `Palette`, `Frame`, `Pose`, `Look`, `Scene`, `Repertoire`, `Activity`;
- the people: the shared body's poses, the looks of the cast, each character's scenes;
- functions: `stack`, `characterFrames`, the three checks, `characterOf`.

Making a PNG stays with whoever needs one. brief-board has its own baker and the mod its own writer, which is built
for a runtime without a compiler. The page that plays every scene is made by a script in the library's own folder and
is not part of a copy.

**Shipped in 1.0.0 (task 159, 2026-12-29):** the people, `stack`, `characterFrames`, `posesOf`, the three checks and the
types `Grid`, `Point`, `Palette`, `Frame`, `Placement`, `Facing`, `Pose` and `Look`. Three things differ from this page:

- `BUILDER` and `CAPTURER` are exported beside `CAST`, because files of brief-board that stay import them by name.
- A figure stands 26 to 30 pixels tall with its hat, not 28 for everybody **[M]**.
- The bundle is 62 KB, 12 KB gzipped **[M]**, nearly all of it grids. A page that shows a baked sheet keeps it out of its
  own script.

**Shipped in 1.1.0 (task 160, 2026-12-29):** the scenes, with `repertoireOf`, `sceneFrames` and `characterOf`, the three
that everybody has beside `gesture`, and three trades as a sample. **Shipped in 1.2.0 (task 161, 2026-12-30):** two scenes
for each of the other trades and two new people, `brief-writer` and `code-finder`. The library's `CHANGELOG.md` names
every scene. The bundle is 125 KB, 22 KB gzipped **[M]**. brief-board's briefs 59 and 61 use it.

## The order

1. Task 159: `sprites` 1.0.0, the people as they are. brief-board's brief 58 then uses the copy, and its two sheets
   must not change by a byte.
2. Task 160: 1.1.0, scenes and repertoires, the three scenes everybody has, and three trades as a sample: the
   sketcher, a new researcher and the helper. The owner looks at the page that plays them.
3. Task 161, after the owner's yes: 1.2.0, the other trades and two new looks.
4. brief-board's briefs 59 and 61 play the scenes and seat the new characters.

## Left to drawings

- **The terrarium (task 162).** The mod knows an agent's type. Two answers differ and both are drawn: the library's
  people at the terrarium's scale in place of a creature, or the creatures as they are with the trade's hat and thing.
  The terrarium already shows thinking, working and waiting, so nothing is missing there but the trade.
- **Oriel's strip.** A session there is a terminal, not an agent type, so only the helper fits, and it is 28 px tall
  on a strip made for 24 px at twice the size. One drawing in Oriel's own corpus settles whether that is worth a
  taller strip.

## How it was read

- brief-board at `0ab435a` (`web/src/rooms/art/`, `poses.ts`, `figures.ts`, `scripts/bake-rooms.mjs`), Oriel at
  `e1e93ab` (`web/src/features/avatars/`, `design/avatars/`), this repository at `71e9d5d`
  (`mods/session-panel/hooks/features/terrarium/`), the libraries repository's README, `docs/vendoring.md` and its
  rules.
- The stand pose's width was measured with a script that read the grid. Nothing else ran, and nothing was fetched.
- Not read: whether Claude Code loads a `.js` module from a folder inside a mod, and how the people look at the
  terrarium's scale. Task 162 begins with both.
