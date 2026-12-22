----------------------------- MODULE SavedNotes -----------------------------
(***************************************************************************)
(* The notes that tell the Stop hook which files still need check:fast.    *)
(* One session, one package. A background agent shares the session id, so  *)
(* it saves files while the main agent's Stop hook is running the check.   *)
(***************************************************************************)
EXTENDS Naturals

CONSTANTS
  Files,     \* code files of the package
  MaxSaves,  \* how often each file is saved
  Clears     \* which notes a green check removes:
             \*   "started saves"  the notes there were when the check started, and each
             \*                    save has a note of its own (the code today)
             \*   "started files"  the same, but a file has one note for all its saves
             \*   "all"            every note there is when it clears (before 0.98.1)

VARIABLES
  saves,    \* [Files -> Nat]  how many times each file was saved: its content on disk
  pending,  \* saves whose PostToolUse hook has not written the note yet
  notes,    \* saves with a note on disk, as <<file, save>>
  hook,     \* "idle", "checking" or "clearing"
  atStart,  \* the notes there were when the check started
  read,     \* [Files -> save the running check read; Unread until it does]
  passed,   \* [Files -> newest save a green check has read]
  toRemove  \* the notes the hook has listed and not removed yet

vars == <<saves, pending, notes, hook, atStart, read, passed, toRemove>>

Unread == MaxSaves + 1
FileOf(note) == note[1]

Init ==
  /\ saves = [f \in Files |-> 0]
  /\ pending = {}
  /\ notes = {}
  /\ hook = "idle"
  /\ atStart = {}
  /\ read = [f \in Files |-> Unread]
  /\ passed = [f \in Files |-> 0]
  /\ toRemove = {}

(* The Edit or Write tool writes the file. *)
Save(f) ==
  /\ saves[f] < MaxSaves
  /\ saves' = [saves EXCEPT ![f] = @ + 1]
  /\ pending' = pending \cup {<<f, saves[f] + 1>>}
  /\ UNCHANGED <<notes, hook, atStart, read, passed, toRemove>>

(* hooks/session-state.mjs, noteSavedFile: one writeFileSync. *)
WriteNote(n) ==
  /\ n \in pending
  /\ pending' = pending \ {n}
  /\ notes' = notes \cup {n}
  /\ UNCHANGED <<saves, hook, atStart, read, passed, toRemove>>

(* hooks/stop-check.mjs: packagesOfSavedFiles finds a note; check() lists them, then run(dir) starts. *)
StartCheck ==
  /\ hook = "idle"
  /\ notes # {}
  /\ hook' = "checking"
  /\ atStart' = notes
  /\ read' = [f \in Files |-> Unread]
  /\ UNCHANGED <<saves, pending, notes, passed, toRemove>>

(* npm run check:fast: tsc and ESLint open the files one after the other. *)
CheckReads(f) ==
  /\ hook = "checking"
  /\ read[f] = Unread
  /\ read' = [read EXCEPT ![f] = saves[f]]
  /\ UNCHANGED <<saves, pending, notes, hook, atStart, passed, toRemove>>

(* Exit code not 0: the notes stay, and the next stop checks again. *)
CheckFails ==
  /\ hook = "checking"
  /\ \A f \in Files : read[f] # Unread
  /\ hook' = "idle"
  /\ UNCHANGED <<saves, pending, notes, atStart, read, passed, toRemove>>

(* Exit code 0: clearNotes gets the notes that check() listed with notesOf. *)
CheckPasses ==
  /\ hook = "checking"
  /\ \A f \in Files : read[f] # Unread
  /\ hook' = "clearing"
  /\ passed' = read
  /\ toRemove' = CASE Clears = "all" -> {FileOf(n) : n \in notes}
                   [] Clears = "started files" -> {FileOf(n) : n \in atStart}
                   [] Clears = "started saves" -> atStart
  /\ UNCHANGED <<saves, pending, notes, atStart, read>>

(* clearNotes: rmSync, one note at a time. A note named after its file alone  *)
(* takes a newer save of that file with it; one with a uuid is one save's.   *)
RemoveNote(r) ==
  /\ hook = "clearing"
  /\ r \in toRemove
  /\ toRemove' = toRemove \ {r}
  /\ notes' = IF Clears = "started saves" THEN notes \ {r}
              ELSE {n \in notes : FileOf(n) # r}
  /\ UNCHANGED <<saves, pending, hook, atStart, read, passed>>

HookExits ==
  /\ hook = "clearing"
  /\ toRemove = {}
  /\ hook' = "idle"
  /\ UNCHANGED <<saves, pending, notes, atStart, read, passed, toRemove>>

Next ==
  \/ \E f \in Files : Save(f)
  \/ \E n \in pending : WriteNote(n)
  \/ StartCheck
  \/ \E f \in Files : CheckReads(f)
  \/ CheckFails
  \/ CheckPasses
  \/ \E r \in toRemove : RemoveNote(r)
  \/ HookExits

Spec == Init /\ [][Next]_vars

(* A save that no green check has read still has its note, or its hook is about to write it. *)
NoSaveIsForgotten ==
  \A f \in Files :
    saves[f] > passed[f] => \E n \in notes \cup pending : FileOf(n) = f
=============================================================================
