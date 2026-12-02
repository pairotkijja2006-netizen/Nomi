"use client";

import { useId, useRef, useState } from "react";
import { cn } from "@/lib/cn";

type Status = "idle" | "loading" | "success" | "error";

function fieldClass(invalid: boolean) {
  return cn(
    "w-full border-[1.5px] bg-white text-base text-cocoa outline-none transition",
    "placeholder:text-cocoa-soft/75 focus:ring-4 disabled:opacity-60",
    invalid
      ? "border-[#d9776f] focus:ring-blush/50"
      : "border-cocoa/15 hover:border-cocoa/30 focus:border-cocoa/40 focus:ring-butter/45",
  );
}

export function FeedbackForm() {
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const isLoading = status === "loading";

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const cleanMessage = message.trim();
    if (cleanMessage.length < 2) {
      setStatus("error");
      setError("Write a short note first.");
      return;
    }
    setStatus("loading");
    setError(null);
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          name: "",
          message: cleanMessage,
          company: honeypotRef.current?.value ?? "",
        }),
      });
      const body = (await response.json()) as { error?: string };
      if (!response.ok) {
        setStatus("error");
        setError(body.error || "Something went wrong. Please try again.");
        return;
      }
      setMessage("");
      setStatus("success");
    } catch {
      setStatus("error");
      setError("We couldn't reach the kitchen. Check your connection and try again.");
    }
  }

  return (
    <section id="feedback" className="relative z-10 mx-auto w-full max-w-xl px-6 pb-16">
      <h2 className="text-center font-display text-3xl font-semibold text-cocoa">Tell us what you think</h2>
      <p className="mx-auto mt-2 max-w-md text-center text-base leading-relaxed text-cocoa-soft">
        We read every single piece of feedback, so feel free to tell us what you think of the idea.
      </p>
      {status === "success" ? (
        <p className="mt-6 text-center text-lg font-semibold text-cocoa" role="status">
          Thank you. We read this.
        </p>
      ) : (
        <form className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap" onSubmit={(event) => void onSubmit(event)}>
          <label className="sr-only" htmlFor="feedback-message">
            Feedback
          </label>
          <input
            id="feedback-message"
            type="text"
            name="message"
            required
            maxLength={280}
            placeholder="Write a short note about the idea"
            value={message}
            disabled={isLoading}
            onChange={(event) => {
              setMessage(event.target.value);
              if (status === "error") setStatus("idle");
            }}
            aria-invalid={status === "error"}
            aria-describedby={status === "error" ? errorId : undefined}
            className={cn(fieldClass(status === "error"), "h-12 flex-1 rounded-full px-5")}
          />
          <input
            ref={honeypotRef}
            type="text"
            name="company"
            tabIndex={-1}
            autoComplete="off"
            aria-hidden="true"
            className="absolute -left-[9999px] size-px opacity-0"
          />
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex h-12 shrink-0 items-center justify-center rounded-full bg-cocoa px-6 font-display text-base font-semibold text-cream transition-colors hover:bg-cocoa/90 disabled:cursor-wait disabled:opacity-80"
          >
            {isLoading ? "Sending…" : "Send"}
          </button>
          {error && (
            <p id={errorId} className="text-center text-sm font-semibold text-[#b5524a] sm:basis-full" role="status">
              {error}
            </p>
          )}
        </form>
      )}
    </section>
  );
}
