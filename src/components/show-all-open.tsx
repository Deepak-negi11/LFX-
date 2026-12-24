"use client";

import { ArrowRight } from "@phosphor-icons/react";

/**
 * Turns on a filter in the explorer, which listens for the event:
 * "lfx:show-accepting" (accepting now) or "lfx:show-soon" (opening soon).
 */
export function ShowAllOpen({
  count,
  event = "lfx:show-accepting",
  label = "accepting",
}: {
  count: number;
  event?: "lfx:show-accepting" | "lfx:show-soon";
  label?: string;
}) {
  return (
    <button
      type="button"
      onClick={() => window.dispatchEvent(new Event(event))}
      className="inline-flex items-center gap-1.5 text-sm font-semibold text-accent underline-offset-4 hover:underline"
    >
      {count === 1 ? `Show the 1 org ${label}` : `See all ${count} orgs ${label}`}
      <ArrowRight size={14} weight="bold" aria-hidden="true" />
    </button>
  );
}
