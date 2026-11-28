import { Mascot } from "./Logo";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";

function Bubble({
  from,
  children,
}: {
  from: "you" | "nomi";
  children: React.ReactNode;
}) {
  return from === "you" ? (
    <div className="ml-auto max-w-[80%] rounded-3xl rounded-br-md bg-butter px-4 py-2.5 text-[15px] font-semibold text-cocoa">
      {children}
    </div>
  ) : (
    <div className="max-w-[85%] rounded-3xl rounded-bl-md border-[1.5px] border-cocoa/12 bg-white px-4 py-2.5 text-[15px] text-cocoa">
      {children}
    </div>
  );
}

function ReceiptThumb() {
  return (
    <svg
      viewBox="0 0 24 30"
      className="h-7 w-auto shrink-0"
      fill="#fff"
      stroke="#59392E"
      strokeWidth={1.6}
      strokeLinejoin="round"
      strokeLinecap="round"
      aria-hidden="true"
    >
      <path d="M3 2h18v25l-3-2-3 2-3-2-3 2-3-2-3 2z" />
      <path d="M7 8h10M7 12h7M7 16h9" fill="none" />
    </svg>
  );
}

function ChatPreview() {
  return (
    <figure
      aria-label="Example conversation with Nomi"
      className="relative mx-auto w-full max-w-sm"
    >
      <div className="flex flex-col gap-2.5">
        <Bubble from="you">
          <span className="flex items-center gap-2.5">
            <ReceiptThumb />
            just went grocery shopping!
          </span>
        </Bubble>
        <div className="flex items-end gap-2">
          <Mascot className="mb-0.5 h-9 shrink-0" sizes="40px" />
          <div className="flex flex-col gap-2">
            <Bubble from="nomi">
              Yum! I added 12 items to your kitchen. Heads up — your spinach
              is best before Thursday.
            </Bubble>
            <Bubble from="nomi">
              Want to make a 15-minute garlic spinach pasta tonight?
            </Bubble>
          </div>
        </div>
        <Bubble from="you">yes please!!</Bubble>
      </div>
      <figcaption className="mt-4 text-center text-xs font-semibold text-cocoa-soft">
        A peek at texting with Nomi
      </figcaption>
    </figure>
  );
}

export function MeetNomi() {
  return (
    <section
      id="about"
      aria-labelledby="about-title"
      className="scroll-mt-24 px-6 py-24 sm:py-32"
    >
      <div className="mx-auto grid max-w-5xl items-center gap-14 md:grid-cols-[1.1fr_1fr] md:gap-16">
        <Reveal>
          <SectionHeading
            id="about-title"
            eyebrow="Meet Nomi"
            title="Your kitchen sidekick, right in your texts."
            align="left"
          />
          <p className="mt-5 text-lg leading-relaxed text-cocoa-soft">
            Nomi is an AI cooking companion that lives in your messages. Simply
            send Nomi a picture of your grocery receipt, and it helps you
            manage your ingredients, reminds you before food goes bad,
            recommends personalized recipes, and guides you through cooking.
          </p>
          <p className="mt-5 text-lg font-bold leading-relaxed text-cocoa">
            No new app to download. No complicated dashboards to manage. Just
            text Nomi like you&apos;d text a friend.
          </p>
        </Reveal>
        <Reveal delay={0.1}>
          <ChatPreview />
        </Reveal>
      </div>
    </section>
  );
}
