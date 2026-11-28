import type { SVGProps } from "react";
import { cn } from "@/lib/cn";

export const INK = "#59392E";
export const WHITE = "#FFFFFF";
export const CREAM = "#FFFCF7";
export const BUTTER = "#FFD17C";
export const BUTTER_LIGHT = "#FFE6B3";
const APRICOT = "#FFC98F";
export const SAGE = "#B5CC78";
export const PEACH = "#F9D9CE";
export const BLUSH = "#FFB5B5";

export type DoodleProps = SVGProps<SVGSVGElement>;

export function Doodle({
  className,
  children,
  strokeWidth = 2.25,
  ...props
}: DoodleProps) {
  return (
    <svg
      fill="none"
      stroke={INK}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      filter="url(#doodle-wobble)"
      className={cn("doodle block h-auto w-full overflow-visible", className)}
      {...props}
    >
      {children}
    </svg>
  );
}

export function FryingPan(props: DoodleProps) {
  return (
    <Doodle viewBox="0 0 200 110" {...props}>
      <path
        d="M110 50 L180 40 C187 39 191 43 190 48 C189 53 185 55 180 55 L111 62"
        fill={BUTTER_LIGHT}
      />
      <circle cx="181" cy="47.5" r="2.5" />
      <path
        d="M8 56 C6 32 30 16 60 15 C92 14 116 30 116 54 C116 78 92 94 62 95 C30 96 10 80 8 56 Z"
        fill={WHITE}
      />
      <path d="M22 56 C21 40 38 29 61 28 C84 27 102 38 102 55 C102 72 85 82 62 83 C39 84 23 72 22 56 Z" />
      <path
        d="M40 54 C36 44 46 38 54 41 C58 34 72 35 74 43 C83 44 86 54 79 60 C78 69 66 72 60 67 C52 72 40 68 41 61 C37 59 37 56 40 54 Z"
        fill={CREAM}
      />
      <circle cx="61" cy="53" r="7.5" fill={BUTTER} />
      <path d="M57.5 50.5 C58.5 49 60 48.5 61.5 48.6" />
      <path d="M13 70 C16 77 21 82 28 86" />
    </Doodle>
  );
}

export function WoodenSpoon(props: DoodleProps) {
  return (
    <Doodle viewBox="0 0 60 200" {...props}>
      <path
        d="M27 64 C26 100 24 140 23 184 C23 190 27 193 31 193 C35 193 38 190 37 184 C36 140 34 100 33 64"
        fill={BUTTER_LIGHT}
      />
      <path
        d="M30 6 C44 6 51 21 50 38 C49 56 40 68 30 68 C20 68 11 56 11 39 C11 21 17 6 30 6 Z"
        fill={BUTTER_LIGHT}
      />
      <path d="M21 22 C18 28 17 34 18 41" />
      <circle cx="30" cy="179" r="2" />
    </Doodle>
  );
}

export function Whisk(props: DoodleProps) {
  return (
    <Doodle viewBox="0 0 80 200" {...props}>
      <path d="M33 124 C8 80 16 12 40 12 C64 12 72 80 47 124" />
      <path d="M36 124 C22 82 26 20 40 20 C54 20 58 82 44 124" />
      <path d="M40 124 C38 90 38 50 40 22" />
      <path d="M31 122 L49 122 L47 133 L33 133 Z" fill={WHITE} />
      <path
        d="M33 133 C32 150 31 168 32 184 C32 190 36 193 40 193 C44 193 48 190 48 184 C49 168 48 150 47 133"
        fill={SAGE}
      />
      <path d="M37 148 L37 170" />
    </Doodle>
  );
}

export function Tomato(props: DoodleProps) {
  return (
    <Doodle viewBox="0 0 100 100" {...props}>
      <path
        d="M50 24 C70 22 88 36 88 58 C88 78 72 92 50 92 C28 92 12 79 12 58 C12 37 29 25 50 24 Z"
        fill={BLUSH}
      />
      <path d="M25 54 C26 47 29 42 35 38" stroke={WHITE} strokeWidth={3} />
      <path
        d="M50 29 Q44 22 38 22 Q42 28 44 31 Q36 30 30 34 Q38 37 44 37 Q42 42 44 47 Q48 42 50 38 Q53 43 57 46 Q58 41 56 37 Q63 38 70 35 Q63 31 56 31 Q59 27 62 21 Q55 23 50 29 Z"
        fill={SAGE}
      />
      <path d="M50 30 C50 22 52 15 58 10" />
    </Doodle>
  );
}

export function Egg(props: DoodleProps) {
  return (
    <Doodle viewBox="0 0 80 100" {...props}>
      <path
        d="M40 8 C56 8 70 34 70 58 C70 78 57 92 40 92 C23 92 10 78 10 58 C10 34 24 8 40 8 Z"
        fill={WHITE}
      />
      <path d="M22 50 C23 42 26 36 30 31" />
      <path d="M21 60 L21 62" />
    </Doodle>
  );
}

