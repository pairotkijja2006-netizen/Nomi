export const WAITLIST_SECTION_ID = "waitlist";
export const WAITLIST_INPUT_ID = "waitlist-email";

/** Scrolls to the signup form and focuses the email field. Returns false if the form isn't on this page. */
export function scrollToWaitlist(): boolean {
  const section = document.getElementById(WAITLIST_SECTION_ID);
  if (!section) return false;

  const reduceMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  ).matches;
  section.scrollIntoView({
    behavior: reduceMotion ? "auto" : "smooth",
    block: "center",
  });

  const input = document.getElementById(WAITLIST_INPUT_ID);
  window.setTimeout(
    () => input?.focus({ preventScroll: true }),
    reduceMotion ? 0 : 500,
  );
  return true;
}
