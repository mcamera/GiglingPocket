"use client";

type ButtonHandlers = {
  up: () => void;
  down: () => void;
  left: () => void;
  right: () => void;
  a: () => void;
  b: () => void;
  start: () => void;
  select: () => void;
};

interface ChassisProps {
  children: React.ReactNode;
  buttonHandlers: ButtonHandlers;
}

function DpadBtn({
  label,
  onClick,
  className,
}: {
  label: string;
  onClick: () => void;
  className: string;
}) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      className={`bg-btn-face active:brightness-75 select-none touch-manipulation ${className}`}
    />
  );
}

function ActionBtn({
  label,
  onClick,
  color,
}: {
  label: string;
  onClick: () => void;
  color: string;
}) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      className={`w-10 h-10 rounded-full ${color} font-pixel text-[8px] text-ink font-bold active:brightness-75 select-none touch-manipulation`}
    >
      {label}
    </button>
  );
}

export function Chassis({ children, buttonHandlers }: ChassisProps) {
  return (
    <div
      className="flex items-center justify-center min-h-[100dvh] bg-black"
      role="application"
      aria-label="GiglingPocket console"
    >
      {/* Device shell */}
      <div
        className="relative bg-chassis rounded-[2rem] shadow-2xl flex flex-col"
        style={{ width: "min(420px, 95vw, calc(92dvh * 9 / 16))", aspectRatio: "9/16" }}
      >
        {/* Screen bezel */}
        <div className="mx-6 mt-8 mb-2 flex-1 bg-black rounded-xl overflow-hidden border-2 border-btn-shadow">
          <div className="relative w-full h-full bg-screen" role="main" aria-label="Console screen">{children}</div>
        </div>

        {/* Controls row */}
        <div className="flex items-center justify-between px-6 pb-6 pt-2 gap-2">
          {/* D-pad */}
          <div className="relative w-24 h-24 flex-shrink-0">
            {/* Up */}
            <DpadBtn
              label="Up"
              onClick={buttonHandlers.up}
              className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-8 rounded-t-sm"
            />
            {/* Down */}
            <DpadBtn
              label="Down"
              onClick={buttonHandlers.down}
              className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-8 rounded-b-sm"
            />
            {/* Left */}
            <DpadBtn
              label="Left"
              onClick={buttonHandlers.left}
              className="absolute left-0 top-1/2 -translate-y-1/2 w-8 h-8 rounded-l-sm"
            />
            {/* Right */}
            <DpadBtn
              label="Right"
              onClick={buttonHandlers.right}
              className="absolute right-0 top-1/2 -translate-y-1/2 w-8 h-8 rounded-r-sm"
            />
            {/* Center */}
            <div className="absolute inset-[30%] bg-btn-shadow rounded-sm" />
          </div>

          {/* Start / Select */}
          <div className="flex flex-col gap-2 items-center">
            <button
              onClick={buttonHandlers.select}
              className="px-2 py-1 bg-btn-face rounded font-pixel text-[6px] text-ink-muted active:brightness-75 select-none touch-manipulation"
              aria-label="Select"
            >
              SELECT
            </button>
            <button
              onClick={buttonHandlers.start}
              className="px-2 py-1 bg-btn-face rounded font-pixel text-[6px] text-ink-muted active:brightness-75 select-none touch-manipulation"
              aria-label="Start"
            >
              START
            </button>
          </div>

          {/* A / B buttons */}
          <div className="flex gap-2 flex-shrink-0">
            <ActionBtn label="B" onClick={buttonHandlers.b} color="bg-btn-action" />
            <ActionBtn label="A" onClick={buttonHandlers.a} color="bg-btn-action" />
          </div>
        </div>
      </div>
    </div>
  );
}
