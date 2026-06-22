"use client";

import { useState } from "react";
import type { CSSProperties } from "react";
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

const CHASSIS_SRC = "/skins/gbc/chassis-bg.png";
const CHASSIS_ASPECT = 941 / 1672; // native pixel ratio of chassis-bg.png
const SKIN = {
  dpad: "/skins/gbc/dpad-cut.png",
  a: "/skins/gbc/btn-a-cut.png",
  b: "/skins/gbc/btn-b-cut.png",
  start: "/skins/gbc/btn-start-cut.png",
  select: "/skins/gbc/btn-select-cut.png",
} as const;

// Positions (% of the chassis art) of the screen window and the sculpted control
// wells, derived by analyzing chassis-bg.png. The button images sit inside these
// wells; d-pad direction hit-zones sit over the d-pad image.
const REGION: Record<string, CSSProperties> = {
  screen: { left: "10.5%", top: "7.5%", width: "79%", height: "57%" },
  dpad: { left: "7.5%", top: "73%", width: "26%", height: "16%" },
  up: { left: "16.1%", top: "73%", width: "9%", height: "6%" },
  down: { left: "16.1%", top: "84.5%", width: "9%", height: "6%" },
  left: { left: "8.5%", top: "78%", width: "8.5%", height: "6%" },
  right: { left: "24.5%", top: "78%", width: "8.5%", height: "6%" },
  b: { left: "55.4%", top: "75.5%", width: "19%", height: "11%" },
  a: { left: "78%", top: "75.5%", width: "19%", height: "11%" },
  select: { left: "33.4%", top: "88.9%", width: "14%", height: "8%" },
  start: { left: "48.1%", top: "89.1%", width: "14%", height: "8%" },
};

/** Invisible interactive zone (used for d-pad directions); press tint on :active. */
function HitZone({ label, onClick, style }: { label: string; onClick: () => void; style: CSSProperties }) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      style={style}
      className="gp-hit absolute select-none touch-manipulation"
    />
  );
}

/** A button image seated in its well; clickable with a pressed effect. */
function SkinButton({ label, onClick, src, style }: { label: string; onClick: () => void; src: string; style: CSSProperties }) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      style={style}
      className="gp-btn absolute select-none touch-manipulation"
    >
      <img src={src} alt="" aria-hidden="true" draggable={false} className="w-full h-full object-contain pointer-events-none select-none" />
    </button>
  );
}

/** Original CSS-rendered chassis (16bit / dmg themes). */
function CssChassis({ children, buttonHandlers }: Omit<ChassisProps, "theme">) {
  return (
    <div
      className="relative bg-chassis rounded-[2rem] shadow-2xl flex flex-col"
      style={{ width: "min(420px, 95vw)", aspectRatio: "9/16" }}
    >
      {/* Screen bezel */}
      <div className="mx-6 mt-8 mb-2 flex-1 bg-black rounded-xl overflow-hidden border-2 border-btn-shadow">
        <div className="relative w-full h-full bg-screen" role="main" aria-label="Console screen">{children}</div>
      </div>

      {/* Controls row */}
      <div className="flex items-center justify-between px-6 pb-6 pt-2 gap-2">
        {/* D-pad */}
        <div className="relative w-24 h-24 flex-shrink-0">
          <button aria-label="Up" onClick={buttonHandlers.up} className="gp-btn bg-btn-face select-none touch-manipulation absolute top-0 left-1/2 -translate-x-1/2 w-8 h-8 rounded-t-sm" />
          <button aria-label="Down" onClick={buttonHandlers.down} className="gp-btn bg-btn-face select-none touch-manipulation absolute bottom-0 left-1/2 -translate-x-1/2 w-8 h-8 rounded-b-sm" />
          <button aria-label="Left" onClick={buttonHandlers.left} className="gp-btn bg-btn-face select-none touch-manipulation absolute left-0 top-1/2 -translate-y-1/2 w-8 h-8 rounded-l-sm" />
          <button aria-label="Right" onClick={buttonHandlers.right} className="gp-btn bg-btn-face select-none touch-manipulation absolute right-0 top-1/2 -translate-y-1/2 w-8 h-8 rounded-r-sm" />
          <div className="absolute inset-[30%] bg-btn-shadow rounded-sm" />
        </div>

        {/* Start / Select */}
        <div className="flex flex-col gap-4 items-center">
          <button onClick={buttonHandlers.select} className="gp-btn bg-btn-face px-3 py-2 rounded font-pixel text-[8px] text-btn-label select-none touch-manipulation" aria-label="Select">SELECT</button>
          <button onClick={buttonHandlers.start} className="gp-btn bg-btn-face px-3 py-2 rounded font-pixel text-[8px] text-btn-label select-none touch-manipulation" aria-label="Start">START</button>
        </div>

        {/* A / B buttons */}
        <div className="flex gap-2 flex-shrink-0">
          <button aria-label="B" onClick={buttonHandlers.b} className="gp-btn w-10 h-10 rounded-full bg-btn-action font-pixel text-[8px] text-btn-label font-bold select-none touch-manipulation">B</button>
          <button aria-label="A" onClick={buttonHandlers.a} className="gp-btn w-10 h-10 rounded-full bg-btn-action font-pixel text-[8px] text-btn-label font-bold select-none touch-manipulation">A</button>
        </div>
      </div>
    </div>
  );
}

