import { cn } from "@/lib/cn";

export function SectionHeading({
  id,
  eyebrow,
  title,
  subtitle,
  align = "center",
  className,
}: {
  id?: string;
  eyebrow?: string;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  align?: "center" | "left";
  className?: string;
}) {
  return (
    <div
      className={cn(
        align === "center" ? "mx-auto text-center" : "text-left",
        "max-w-2xl",
        className,
      )}
    >
      {eyebrow && (
        <p className="text-xs font-extrabold tracking-[0.22em] text-cocoa-soft uppercase">
          {eyebrow}
        </p>
      )}
      <h2
        id={id}
        className="mt-3 font-display text-4xl font-semibold leading-[1.08] tracking-[-0.01em] text-cocoa sm:text-5xl"
      >
        {title}
      </h2>
      {subtitle && (
        <p className="mt-4 text-lg leading-relaxed text-cocoa-soft">{subtitle}</p>
      )}
    </div>
  );
}
