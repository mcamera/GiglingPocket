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

// Positions (% of the chassis art) of the screen window and each baked control,
// derived by analyzing chassis-bg.png. Invisible hit-zones are placed here over
// the artwork; the controls themselves are part of the image.
const REGION: Record<string, CSSProperties> = {
  screen: { left: "8.7%", top: "5.7%", width: "82.6%", height: "59.1%" },
  up: { left: "14.5%", top: "74.5%", width: "10%", height: "7.5%" },
  down: { left: "14.5%", top: "89%", width: "10%", height: "7.5%" },
  left: { left: "5.5%", top: "81.5%", width: "9.5%", height: "7.5%" },
  right: { left: "23.5%", top: "81.5%", width: "9.5%", height: "7.5%" },
  b: { left: "63%", top: "80.5%", width: "13%", height: "8%" },
  a: { left: "80%", top: "80.5%", width: "13%", height: "8%" },
  select: { left: "37%", top: "83.5%", width: "12%", height: "6.5%" },
  start: { left: "50%", top: "86%", width: "12%", height: "6.5%" },
};

/** Invisible interactive zone over a baked control; shows a press tint on :active. */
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

      {/* Invisible hit-zones over the baked controls */}
      <HitZone label="Up" onClick={buttonHandlers.up} style={REGION.up} />
      <HitZone label="Down" onClick={buttonHandlers.down} style={REGION.down} />
      <HitZone label="Left" onClick={buttonHandlers.left} style={REGION.left} />
      <HitZone label="Right" onClick={buttonHandlers.right} style={REGION.right} />
      <HitZone label="B" onClick={buttonHandlers.b} style={REGION.b} />
      <HitZone label="A" onClick={buttonHandlers.a} style={REGION.a} />
      <HitZone label="Select" onClick={buttonHandlers.select} style={REGION.select} />
      <HitZone label="Start" onClick={buttonHandlers.start} style={REGION.start} />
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
