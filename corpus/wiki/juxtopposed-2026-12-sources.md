---
summary: The evidence behind juxtopposed-2026-12.md (task 53, 2026-12-02) - which of juxtopposed's sources were read and how, which could not be (her Figma profile and file pages, CodePen, video transcripts) and why, the four community files worth duplicating so the Figma connector can read their internals, the licences that bind (Realtime Colors and her Juxel font are CC BY-NC-ND 4.0, the VLC file CC BY 4.0), and her 42 videos with the patterns each one supports.
updated: 2026-12-02
---

# juxtopposed's work: the sources, 2026-12

The evidence behind [juxtopposed-2026-12.md](juxtopposed-2026-12.md). Everything here is public, and nothing from
her files is copied into this repo: no images, no palettes taken whole, no code.

## Read

| Source | What it gave |
|---|---|
| Her YouTube channel | 47 uploads: 3 live streams and 2 news videos (Config 2023, AI tool releases) by title only, and 42 videos with their descriptions and chapters. Six thumbnails viewed for pattern 14 |
| Her video descriptions | The 14 community file links and the Realtime Colors plugin, which make the file list |
| Her site | Its stylesheet and scripts: the palette, the two faces, the keyboard menu, the three-way theme switch |
| Her GitHub repos (public API) | Stack Sorted's stylesheet (every transition and its curve), the reassurance button and touch grass (their animations), the theme and font READMEs, the licences |
| Realtime Colors docs | How it works, selecting colours, the contrast checker, fonts and type scale, releases |
| Dribbble | Shot titles from her profile, and six shot images (Steam, Instagram, dark mode, bento, footer, Realtime Colors) |
| The VLC Redesign project's wiki | An unaffiliated build of her VLC file that compares all 103 frames to the file: the open-state buttons, the 6% hover box, solid 95% panels, the fonts, the nine accents, the licence |
| A Firefox add-on built from her YouTube redesign | Its listing names the redesign's features: collections, watch-page tabs, filters on top |

Read and not used: a Yanko Design article on her review of a wallpaper app, since most of its points are the
author's own. Dropped: a Grokipedia page, which dates her Spotify redesign to November 2025 (the video is from
2024-05-27).

## Not read, and why

- **Her Figma profile, the community file pages and Figma's community search.** Each answered a plain fetch and the
  headless browser with a human-verification page. Nothing tried to get past it. So the file list may miss files that
  no video links.
- **CodePen.** The same verification page, so her pens (the UI-effects collection, the blur collection, the
  scroll-progress bars) are known by title only.
- **Video transcripts.** The brief limits videos to titles, descriptions and chapters. Patterns that rest on chapters
  say so.
- **Dribbble shot descriptions.** The shot pages render with script; only titles and images were read.

## The Figma connector

A community file's address carries a 19-digit number. The connector takes a file key of 22 or more characters, and a
community page has none, so it can open a file only after the owner duplicates it into their drafts. It was not
called. Owner step, only if the internals are wanted: duplicate these four into your personal drafts and give the
links to the next session, which reads their frames, components and any prototype motion (`get_metadata`,
`get_motion_context`), and updates the main page.

