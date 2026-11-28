"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/cn";
import { site } from "@/lib/site";
import { Reveal } from "./Reveal";
import { SectionHeading } from "./SectionHeading";

const FAQS: { question: string; answer: React.ReactNode }[] = [
  {
    question: "What exactly is Nomi?",
    answer:
      "Nomi is an AI cooking companion that lives in your text messages. Send it a photo of your grocery receipt and it keeps track of what's in your kitchen, nudges you before food goes bad, suggests recipes you can actually make, and walks you through cooking them.",
  },
  {
    question: "Do I need to download an app?",
    answer:
      "Nope! Nomi works through text messages, so there's nothing new to install, set up, or keep organized. If you can send a text, you can cook with Nomi.",
  },
  {
    question: "Who is Nomi for?",
    answer:
      "We're starting with university students — anyone juggling classes, a tight budget, and a shared fridge. That said, anyone who wants to waste less food and eat a little better is welcome on the waitlist.",
  },
  {
    question: "How much will Nomi cost?",
    answer:
      "We're still working that out, and we're committed to keeping Nomi student-budget friendly. People on the waitlist will hear about pricing first.",
  },
  {
    question: "When can I start using Nomi?",
    answer:
      "We're opening Nomi up to small groups of early testers first. Join the waitlist and we'll email you as soon as your spot is ready.",
  },
  {
    question: "What will you do with my information?",
    answer: (
      <>
        We&apos;ll only use your name, email, and phone number to send you
        updates about Nomi and your invite, including by iMessage.
        We never sell your information, and you can ask us to remove you at any
        time. Read our{" "}
        <Link
          href="/privacy"
          className="font-semibold text-cocoa underline decoration-butter decoration-2 underline-offset-4"
        >
          privacy policy
        </Link>
        .
      </>
    ),
  },
];

function FaqItem({
  question,
  answer,
  open,
  onToggle,
}: {
  question: string;
  answer: React.ReactNode;
  open: boolean;
  onToggle: () => void;
}) {
  const id = useId();
  const buttonId = `${id}-button`;
  const panelId = `${id}-panel`;

  return (
    <li className="border-b border-cocoa/10">
      <h3>
        <button
          id={buttonId}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          className="group flex w-full items-center justify-between gap-6 rounded-lg py-5 text-left font-display text-lg font-medium text-cocoa outline-none focus-visible:ring-4 focus-visible:ring-butter/60 sm:text-xl"
        >
          {question}
          <span
            aria-hidden="true"
            className={cn(
              "grid size-8 shrink-0 place-items-center rounded-full transition-[background-color,transform] duration-300",
              open ? "rotate-45 bg-butter" : "bg-cocoa/5 group-hover:bg-butter/60",
            )}
          >
            <svg
              viewBox="0 0 16 16"
              className="size-3.5"
              stroke="currentColor"
              strokeWidth={2.2}
              strokeLinecap="round"
            >
              <path d="M8 3v10M3 8h10" />
            </svg>
          </span>
        </button>
      </h3>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={panelId}
            role="region"
            aria-labelledby={buttonId}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.2, 0.7, 0.2, 1] }}
            className="overflow-hidden"
          >
            <p className="max-w-2xl pb-6 pr-12 text-base leading-relaxed text-cocoa-soft">
              {answer}
            </p>
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
}

export function FAQ() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      aria-labelledby="faq-title"
      className="scroll-mt-24 px-6 py-24 sm:py-28"
    >
      <div className="mx-auto max-w-3xl">
        <Reveal>
          <SectionHeading id="faq-title" eyebrow="FAQ" title="Questions? We've got answers." />
        </Reveal>
        <Reveal delay={0.1}>
          <ul className="mt-12 border-t border-cocoa/10">
            {FAQS.map((faq, i) => (
              <FaqItem
                key={faq.question}
                {...faq}
                open={openIndex === i}
                onToggle={() => setOpenIndex(openIndex === i ? null : i)}
              />
            ))}
          </ul>
          <p className="mt-8 text-center text-base text-cocoa-soft">
            Still hungry for answers? Email us at{" "}
            <a
              href={`mailto:${site.contactEmail}`}
              className="font-semibold text-cocoa underline decoration-butter decoration-2 underline-offset-4"
            >
              {site.contactEmail}
            </a>
          </p>
        </Reveal>
      </div>
    </section>
  );
}
