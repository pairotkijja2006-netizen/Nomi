import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/cn";

export function Mascot({
  className,
  animated = false,
  sizes = "48px",
  eager = false,
}: {
  className?: string;
  animated?: boolean;
  sizes?: string;
  eager?: boolean;
}) {
  return (
    <Image
      src="/nomi-mascot.png"
      alt=""
      width={840}
      height={907}
      sizes={sizes}
      loading={eager ? "eager" : "lazy"}
      className={cn(
        "w-auto origin-bottom select-none",
        animated && "animate-nomi-bounce",
        className,
      )}
      draggable={false}
    />
  );
}

export function Logo({
  size = "md",
  className,
}: {
  size?: "sm" | "md";
  className?: string;
}) {
  return (
    <Link
      href="/"
      aria-label="Nomi home"
      className={cn(
        "group inline-flex items-center gap-2 rounded-xl outline-none focus-visible:ring-4 focus-visible:ring-butter/70",
        className,
      )}
    >
      <Mascot
        animated
        eager
        className={size === "sm" ? "h-8" : "h-10 sm:h-11"}
      />
      <span
        className={cn(
          "font-display font-bold tracking-tight text-cocoa",
          size === "sm" ? "text-xl" : "text-2xl sm:text-[1.7rem]",
        )}
      >
        Nomi
      </span>
    </Link>
  );
}
