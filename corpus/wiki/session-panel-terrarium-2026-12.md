---
summary: What a frame of the session-panel terrarium costs (measured without a compiler on 2026-12-23), how its motion gets smoother for less, what a tab of its own needs, and five small interactions - packing changed tiles is 47-82% of a beat; a PNG that stores each art row once gives the same pixels for 58% less CPU; then the walking beat can go from 200 to 125 ms; a 24-row scene then costs less than the 12 rows do now
updated: 2026-12-23
---

# The terrarium: what a frame costs, a tab of its own, small interactions

**We learned** that the scene spends most of a beat enlarging changed tiles and computing their PNG checksums, not painting
or moving. **You should** change the PNG writer first, then shorten the walking beat to 125 ms, and only then make the scene
taller. Briefs 120, 126, 130 and 131 build on this page.

The owner asked on 2026-12-23 to "optimize the terrarium framerate if possible without adding extra resource consumption",
to make the terrarium "a tab itself", and to keep the mod "simple, easy to use and with cute little interactions like the
terrarium". An agent read the code and measured it in a copy. Nothing ran in a live session.

Base: commit `7b7a6a2` (commits since then do not touch the terrarium, but may move lines in `DESIGN.md`, `README.md` and `components.tsx`). Paths are under `mods/session-panel/`; `T/` is `hooks/features/terrarium/`, `types` is `.claude-plugin/types/claude-code/index.d.ts`.
Each claim is marked **[M]** measured, **[R]** read in the code or the types, **[W]** worked out from those, or **[A]** assumed.

## How it was measured

- A build script strips the types off the mod's plain modules. A second script builds agents and tool calls and gives them to the mod's own `castOf` (`T/cast.ts:41`), then `createWorld` (`T/world/world.ts:12`). "Work" = Claude and every agent work. "Walk" = Claude waits and the agents ended 30 s ago, so everybody wanders. Each scene plays 60 s with the beats of `T/show.ts:46-49`.
- The mod runs without a compiler, so times are from `node --jitless`. There a function call per pixel costs 67 times what it does in normal Node **[M]** (the architecture doc says 30), so read the milliseconds as the right order, not as the real figure.
- The machine was busy (load 15 to 28). The same scene varied by up to 2x between runs. Builds were compared in turns and the best of 2 to 4 runs kept, so trust ratios, not absolute times. Tiles, bytes and calls are exact.
- Check: the mod's own `show.ts` with a made-up engine sends the same number of blits as my loop (1,127 and 1,137 a minute) **[M]**.
- **Not measurable outside a live session:** what one `$.ui.blit` costs the engine, what the terminal pays to decode a tile, the real delay of a blit's answer, memory, and how the motion feels.

## A. Where a frame goes today

12 rows, by day. "a / b" is a walking beat / a calm beat; "-" means that beat never came. KB is the base64 text sent. ms is without a compiler. All **[M]**.

