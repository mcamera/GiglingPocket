"use client";

interface FocusCursorProps {
  children: React.ReactNode;
  active: boolean;
}

export function FocusCursor({ children, active }: FocusCursorProps) {
  return (
    <div
      className={[
        "relative transition-all duration-100",
        active
          ? "text-ink before:absolute before:-left-3 before:content-['▶'] before:text-highlight"
          : "text-ink-muted",
      ].join(" ")}
      aria-current={active ? "true" : undefined}
    >
      {children}
    </div>
  );
}
