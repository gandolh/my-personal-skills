# README images

How each image was made, so the next refresh is a re-run. Take an image again when the screen it shows changes.

| File | Shows | How it was made | Data | Taken |
|---|---|---|---|---|
| session-panel.webp | The session panel's Agents, Network and Questions tabs, side by side | See below | `mods/session-panel/screens/fixture.tsx`, an invented session | 2026-12-25 |

1. In `mods/session-panel`, run `node screens/shoot.mjs`. It draws every tab as the VS Code extension paints it and
   writes a page per tab and theme to `screens/out/`, which is not committed. As root, Chrome needs `--no-sandbox`: point
   `CHROME` at a small script that adds it.
2. Open `agents.light.html`, `network-activity.light.html` and `questions.light.html` in Playwright's Chromium at
   `deviceScaleFactor: 2`, and screenshot the third `.pane`, the one 420 px wide.
3. Join the three with ffmpeg: `pad` each to the height of the tallest on white, 40 px apart, then `hstack` and
   `-c:v libwebp -quality 88`.
4. Delete `screens/out/`.
