"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { cn } from "@/lib/cn";
import { isValidEmail, normalizeEmail } from "@/lib/email";
import { isValidName, normalizeName } from "@/lib/name";
import { COUNTRIES, DEFAULT_COUNTRY_ID } from "@/lib/countries";
import { combinePhone, formatNationalNumber, isValidPhone } from "@/lib/phone";
import { WAITLIST_INPUT_ID, WAITLIST_SECTION_ID } from "@/lib/scroll-to-waitlist";
import { Mascot } from "./Logo";
import { SparkleBurst } from "./SparkleBurst";

type Status = "idle" | "loading" | "success" | "error";

const STORAGE_KEY = "nomi:waitlist-emails";
const NETWORK_ERROR =
  "We couldn't reach the kitchen. Check your connection and try again.";

function fieldClass(invalid: boolean) {
  return cn(
    "h-12 w-full rounded-full border-[1.5px] bg-white px-5 text-base text-cocoa outline-none transition",
    "placeholder:text-cocoa-soft/75 focus:ring-4 disabled:opacity-60",
    invalid
      ? "border-[#d9776f] focus:ring-blush/50"
      : "border-cocoa/15 hover:border-cocoa/30 focus:border-cocoa/40 focus:ring-butter/45",
  );
}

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
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [country, setCountry] = useState(DEFAULT_COUNTRY_ID);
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

    const form = event.currentTarget;
    const normalizedName = normalizeName(
      (form.elements.namedItem("name") as HTMLInputElement | null)?.value ?? name,
    );
    const normalized = normalizeEmail(
      (form.elements.namedItem("email") as HTMLInputElement | null)?.value ?? email,
    );
    const selectedCountry =
      (form.elements.namedItem("country") as HTMLSelectElement | null)?.value ??
      country;
    const normalizedPhone = combinePhone(
      selectedCountry,
      (form.elements.namedItem("phone") as HTMLInputElement | null)?.value ?? phone,
    );
    if (!isValidName(normalizedName)) {
      setStatus("error");
      setError("Please enter your name.");
      inputRef.current?.focus();
      return;
    }
    if (normalized && !isValidEmail(normalized)) {
      setStatus("error");
      setError("Hmm, that email doesn't look quite right.");
      return;
    }
    if (!isValidPhone(normalizedPhone)) {
      setStatus("error");
      setError(
        normalizedPhone
          ? "Hmm, that phone number doesn't look quite right."
          : "Please enter your phone number.",
      );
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
          name: normalizedName,
          email: normalized,
          country: selectedCountry,
          phone:
            (form.elements.namedItem("phone") as HTMLInputElement | null)?.value ??
            phone,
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
      joined.current.add(normalizedPhone);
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
    setName("");
    setEmail("");
    setPhone("");
    setCountry(DEFAULT_COUNTRY_ID);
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
                Add someone else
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
              className="mb-3 block text-center text-[15px] font-bold text-cocoa"
            >
              Be among the first to cook with Nomi!
            </label>

            <div className="flex flex-col gap-2.5">
              <input
                ref={inputRef}
                id={WAITLIST_INPUT_ID}
                type="text"
                name="name"
                autoComplete="name"
                placeholder="Your name"
                value={name}
                disabled={isLoading}
                onChange={(e) => {
                  setName(e.target.value);
                  if (status === "error") {
                    setStatus("idle");
                    setError(null);
                  }
                }}
                aria-invalid={Boolean(showError)}
                aria-describedby={showError ? errorId : undefined}
                className={fieldClass(Boolean(showError))}
              />
              <input
                type="email"
                name="email"
                inputMode="email"
                autoComplete="email"
                placeholder="Email (optional)"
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
                className={fieldClass(Boolean(showError))}
              />
              <div
                className={cn(
                  "flex h-12 items-center rounded-full border-[1.5px] bg-white focus-within:ring-4",
                  showError
                    ? "border-[#d9776f] focus-within:ring-blush/50"
                    : "border-cocoa/15 focus-within:border-cocoa/40 focus-within:ring-butter/45",
                )}
              >
                <select
                  name="country"
                  aria-label="Country code"
                  autoComplete="tel-country-code"
                  value={country}
                  disabled={isLoading}
                  onChange={(e) => {
                    const next = e.target.value;
                    setCountry(next);
                    const dial = COUNTRIES.find((item) => item.id === next)?.dial ?? "1";
                    setPhone((current) => formatNationalNumber(dial, current));
                  }}
                  className="h-full w-[6.5rem] shrink-0 appearance-none bg-transparent bg-[length:10px] bg-[right_0.4rem_center] bg-no-repeat pl-4 pr-5 text-base font-bold text-cocoa outline-none disabled:opacity-60 bg-[url('data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 viewBox=%270 0 12 8%27%3E%3Cpath d=%27M1 1.5 6 6.5 11 1.5%27 fill=%27none%27 stroke=%27%2359392E%27 stroke-width=%271.6%27 stroke-linecap=%27round%27 stroke-linejoin=%27round%27/%3E%3C/svg%3E')]"
                >
                  {COUNTRIES.map((item) => (
                    <option key={item.id} value={item.id}>
                      +{item.dial}
                      {item.dial === "1" ? ` ${item.id}` : ""}
                    </option>
                  ))}
                </select>
                <input
                  type="tel"
                  name="phone"
                  inputMode="tel"
                  autoComplete="tel-national"
                  placeholder={
                    COUNTRIES.find((item) => item.id === country)?.dial === "1"
                      ? "(604) 555-1234"
                      : "Phone number"
                  }
                  value={phone}
                  disabled={isLoading}
                  onChange={(e) => {
                    const dial = COUNTRIES.find((item) => item.id === country)?.dial ?? "1";
                    setPhone(formatNationalNumber(dial, e.target.value));
                    if (status === "error") {
                      setStatus("idle");
                      setError(null);
                    }
                  }}
                  aria-invalid={Boolean(showError)}
                  aria-describedby={showError ? errorId : undefined}
                  className="h-full min-w-0 flex-1 bg-transparent pr-5 text-base text-cocoa outline-none placeholder:text-cocoa-soft/75 disabled:opacity-60"
                />
              </div>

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
                  "inline-flex h-12 w-full items-center justify-center gap-2 rounded-full bg-butter px-6 font-display text-base font-semibold text-cocoa",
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

            <div className="min-h-7 pt-2" aria-live="polite">
              <AnimatePresence>
                {showError && (
                  <motion.p
                    id={errorId}
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    className="text-center text-sm font-semibold text-[#b5524a]"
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
