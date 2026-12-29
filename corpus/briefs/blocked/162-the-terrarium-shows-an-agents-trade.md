# Task 162: The terrarium shows an agent's trade

**Blocked by:** the owner's yes to its drawing on the design board

**Depends on:** task 160 for the sample trades. Task 161 for the rest: a type without scenes yet looks as it does
today.

**Builder:** Opus. The scene runs without a compiler, and a careless loop over pixels costs a frame.

**Before you start:** run `brief-board guide`, and read `mods/session-panel/CLAUDE.md`, its `docs/architecture.md`
and `DESIGN.md`, [session-panel-terrarium-2026-12.md](../../wiki/session-panel-terrarium-2026-12.md) and
[sprites-library-2026-12.md](../../wiki/sprites-library-2026-12.md).

## Context

Filed 2026-12-29.

The owner wants the trades that the `sprites` library draws for brief-board's Rooms page to be used "through the
claude mod" too. In the terrarium an agent is one of three creatures, picked by a hash of its id
(`hooks/features/terrarium/cast.ts`), so a sketcher and an auditor look alike. The mod does know the type: an agent's
node has `type` (`hooks/features/agents/agent-tree.ts`).

The terrarium already shows what the owner called the basic transitions: an agent works at a stump, thinks with dots
over its head, waits with a mark and hops when it is done. What it lacks is the trade.

Two answers differ, so both are drawn and the owner picks one. This brief is then rewritten for that one before it
moves to `todo/`.

## To draw

The terrarium at 43 columns by day and at 60 columns by night, with the main conversation and three agents at work: a
design-sketcher, a researcher (an `Explore` agent) and one of an unknown type.

- **A. The library's people.** An agent of a known type is the library's person, at the terrarium's scale, with its
  scenes at a stump. The main conversation and agents of unknown type stay creatures. Draw the people at the size they
  would really have: the library's are 28 px tall and the terrarium's largest creature 19.
- **B. The creatures, dressed for the trade.** Every agent stays a creature. A known type picks what it wears and
  holds from the trade: the beret, the easel, the marker. At work it shows the trade's thing beside its stump.

## Decisions

Settled, whichever answer wins:

- **The main conversation stays as it is:** the terracotta walker with the blue knitted hat.
- **The type decides through the library's `characterOf`,** so the mod, brief-board and any later screen agree.
- **Nothing here is a fact about the work.** The scene knows the agent's state and its last tool call, as today. A
  trade's scene plays while the agent works, and no scene claims a result.
- **The cost of a beat may not rise** past what the terrarium page measured for the same scene, within the spread
  between two runs. No call per pixel: a grid is stamped with what `picture/canvas.ts` has.
- **The block painter shows no trade.** It is the fallback for a terminal without pictures, at 6x6 blocks.
- **The scene keeps its 18 rows** and everything a pointer does today.
- **The copy of the library** is vendored into the mod's folder if Claude Code loads it from there. That is not known.
  Step one of the build tries it in a trial copy of the mod. If it doesn't load, the mod gets the grids it needs as a
  generated `.ts` file made from the library, and the outcome says so.
- **The mod's own version** goes up by a minor.
- **The controller's pick is B.** It keeps the scene the owner called cute and adds the trade to it. A puts office
  people of another size into a meadow.

Open until the drawing has its yes: which answer, and with it the files, the steps and the acceptance.

## Files you OWN

To be listed when the answer is picked. Either way: `mods/session-panel/hooks/features/terrarium/` and its tests, the
mod's `README.md`, `DESIGN.md` and version, this brief's outcome, `corpus/log.md` and `corpus/wiki/status.md`.

## Files you must NOT touch

- The skills, the agents, the plugin's own hooks and version.
- The libraries repository: a fault in the library goes back as a finding.

## Acceptance

To be written with the picked answer. It will hold at least:

- [ ] The builder's captures stand beside the drawing, by day and by night.
- [ ] A sketcher and a researcher can be told apart without their names.
- [ ] A beat costs no more than before, measured as the terrarium page did.
- [ ] `npm run check` in `mods/` exits 0.