| File | Why its internals matter |
|---|---|
| [Discord Redesign](https://www.figma.com/community/file/1425890005832901014) | Her only chat app: the "cozier" options, message rows, any transitions, for Satchel |
| [Instagram Redesign](https://www.figma.com/community/file/1327570273357184516) | The Messages tab and its rows, for Satchel |
| [VLC Redesign (Community)](https://www.figma.com/community/file/1691465999134370980) | 46 component sheets with their states (hover, pressed, open), for patterns 5 and 6 and brief 55 |
| [Skyrim UI x Email Client](https://www.figma.com/community/file/1484459132775206005) | Her only mail client. The skin does not fit; its list and reading layout might, for Postern |

## Licences

- **Realtime Colors:** CC BY-NC-ND 4.0 (its repo's licence). Patterns only.
- **Juxel**, her pixel font: CC BY-NC-ND 4.0. It never ships in an estate app.
- **VLC Redesign (Community):** CC BY 4.0, as the project that builds it states.
- The other files' licences were not read. Nothing is copied from them.

## Her videos

The pattern numbers are the main page's; "files" means the video only gave a file link.

| Date | Video | Patterns |
|---|---|---|
| 2023-04-24 | [I tried designing and coding grainy textures for a week](https://www.youtube.com/watch?v=_ZFghigBmqo) | 12 |
| 2023-05-03 | [I made the best way to choose colors for UI design - Realtime Colors v1](https://www.youtube.com/watch?v=HAlIWRcldoc) | 1 |
| 2023-06-18 | [It's time to talk about these UI trends](https://www.youtube.com/watch?v=TBOmUuG-9BY) | 13 |
| 2023-07-16 | [I updated Realtime Colors (v2)](https://www.youtube.com/watch?v=YWVneCWIfoE) | 1 |
| 2023-07-23 | [world's shortest UI/UX design course](https://www.youtube.com/watch?v=wIuVvCuiJhU) | 1, 11 |
| 2023-08-16 | [I found the PERFECT duo for 3D web animations](https://www.youtube.com/watch?v=x3m1PGEfG5c) | - |
| 2023-08-22 | [Your Images DESERVE These Effects](https://www.youtube.com/watch?v=gGvYq6baFiQ) | - |
| 2023-08-27 | [Rise of the Dark Mode](https://www.youtube.com/watch?v=6U9iC-c15AI) | 3 |
| 2023-09-03 | [Everything will be simpler and you WILL be happy.](https://www.youtube.com/watch?v=04j-kUj1Zhg) | - |
| 2023-09-24 | [I made Realtime Colors 100x Better (v3)](https://www.youtube.com/watch?v=zy7Kf8WiSyE) | 1 |
| 2023-11-04 | [I Redesigned the ENTIRE Steam UI from Scratch](https://www.youtube.com/watch?v=cDY2p1CTkPo) | 4, 11 |
| 2023-12-04 | [world's shortest Figma course](https://www.youtube.com/watch?v=1pW_sk-2y40) | - |
| 2024-01-12 | [I Redesigned the ENTIRE Instagram UI… But is that enough?](https://www.youtube.com/watch?v=GtffucAmM78) | 10, 11 |
| 2024-01-20 | [100 Years of Fictional UI - Were They ALL Wrong?](https://www.youtube.com/watch?v=hs-yH-WnjBQ) | - |
| 2024-02-05 | [Stop “Learning” Design.](https://www.youtube.com/watch?v=DUM4ZiPM8cU) | - |
| 2024-02-15 | [When Animators Become Web Designers](https://www.youtube.com/watch?v=_8Zs_cVJAx4) | - |
| 2024-03-09 | [I tried Blurring things in Quirky ways](https://www.youtube.com/watch?v=--4n9c4-h1Y) | 12 |
| 2024-03-17 | [I Redesigned the ENTIRE IMDb UI from Scratch](https://www.youtube.com/watch?v=XK0HQcGQGLg) | 11 |
| 2024-04-20 | [I Redesigned Wikipedia JUST to MAKE IT MONEY](https://www.youtube.com/watch?v=Bzj7u4Q5GG0) | files |
| 2024-05-27 | [I Redesigned the ENTIRE Spotify UI from Scratch](https://www.youtube.com/watch?v=suhEIUapSJQ) | files |
| 2024-06-24 | [world's shortest Framer course](https://www.youtube.com/watch?v=MRxskO0sCOU) | - |
| 2024-07-03 | [How Websites Learned to Fit Everywhere](https://www.youtube.com/watch?v=ckEdTprbQas) | - |
| 2024-08-17 | [Everything About Color in 25 Minutes](https://www.youtube.com/watch?v=srRI7yMjGz0) | 1 |
| 2024-08-26 | [The Identity Crisis of Nothing’s UI](https://www.youtube.com/watch?v=xKLKl3H9rro) | - |
| 2024-09-25 | [MKBHD's Wallpaper App Could be Way Better](https://www.youtube.com/watch?v=BOmbLyJ9PYc) | - |
| 2024-10-01 | [I Redesigned Discord UI just to make it Cozier](https://www.youtube.com/watch?v=gmmPmnKFsTQ) | 10, Satchel and Postern |
| 2024-10-29 | [What if Apple made a Search Engine](https://www.youtube.com/watch?v=J1cQtjS7AAE) | - |
| 2024-12-15 | [I Redesigned the ENTIRE YouTube UI from Scratch](https://www.youtube.com/watch?v=OUM6XmhViN4) | 10, 11 |
| 2025-02-07 | [I Redesigned the New Twitter](https://www.youtube.com/watch?v=Z_7dBFoscwA) | 11 |
| 2025-03-20 | [I Designed Your Goofiest UI Ideas](https://www.youtube.com/watch?v=0N87f5wfxr0) | 13, 15 |
| 2025-04-01 | [Severance Terrifies Me… in a Good Way](https://www.youtube.com/watch?v=FwhLf2gB3Cg) | - |
| 2025-05-26 | [I CRAFTED My Own UI for the MINES](https://www.youtube.com/watch?v=_Dm9_lUV3uA) | 15 |
| 2025-06-12 | [I Tried Apple as a Windows Person for a Year](https://www.youtube.com/watch?v=qO-Ctcvrd4s) | - |
| 2025-08-06 | [I Tested EVERY Modern Browser UI to find the BEST](https://www.youtube.com/watch?v=YrxhVA5NVQ4) | 11 |
| 2025-09-29 | [I Tried Designing My FIRST Linux UI](https://www.youtube.com/watch?v=prG9xFkvlNg) | 9, 12 |
| 2025-11-30 | [I Redesigned Apps to Look Like Their NAMES](https://www.youtube.com/watch?v=d26zVaVJZgM) | 15 |
| 2026-04-04 | [I Redesigned the ENTIRE Apple Music UI](https://www.youtube.com/watch?v=yT_aFozeDc8) | files |
| 2026-04-27 | [I Tested Your Favorite “Alternative” Design Tools](https://www.youtube.com/watch?v=j9j_d7AGSDc) | 11 |
| 2026-05-29 | [I Tested Food Delivery UI from Around the World](https://www.youtube.com/watch?v=USwP7w9BKC0) | 11 |
| 2026-07-26 | [I Tried Designing an "Easy" Linux Theme](https://www.youtube.com/watch?v=57j7W7coQMg) | 9 |
| 2026-09-21 | [I Tried CLI... as a GUI Person](https://www.youtube.com/watch?v=pQFoPOTL5cU) | - |
| 2026-10-12 | [I Redesigned VLC After 25 Years](https://www.youtube.com/watch?v=ERFeOgqk324) | files; 2, 3, 6-8 and 12 through the build's wiki |