| Scene, columns | Shown | Beats a minute (walking) | Skipped | Tiles a beat | KB, cell 8x16 | KB, cell 12x24 | ms 8x16 | ms 12x24 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| work, 0 agents, 43 | 1 | 120 (0) | 1 | - / 2.4 | - / 9 | - / 18 | - / 1.7 | - / 2.4 |
| work, 0 agents, 60 | 1 | 120 (0) | 1 | - / 2.5 | - / 9 | - / 19 | - / 1.9 | - / 2.6 |
| work, 3 agents, 43 | 4 | 120 (0) | 0 | - / 8.9 | - / 32 | - / 65 | - / 3.5 | - / 5.8 |
| work, 3 agents, 60 | 4 | 120 (0) | 0 | - / 9.4 | - / 34 | - / 69 | - / 3.9 | - / 6.6 |
| work, 8 agents, 43 | 5 | 168 (80) | 0 | 6.8 / 9.7 | 25 / 35 | 50 / 72 | 5.4 / 5.0 | 6.5 / 6.8 |
| work, 8 agents, 60 | 7 | 154 (56) | 0 | 10.1 / 16.2 | 37 / 59 | 75 / 120 | 6.2 / 6.7 | 7.9 / 9.3 |
| walk, 0 agents, 43 | 1 | 131 (17) | 3 | 3.7 / 1.3 | 13 / 5 | 27 / 10 | 2.4 / 1.2 | 4.1 / 2.1 |
| walk, 0 agents, 60 | 1 | 139 (31) | 0 | 3.8 / 1.8 | 13 / 6 | 28 / 13 | 3.9 / 2.3 | 4.4 / 2.6 |
| walk, 3 agents, 43 | 4 | 216 (159) | 2 | 5.2 / 3.1 | 19 / 11 | 39 / 23 | 4.0 / 2.8 | 6.1 / 3.7 |
| walk, 3 agents, 60 | 4 | 225 (175) | 0 | 5.6 / 3.2 | 20 / 12 | 41 / 24 | 3.6 / 2.3 | 6.5 / 3.9 |
| walk, 8 agents, 43 | 5 | 246 (209) | 0 | 5.4 / 3.0 | 20 / 11 | 40 / 22 | 3.6 / 2.3 | 7.0 / 4.6 |
| walk, 8 agents, 60 | 7 | 258 (230) | 0 | 7.1 / 4.5 | 26 / 16 | 52 / 33 | 5.3 / 4.2 | 8.3 / 5.6 |

- 8 agents are never all shown: `castLimit` (`T/world/world.ts:32`) gives 5 characters at 43 columns and 7 at 60 **[M]**. With a full house one worker has no stump, so the main conversation walks and the quick beat runs **[M]**.
- Share of the time by stage, over the 24 day rows, without a compiler **[M]**:

| Stage | Share | Lines |
| --- | --- | --- |
| World step | 1-2% | `T/world/world.ts:70` |
| `lookOf` | 2-5% | `T/picture/picture.ts:44` |
| `paintPicture` | 8-22% | `T/picture/picture.ts:18` |
| Finding the changed tiles | 6-28% | `T/picture/tiles.ts:64-74` |
| Enlarging a changed tile | 14-23% | `T/picture/tiles.ts:88-104` |
| PNG: two checksums, base64 | 33-62% | `T/picture/png.ts:50-89` |

- **Enlarging and packing changed tiles is 47-82% of a beat.** With a compiler the same code looks fine (PNG 12-43%), so a profile in normal Node misleads **[M]**.
- Why: a tile of 576 art pixels is blown up first and then read byte by byte twice (Adler at `png.ts:61-69`, CRC at `:84-86`). That is about 5,900 loop turns a tile at 8x16 and 12,300 at 12x24. 1,152 or 1,728 of them also call `Math.floor` (`tiles.ts:102`) **[W]**.
- Native calls a painted beat **[M]**: painting makes 133 to 383 `set`+`subarray` pairs, 94 of them for the near plants. Finding changed tiles copies 768 rows at 43 columns and 960 at 60, whatever moved, plus 32 or 40 base64 texts.
- A tile's text is 3.6 KB at 8x16 and 7.4 KB at 12x24 **[M]**. The palette is 83 to 119 colours, so 250 to 360 bytes of every PNG **[M]**.
- **`lookOf` almost never saves a painting:** 0 to 2% of beats **[M]**. The butterfly (`T/picture/pond-life.ts:79-85`) or the fireflies move on nearly every beat. With only the main conversation at rest, 94 of 131 beats repaint for them alone **[M]**. At night the fireflies add up to 3 tiles a beat **[M]**.
- The tile cache (`MAX_KNOWN`, `tiles.ts:30`) serves 19-50% of changed tiles while somebody types, 2-11% while everybody wanders **[M]**.
- First frame: 25-45 ms to set the backdrop up, 14-39 ms for all tiles, without a compiler **[M]**. Every drawing of the pane also carries all 32 or 40 tiles, 105 to 294 KB of text **[M]** (`T/terrarium.view.tsx:109-115`). The terminal is sent nothing for an unchanged one (`types:8305`) **[R]**.

