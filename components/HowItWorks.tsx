import {
  CookIllustration,
  PlanIllustration,
  SnapIllustration,
} from "./doodles/StepIllustrations";
import { HandUnderline } from "./HandUnderline";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";

const STEPS = [
  {
    title: "Snap.",
    body: "Send Nomi a picture of your grocery receipt.",
    Illustration: SnapIllustration,
  },
  {
    title: "Plan.",
    body: "Get personalized recipes and reminders based on what's in your fridge.",
    Illustration: PlanIllustration,
  },
  {
    title: "Cook.",
    body: "Follow step-by-step cooking instructions and ask Nomi questions along the way.",
    Illustration: CookIllustration,
  },
];

export function HowItWorks() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-title"
      className="scroll-mt-24 px-6 py-24 sm:py-28"
    >
      <Reveal>
        <SectionHeading
          id="how-title"
          eyebrow="How it works"
          title="Three steps. Zero new apps."
          subtitle="Nomi works right inside your text messages, so there's nothing to download, set up, or keep organized."
        />
      </Reveal>

      <ol className="mx-auto mt-16 grid max-w-5xl gap-14 sm:gap-10 md:grid-cols-3">
        {STEPS.map(({ title, body, Illustration }, i) => (
          <li key={title}>
            <Reveal delay={i * 0.1} className="flex flex-col items-center text-center">
              <Illustration />
              <p className="mt-6 text-xs font-extrabold tracking-[0.22em] text-cocoa-soft">
                STEP {i + 1}
              </p>
              <h3 className="mt-1 font-display text-3xl font-semibold text-cocoa">
                {title}
              </h3>
              <p className="mt-2 max-w-[17rem] text-base leading-relaxed text-cocoa-soft">
                {body}
              </p>
            </Reveal>
          </li>
        ))}
      </ol>

      <Reveal className="mx-auto mt-20 max-w-xl text-center">
        <p className="font-display text-2xl font-medium leading-snug text-cocoa sm:text-[1.7rem]">
          No downloads. No logins. No meal-planning spreadsheets.{" "}
          <span className="relative inline-block whitespace-nowrap">
            <span className="relative z-10">Just text Nomi.</span>
            <HandUnderline
              delay={0.3}
              className="-bottom-[0.05em] left-[-3%] z-0 h-[0.4em] w-[106%]"
            />
          </span>
        </p>
      </Reveal>
    </section>
  );
}
