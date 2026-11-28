"use client";

import { motion, useReducedMotion } from "framer-motion";

const COLORS = ["#FFD17C", "#FFB5B5", "#B5CC78", "#FFD17C", "#F9D9CE"];
const PARTICLES = Array.from({ length: 12 }, (_, i) => {
  const angle = (i / 12) * Math.PI * 2 + (i % 2 ? 0.25 : -0.1);
  const distance = 46 + (i % 3) * 16;
  return {
    x: Math.cos(angle) * distance * 1.6,
    y: Math.sin(angle) * distance,
    size: i % 3 === 0 ? 16 : i % 3 === 1 ? 10 : 7,
    color: COLORS[i % COLORS.length],
    star: i % 3 !== 2,
    rotate: (i % 2 ? 1 : -1) * (60 + i * 8),
  };
});

/** A one-shot burst of little sparkles, centred on its positioned parent. */
export function SparkleBurst() {
  const reduceMotion = useReducedMotion();
  if (reduceMotion) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute left-1/2 top-1/2 z-20"
    >
      {PARTICLES.map((p, i) => (
        <motion.span
          key={i}
          className="absolute block"
          style={{
            width: p.size,
            height: p.size,
            marginLeft: -p.size / 2,
            marginTop: -p.size / 2,
          }}
          initial={{ x: 0, y: 0, scale: 0, opacity: 1, rotate: 0 }}
          animate={{
            x: p.x,
            y: p.y,
            scale: [0, 1.15, 0],
            opacity: [1, 1, 0],
            rotate: p.rotate,
          }}
          transition={{ duration: 1.1, delay: 0.05 + i * 0.025, ease: [0.2, 0.7, 0.3, 1] }}
        >
          {p.star ? (
            <svg viewBox="0 0 40 40" className="size-full overflow-visible">
              <path
                d="M20 2 C21 12 26 18 36 20 C26 22 21 28 20 38 C19 28 14 22 4 20 C14 18 19 12 20 2 Z"
                fill={p.color}
                stroke="#59392E"
                strokeWidth={2.5}
                strokeLinejoin="round"
              />
            </svg>
          ) : (
            <span
              className="block size-full rounded-full"
              style={{ background: p.color }}
            />
          )}
        </motion.span>
      ))}
    </div>
  );
}