## B. Smoother at the same or lower cost, ranked

Gains are the mean over 24 scenes (work/walk, 0/3/8 agents, 43/60 columns, both cell sizes).

**1. Write each art row once and let the PNG repeat it.** `T/picture/png.ts:26-72`, `T/picture/tiles.ts:87-106`.
- An enlarged tile is each art row repeated 2 or 3 times. Deflate can say "the last 49 bytes again" in a few fixed bytes. Adler comes from runs of one colour, and CRC reads four bytes a turn.
- Gain **[M]**: **CPU -58%, bytes -51%** (-35% at 8x16, -58% at 12x24), same blits. All tiles of a first frame: 14-39 ms becomes 5-6 ms. A pane drawing carries 69 to 123 KB.
- Proof **[M]**: 8,708 tiles at seven cell sizes decode to the same pixels as today's. Pillow (checksums verified), ImageMagick and ffmpeg read them.
- Risk: about 105 more lines in `png.ts` (211 against 104), and Claude Code's and the terminal's own decoders were not tried. Keep a pixel-for-pixel test. Code: patch 1.

**2. Pass over rows of tiles where nothing moved.** `T/picture/tiles.ts:64-65`: compare one base64 text for each row of tiles before looking at its tiles. Gain **[M]**: CPU -9% at 12 rows, **-22% at 24**. Risk: none seen, same pixels. About 10 lines.

**3. Then shorten the walking beat from 200 to 125 ms** (`T/show.ts:46`): 5 frames a second become 8. A wanderer's jump falls from 3.2 to 2.0 art pixels, a run to a stump from 6.7 to 4.5 (medians) **[M]**.

| Against today, 12 rows [M] | CPU | KB a second | Blits a second | Blits in "walk, 8 agents, 60" |
| --- | --- | --- | --- | --- |
| 1 alone, 200 ms | -58% | -51% | same | 29 |
| 1 + 2 + 5 + 6, 125 ms | -52% | -45% | +13% | 29 to 38 |
| 1 + 5 + 6, 100 ms | -44% | -39% | +24% | 29 to 50 |

- At 125 ms each of the 24 scenes stays below today in CPU and in bytes. At 100 ms the walk with 8 agents at 60 columns and 8x16 sends 10% more bytes than today **[M]**. **Take 125.**
- Risk: more blits, and their engine cost is unknown. The engine takes up to 120 a second (`types:3267`) **[R]**. Look at the process's CPU in a live session before and after. If blits turn out dear, tiles of 8x3 cells cut them by 15% for 6% more bytes **[M]**.

**4. Take the time already spent off the next wait.** `T/show.ts:124-140` waits the full beat after the answers came, and `:154` steps the world by the nominal time. If answers take 16 ms the scene loses 4% of its beats, at 40 ms 13% **[M, made-up delays]**. `performance.now()` exists in a mod (`types:24407`) **[R]**. Risk: keep a floor of about 40 ms.

**5. Step in time with the frames, for free.** `STEP_MS` is 400 (`T/world/pose.ts:16`), so the body slides on frames where the legs stand still. At 125 ms, 250 makes the legs change every second frame **[W]**. Lowering `ENTER_SPEED` 12 to 9 (`T/world/moves.ts:11`) cuts the largest jumps by a quarter, and an arrival takes a third longer **[W]**. Taste: look at it live.

**6. Give the butterfly and fireflies a beat of their own** (0.5 s and 1 s, `T/picture/pond-life.ts:79-80`). Gain **[M]**: blits -4%, up to -12% at night. They look as they do today on the calm beat.

**7. The block painter** (`T/blocks/`) differs: it runs in the drawing thread and its 200 ms timer never stops, it only returns early at rest (`scene.tsx:67-73`) **[R]**.
- It works out every ground pixel anew each beat (`paint.ts:106-135`). Keeping that array cuts the painting by 40-50% (0.41 to 0.23 ms, 0.66 to 0.31) **[M]**, about 14 lines.
- Its larger cost is probably the 170 to 290 `Text` runs a frame that the engine lays out **[A]**. Leave its beat at 200 ms.

