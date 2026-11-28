"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/cn";
import { isValidEmail, normalizeEmail } from "@/lib/email";
import { WAITLIST_INPUT_ID, WAITLIST_SECTION_ID } from "@/lib/scroll-to-waitlist";
import { Mascot } from "./Logo";
import { SparkleBurst } from "./SparkleBurst";

type Status = "idle" | "loading" | "success" | "error";

const STORAGE_KEY = "nomi:waitlist-emails";
const NETWORK_ERROR =
  "We couldn't reach the kitchen. Check your connection and try again.";

function readJoinedEmails(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function rememberJoinedEmail(email: string) {
  try {
    const emails = new Set(readJoinedEmails());
    emails.add(email);
    localStorage.setItem(STORAGE_KEY, JSON.stringify([...emails]));
  } catch {
    // Storage can be unavailable (private mode); the server still dedupes.
  }
}

export function WaitlistForm({ className }: { className?: string }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [error, setError] = useState<string | null>(null);
  const [alreadyJoined, setAlreadyJoined] = useState(false);
  const inFlight = useRef(false);
  const joined = useRef(new Set<string>());
  const inputRef = useRef<HTMLInputElement>(null);
  const honeypotRef = useRef<HTMLInputElement>(null);
  const errorId = useId();
  const labelId = useId();

  useEffect(() => {
    readJoinedEmails().forEach((e) => joined.current.add(e));
  }, []);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;

    const normalized = normalizeEmail(inputRef.current?.value ?? email);
    if (!isValidEmail(normalized)) {
      setStatus("error");
      setError(
        normalized
          ? "Hmm, that email doesn't look quite right."
          : "Please enter your email address.",
      );
      inputRef.current?.focus();
      return;
    }

    if (joined.current.has(normalized)) {
      setAlreadyJoined(true);
      setStatus("success");
      return;
    }

    inFlight.current = true;
    setStatus("loading");
    setError(null);

    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: normalized,
          company: honeypotRef.current?.value ?? "",
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(
          typeof data.error === "string"
            ? data.error
            : "Something went wrong. Please try again.",
        );
      }

      joined.current.add(normalized);
      rememberJoinedEmail(normalized);
      setAlreadyJoined(Boolean(data.alreadyJoined));
      setStatus("success");
    } catch (err) {
      setStatus("error");
      setError(
        err instanceof TypeError || !(err instanceof Error)
          ? NETWORK_ERROR
          : err.message,
      );
    } finally {
      inFlight.current = false;
    }
  }

  function reset() {
    setEmail("");
    setStatus("idle");
    setError(null);
    setAlreadyJoined(false);
    requestAnimationFrame(() => inputRef.current?.focus());
  }

  const isLoading = status === "loading";
  const showError = status === "error" && error;

  return (
    <div
      id={WAITLIST_SECTION_ID}
      className={cn("relative min-h-34 scroll-mt-28", className)}
    >
      <AnimatePresence mode="wait" initial={false}>
        {status === "success" ? (
          <motion.div
            key="success"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.4, ease: [0.2, 0.7, 0.2, 1] }}
            className="flex flex-col items-center gap-3 pb-6 pt-3 text-center sm:flex-row sm:justify-center sm:gap-5 sm:text-left"
          >
            <div className="relative shrink-0">
              {!alreadyJoined && <SparkleBurst />}
              <Mascot className="h-20 animate-nomi-bounce" sizes="80px" />
            </div>
            <div>
              <p className="font-display text-2xl font-semibold text-cocoa">
                {alreadyJoined ? "You're already on the list!" : "You're on the list!"}
              </p>
              <p className="mt-0.5 text-base text-cocoa-soft">
                Nomi can&apos;t wait to cook with you.
              </p>
              <button
                type="button"
                onClick={reset}
                className="mt-2 rounded-md text-sm font-semibold text-cocoa-soft underline decoration-butter decoration-2 underline-offset-4 transition-colors hover:text-cocoa focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-butter/60"
              >
                Add another email
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            noValidate
            onSubmit={handleSubmit}
            aria-labelledby={labelId}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3 }}
          >
            <label
              id={labelId}
              htmlFor={WAITLIST_INPUT_ID}
              className="mb-3 block text-center text-[15px] font-bold text-cocoa sm:pl-5 sm:text-left"
            >
              Be among the first to cook with Nomi!
            </label>

            <div className="flex flex-col gap-2.5 sm:flex-row">
              <input
                ref={inputRef}
                id={WAITLIST_INPUT_ID}
                type="email"
                name="email"
                inputMode="email"
                autoComplete="email"
                placeholder="Enter your email"
                value={email}
                disabled={isLoading}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (status === "error") {
                    setStatus("idle");
                    setError(null);
                  }
                }}
                aria-invalid={Boolean(showError)}
                aria-describedby={showError ? errorId : undefined}
                className={cn(
                  "h-12 w-full min-w-0 shrink-0 rounded-full sm:flex-1 border-[1.5px] bg-white px-5 text-base text-cocoa outline-none transition",
                  "placeholder:text-cocoa-soft/75 focus:ring-4 disabled:opacity-60",
                  showError
                    ? "border-[#d9776f] focus:ring-blush/50"
                    : "border-cocoa/15 hover:border-cocoa/30 focus:border-cocoa/40 focus:ring-butter/45",
                )}
              />

              {/* Honeypot: hidden from people, tempting to bots. */}
              <input
                ref={honeypotRef}
                type="text"
                name="company"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                className="absolute -left-[9999px] size-px opacity-0"
              />

              <motion.button
                type="submit"
                disabled={isLoading}
                whileHover={isLoading ? undefined : { y: -2 }}
                whileTap={isLoading ? undefined : { scale: 0.97 }}
                transition={{ type: "spring", stiffness: 400, damping: 22 }}
                className={cn(
                  "inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-butter px-6 font-display text-base font-semibold text-cocoa",
                  "transition-colors hover:bg-butter-deep outline-none focus-visible:ring-4 focus-visible:ring-cocoa/25",
                  "disabled:cursor-wait disabled:opacity-80",
                )}
              >
                {isLoading ? (
                  <>
                    <span
                      aria-hidden="true"
                      className="size-4 animate-spin rounded-full border-2 border-cocoa/30 border-t-cocoa"
                    />
                    Joining…
                  </>
                ) : (
                  "Join the waitlist"
                )}
              </motion.button>
            </div>

            <div className="min-h-7 pt-2 sm:pl-5" aria-live="polite">
              <AnimatePresence>
                {showError && (
                  <motion.p
                    id={errorId}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="text-center text-sm font-semibold text-[#b5524a] sm:text-left"
                  >
                    {error}
                  </motion.p>
                )}
              </AnimatePresence>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
