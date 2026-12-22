import { cva } from "class-variance-authority";
import clsx from "clsx";
import { cn } from "./lib/cn";

export function OneString() {
  return <button className="outline-none focus-visible:outline-2 focus-visible:outline-focus">One</button>;
}

export function SplitOverCn() {
  return (
    <button
      className={cn(
        "inline-flex h-11 items-center",
        "outline-none",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus",
      )}
    >
      Two
    </button>
  );
}

export function Hidden() {
  return <a className="outline-hidden focus-visible:outline">Three</a>;
}

export const tab = clsx("outline-none", "focus:outline-[3px]");

export const field = cva("rounded-control outline-none", {
  variants: { size: { sm: "focus-visible:outline-2 focus-visible:outline-focus" } },
});

export function Joined() {
  return <div className={["outline-none", "focus-within:outline-2"].join(" ")}>Six</div>;
}

export function AfterAnApostrophe({ on }: { on: boolean }) {
  return <p>don't<a className={cn("outline-none", on && "focus-visible:outline-2")}>Seven</a></p>;
}