**Checked and rejected**
- Sending the art at its own size for the terminal to enlarge: fewest bytes, but Ghostty and kitty both filter scaled pictures linearly (their sources: `imageTextureOptions` in `OpenGL.zig`, `upload_to_gpu` in `graphics.c`) **[R]**, so edges blur. `DESIGN.md:147` forbids it. Rex is built on Ghostty, so likely the same **[A]**.
- Raw `rgba`: no checksums, but 3 to 4 times today's bytes **[W]**. Fewer bits a pixel: a tile would need its own palette and a pass over its pixels **[W]**.
- Other tile shapes: 6x3 has the lowest CPU of the ten tried; 4x2 sends 51% more blits, 12x6 96% more bytes **[M]**.
- WebAssembly (`$.wasm.compile`, `types:5471`): possible, but a binary in the mod is not simple, and its speed without a compiler is unknown **[A]**.

## C. The scene as a tab

**The tab itself is the largest saving.** Today the scene plays under every tab but Preview (`hooks/features.tsx:125-128`). As a tab it costs nothing while another tab is open **[W]**, because `stopPlaying` ends its clock.

**What assumes 12 rows [R]**
- Named: `SCENE_ROWS` and `TANK_HEIGHT` (`T/world/tank.ts:5-7`), used in `T/show.ts:211`, `T/picture/view.ts:19` and `T/terrarium.view.tsx:86,107,122,123,138,157`. All need the height as a value.
- Kept state: `paintPicture`'s key holds width and sky only (`picture.ts:20`), and `viewScene`'s `isNew` has no height (`show.ts:98-104`). Without both, a new height keeps the old picture.
- `world/` needs nothing else for pictures: `BACK` 10 and `FRONT` 19 are depths that `depthOf` turns into 0 to 1 (`view.ts:24`). Foot of the wall, floor, clouds and flyers are shares of the height. Characters, house and near plants keep their size.
- The block painter does break: there `GROUND`, `BACK` and `FRONT` are real rows (`paint.ts:41,116-135,142,150`). Cheapest: keep its 12 rows at the bottom and fill sky above.

**Ways to fill a tall tab** (each was drawn)

| Way | Looks | Cost |
| --- | --- | --- |
| Only the number changes | Works as it is. Large empty meadow, the pond stands upright, thick soil | +38% CPU, +21% bytes over 12 rows, both with B1's encoder at 200 ms [M] |
| Ground kept at the bottom, sky above | Crisp, more than half of it sky | +33%, +10% [M] |
| **Half and half**: the extra height is shared by floor and sky | Best of the three: hills and house read well, the floor fills | +33%, +10% [M] |
| The same picture enlarged by the terminal (`Image` scales to fill its box, `types:8282`) | Blurred. At twice the size a 43-column pane shows a 21-column world, with no stump (`stationLimit`) | not worth it [W] |

**Recommendation: half and half.** About ten lines in `T/picture/view.ts:12-56`; at 12 rows it draws the same picture as today, compared byte for byte **[M]**.
- With B1, B2, B5 and B6, **24 rows at 125 ms cost less than today's 12 rows at 200 ms: CPU -46%, KB a second -40%, blits +21%** ("walk, 8 agents, 60": 29 to 42 a second) **[M]**. One scene of 24 sends 2% more bytes than today (walk, 3 agents, 60 columns, 8x16, night).
- Do not build it on today's encoder: 24 rows then cost 27% more CPU and 19% more bytes than now **[M]**.
- A new size costs 35-59 ms of set-up and 7-12 ms of tiles at 24 rows, without a compiler **[M]**. Round the height down to a multiple of 3, so dragging the pane repaints less and no tile is cut.