/** GameBoy Color skin: the chassis artwork is the console; invisible hit-zones
 *  sit over the baked controls and the screen renders inside the bezel. */
function GbcChassis({ children, buttonHandlers }: Omit<ChassisProps, "theme">) {
  const [imgOk, setImgOk] = useState(true);

  return (
    <div
      className="relative bg-chassis"
      style={{ aspectRatio: `${941} / ${1672}`, width: `min(95vw, calc(100dvh * ${CHASSIS_ASPECT}))` }}
    >
      {imgOk && (
        <img
          src={CHASSIS_SRC}
          alt=""
          aria-hidden="true"
          draggable={false}
          onError={() => setImgOk(false)}
          className="absolute inset-0 w-full h-full object-fill select-none pointer-events-none"
        />
      )}

      {/* Screen window over the baked black bezel */}
      <div className="absolute overflow-hidden bg-screen" style={REGION.screen} role="main" aria-label="Console screen">
        <div className="relative w-full h-full">{children}</div>
      </div>

      {/* D-pad image seated in its well + direction hit-zones over the arms */}
      <img src={SKIN.dpad} alt="" aria-hidden="true" draggable={false} style={REGION.dpad} className="absolute object-contain pointer-events-none select-none" />
      <HitZone label="Up" onClick={buttonHandlers.up} style={REGION.up} />
      <HitZone label="Down" onClick={buttonHandlers.down} style={REGION.down} />
      <HitZone label="Left" onClick={buttonHandlers.left} style={REGION.left} />
      <HitZone label="Right" onClick={buttonHandlers.right} style={REGION.right} />

      {/* Action + system buttons seated in their wells */}
      <SkinButton label="B" onClick={buttonHandlers.b} src={SKIN.b} style={REGION.b} />
      <SkinButton label="A" onClick={buttonHandlers.a} src={SKIN.a} style={REGION.a} />
      <SkinButton label="Select" onClick={buttonHandlers.select} src={SKIN.select} style={REGION.select} />
      <SkinButton label="Start" onClick={buttonHandlers.start} src={SKIN.start} style={REGION.start} />
    </div>
  );
}

export function Chassis({ children, buttonHandlers, theme }: ChassisProps) {
  return (
    <div
      className="flex items-center justify-center min-h-[100dvh] bg-black"
      role="application"
      aria-label="GiglingPocket console"
    >
      {theme === "gbc" ? (
        <GbcChassis buttonHandlers={buttonHandlers}>{children}</GbcChassis>
      ) : (
        <CssChassis buttonHandlers={buttonHandlers}>{children}</CssChassis>
      )}
    </div>
  );
}
