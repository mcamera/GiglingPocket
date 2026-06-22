"use client";

interface FocusCursorProps {
  children: React.ReactNode;
  active: boolean;
}

export function FocusCursor({ children, active }: FocusCursorProps) {
  return (
    <div className="flex items-center gap-2 pl-2">
      <span
        className={`text-[16px] w-5 flex-shrink-0 leading-none ${active ? "gp-cursor-active" : ""}`}
        style={{ color: active ? "var(--color-highlight)" : "transparent" }}
        aria-hidden="true"
      >
        ▶
      </span>
      <div className={`flex-1 min-w-0 ${active ? "text-ink" : "text-ink-muted"}`}>{children}</div>
    </div>
  );
}
