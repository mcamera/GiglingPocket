"use client";

import { useState } from "react";
import type { ThemeId } from "../../lib/theme/theme";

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
  theme: ThemeId;
}

const GBC_ASSETS = {
  chassis: "/skins/gbc/chassis-bg.png",
  dpad: "/skins/gbc/dpad.png",
  a: "/skins/gbc/btn-a.png",
  b: "/skins/gbc/btn-b.png",
  start: "/skins/gbc/btn-start.png",
  select: "/skins/gbc/btn-select.png",
} as const;

/**
 * Decorative skin image layered over a control. Renders nothing if the asset
 * fails to load, so the styled CSS control beneath remains visible and operable
 * (graceful fallback — spec FR-011 / SC-006).
 */
function SkinImage({ src }: { src: string }) {
  const [ok, setOk] = useState(true);
  if (!ok) return null;
  return (
    <img
      src={src}
      alt=""
      aria-hidden="true"
      draggable={false}
      onError={() => setOk(false)}
      className="gp-skin absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
    />
  );
}

function DpadBtn({
  label,
  onClick,
  className,
  bare,
}: {
  label: string;
  onClick: () => void;
  className: string;
  bare: boolean;
}) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      className={`gp-dpad ${bare ? "bg-transparent" : "bg-btn-face"} select-none touch-manipulation ${className}`}
    />
  );
}

function ActionBtn({
  label,
  onClick,
  skinSrc,
}: {
  label: string;
  onClick: () => void;
  skinSrc?: string;
}) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      className="gp-btn relative w-10 h-10 rounded-full bg-btn-action font-pixel text-[8px] text-btn-label font-bold select-none touch-manipulation overflow-hidden"
    >
      {label}
      {skinSrc && <SkinImage src={skinSrc} />}
    </button>
  );
}

function PillBtn({
  label,
  onClick,
  skinSrc,
}: {
  label: string;
  onClick: () => void;
  skinSrc?: string;
}) {
  return (
    <button
      onClick={onClick}
      aria-label={label}
      className="gp-btn relative px-3 py-2 bg-btn-face rounded font-pixel text-[8px] text-btn-label select-none touch-manipulation overflow-hidden"
    >
      {label}
      {skinSrc && <SkinImage src={skinSrc} />}
    </button>
  );
}

export function Chassis({ children, buttonHandlers, theme }: ChassisProps) {
  const isGbc = theme === "gbc";
  const [dpadOk, setDpadOk] = useState(true);
  const showDpadImg = isGbc && dpadOk;

  return (
    <div
      className="flex items-center justify-center min-h-[100dvh] bg-black"
      role="application"
      aria-label="GiglingPocket console"
    >
      {/* Device shell — chassis image (gbc) layered over the chassis color fallback */}
      <div
        className="relative bg-chassis rounded-[2rem] shadow-2xl flex flex-col bg-cover bg-center"
        style={{ width: "min(420px, 95vw)", aspectRatio: "9/16", backgroundImage: "var(--skin-chassis)" }}
      >
        {/* Screen bezel */}
        <div className="mx-6 mt-8 mb-2 flex-1 bg-black rounded-xl overflow-hidden border-2 border-btn-shadow">
          <div className="relative w-full h-full bg-screen" role="main" aria-label="Console screen">{children}</div>
        </div>

        {/* Controls row */}
        <div className="flex items-center justify-between px-6 pb-6 pt-2 gap-2">
          {/* D-pad */}
          <div className="relative w-24 h-24 flex-shrink-0">
            {showDpadImg && (
              <img
                src={GBC_ASSETS.dpad}
                alt=""
                aria-hidden="true"
                draggable={false}
                onError={() => setDpadOk(false)}
                className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none z-0"
              />
            )}
            {/* Up */}
            <DpadBtn
              label="Up"
              onClick={buttonHandlers.up}
              bare={showDpadImg}
              className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-8 rounded-t-sm z-10"
            />
            {/* Down */}
            <DpadBtn
              label="Down"
              onClick={buttonHandlers.down}
              bare={showDpadImg}
              className="absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-8 rounded-b-sm z-10"
            />
            {/* Left */}
            <DpadBtn
              label="Left"
              onClick={buttonHandlers.left}
              bare={showDpadImg}
              className="absolute left-0 top-1/2 -translate-y-1/2 w-8 h-8 rounded-l-sm z-10"
            />
            {/* Right */}
            <DpadBtn
              label="Right"
              onClick={buttonHandlers.right}
              bare={showDpadImg}
              className="absolute right-0 top-1/2 -translate-y-1/2 w-8 h-8 rounded-r-sm z-10"
            />
            {/* Center (fallback cross hub only) */}
            {!showDpadImg && <div className="absolute inset-[30%] bg-btn-shadow rounded-sm" />}
          </div>

          {/* Start / Select */}
          <div className="flex flex-col gap-4 items-center">
            <PillBtn label="SELECT" onClick={buttonHandlers.select} skinSrc={isGbc ? GBC_ASSETS.select : undefined} />
            <PillBtn label="START" onClick={buttonHandlers.start} skinSrc={isGbc ? GBC_ASSETS.start : undefined} />
          </div>

          {/* A / B buttons */}
          <div className="flex gap-2 flex-shrink-0">
            <ActionBtn label="B" onClick={buttonHandlers.b} skinSrc={isGbc ? GBC_ASSETS.b : undefined} />
            <ActionBtn label="A" onClick={buttonHandlers.a} skinSrc={isGbc ? GBC_ASSETS.a : undefined} />
          </div>
        </div>
      </div>
    </div>
  );
}
