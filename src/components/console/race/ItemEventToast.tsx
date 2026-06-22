"use client";

import type { ItemEvent } from "../../../lib/racing/types";

interface ItemEventToastProps {
  events: ItemEvent[];
}

export function ItemEventToast({ events }: ItemEventToastProps) {
  if (events.length === 0) return null;

  return (
    <div className="absolute top-2 left-0 right-0 flex flex-col items-center gap-1 pointer-events-none z-10 px-2">
      {events.map((evt) => (
        <div
          key={evt.id}
          className={`px-2 py-1 border font-pixel text-[12px] sm:text-[7px] max-w-full truncate ${
            evt.kind === "sabotage"
              ? "border-highlight bg-screen text-highlight"
              : "border-ink-muted bg-screen text-ink"
          }`}
        >
          {evt.kind === "sabotage" ? "⚡ " : "✦ "}
          {evt.itemName}
          {evt.targetGiglingId && (
            <span className="text-ink-muted"> →{evt.targetGiglingId.slice(-4)}</span>
          )}
        </div>
      ))}
    </div>
  );
}
