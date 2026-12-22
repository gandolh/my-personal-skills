/** An age counts in seconds this long, and in minutes after it. */
const FRESH_MS = 65_000;

let lastAt = 0;

/** Something the pane shows an age for just happened. */
export function noteActivity(at: number): void {
  lastAt = Math.max(lastAt, at);
}

export function isActivityFresh(now: number): boolean {
  return now - lastAt < FRESH_MS;
}