export function Mushroom(props: DoodleProps) {
  return (
    <Doodle viewBox="0 0 100 100" {...props}>
      <path
        d="M37 56 C35 68 34 78 36 88 C40 93 60 93 64 88 C66 78 65 68 63 56"
        fill={WHITE}
      />
      <path
        d="M8 54 C8 30 27 12 50 12 C73 12 92 30 92 54 C92 58 89 60 85 60 C62 57 38 57 15 60 C11 60 8 58 8 54 Z"
        fill={PEACH}
      />
      <circle cx="33" cy="35" r="5" fill={WHITE} />
      <circle cx="57" cy="25" r="4" fill={WHITE} />
      <circle cx="71" cy="43" r="5.5" fill={WHITE} />
      <circle cx="47" cy="47" r="2.8" fill={WHITE} />
      <path d="M44 70 C44 76 45 80 46 83" />
    </Doodle>
  );
}

export function Carrot(props: DoodleProps) {
  return (
    <Doodle viewBox="0 0 100 140" {...props}>
      <path d="M62 38 C56 28 55 17 60 6 C66 15 68 26 66 37" fill={SAGE} />
      <path d="M67 40 C71 30 80 23 92 22 C88 32 80 38 70 42" fill={SAGE} />
      <path d="M59 40 C51 32 41 29 31 32 C37 39 47 42 58 42" fill={SAGE} />
      <path
        d="M58 38 C68 36 78 44 76 54 C64 78 46 106 30 128 C27 132 22 131 22 126 C28 98 36 70 46 46 C49 40 53 38 58 38 Z"
        fill={APRICOT}
      />
      <path d="M52 58 L61 62" />
      <path d="M44 80 L53 84" />
      <path d="M37 102 L44 105" />
    </Doodle>
  );
}

export function Broccoli(props: DoodleProps) {
  return (
    <Doodle viewBox="0 0 100 120" {...props}>
      <path
        d="M40 58 C42 76 40 92 34 108 C44 113 58 113 68 108 C62 92 60 76 62 58"
        fill={WHITE}
      />
      <path d="M50 72 L43 63" />
      <path d="M52 78 L59 66" />
      <path
        d="M22 62 C10 62 4 52 8 43 C11 36 19 33 26 35 C26 23 37 15 48 18 C55 9 70 10 75 20 C86 18 95 28 92 39 C99 44 99 55 92 60 C87 65 79 66 73 62 C67 67 57 67 51 63 C45 67 36 67 31 62 C28 64 25 63 22 62 Z"
        fill={SAGE}
      />
      <path d="M28 48 C30 45 33 44 36 45" />
      <path d="M55 33 C57 30 60 29 63 30" />
      <path d="M71 49 C73 47 75 46 78 47" />
    </Doodle>
  );
}

export function ChefHat(props: DoodleProps) {
  return (
    <Doodle viewBox="0 0 120 110" {...props}>
      <path
        d="M32 68 C33 79 33 90 32 100 C52 104 70 104 90 100 C89 90 89 79 90 68"
        fill={WHITE}
      />
      <path
        d="M32 72 C15 70 8 54 15 42 C21 31 34 29 42 35 C46 20 58 12 72 14 C84 16 92 25 94 35 C104 29 117 34 118 47 C119 60 108 70 90 72 C70 75 52 75 32 72 Z"
        fill={WHITE}
      />
      <path d="M49 63 L51 76" />
      <path d="M72 63 L70 76" />
      <path d="M26 46 C27 41 30 38 34 37" />
    </Doodle>
  );
}

export function Receipt(props: DoodleProps) {
  return (
    <Doodle viewBox="0 0 90 140" {...props}>
      <path
        d="M12 8 C34 7 56 7 78 8 C79 46 78 86 79 126 L72 120 L65 126 L58 120 L51 126 L44 120 L37 126 L30 120 L23 126 L16 120 L11 126 C12 86 11 46 12 8 Z"
        fill={WHITE}
      />
      <path d="M32 22 L58 22" />
      <path d="M22 38 L48 38" />
      <path d="M60 38 L68 38" />
      <path d="M22 50 L42 50" />
      <path d="M60 50 L68 50" />
      <path d="M22 62 L46 62" />
      <path d="M60 62 L68 62" />
      <path d="M22 74 L38 74" />
      <path d="M60 74 L68 74" />
      <path d="M22 89 C38 88 54 88 68 89" strokeDasharray="2 5" />
      <path d="M22 102 L36 102" />
      <path d="M56 102 L68 102" strokeWidth={3} />
    </Doodle>
  );
}

