import { Fragment, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Short facts about one thing, like a game's developer and year, set apart by a gap. A fact that doesn't fit moves down whole. */
export function Facts({ facts }: { facts: ReactNode[] }) {
  return facts.filter(Boolean).map((fact, index, shown) => (
    <Fragment key={index}>
      <span className={cn("inline-block max-w-full", index < shown.length - 1 && "mr-2")}>{fact}</span>{" "}
    </Fragment>
  ));
}
