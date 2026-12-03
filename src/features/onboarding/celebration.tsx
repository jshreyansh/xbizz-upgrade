"use client";

import { useState } from "react";

/**
 * The "you just made something" moment: two confetti cannons fire from the
 * bottom corners, arc up past the middle of the screen and drift down, then
 * a lighter shower follows from the top. Decorative only; reduced motion
 * collapses it through the global animation rule.
 */

const COLORS = ["var(--brand)", "#ff9a5e", "#3d6bff", "#9b5bff", "#16b878", "#ffb020", "#ff5fa2"];

interface Piece {
  side: "left" | "right" | "top";
  x: number;
  px: number;
  py: number;
  spin: number;
  delay: number;
  duration: number;
  w: number;
  h: number;
  color: string;
  round: boolean;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)];

function makePieces(): Piece[] {
  const piece = (side: Piece["side"]): Piece => {
    const round = Math.random() > 0.6;
    const w = rand(6, 11);
    return {
      side,
      x: side === "top" ? rand(0, 100) : 0,
      px: side === "left" ? rand(8, 58) : side === "right" ? -rand(8, 58) : rand(-12, 12),
      py: side === "top" ? 0 : -rand(55, 92),
      spin: rand(360, 1080) * (Math.random() > 0.5 ? 1 : -1),
      delay: side === "top" ? rand(550, 1300) : rand(0, 180),
      duration: side === "top" ? rand(2200, 3400) : rand(1900, 2700),
      w,
      h: round ? w : w * rand(0.35, 0.55),
      color: pick(COLORS),
      round,
    };
  };
  return [
    ...Array.from({ length: 70 }, () => piece("left")),
    ...Array.from({ length: 70 }, () => piece("right")),
    ...Array.from({ length: 60 }, () => piece("top")),
  ];
}

export function Celebration() {
  // Laid out once on mount; a lazy initialiser is the pure place for one-time randomness.
  const [pieces] = useState(makePieces);
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-[61] overflow-hidden">
      {pieces.map((p, i) => (
        <span
          key={i}
          style={{
            position: "absolute",
            left: p.side === "right" ? undefined : p.side === "left" ? "-8px" : `${p.x}%`,
            right: p.side === "right" ? "-8px" : undefined,
            top: p.side === "top" ? "-16px" : undefined,
            bottom: p.side === "top" ? undefined : "-8px",
            width: p.w,
            height: p.h,
            borderRadius: p.round ? "50%" : 2,
            background: p.color,
            opacity: 0,
            ["--px" as string]: p.side === "top" ? `${p.px}vw` : `${p.px}vw`,
            ["--py" as string]: `${p.py}vh`,
            ["--spin" as string]: `${p.spin}deg`,
            animation: `${p.side === "top" ? "confetti-shower" : "confetti-cannon"} ${p.duration}ms ${p.delay}ms 1 both`,
          }}
        />
      ))}
    </div>
  );
}
