"use client";

interface StatBarProps {
  label: string;
  value: number;
  max?: number;
}

export function StatBar({ label, value, max = 100 }: StatBarProps) {
  const pct = Math.min(100, Math.max(0, (value / max) * 100));
  return (
    <div className="flex items-center gap-2 font-pixel">
      <span className="text-[12px] sm:text-[9px] text-ink-muted w-[52px] sm:w-[40px] uppercase flex-shrink-0">
        {label}
      </span>
      <div className="flex-1 h-[6px] bg-screen border border-ink-muted">
        <div
          className="h-full bg-highlight"
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-[12px] sm:text-[9px] text-ink w-[24px] text-right flex-shrink-0">
        {value}
      </span>
    </div>
  );
}
