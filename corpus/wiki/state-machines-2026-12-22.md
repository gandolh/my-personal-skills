---
summary: Which state machines of the estate are worth a model, read on 2026-12-22 for brief 79 - the pilot on this repo's own Stop hook (three bugs that its 32 tests missed, replayed on the real hooks and fixed in v0.98.1), the 12 repos that got a brief with their subsystems and what each model should ask, the 9 that got none and why, and what the pilot taught (model the fix too, a drift check because an old model still passes, file contents and not a commit).
updated: 2026-12-22
---

# State machines worth a model, December 2026

Read for [brief 79](../briefs/done/79-verified-state-machines-and-user-flows.md). The rules a model follows are in the
house-style skill's [state-machines.md](../../skills/house-style/references/state-machines.md); the call and its
alternatives are in [decisions-agent-workflow.md](decisions-agent-workflow.md).

## The pilot: this repo's Stop hook

Two TLA+ models of about 120 lines each, eight runs, 5 seconds in all. Three rules broke in the code as it was, and each
path was replayed on the real hooks:

| Rule | What happened |
|---|---|
| No save is forgotten | A file saved while `check:fast` runs lost its note when the run passed, and was never checked |
| Blocks are limited | Two failing packages could take turns for ever; the replay stopped at nine blocks on one package, over the limit of four. Claude Code's own limit of eight in a row doesn't help: it starts again at each tool call |
| Giving up is told | The hook gave up on one package in the same stop that blocked on another, and said nothing of it |

[Brief 80](../briefs/done/80-the-stop-hook-s-three-lost-checks.md) fixed them the same day (v0.98.1). What the pilot
taught:

- **The first fix was wrong, and the model said so.** Keeping the count of blocks stopped the endless loop, and made
  the hook give up in a later turn before it had blocked once.
- **The tests were not careless.** All 32 pass. Each runs one save, one check and one stop in the expected order, and
  all three bugs need another order.
- **A model sees only what its constants hold.** Building the fix turned up a fourth lost check that no run could show: a
  parent folder's passing check removed the notes of a package inside it. The model has one package. Ask what each
  constant leaves out before you call a rule kept.
- **A step on a bug's path needs a name in `/statechart`,** and a chart over about 20 arrows is no longer read.

## The repos with a brief

From reading the code, not from running it: the last column is what the model should ask, not a list of bugs. Each
brief is on its repo's branch `claude/state-machines-brief`, one commit on top of `main`, with what looked suspicious
in the reading. ward-auth's names only rules and files, because what a model says about access goes to the owner first.

| Repo | Brief | Subsystem | What to ask |
|---|---|---|---|
| comercial-website | 57 | orders to payouts | Can a paid order lose its download, or be paid twice? |
| ward-auth | 17 | sessions | Does ending a person's sessions end every one of them? |
| Satchel | 24 | thread catch-up | Is every message shown, whatever fails between two pages? |
| orangery | 10 | day sync | Does a count made offline survive, and never replace a newer one? |
| just-a-bot | 31 | wagers | Are a player's coins taken once and paid back once? |
| atrium | 55 | notes, conversions | Can an old tab replace a newer note? Does Cancel cancel? |
| shelfmark | 38 | scan queue | Does each scan end as one book, or as a choice someone made? |
| ImbatranimOS | 180 | app installs, terminal sessions | Does an install survive an uninstall that is still running? |
| imbatranim-apps | 28 | the app data store | Is a task moved between lists never lost or doubled? |
| newspapper | 37 | save, render, publish | Do the published slides show the text as it was published? |
| the-board | 38 | tickets and runs | Can two sessions both think they hold one ticket? |
| wicket | 33 | the queue | Is one call running at a time, and does every ticket get an answer? |

## The repos without one

| Repo | Why |
|---|---|
| almanac | Read `reminders/` and `links/`: one timer at a time, and each send or sync is claimed in one SQL transaction. No second actor can get between |
| postern | Retired on 2026-12-10. Read all the same: a mail whose answer is lost is shown as not sent, so a second try can send it twice |
| lantern | One small race in `useDeck.ts`: Undo sends its request without waiting for the save it undoes, so an undone rating could stay. One test with two delayed answers covers it |
| game-engine | The simulations run one step at a time from one seed, so there is one order, and it is the one the tests run |
| prism-rust | 30 of its briefs are not built. The downloads read well: each file is checked, then renamed into place. Ask again after sign-in (13) and the servers (26) |
| presentation-sites | Sites with no shared state. The saloon's post scheduler can post twice after a crash, but it only has fake senders; model it before it gets a real one |
| gatehouse, 3D-sandbox | One person in one tab, and nothing that waits on another |
| libs | Small shared packages. What they do at the same time as something else is each app's to model |

One pattern came up in three repos (shelfmark, newspapper, wicket): the answer to a request that creates something gets
lost. The server did the work, the page says it failed, and a second try makes a second one.
Satchel has the cure: the page makes an id before it sends, and the server knows a repeat by it.