**Wiring [R]**
- A line in `TABS` (`features.tsx:42`), a case in `drawTab`, and a `stopPlaying()` when another tab is drawn (today `T/terrarium.view.tsx:34-37` does it).
- Height comes from `kit.bodyRows` (`ui/components.tsx:113`) less the tabs, the gaps and the limits. The tab's body sits in a scroll box with 2 columns of padding (`pane/pane.view.tsx:67`): use `kit.columns` there, or draw the scene outside that box so nothing can scroll. 43 columns leave 41, above the minimum of 40.
- The fold goes: `terrarium.service.ts`, `.repository.ts`, `.actions.ts`, the `sceneSize` atom and store key, two tests, `README.md:47`, `DESIGN.md:153`.
- After a long time on another tab `setCast` lets everybody in and out at once. Making a new world instead places them at their stumps.

## D. Small interactions

**What it does today [R]**
- Pointing names the character (`show.ts:227`). Pressing makes it hop, opens its agent and wakes the scene for a minute (`show.ts:187-189`, `world.ts:100`). Pressing anything else does nothing.
- By themselves: idle ones kick the ball (`moves.ts:199`), visit each other and share a heart (`:174`), and wade. Waiting ones hop every 2.6 s (`:50`). When one is done, all who stand hop (`world.ts:157`). Stumps drop in, water ripples, a butterfly flies by day and fireflies after six.
- Two faults: pointing redraws the whole pane for the name (`terrarium.controller.ts:13`, 105 to 294 KB of tiles), though a message hook can answer `{ props }` and let `over.tsx` draw it without a redraw (`types:6012,22873`) **[R, not tried]**. And the README's moss bed is drawn only with blocks; in the picture the main conversation naps on bare grass.

**Five new ones.** All start from a pointer event, so a resting scene keeps no timer. Wake for 5 seconds, not 60: set `quietMs` to `PLAY_MS - 5000`. Whatever is added to a frame must be in `lookOf`. Best first:

1. **Kick the ball.** Press it and it rolls away from the pointer, bouncing off the glass. `show.ts:178-189`; the kick at `moves.ts:207-210` becomes a function; a hit test beside `actorNear` (`picture.ts:69`). Physics, drawing and `lookOf` exist. 2.4 s, 36 blits **[M]**.
2. **Pet a character.** Rub the pointer over it, three turns within two seconds: it gets happy eyes under a heart. `show.ts:165`, a time on the actor, `markOf` (`pose.ts:103`); the face follows the heart already (`people.ts:50`). 2.6 s, 23 blits **[M]**. Works on a busy one too.
3. **Call one over.** Press the grass and the nearest idle character walks there. `floorAt` (`view.ts:42`) turns the spot into a place, the `walk` act exists (`actors.ts:19`). 1.4 s, 19 blits **[M]**. With everybody at work nothing comes; number 4 can answer instead.
4. **They look at you.** Idle characters turn to the side the pointer is on. Only `facing` changes, which `lookOf` holds. One beat, at most 11 blits for four characters **[M]**, and only when the pointer passes somebody.
5. **Knock at the mushroom house.** Press it and its windows light up for three seconds; at night they go dark. Two boxes over the backdrop (`props.ts:53-55`, `backdrop.ts:250-253`), one time in the world, one entry in `lookOf`. Two repaints of a few tiles **[W]**.

1 to 3 reuse what is there; I would build those first. Blits include the butterfly's.

**Open:** the owner wants a press on a character to open that agent in Claude. `$.ui.view({ agentId })` does it, but "only while the call answers the person's own input (a press, a pick, their prompt or command)" (`types:3563`). A press in the scene reaches the mod as `ui.message` (`terrarium.controller.ts:11`), and the types do not say whether that counts. Try it live first. None of the five uses a press on a character.

## Where the evidence is

The scripts, every table's raw output, the pictures of the tall scene and two patches are in the run's folder of 2026-12-23,
outside the repo. Patch 1 is the PNG writer and the kept block array. Patch 2 is everything at 24 rows, without the beat.
Both apply to commit `7b7a6a2`. Node 24's own `toBase64` misreads subarrays, so a script that tests the row check needs
a base64 of its own.
