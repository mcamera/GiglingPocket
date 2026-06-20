"use client";

interface FocusCursorProps {
  children: React.ReactNode;
  active: boolean;
}

export function FocusCursor({ children, active }: FocusCursorProps) {
  return (
    <div className="flex items-center gap-2 pl-3">
      <span
        className="text-[8px] w-3 flex-shrink-0 leading-none"
        style={{ color: active ? "var(--color-highlight)" : "transparent" }}
        aria-hidden="true"
      >
        ▶
      </span>
      <div className={`flex-1 ${active ? "text-ink" : "text-ink-muted"}`}>{children}</div>
    </div>
  );
}
