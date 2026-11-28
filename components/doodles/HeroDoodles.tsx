import type { ComponentType, CSSProperties } from "react";
import { cn } from "@/lib/cn";
import {
  Broccoli,
  Carrot,
  ChefHat,
  CookingPot,
  Dashes,
  Dots,
  Egg,
  FryingPan,
  Heart,
  Mushroom,
  PepperShaker,
  Receipt,
  Ring,
  SaltShaker,
  Sparkle,
  Squiggle,
  Star,
  Swirl,
  Tomato,
  Whisk,
  WoodenSpoon,
  type DoodleProps,
} from "./kitchen";

type Placement = {
  Doodle: ComponentType<DoodleProps>;
  /** Distance from the cluster's outer (screen) edge, as % of cluster width. */
  edge: number;
  /** Distance from the cluster's bottom, as % of cluster height. */
  bottom: number;
  /** Width as % of cluster width. */
  width: number;
  rotate?: number;
  float?: { duration: number; delay: number };
  desktopOnly?: boolean;
  doodleProps?: DoodleProps;
};

const LEFT: Placement[] = [
  { Doodle: FryingPan, edge: -14, bottom: 50, width: 52, rotate: -16 },
  { Doodle: Tomato, edge: 41, bottom: 62, width: 16, rotate: 8, float: { duration: 7, delay: 0 } },
  { Doodle: Sparkle, edge: 61, bottom: 84, width: 7, doodleProps: { fill: "#FFD17C" } },
  { Doodle: Dashes, edge: 16, bottom: 88, width: 10, desktopOnly: true },
  { Doodle: Whisk, edge: 1, bottom: -18, width: 17, rotate: 24 },
  { Doodle: Carrot, edge: 23, bottom: 2, width: 22, rotate: -24 },
  { Doodle: Egg, edge: 50, bottom: 30, width: 11.5, rotate: 14, float: { duration: 6, delay: 1.2 } },
  { Doodle: Receipt, edge: 64, bottom: -12, width: 21, rotate: 9 },
  { Doodle: Heart, edge: 46, bottom: 9, width: 8, rotate: -12, float: { duration: 5, delay: 0.6 } },
  { Doodle: Dots, edge: 4, bottom: 33, width: 12, desktopOnly: true },
  { Doodle: Swirl, edge: 67, bottom: 45, width: 8, desktopOnly: true },
  { Doodle: Star, edge: 85, bottom: 30, width: 8, rotate: 10, float: { duration: 8, delay: 2 } },
  { Doodle: Squiggle, edge: 31, bottom: 45, width: 12, rotate: -10, desktopOnly: true },
  { Doodle: Ring, edge: 88, bottom: 8, width: 5, desktopOnly: true },
];

const RIGHT: Placement[] = [
  { Doodle: CookingPot, edge: -12, bottom: 44, width: 48, rotate: 8 },
  { Doodle: ChefHat, edge: 40, bottom: 66, width: 20, rotate: -14, float: { duration: 7.5, delay: 0.4 } },
  { Doodle: Sparkle, edge: 33, bottom: 92, width: 6 },
  { Doodle: WoodenSpoon, edge: 3, bottom: -22, width: 12, rotate: -28 },
  { Doodle: Broccoli, edge: 18, bottom: 0, width: 20, rotate: 6 },
  { Doodle: Mushroom, edge: 42, bottom: 19, width: 17, rotate: -6, float: { duration: 6.5, delay: 1.6 } },
  { Doodle: SaltShaker, edge: 63, bottom: -4, width: 11, rotate: -8 },
  { Doodle: PepperShaker, edge: 75, bottom: -8, width: 11, rotate: 8 },
  { Doodle: Heart, edge: 62, bottom: 44, width: 7, rotate: 14, float: { duration: 5.5, delay: 0.9 } },
  { Doodle: Dots, edge: 84, bottom: 28, width: 10, desktopOnly: true },
  { Doodle: Dashes, edge: 64, bottom: 80, width: 9, rotate: 70, desktopOnly: true },
  { Doodle: Star, edge: 27, bottom: 41, width: 7, rotate: -8, float: { duration: 8, delay: 2.4 } },
  { Doodle: Swirl, edge: 86, bottom: 10, width: 7, desktopOnly: true },
  { Doodle: Squiggle, edge: 57, bottom: 60, width: 12, rotate: 12, desktopOnly: true },
];

function Cluster({
  side,
  items,
  className,
}: {
  side: "left" | "right";
  items: Placement[];
  className?: string;
}) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "pointer-events-none absolute bottom-0 aspect-[460/380] select-none",
        "w-[50vw] md:w-[40vw] lg:w-[320px] xl:w-[420px] min-[1400px]:w-[480px] 2xl:w-[540px]",
        side === "left" ? "left-0" : "right-0",
        className,
      )}
    >
      {items.map(({ Doodle, edge, bottom, width, rotate, float, desktopOnly, doodleProps }, i) => (
        <div
          key={i}
          className={cn("absolute", desktopOnly && "hidden lg:block")}
          style={{
            [side]: `${edge}%`,
            bottom: `${bottom}%`,
            width: `${width}%`,
            transform: rotate ? `rotate(${rotate}deg)` : undefined,
          }}
        >
          <div
            className={float ? "animate-doodle-float" : undefined}
            style={
              float
                ? ({
                    "--float-duration": `${float.duration}s`,
                    "--float-delay": `${float.delay}s`,
                  } as CSSProperties)
                : undefined
            }
          >
            <Doodle {...doodleProps} />
          </div>
        </div>
      ))}
    </div>
  );
}

export function HeroDoodles() {
  return (
    <div className="animate-fade-in [animation-delay:450ms]">
      <Cluster side="left" items={LEFT} />
      <Cluster side="right" items={RIGHT} />
    </div>
  );
}
