import type { Metadata } from "next";
import { Footer } from "@/components/Footer";
import { Navbar } from "@/components/Navbar";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy — Nomi",
  description: "How Nomi handles the information you share when joining the waitlist.",
};

const SECTIONS: { title: string; body: React.ReactNode }[] = [
  {
    title: "What we collect",
    body: "When you join the waitlist, we collect your name, email address, phone number, and the date you signed up. We use the phone number so Nomi can reach you by iMessage. If you text Nomi, we also store the preferences, groceries, recipes, and reminders you share in that conversation so she can remember them.",
  },
  {
    title: "How we use it",
    body: "We use your name, email, and phone number only to tell you when your Nomi spot is ready, including by iMessage and email. We won't send spam, and you can ask us to stop at any time.",
  },
  {
    title: "Who we share it with",
    body: "We never sell or rent your information. Your details are stored securely with the infrastructure providers we use to run this website, and only the Nomi team can access them.",
  },
  {
    title: "How long we keep it",
    body: "We keep your email for as long as you're on the waitlist. If you unsubscribe or ask us to delete it, we'll remove it from our list.",
  },
  {
    title: "Your choices",
    body: (
      <>
        You can ask us to see, update, or delete your information at any time
        by emailing{" "}
        <a
          href={`mailto:${site.contactEmail}`}
          className="font-semibold text-cocoa underline decoration-butter decoration-2 underline-offset-4"
        >
          {site.contactEmail}
        </a>
        .
      </>
    ),
  },
  {
    title: "Changes",
    body: "If Nomi's privacy practices change — for example, when the product launches — we'll update this page and let waitlist members know about any important changes.",
  },
];

export default function PrivacyPage() {
  return (
    <>
      <Navbar />
      <main className="px-6 py-16 sm:py-24">
        <article className="mx-auto max-w-2xl">
          <p className="text-xs font-extrabold tracking-[0.22em] text-cocoa-soft">
            PRIVACY POLICY
          </p>
          <h1 className="mt-3 font-display text-4xl font-semibold text-cocoa sm:text-5xl">
            Your info, handled with care.
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-cocoa-soft">
            We&apos;re students too, and we&apos;d want our data treated
            respectfully. Here&apos;s exactly what happens when you join the
            Nomi waitlist.
          </p>
          <div className="mt-12 space-y-10">
            {SECTIONS.map((section) => (
              <section key={section.title}>
                <h2 className="font-display text-2xl font-semibold text-cocoa">
                  {section.title}
                </h2>
                <p className="mt-2 text-base leading-relaxed text-cocoa-soft">
                  {section.body}
                </p>
              </section>
            ))}
          </div>
        </article>
      </main>
      <Footer />
    </>
  );
}
