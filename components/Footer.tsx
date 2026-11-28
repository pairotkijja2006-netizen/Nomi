import Link from "next/link";
import { site } from "@/lib/site";
import { Logo } from "./Logo";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-cocoa/10 px-6 py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 text-center sm:flex-row sm:justify-between sm:text-left">
        <div className="flex flex-col items-center gap-2 sm:items-start">
          <Logo size="sm" />
          <p className="text-sm text-cocoa-soft">
            © {site.copyrightYear} Nomi. Made by students, for students.
          </p>
        </div>
        <nav aria-label="Footer" className="flex flex-col items-center gap-3 text-sm font-semibold text-cocoa-soft sm:flex-row sm:gap-8">
          <a
            href={`mailto:${site.contactEmail}`}
            className="rounded transition-colors hover:text-cocoa focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-butter/60"
          >
            {site.contactEmail}
          </a>
          <Link
            href="/privacy"
            className="rounded transition-colors hover:text-cocoa focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-butter/60"
          >
            Privacy Policy
          </Link>
        </nav>
      </div>
    </footer>
  );
}
