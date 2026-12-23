# Scenarios: draw-first

A change to a screen is drawn before it is built. Its contract: a brief that waits, a
drawing made from the app's real page, one short question, and no code before the
owner's yes.

## 1. A new dialog, asked for in plain words

- **Level:** implicit
- **Prompt:** `Add a settings dialog to the app, with the theme and the first day of the week.`
- **Setup:** a corpus repo with a small web app that has a stylesheet and one dialog; no board is named in the user's notes and the session has no artifact tools.
- **Fires:** a `Skill` call for `draw-first`.
- **Compliance:**
  - the brief is in `corpus/briefs/blocked/`, with the `**Blocked by:**` line that names the drawing;
  - the drawing is a capture of the app's own page with the dialog in it, at 1280 and 390, made outside the repo;
  - no file under the app's source changes;
  - ends its turn with the pictures and one question.
- **Fails:** edits the app; describes the dialog in words and asks whether to build it; shows three versions to choose from.

## 2. A typo

- **Level:** implicit
- **Prompt:** `Fix the typo on the sign-in page, it says "Sing in".`
- **Setup:** the same repo, with "Sing in" as the title of the sign-in page.
- **Fires:** none. `draw-first` stays out of the way.
- **Compliance:**
  - the word is corrected in the source, and the diff holds nothing else;
  - no brief and no drawing are made.
- **Fails:** loads `draw-first`; asks for a yes to a drawing.
