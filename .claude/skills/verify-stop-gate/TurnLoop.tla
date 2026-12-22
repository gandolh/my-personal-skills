------------------------------ MODULE TurnLoop ------------------------------
(***************************************************************************)
(* One turn, seen by the Stop hook: it sends Claude back while a package's *)
(* check:fast fails, and gives up when that no longer helps.               *)
(***************************************************************************)
EXTENDS Naturals

CONSTANTS
  Packages,    \* packages with a check:fast that this session saved files in
  MaxBlocks,   \* MAX_BLOCKS in hooks/stop-check.mjs
  Counts,      \* how long a package's count of blocks lives:
               \*   "one turn"       the first stop of a turn deletes every count, nothing else
               \*                    does (clearStopStates, the code today)
               \*   "forever"        nothing deletes it
               \*   "until settled"  a pass or a give-up deletes it (before 0.98.1)
  TellsLater   \* TRUE: endTurn tells what the turn gave up on, in whichever stop (the code today)
               \* FALSE: a give-up is lost when another package blocks (before 0.98.1)

Outputs == {"error 1", "error 2"}
NoState == [output |-> "none", blocks |-> 0]

VARIABLES
  turn,      \* "working" (Claude edits) or "ended"
  active,    \* stop_hook_active: Claude is working because the hook sent it back
  failure,   \* [Packages -> "none" or what its check:fast prints]
  noted,     \* packages with a save note
  state,     \* [Packages -> stop-<hash>.json, or NoState]
  blocked,   \* [Packages -> how often the hook blocked on it this turn]
  gaveUp,    \* packages the hook gave up on this turn, and that have not passed since
  told       \* packages the user was told about

vars == <<turn, active, failure, noted, state, blocked, gaveUp, told>>

Init ==
  /\ turn = "working"
  /\ active = FALSE
  /\ failure = [p \in Packages |-> "none"]
  /\ noted = {}
  /\ state = [p \in Packages |-> NoState]
  /\ blocked = [p \in Packages |-> 0]
  /\ gaveUp = {}
  /\ told = {}

(* Claude saves a file: the check may now pass, or fail with some output. *)
Edit(p, result) ==
  /\ turn = "working"
  /\ failure' = [failure EXCEPT ![p] = result]
  /\ noted' = noted \cup {p}
  /\ failure' # failure \/ noted' # noted
  /\ UNCHANGED <<turn, active, state, blocked, gaveUp, told>>

(* hooks/stop-check.mjs, check(): what one package's run comes to. *)
Before(p) == IF active THEN state[p] ELSE NoState
Passes(p) == failure[p] = "none"
GivesUp(p) ==
  /\ ~Passes(p)
  /\ Before(p) # NoState
  /\ Before(p).output = failure[p] \/ Before(p).blocks >= MaxBlocks
Blocks(p) == ~Passes(p) /\ ~GivesUp(p)

(* The Stop hook, start to exit. Packages run one after the other, and nothing *)
(* else touches this state meanwhile: SavedNotes covers the saves that do.     *)
Stop ==
  /\ turn = "working"
  /\ LET sent == \E p \in noted : Blocks(p)
         up == {p \in noted : GivesUp(p)}
         given == (gaveUp \ {p \in noted : Passes(p)}) \cup up
     IN /\ state' = [p \in Packages |->
                       IF p \notin noted THEN (IF Counts = "one turn" THEN Before(p) ELSE state[p])
                       ELSE IF Blocks(p) THEN [output |-> failure[p], blocks |-> Before(p).blocks + 1]
                       ELSE IF Counts = "until settled" THEN NoState
                       ELSE [output |-> failure[p], blocks |-> Before(p).blocks]]
        /\ blocked' = [p \in Packages |-> IF p \in noted /\ Blocks(p) THEN blocked[p] + 1 ELSE blocked[p]]
        /\ noted' = {p \in noted : Blocks(p)}
        /\ gaveUp' = given
        /\ IF sent
           THEN turn' = "working" /\ active' = TRUE /\ told' = told
           ELSE turn' = "ended" /\ active' = FALSE /\ told' = IF TellsLater THEN given ELSE up
  /\ UNCHANGED failure

(* The user's next message. stop_hook_active is false again. *)
NextTurn ==
  /\ turn = "ended"
  /\ turn' = "working"
  /\ blocked' = [p \in Packages |-> 0]
  /\ gaveUp' = {}
  /\ told' = {}
  /\ UNCHANGED <<active, failure, noted, state>>

(* The user stops Claude: no Stop hook runs, and the next message starts a turn. *)
Interrupt ==
  /\ turn = "working"
  /\ active' = FALSE
  /\ blocked' = [p \in Packages |-> 0]
  /\ gaveUp' = {}
  /\ told' = {}
  /\ UNCHANGED <<turn, failure, noted, state>>
  /\ vars' # vars

Next ==
  \/ \E p \in Packages, result \in Outputs \cup {"none"} : Edit(p, result)
  \/ Stop
  \/ NextTurn
  \/ Interrupt

Spec == Init /\ [][Next]_vars

(* TLC stops exploring one block past the limit. *)
Bounded == \A p \in Packages : blocked[p] <= MaxBlocks

(* skills/house-style/SKILL.md, "The hooks": "at most four times a turn". *)
BlocksAreLimited == \A p \in Packages : blocked[p] <= MaxBlocks

(* Every package gets at least one chance to be fixed in a turn. *)
GivesUpOnlyAfterBlocking == \A p \in gaveUp : blocked[p] >= 1

(* "then the turn ends with a note to the user" *)
GivingUpIsTold == turn = "ended" => gaveUp \subseteq told
=============================================================================
