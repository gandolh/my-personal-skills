import { cn } from "./lib/cn";

export const popup = "outline-none data-highlighted:bg-hover";

export const quiet = "focus-visible:outline-none";

export const pseudo = "relative outline-none focus-visible:after:absolute focus-visible:after:outline-2";

export const shadow = "outline-none focus-visible:ring-2 focus-visible:ring-focus";

export const solid = "outline-none focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-focus";

export const dashed = cn("outline-hidden", "focus:outline-[3px] focus:outline-dashed");

export const noReset = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus";

export const colourOnly = "outline-none focus-visible:outline-offset-2 focus-visible:outline-focus";

export const children = "*:outline-none focus-visible:outline-2 focus-visible:outline-solid";

const reset = "outline-none";
const ring = "focus-visible:outline-2";
export const apart = [reset, ring];

// outline-none focus-visible:outline-2, in a comment
/* "outline-none focus-visible:outline-2" */
export const pattern = /outline-none focus-visible:outline-2/;

export function Panel() {
  return <div className={cn("p-4", "outline-none")}>{cn("focus-visible:outline-2")}</div>;
}
