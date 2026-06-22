"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import type { Weather } from "../../../../lib/racing/scene/types";

interface WeatherOverlayProps {
  weather: Weather;
  reducedMotion: boolean;
}

interface Snowflake {
  x: number; y: number; vy: number; drift: number; phase: number; r: number;
}
interface Gust {
  x: number; y: number; vx: number; len: number; a: number;
}
interface FlameParticle {
  x: number; y: number; vy: number; vx: number; r: number;
  life: number; max: number; flame: boolean;
}

export function WeatherOverlay({ weather, reducedMotion }: WeatherOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>(0);
  const weatherRef = useRef(weather);
  useLayoutEffect(() => {
    weatherRef.current = weather;
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx2d = canvas.getContext("2d");
    if (!ctx2d) return;
    const ctx: CanvasRenderingContext2D = ctx2d;

    let particles: (Snowflake | FlameParticle)[] = [];
    let gusts: Gust[] = [];
    let windPhase = 0;
    let alive = true;

    const W = canvas.width;
    const H = canvas.height;

    function seed(w: Weather) {
      particles = [];
      gusts = [];
      if (w === "snow") {
        for (let i = 0; i < 80; i++) {
          (particles as Snowflake[]).push({
            x: Math.random() * W, y: Math.random() * H,
            vy: 0.6 + Math.random() * 1.1,
            drift: 0.4 + Math.random() * 0.8,
            phase: Math.random() * 6.28,
            r: 1 + Math.round(Math.random() * 2),
          });
        }
        for (let i = 0; i < 8; i++) {
          gusts.push({
            x: Math.random() * W, y: Math.random() * H,
            vx: -(2.5 + Math.random() * 2.5),
            len: 20 + Math.random() * 40,
            a: 0.06 + Math.random() * 0.1,
          });
        }
      } else if (w === "heat") {
        for (let i = 0; i < 50; i++) {
          (particles as FlameParticle[]).push({
            x: Math.random() * W, y: H + Math.random() * 20,
            vy: -(1.2 + Math.random() * 1.8), vx: (Math.random() - 0.5) * 0.6,
            r: 2 + Math.random() * 3,
            life: Math.random() * 90, max: 90 + Math.random() * 60,
            flame: Math.random() < 0.35,
          });
        }
      }
    }

    function draw() {
      if (!alive) return;
      const w = weatherRef.current;
      ctx.clearRect(0, 0, W, H);

      if (w === "snow") {
        windPhase += 0.02;
        const wind = -1.1 - Math.sin(windPhase) * 0.9;
        ctx.lineWidth = 1.5;
        for (const g of gusts) {
          ctx.strokeStyle = `rgba(235,242,250,${g.a})`;
          ctx.beginPath(); ctx.moveTo(g.x, g.y); ctx.lineTo(g.x + g.len, g.y); ctx.stroke();
          g.x += g.vx + wind;
          if (g.x + g.len < 0) { g.x = W + Math.random() * 40; g.y = Math.random() * H; }
        }
        ctx.fillStyle = "rgba(245,250,255,.88)";
        for (const p of particles as Snowflake[]) {
          p.phase += 0.05;
          p.x += wind * p.drift + Math.sin(p.phase) * 0.4;
          p.y += p.vy;
          ctx.fillRect(p.x | 0, p.y | 0, p.r, p.r);
          if (p.y > H) { p.y = -4; p.x = Math.random() * W; }
          if (p.x < -4) p.x = W + 4; else if (p.x > W + 4) p.x = -4;
        }
      } else if (w === "heat") {
        for (const p of particles as FlameParticle[]) {
          p.life++;
          p.x += p.vx + Math.sin(p.life * 0.1) * 0.5;
          p.y += p.vy;
          const a = Math.max(0, 1 - p.life / p.max);
          if (p.flame) {
            ctx.fillStyle = `rgba(255,${120 + ((Math.random() * 80) | 0)},0,${a})`;
            ctx.fillRect(p.x | 0, p.y | 0, p.r + 1, p.r + 2);
          } else {
            ctx.fillStyle = `rgba(255,180,90,${a * 0.3})`;
            ctx.fillRect(p.x | 0, p.y | 0, p.r, p.r);
          }
          if (p.life >= p.max) {
            p.life = 0; p.x = Math.random() * W; p.y = H + Math.random() * 20;
            p.flame = Math.random() < 0.35;
          }
        }
      }

      rafRef.current = requestAnimationFrame(draw);
    }

    seed(weather);

    if (!reducedMotion && weather !== "clear") {
      rafRef.current = requestAnimationFrame(draw);
    }

    return () => {
      alive = false;
      cancelAnimationFrame(rafRef.current);
    };
  // Re-seed when weather changes
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weather, reducedMotion]);

  if (weather === "clear") return null;

  return (
    <>
      {/* Atmospheric tint overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            weather === "snow"
              ? "rgba(200,220,240,0.12)"
              : "rgba(255,100,0,0.06)",
          zIndex: 15,
        }}
      />
      {/* Particle canvas */}
      {!reducedMotion && (
        <canvas
          ref={canvasRef}
          className="absolute inset-0 pointer-events-none"
          width={480}
          height={300}
          style={{ zIndex: 16, width: "100%", height: "100%" }}
        />
      )}
    </>
  );
}
