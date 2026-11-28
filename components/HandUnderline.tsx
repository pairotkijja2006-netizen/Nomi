"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/cn";

export function HandUnderline({
  className,
  color = "#FFD17C",
  delay = 0.7,
}: {
  className?: string;
  color?: string;
  delay?: number;
}) {
  const reduceMotion = useReducedMotion();

  return (
    <svg
      viewBox="0 0 300 24"
      preserveAspectRatio="none"
      aria-hidden="true"
      className={cn("pointer-events-none absolute", className)}
    >
      <motion.path
        d="M6 15 C60 8 120 6 180 9 C220 11 260 12 294 7"
        fill="none"
        stroke={color}
        strokeWidth={11}
        strokeLinecap="round"
        initial={reduceMotion ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.9, delay, ease: [0.4, 0, 0.2, 1] }}
      />
    </svg>
  );
}
