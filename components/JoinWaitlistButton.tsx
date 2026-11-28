"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { cn } from "@/lib/cn";
import { scrollToWaitlist, WAITLIST_SECTION_ID } from "@/lib/scroll-to-waitlist";

const MotionLink = motion.create(Link);

export function JoinWaitlistButton({
  className,
  children = "Join Waitlist",
  onNavigate,
}: {
  className?: string;
  children?: React.ReactNode;
  onNavigate?: () => void;
}) {
  return (
    <MotionLink
      href={`/#${WAITLIST_SECTION_ID}`}
      onClick={(event) => {
        onNavigate?.();
        if (scrollToWaitlist()) event.preventDefault();
      }}
      whileHover={{ y: -2 }}
      whileTap={{ scale: 0.97 }}
      transition={{ type: "spring", stiffness: 400, damping: 22 }}
      className={cn(
        "inline-flex items-center justify-center whitespace-nowrap rounded-full bg-cocoa font-display font-semibold text-cream",
        "px-4 py-2 text-sm sm:px-5 sm:py-2.5 sm:text-[15px]",
        "transition-colors hover:bg-[#6b473a] outline-none focus-visible:ring-4 focus-visible:ring-butter/80",
        className,
      )}
    >
      {children}
    </MotionLink>
  );
}