function Shaker({
  letter,
  capFill,
  ...props
}: DoodleProps & { letter: "S" | "P"; capFill: string }) {
  return (
    <Doodle viewBox="0 0 70 120" {...props}>
      <path
        d="M16 40 C17 24 25 14 35 14 C45 14 53 24 54 40"
        fill={capFill}
      />
      <path
        d="M14 46 C14 38 22 34 35 34 C48 34 56 38 56 46 L60 104 C60 110 50 114 35 114 C20 114 10 110 10 104 Z"
        fill={WHITE}
      />
      <circle cx="29" cy="25" r="1.3" fill={INK} stroke="none" />
      <circle cx="36" cy="22" r="1.3" fill={INK} stroke="none" />
      <circle cx="42" cy="27" r="1.3" fill={INK} stroke="none" />
      {letter === "S" ? (
        <path d="M41 65 C36 60 27 62 28 68 C29 74 42 73 41 80 C40 87 30 87 27 82" />
      ) : (
        <path d="M30 88 L30 62 C38 60 44 64 43 70 C42 76 37 77 30 76" />
      )}
    </Doodle>
  );
}

export function SaltShaker(props: DoodleProps) {
  return <Shaker letter="S" capFill={PEACH} {...props} />;
}

export function PepperShaker(props: DoodleProps) {
  return <Shaker letter="P" capFill={SAGE} {...props} />;
}

export function CookingPot(props: DoodleProps) {
  return (
    <Doodle viewBox="0 0 160 135" {...props}>
      <path d="M58 16 C52 11 62 7 56 0" />
      <path d="M80 10 C74 4 86 0 80 -8" />
      <path d="M102 16 C96 11 106 7 100 0" />
      <path d="M28 68 C18 66 10 70 10 76 C10 82 18 86 30 84" />
      <path d="M132 68 C142 66 150 70 150 76 C150 82 142 86 130 84" />
      <path
        d="M26 60 C28 84 30 104 36 116 C39 122 44 125 50 125 L110 125 C116 125 121 122 124 116 C130 104 132 84 134 60 Z"
        fill={WHITE}
      />
      <path d="M18 60 C58 56 102 56 142 60" />
      <path
        d="M28 56 C32 40 54 31 80 31 C106 31 128 40 132 56"
        fill={BUTTER}
      />
      <path
        d="M72 31 C72 24 76 20 80 20 C84 20 88 24 88 31"
        fill={WHITE}
      />
      <path
        d="M80 98 C72 92 67 87 68 82 C69 78 74 77 77 80 L80 83 L83 80 C86 77 91 78 92 82 C93 87 88 92 80 98 Z"
        fill={BLUSH}
      />
      <path d="M40 108 C42 112 45 115 49 117" />
    </Doodle>
  );
}

export function Heart(props: DoodleProps) {
  return (
    <Doodle viewBox="0 0 40 36" {...props}>
      <path
        d="M20 33 C8 25 2 17 4 10 C6 4 13 2 18 7 L20 9 L22 7 C27 2 34 4 36 10 C38 17 32 25 20 33 Z"
        fill={BLUSH}
      />
    </Doodle>
  );
}

export function Star(props: DoodleProps) {
  return (
    <Doodle viewBox="0 0 60 58" {...props}>
      <path
        d="M30 5 L37 20 L53 22 L41 33 L45 50 L30 41 L15 50 L19 33 L7 22 L23 20 Z"
        fill={BUTTER}
      />
    </Doodle>
  );
}

export function Sparkle({ fill = "none", ...props }: DoodleProps) {
  return (
    <Doodle viewBox="0 0 40 40" {...props}>
      <path
        d="M20 2 C21 12 26 18 36 20 C26 22 21 28 20 38 C19 28 14 22 4 20 C14 18 19 12 20 2 Z"
        fill={fill}
      />
    </Doodle>
  );
}

export function Dashes(props: DoodleProps) {
  return (
    <Doodle viewBox="0 0 40 30" {...props}>
      <path d="M6 22 L14 10" />
      <path d="M16 24 L24 12" />
      <path d="M26 26 L34 14" />
    </Doodle>
  );
}

export function Dots(props: DoodleProps) {
  const dots = [
    [20, 6],
    [14, 15],
    [26, 15],
    [8, 24],
    [20, 24],
    [32, 24],
    [14, 33],
    [26, 33],
  ];
  return (
    <Doodle viewBox="0 0 40 40" {...props}>
      {dots.map(([cx, cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.8" fill={INK} stroke="none" />
      ))}
    </Doodle>
  );
}

export function Swirl(props: DoodleProps) {
  return (
    <Doodle viewBox="0 0 40 40" {...props}>
      <path d="M22 20 C22 17 18 16 16 19 C14 23 18 27 22 26 C27 25 29 19 26 14 C22 9 13 10 10 17 C7 25 13 33 22 32" />
    </Doodle>
  );
}

export function Squiggle(props: DoodleProps) {
  return (
    <Doodle viewBox="0 0 80 30" {...props}>
      <path d="M4 18 C12 6 18 6 22 16 C26 26 34 26 40 14 C46 4 52 4 58 16 C64 26 70 24 76 12" />
    </Doodle>
  );
}

export function Ring(props: DoodleProps) {
  return (
    <Doodle viewBox="0 0 30 30" {...props}>
      <path d="M15 4 C22 4 26 9 26 15 C26 22 21 26 15 26 C8 26 4 21 4 15 C4 9 9 5 16 5" />
    </Doodle>
  );
}
