# What review covers

A reviewer works through these, skipping what the checker already reports:

- **Rule 4.** Class names on the parts, never a stylesheet selector such as
  `.dialog__title` or `[data-highlighted] .label`; no `querySelector` into
  a Base UI part.
- **Rule 5.** Inline `style` holds only computed geometry or data.
- **Rule 6.** No literal radius, shadow or z value (`rounded-[6px]`,
  `z-[999]`) where a token exists; token names say a role.
- **Rules 7 and 8.** Transitions under `motion-safe:`; every popup portalled
  and on the z scale. Rule 7 is where the checker is blind and the repos
  were too: imbatranimOS had 63 `transition` and `animate-` uses and none
  under `motion-safe:`, imbatranim-apps 20 and none. Grep for them
  (`transition|animate-|data-starting-style`) and count the ones that aren't
  under `motion-safe:`. Also grep for `transition-all`, literal `duration-`
  classes and a missing `--duration-*` token.
- **Rules 9 and 10 through aliases.** A repo's own `DialogTrigger` or
  `Select` re-export hides its call sites from the checker. Look at each
  caller.
- **Rule 12.** Each dialog: controlled, guarded, focus lands on the field,
  a title, a labelled X, and a form dialog that ignores outside presses.
- **Rules 13 to 17.** A hand-built widget, a missing theme switch, a phone
  menu that isn't a Drawer, an arrow key that saves, a test selected by
  class.
