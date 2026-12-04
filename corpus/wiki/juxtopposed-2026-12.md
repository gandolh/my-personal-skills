---
summary: What the designer juxtopposed's public work teaches the estate's design skills (task 53, asked 2026-12-02). Lists her Figma community files and her tools (Realtime Colors, Stack Sorted, themes, toys), then 15 patterns, each judged for where it fits in the estate, where it doesn't, and what the skills already say. Also the Satchel and Postern section that those apps' motion briefs read (Satchel 10-11, Postern 09-10), and the three skill-change briefs it filed (55 base-ui motion tokens and open state, 56 design-pipeline director lists today's faults, 57 design-md-library checks a palette on a real screen).
updated: 2026-12-02
---

# juxtopposed's design work, 2026-12

On 2026-12-02 the owner asked for design patterns from juxtopposed's Figma work, and a refresh of the personal skills
"for better human taste". She is a UI designer and developer with a YouTube channel (476K subscribers) of redesigns,
tool tests and colour explainers since 2023, and she made Realtime Colors and Stack Sorted.

**Read:** 42 videos' titles, descriptions and chapters, the files they link, her site, her GitHub repos, the Realtime
Colors docs, Dribbble shots and two third-party sources. **Not read:** her Figma profile, the community file pages and
CodePen, which answer with a human-verification page (nothing tried to get past it). So the file list comes from her
video descriptions and may miss files, and a file's internals need the owner to duplicate it first. The evidence and
the files worth duplicating are on [juxtopposed-2026-12-sources.md](juxtopposed-2026-12-sources.md). A claim resting
on chapter titles only, or on a third party's build of her file, says so.

**Verdict.** Most of what she does well is already in the skills: Hallmark's Floor, dark-mode ladder and texture
budget, impeccable's colour strategy, the design director's rule on visible structure. Three gaps became briefs. Her
one measured motion curve confirms the Satchel and Postern briefs' values and changes none.

## Her files and tools

| Figma community file | Year | What it shows (from its video's description and chapters) |
|---|---|---|
| [Steam Redesign](https://www.figma.com/community/file/1302616100790619521) | 2023 | Store, library, downloads, profile, community; structure, colours and fonts first |
| [Instagram Redesign](https://www.figma.com/community/file/1327570273357184516) | 2024 | Inconsistencies, layout, home, posts, messages, explore, profile and activity |
| [IMDb Redesign](https://www.figma.com/community/file/1351311179805670990) | 2024 | A new system, then home, page flow, data pages and user lists |
| [Wikipedia](https://www.figma.com/community/file/1363632672800168628) | 2024 | In her words, a redesign "solely to make it MONEY" |
| [Spotify Redesign](https://www.figma.com/community/file/1376999463181735262) | 2024 | Desktop and phone, its UI issues fixed one by one |
| [Discord Redesign](https://www.figma.com/community/file/1425890005832901014) | 2024 | "cozier and comfier options ... help users not get overwhelmed" |
| [YouTube Redesign](https://www.figma.com/community/file/1450380484645543336) | 2024 | Branding, layout, home, watch page, channel, subscriptions, library, search |
| [Skyrim UI x Email Client](https://www.figma.com/community/file/1484459132775206005) | 2025 | A viewer's idea: an email client dressed as a game menu |
| [Design Challenge Assets 1](https://www.figma.com/community/file/1484461186769204343) | 2025 | The other eleven viewer ideas (time travel, Frutiger Aero, destroy mode) |
| [Minecraft Redesign](https://www.figma.com/community/file/1508839458520231151) | 2025 | Java and Bedrock menus |
| [Wallpaper template for KDE theme](https://www.figma.com/community/file/1557150689681634487) | 2025 | A wallpaper with a progressive blur band behind a transparent panel |
| [Redesigned Literally](https://www.figma.com/community/file/1577007193374430977) | 2025 | Ten apps drawn to look like their names (Obsidian, Steam, Telegram) |
| [Apple Music redesign](https://www.figma.com/community/file/1622299389536274468) | 2026 | Its "fundamental issues" fixed, plus new ideas |
| [VLC Redesign (Community)](https://www.figma.com/community/file/1691465999134370980) | 2026 | 57 screens and 46 component sheets, CC BY 4.0; an unaffiliated project builds it |

**Tools:** [Realtime Colors](https://www.realtimecolors.com) (five colour roles and two fonts tried on a real landing
page, dashboard and blog, with a Figma plugin and a VS Code theme editor; CC BY-NC-ND 4.0),
[Stack Sorted](https://stacksorted.com) (websites sorted by element, open source), [Color Gamuts](https://colorgamuts.com),
Juxel (her pixel font, CC BY-NC-ND 4.0: never ship it), two desktop themes (KDE Plasma 6, COSMIC), and toys on her
site: touch grass, a reassurance button, Punch them Ads, Y2038 Breakout, Snake, a "literal" Obsidian.

## The patterns

### 1. A palette is judged on a real page, by role
Realtime Colors puts text, background, primary, secondary and accent onto a working page, and its docs are set in the
palette, so you choose colours while reading real text. It keeps to 3 to 5 colours, flips a button's text colour when
contrast fails, and its toolbar buttons are the swatches, named by role. Swatches hide what a colour does to body
text. Sources: [the docs](https://www.realtimecolors.com/docs/how-it-works), the
[v1 video](https://www.youtube.com/watch?v=HAlIWRcldoc) (chapters "Step 1: Test with Realtime Colors", "60-30-10
Rule"), the [UI/UX course](https://www.youtube.com/watch?v=wIuVvCuiJhU) ("Step 3: Design System").
- **Fits:** every palette step, new app or redesign. **Doesn't:** her random generator as a way to pick a brand.
- **Skills:** the design director's fixture is "taken from today's screenshot word for word", and base-ui rule 6 names
  tokens "for a role". design-md-library's method adapts a brand's tokens and hands off without looking at them on
  the product. Brief 57 adds that look.

### 2. Tinted neutrals and one accent
Her site is `#111116` on `#F7F4F0` with one blue; Stack Sorted is `rgb(22, 22, 22)` and `rgb(244, 244, 244)` with one
lime and its 20% tint for rings; her [dark-mode shot](https://dribbble.com/shots/22494571-Dark-mode-experiment) is a
violet-tinted black with one lavender button. The VLC file lets the user pick one of nine accents.
- **Fits:** every app; it is the owner's restrained palette. **Doesn't:** her multi-colour bento shot.
- **Skills, already said:** Hallmark gate 7a fails "`#000`, `#fff` ... outside the token block"; impeccable's
  "Restrained (neutrals plus one accent; the default when the visitor came to operate or read)". No change.

### 3. Dark mode: lighter surfaces, calmer colour, hairlines
[Rise of the Dark Mode](https://www.youtube.com/watch?v=6U9iC-c15AI) (chapters only: contrast, lightness and
saturation, background shadows, muted colors, depth). In her shots, tiles sit lighter than the canvas with a hairline
edge; Stack Sorted's cards wear a 3 px border at 15% white; the VLC build's hover box is white at 6%. **Fits:**
Satchel's and Postern's dark themes, every island layout. **Doesn't:** nothing found. Already said: Hallmark's "Elevation is lighter: +3% L per
level" and "Cards lighter than canvas"; the critic's "lighter surfaces for elevation, calmer accents". No change.

### 4. Every group gets its own surface
The [Steam redesign shot](https://dribbble.com/shots/22983546-Steam-Redesign) puts each group (purchase rows, DLCs,
about, requirements, features, languages, achievements, links) on its own raised panel, with a side column of small
cards. Even her [footer shot](https://dribbble.com/shots/23800149-Fading-Blurry-Footer) groups links in rounded cards.
- **Fits:** the owner's islands, in every app. **Doesn't:** nothing.
- **Skills:** the design director, "Every direction keeps ... surfaces and cards that group ... Flat single-sheet
  layouts are a known regression." The vendored design-taste-frontend leans the other way ("Use cards ONLY when
  elevation communicates real hierarchy"); it runs only when called by name and the director's rule wins. No change.

### 5. One fast ease-out for every state change
Every Stack Sorted transition takes 0.2 s but the modal backdrop's (0.3 s), and its buttons and cards share
`cubic-bezier(0.075, 0.82, 0.165, 1)`. A link's underline grows from 0.5 px to 2 px; the reassurance button swaps its
line with a 300 ms opacity fade. One curve makes the app feel made by one hand, and a
fast start reads as an instant response.
- **Fits:** Satchel and Postern (see their section). **Doesn't:** `transition: all`, and her public code has no
  reduced-motion path; the estate keeps both rules.
- **Skills:** Hallmark's microinteractions.md, "enters `--ease-out`, exits `--ease-in` at 60 to 75% of the enter".
  base-ui rule 7 says motion runs "under `motion-safe:`" but names no motion token, and the apps drifted: Almanac and
  Shelfmark have `--duration` 180 ms, Postern `--duration-normal` 200 ms, Satchel's brief 10 plans `--duration-base`.
  Brief 55 names one set.

### 6. A trigger shows when its panel is open
In the VLC file, a button whose panel is open turns its icon to the accent on an accent tint, the look of a toggle that
is on. One source only (the third-party build's wiki); base-ui's own toolbar.md already does it. The eye pairs the panel with its button.
- **Fits:** Postern's toolbar, account and label menus; any app with menus. **Doesn't:** Satchel has no menus today.
- **Skills:** base-ui's tailwind.md lists the variant (`data-popup-open:bg-hover`) as an example; no rule asks for
  it. Brief 55 makes it a rule.

### 7. Light, Dark and System in one control
Her site cycles System, Dark, Light from one icon; the VLC file applies its three themes without a restart. **Fits:** every
app, as base-ui rule 14 has it ("Every app has a Light / Dark / System choice"). **Doesn't:** starting on System; the owner chose light. No change.

### 8. The keyboard is a visible path
On her site the arrow keys (or W and S) move a `>` caret down the menu and Enter opens; Realtime Colors has a
shortcuts page; the VLC onboarding shows shortcuts as keycaps. **Fits:** Postern's shortcut help, imbatranimOS.
**Doesn't:** letter keys on a page with text fields. Already said: Hallmark's "Keyboard first. Every hover affordance
has a focus equivalent", impeccable's "Keyboard shortcut hints (`⌘K` shown on search box)". No change.

### 9. A face with personality for display, a plain face for reading
Juxel (a pixel face) sets her headings, links and every thumbnail; body text is IBM Plex Sans at weight 200 and line
height 2. Her themes use Monocraft and JetBrains Mono; the VLC file pairs Inter with DM Mono keycaps; the reassurance
button runs a √2 type scale (0.707, 1, 1.414, 1.999, 2.827 rem).
- **Fits:** presentation-sites, Gatehouse, the games portal, imbatranimOS themes. **Doesn't:** body text in Satchel or
  Postern, and Juxel itself (licence). Already said: Hallmark's theme script has a `pixel` display class; impeccable's
  "Choose faces like objects from the subject's world". No change.

### 10. Calm through options and grouping, not removal
The Discord redesign adds "cozier and comfier options" (description only); the YouTube one groups subscriptions into
collections and puts suggestions, transcript and chat behind tabs (a third party's extension of it); the
[Instagram shot](https://dribbble.com/shots/23428878-Instagram-Redesign) has Activity and Messages tabs with counts,
filter chips, and rows grouped by "Last 7 days". **Fits:** Postern's list, Lantern and Shelfmark lists. **Doesn't:**
new modes in Satchel, which the owner likes simple. Already said: impeccable's "Consistency over surprise". No change.

### 11. A redesign starts from today's faults, then the system, then screens
Her chapters keep one order. Instagram: "Inconsistencies", "Layout", then screens. Twitter: "Design
inconsistencies", "Brand guidelines review", "Navigation and layout", then screens. Steam: "Structure", "Colors",
"Fonts", "UI Elements", "Navigation", then screens. IMDb: "Analyzing the UI Issues", "Designing a New System". Her
comparison videos run one task through many products (one order in 17 food apps, 35 browsers, 22 design tools).
- **Fits:** the design pipeline, and the app briefs that name a borrowed app per moment. **Doesn't:** the director has
  no web access, so the many-product walk stays a controller's job.
- **Skills:** the director lists "Today's strengths" only; design-md-library says "Note what is inconsistent — that
  list is the real design debt" but only for a project with no DESIGN.md. Brief 56 adds today's faults to the
  director's file.

### 12. Blur and grain on decoration, solid surfaces under text
[I tried Blurring things](https://www.youtube.com/watch?v=--4n9c4-h1Y) climbs ten levels (backdrop, gradient,
shadows, clip-path, SVG, shaders), she spent a week on grain, and her KDE panel floats on a progressive-blur wallpaper.
Yet the VLC build's floating panels are solid at 95%; only the music player's artwork backdrop is blurred. **Fits:**
presentation-sites heroes, media backdrops (Lantern's film art), imbatranimOS wallpapers. **Doesn't:** Satchel and
Postern chrome. Already said: Hallmark's "Solid or grained surface; elevation by lightness" and its texture budget
("One artifact family per page ... Never animated"). No change.

### 13. Play lives off the work path
The reassurance button floats "+1 Reassurance Point" up over 1.5 s; touch grass bursts eight sparks over 500 ms and
changes its sky with the time of day. Her site keeps these under "Fun Stuff", apart from "Sites & Projects". **Fits:**
the games portal, presentation-sites, imbatranimOS. **Doesn't:** Satchel's or Postern's main flows. Already said:
impeccable's "Operate + Read: concentrate delight at meaningful moments". No change.

### 14. One frame for every product she shows
Every thumbnail is one stage: a dark ground, a pixel title of one to three words, the product's icon under a spotlight
in its own brand colour, a pixel wand. A viewer knows the series before the title. **Fits:** README captures,
Gatehouse's app cards. **Doesn't:** the bait titles ("It's a mess"). Already said: readme-docs, "every repo looks the same to a reader who moves between them". No change.

### 15. Literal and game metaphors (doesn't fit)
Apps drawn as their names, an email client as a Skyrim menu, Minecraft, Frutiger Aero. The owner's standing taste is
familiar navigation over metaphor, and Hallmark flags "a subject painted on instead of known". No change.

## Satchel and Postern

This section is read by Satchel's briefs 10 and 11 and Postern's 09 and 10. They let it confirm a value, tune one
inside their range, or swap a borrowed app; it adds no moment. Her measured motion, all from public code:

- **State changes:** 200 ms on `cubic-bezier(0.075, 0.82, 0.165, 1)` (an ease-out circ) on buttons and cards,
  and a link underline growing 0.5 px to 2 px in 200 ms (Stack Sorted). **Overlay backdrop:** opacity and
  `visibility` together, 300 ms `ease`. **Text swap:** a 300 ms opacity fade out, swap, in (the reassurance button).
- **Loops:** a 1 s ripple loader and a 2 s pulsing ring (Stack Sorted). **Reduced motion:** none anywhere.

| Moment (brief.number) | Her reference | Verdict |
|---|---|---|
| The ease-out token in all four briefs | One ease-out on every state change (pattern 5) | Keep `cubic-bezier(0.16, 1, 0.3, 1)`: same family as hers, Postern ships it, Hallmark uses it |
| Base durations: Satchel `--duration-base`, Postern `--duration-normal`, 200 ms | Her 200 ms | Confirmed. Satchel keeps its brief's name; if brief 55 ships, the name is `--duration-normal` from the next motion change |
| Exits faster than enters (S10.5, P09.1-4) | Hers are symmetric | Keep the briefs' shorter exits (60 to 86% of the enter); Hallmark aims at 60 to 75%, brief 55 asks only for shorter |
| P09.1 dialog backdrop | Fades with the popup, 300 ms | Confirms fading backdrop and popup together; keep 200 in, 120 out |
| P09.2 menus and popovers | VLC panels solid, no blur | Confirms: no blur, solid surface. The open trigger look waits for brief 55 |
| S10.2 "Sending..." to time and tick | Her 300 ms text fade | Keep the instant swap and the 160 ms tick; a fading meta line is for a later brief |
| S10.5 pill, P10.7 refresh | Her loops (pulse ring, ripple) | Don't fit: one-shot enter and exit as written, no loop |
| P10.6 star | Touch grass's spark burst | Doesn't fit mail: keep the 1 to 1.25 to 1 scale over 200 ms |
| S11.3 tab pill, S11.4 badge | Instagram's tabs with count badges (a still) | Confirms the badge carries the count; keep 160 ms |
| S10.8, S11.7, P09.6, P10.8 (not animated) | Discord's "not get overwhelmed" (description only) | Keep the lists as written |
| Reduced motion in all four | None in her code | The briefs go beyond her; keep them |

Every other moment (S10.1, 3, 4, 6, 7; S11.1, 2, 5, 6; P09.3, 4, 5; P10.1 to 5): no value in her public work, so the
brief's value and borrowed app stand. No borrowed app is swapped: her chat and mail work (Discord, Instagram, the
Skyrim mail client) is static images with no motion values. In one line, for both apps: enters 160 to 200 ms on the
ease-out, exits 100 to 160 ms on the ease-in, presses 90 ms, colour fades 120 ms, screen slides 220 to 280 ms on
`cubic-bezier(0.32, 0.72, 0, 1)`, transform and opacity only, no loop, no blur.

For a later brief, not these four: the open trigger look on Postern's menus (brief 55 first), shortcut keycaps in
Postern's help, and Instagram's tabs-with-counts if Satchel ever gains a second inbox.

## Follow-up briefs

Hallmark, impeccable and the taste presets are vendored verbatim, so each change lands in first-party text:
[55](../briefs/done/55-base-ui-motion-tokens-and-the-open-trigger-look.md) base-ui motion tokens and the open trigger
(patterns 5, 6), [56](../briefs/done/56-the-design-director-lists-todays-faults.md) the director lists today's faults
(11), [57](../briefs/todo/57-design-md-library-checks-a-palette-on-a-real-screen.md) a palette checked on a real
screen (1).
