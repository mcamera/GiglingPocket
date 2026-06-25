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

const CHASSIS_SRC = "/skins/gbc/chassis-bg.webp";
const CHASSIS_ASPECT = 941 / 1672; // native pixel ratio of chassis-bg.png
const SKIN = {
  dpad: "/skins/gbc/dpad-cut.webp",
  a: "/skins/gbc/btn-a-cut.webp",
  b: "/skins/gbc/btn-b-cut.webp",
  start: "/skins/gbc/btn-start-cut.webp",
  select: "/skins/gbc/btn-select-cut.webp",
} as const;

// Screen window (% of the chassis art) — inset inside the bezel.
const SCREEN: CSSProperties = { left: "10.5%", top: "7.5%", width: "79%", height: "57%" };

// Each control is centered on its well (cx, cy = % of the art) and sized by width
// (% of device width); height follows the image's intrinsic aspect. The button
// images are trimmed tight to content, so they seat correctly in the wells.
type Ctrl = { cx: number; cy: number; w: number };
const CTRL: Record<string, Ctrl> = {
  dpad: { cx: 21.1, cy: 81.4, w: 26 },
  b: { cx: 65.7, cy: 82.7, w: 13.5 },
  a: { cx: 84.1, cy: 80.0, w: 13.5 },
  select: { cx: 40.8, cy: 93.4, w: 12 },
  start: { cx: 58.8, cy: 93.4, w: 12 },
};
function centerStyle(c: Ctrl): CSSProperties {
  return { left: `${c.cx}%`, top: `${c.cy}%`, width: `${c.w}%`, transform: "translate(-50%, -50%)" };
}

// Invisible d-pad direction hit-zones (boxes over the arms).
const HIT: Record<string, CSSProperties> = {
  up: { left: "16.2%", top: "73%", width: "9%", height: "6%" },
  down: { left: "16.2%", top: "84%", width: "9%", height: "6%" },
  left: { left: "9%", top: "78%", width: "8.5%", height: "6%" },
  right: { left: "24.5%", top: "78%", width: "8.5%", height: "6%" },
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

/** A button image seated in its well; the pressed effect applies to the image so
 *  the feedback follows the button's shape (no square box). */
function SkinButton({ label, onClick, src, pos }: { label: string; onClick: () => void; src: string; pos: Ctrl }) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      style={centerStyle(pos)}
      className="gp-skinbtn absolute select-none touch-manipulation"
    >
      <img src={src} alt="" aria-hidden="true" draggable={false} className="block w-full h-auto pointer-events-none select-none" />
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
          <button onClick={buttonHandlers.select} className="gp-btn bg-btn-face px-3 py-2 rounded font-pixel text-[10px] text-btn-label select-none touch-manipulation" aria-label="Select">SELECT</button>
          <button onClick={buttonHandlers.start} className="gp-btn bg-btn-face px-3 py-2 rounded font-pixel text-[10px] text-btn-label select-none touch-manipulation" aria-label="Start">START</button>
        </div>

        {/* A / B buttons */}
        <div className="flex gap-2 flex-shrink-0">
          <button aria-label="B" onClick={buttonHandlers.b} className="gp-btn w-10 h-10 rounded-full bg-btn-action font-pixel text-[10px] text-btn-label font-bold select-none touch-manipulation">B</button>
          <button aria-label="A" onClick={buttonHandlers.a} className="gp-btn w-10 h-10 rounded-full bg-btn-action font-pixel text-[10px] text-btn-label font-bold select-none touch-manipulation">A</button>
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
      <div className="absolute overflow-hidden bg-screen" style={SCREEN} role="main" aria-label="Console screen">
        <div className="relative w-full h-full">{children}</div>
      </div>

      {/* D-pad image seated in its well + direction hit-zones over the arms */}
      <img src={SKIN.dpad} alt="" aria-hidden="true" draggable={false} style={centerStyle(CTRL.dpad)} className="absolute h-auto pointer-events-none select-none" />
      <HitZone label="Up" onClick={buttonHandlers.up} style={HIT.up} />
      <HitZone label="Down" onClick={buttonHandlers.down} style={HIT.down} />
      <HitZone label="Left" onClick={buttonHandlers.left} style={HIT.left} />
      <HitZone label="Right" onClick={buttonHandlers.right} style={HIT.right} />

      {/* Action + system buttons seated in their wells */}
      <SkinButton label="B" onClick={buttonHandlers.b} src={SKIN.b} pos={CTRL.b} />
      <SkinButton label="A" onClick={buttonHandlers.a} src={SKIN.a} pos={CTRL.a} />
      <SkinButton label="Select" onClick={buttonHandlers.select} src={SKIN.select} pos={CTRL.select} />
      <SkinButton label="Start" onClick={buttonHandlers.start} src={SKIN.start} pos={CTRL.start} />
    </div>
  );
}

export function Chassis({ children, buttonHandlers, theme }: ChassisProps) {
  return (
    <div
      className="flex items-center justify-center min-h-[100dvh]"
      style={{ backgroundColor: theme === "gbc" ? "#f6e3a5" : "#000" }}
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
