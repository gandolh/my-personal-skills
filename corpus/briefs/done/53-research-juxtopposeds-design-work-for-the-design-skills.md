# Task 53: research juxtopposed's design work for the design skills

**Depends on:** none.

**Builder:** opus. Web research, a judgement of what transfers, and follow-up briefs written to the bar.

**Before you start:** run `brief-board guide`.

## Context

On 2026-12-02 the owner wrote: "Can you read the figma of https://www.figma.com/@juxtopposed and inspire some design
patterns from her? I think she does some really cool stuffs." and later in the same message: "While researching
https://www.figma.com/@juxtopposed, you might update or refresh our personal skills for better human taste."

juxtopposed is a UI designer who publishes Figma community files, design videos and web tools (Realtime Colors is
hers). The same message asks two app briefs to borrow from her work: Satchel ("looks good but kind of plain. Maybe you
can inspire from some work of juxtopposed or existing chat apps") and Postern ("Same for postern"). Those briefs read
the page this task writes.

The library's design skills are `skills/hallmark`, `skills/impeccable`, `skills/design-taste-frontend`,
`skills/high-end-visual-design`, `skills/minimalist-ui`, `skills/industrial-brutalist-ui`, `skills/design-md-library`
and `skills/design-pipeline`. The owner's standing taste: visible structure (islands, cards, surfaces) over flat
minimalism, familiar navigation over metaphor, restrained palettes.

## Decisions

All settled. None of them is open.

- **Research only in this task.** No skill file changes here. Each skill change it recommends becomes its own brief
  in `briefs/todo/` with a board ticket and no open question, so the owner sees each change before it ships.
- **Patterns, not copies.** The page records what a pattern does and why it works (a motion rule, a type pairing, a
  way of layering surfaces, a micro-interaction), never a file to reproduce. No screenshots of her files are
  committed; describe them and link to the public page.
- **Sources are public.** Her Figma community profile and the file pages it lists (titles, descriptions, preview
  images), her website and tools, her YouTube videos' titles, descriptions and chapters, and articles or interviews
  about her work. The Figma page renders with JavaScript: if a plain fetch returns nothing useful, read it through
  the agent-browser tools. The Figma connector was authorized on 2026-12-02. It reads only files the account can
  open, so a community file's internals need the owner to duplicate that file into their personal drafts first (owner
  step below); carry on with the public pages meanwhile.
- **Figma access stays inside her public work.** Through the connector, open only juxtopposed's community files
  or the copies the owner duplicated into their personal drafts for this task. Never search, list or open any other
  team's or organization's files, projects or libraries, even read only, and never call `search_design_system` or
  `get_libraries`.
- **Each pattern is judged against the estate.** For every pattern: where it fits (name the apps, Satchel and
  Postern first), where it doesn't, and whether a skill already says it (quote the skill line). A pattern that
  contradicts the owner's standing taste is recorded as "doesn't fit" with the reason.

## Files you OWN

- `corpus/wiki/juxtopposed-2026-12.md` (new; under the corpus page-size limit, split if it grows past it)
- New briefs in `corpus/briefs/todo/` for the recommended skill changes, and their board tickets
- `corpus/wiki/status.md`, `corpus/log.md`, `corpus/index.md` (catalog line)

## Files you must NOT touch

- Any skill file, any app repo.

## Steps

1. Read the profile and list her public files and tools with one line each: what it is, what it shows.
2. Pick the 8 to 15 patterns that recur or stand out across her work (colour, type, layout and surfaces, motion and
   transitions, micro-interactions, playful details, how she presents a product). Two or three sources per pattern.
3. For each pattern: what it does, why it works, where it fits in the estate, where it doesn't, and what the design
   skills already say about it.
4. A short section for Satchel and Postern: the interaction, transition and animation patterns that suit a chat app
   and a webmail client without changing their main layout, each with its reference.
5. Write the follow-up briefs: one per skill that should change, each naming the section and the rule text to add or
   rewrite. Put them on the board.

## Acceptance

- [ ] `corpus/wiki/juxtopposed-2026-12.md` exists, lists her files and tools, and holds 8 to 15 judged patterns with
      sources, plus the Satchel and Postern section.
- [ ] Every recommended skill change is a brief in `briefs/todo/` with a ticket; none has an open question.
- [ ] `bash corpus/lint.sh` exits 0.

## Owner steps

- Only if the builder names community files whose internals it needs: duplicate those files into your personal
  drafts and give the builder their links.
- Read the page and pick which follow-up briefs to run.

## Owner decisions

- Asked 2026-12-02 (owner): research juxtopposed's Figma work for design patterns, and refresh the personal skills
  from it. Splitting the research from the skill edits, and the public-sources rule, are the controller's calls.

## Outcome (2026-12-02, research only, no version change)

- The page: [juxtopposed-2026-12.md](../../wiki/juxtopposed-2026-12.md), with her 14 Figma community files and her
  tools, 15 judged patterns (each with where it fits, where it doesn't and the skill line that already says it, or the
  gap), and the Satchel and Postern section keyed to those briefs' numbered moments. It confirms the four motion
  briefs' values, swaps no borrowed app and adds no moment. Evidence, licences and the 42 videos are on
  [juxtopposed-2026-12-sources.md](../../wiki/juxtopposed-2026-12-sources.md).
- Three skill changes, each a brief with a ticket and no open question:
  [55](../done/55-base-ui-motion-tokens-and-the-open-trigger-look.md) base-ui motion tokens and the open trigger
  look, [56](../todo/56-the-design-director-lists-todays-faults.md) the design director lists today's faults,
  [57](../todo/57-design-md-library-checks-a-palette-on-a-real-screen.md) design-md-library checks a palette on a
  real screen. The other twelve patterns are already in the skills (Hallmark's Floor and dark-mode ladder, its
  texture budget, impeccable's colour strategy, the director's rule on visible structure) or don't fit.
- Not read: her Figma profile, the community file pages and CodePen answer with a human-verification page, so the
  file list comes from her video descriptions and may miss files. Video transcripts were outside the brief's sources.
  The Figma connector was not called: a community page carries a 19-digit id, not a file key. The four files worth
  duplicating are listed on the sources page.
- Read outside this repo, read only: the Satchel and Postern motion briefs (to key the section to their moments) and
  the estate's app stylesheets (the motion-token drift behind brief 55).
- Pattern 6 (a trigger shows when its panel is open) rests on one source, a third-party build of her VLC file; the
  brief asked for two or three. base-ui's own toolbar reference is the second leg, and brief 55 names it.
- Commits: 3d56202 (the pages), 66b2c36 (briefs 55-57), 40d27da (fixes), and this closeout. Checks:
  `bash corpus/lint.sh` exits 0. Owner steps: none required; optionally duplicate the four files, and pick which of
  55-57 to run.
