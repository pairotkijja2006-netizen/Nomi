import { HeroDoodles } from "./doodles/HeroDoodles";
import { HandUnderline } from "./HandUnderline";
import { WaitlistForm } from "./WaitlistForm";

export function Hero() {
  return (
    <section
      aria-labelledby="hero-title"
      className="relative isolate overflow-hidden pb-[46vw] md:pb-[36vw] lg:min-h-[max(600px,calc(100svh-5rem))] lg:pb-16"
    >
      <div className="relative z-10 mx-auto flex max-w-3xl flex-col items-center px-6 pt-10 text-center sm:pt-16 lg:pt-[max(3.5rem,9vh)]">
        <p className="animate-fade-up text-[11px] font-extrabold tracking-[0.22em] text-cocoa-soft sm:text-xs">
          YOUR PERSONAL AI COOKING COMPANION
        </p>

        <h1
          id="hero-title"
          className="mt-4 animate-fade-up font-display text-[clamp(2.9rem,9vw,5.5rem)] font-semibold leading-[1.02] tracking-[-0.01em] text-cocoa [animation-delay:90ms]"
        >
          <span className="block">Less waste.</span>
          <span className="relative inline-block">
            <span className="relative z-10">More taste.</span>
            <HandUnderline className="-bottom-[0.04em] left-[-2%] z-0 h-[0.32em] w-[104%]" />
          </span>
        </h1>

        <p className="mt-6 max-w-[34rem] animate-fade-up text-[17px] leading-relaxed text-cocoa-soft [animation-delay:180ms] sm:text-lg">
          Your personal AI cooking companion that helps you waste less food,
          discover delicious recipes, and build healthier eating habits — all
          through a simple text.
        </p>

        <div className="mt-9 w-full max-w-[30rem] animate-fade-up [animation-delay:270ms] sm:mt-10">
          <WaitlistForm />
          <p className="text-[13px] font-semibold text-cocoa-soft sm:text-sm">
            Made by students, for students. No spam, just good food.
          </p>
        </div>
      </div>

      <HeroDoodles />
    </section>
  );
}
