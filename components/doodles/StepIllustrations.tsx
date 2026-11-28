import {
  BLUSH,
  BUTTER,
  BUTTER_LIGHT,
  CookingPot,
  CREAM,
  Doodle,
  PEACH,
  SAGE,
  WHITE,
  WoodenSpoon,
} from "./kitchen";

const SPARKLE =
  "M20 2 C21 12 26 18 36 20 C26 22 21 28 20 38 C19 28 14 22 4 20 C14 18 19 12 20 2 Z";

function Blob({ fill, opacity = 0.75 }: { fill: string; opacity?: number }) {
  return (
    <svg
      viewBox="0 0 160 140"
      aria-hidden="true"
      className="absolute inset-0 size-full"
    >
      <path
        d="M30 72 C22 40 50 16 84 18 C120 20 142 44 138 78 C134 110 104 128 72 124 C44 120 36 100 30 72 Z"
        fill={fill}
        opacity={opacity}
      />
    </svg>
  );
}

function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative mx-auto aspect-[160/140] w-full max-w-[210px]">
      {children}
    </div>
  );
}

export function SnapIllustration() {
  return (
    <Frame>
      <Blob fill={PEACH} />
      <Doodle viewBox="0 0 160 140" className="absolute inset-0">
        <g transform="rotate(-8 80 72)">
          <rect x="52" y="14" width="56" height="106" rx="12" fill={WHITE} />
          <path d="M73 22 L87 22" />
          <rect x="58" y="30" width="44" height="74" rx="5" fill={CREAM} />
          <path
            d="M66 38 L94 38 L94 92 L90 89 L86 92 L82 89 L78 92 L74 89 L70 92 L66 89 Z"
            fill={WHITE}
          />
          <path d="M71 48 L85 48" />
          <path d="M71 56 L82 56" />
          <path d="M71 64 L86 64" />
          <path d="M71 75 L77 75" />
          <path d="M84 75 L89 75" strokeWidth={3} />
          <circle cx="80" cy="112" r="3" />
        </g>
        <path d={SPARKLE} transform="translate(112 14) scale(0.65)" fill={BUTTER} />
        <path d={SPARKLE} transform="translate(30 32) scale(0.4)" />
        <path d="M122 46 L132 42" />
        <path d="M124 56 L134 57" />
      </Doodle>
    </Frame>
  );
}

export function PlanIllustration() {
  return (
    <Frame>
      <Blob fill={BUTTER_LIGHT} opacity={0.9} />
      <Doodle viewBox="0 0 160 140" className="absolute inset-0">
        <rect x="48" y="14" width="62" height="112" rx="10" fill={WHITE} />
        <path d="M48 52 C68 51 90 51 110 52" />
        <path d="M57 28 L57 42" strokeWidth={3} />
        <path d="M57 62 L57 84" strokeWidth={3} />
        <path d="M70 66 L98 63 L101 92 L73 95 Z" fill={BUTTER} />
        <circle cx="85" cy="64.5" r="3.2" fill={BLUSH} />
        <path d="M77 74 L94 72.5" />
        <path d="M78 81 L90 80" />
        <path d="M78 88 L86 87.3" />
        <circle cx="118" cy="30" r="17" fill={WHITE} />
        <path d="M111 37 C111 29 113 23 118 23 C123 23 125 29 125 37 Z" fill={SAGE} />
        <path d="M108 37 L128 37" />
        <path d="M116 40.5 C116 43 120 43 120 40.5" />
        <path d="M137 18 L142 14" />
        <path d="M139 30 L145 30" />
      </Doodle>
    </Frame>
  );
}

export function CookIllustration() {
  return (
    <Frame>
      <Blob fill={SAGE} opacity={0.4} />
      <div className="absolute left-[55%] top-[4%] w-[13%] rotate-[200deg]">
        <WoodenSpoon />
      </div>
      <div className="absolute bottom-[9%] left-[15%] w-[70%]">
        <CookingPot />
      </div>
      <Doodle viewBox="0 0 160 140" className="absolute inset-0">
        <path d={SPARKLE} transform="translate(18 20) scale(0.5)" fill={BUTTER} />
        <path d={SPARKLE} transform="translate(126 38) scale(0.38)" />
      </Doodle>
    </Frame>
  );
}
