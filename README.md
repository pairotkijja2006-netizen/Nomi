# Nomi

Waitlist landing page for **Nomi**, an AI grocery and cooking companion for university students.

Built with Next.js (App Router), TypeScript, Tailwind CSS v4, and Framer Motion.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Waitlist: Firestore + welcome email

Signups are posted to `POST /api/waitlist`, which:

1. Saves the name, email, and phone number to the `waitlist` collection in the `nomi-5df76` Firestore database. The document ID is a SHA-256 hash of the email, and the phone number is stored separately, so neither can be used twice.
2. For new signups only, sends a welcome email over SMTP after the response is returned, so the form stays fast. If sending fails, the signup is still saved and the error is logged.

### One-time setup

**1. Deploy the Firestore security rules** (`firestore.rules`). Until you do, Firestore rejects every write.

```bash
npx firebase-tools@latest login
npm run deploy:rules
```

Or paste the contents of `firestore.rules` into Firebase console → Firestore Database → Rules → Publish.

The rules let visitors add themselves (email + server timestamp only) but never list, edit, or delete entries. View signups in Firebase console → Firestore Database → `waitlist`.

**2. Configure email.** Copy `.env.example` to `.env.local` and fill in an SMTP account. The quickest option is Gmail with an [App Password](https://myaccount.google.com/apppasswords) (requires 2-Step Verification). Any SMTP provider works, e.g. Resend, SendGrid, or Brevo. Without SMTP settings, signups are still saved and the email is skipped with a warning in the server logs.

Set the same environment variables on your host when you deploy, plus `NEXT_PUBLIC_SITE_URL` so the mascot image appears in emails.

## Project layout

- `app/` – pages (`/`, `/privacy`), the waitlist API route, and favicons
- `components/` – page sections (`Hero`, `MeetNomi`, `HowItWorks`, `FAQ`, `Footer`) and UI pieces (`Navbar`, `WaitlistForm`, `SparkleBurst`, …)
- `components/doodles/` – hand-drawn SVG kitchen illustrations and the hero corner layouts
- `lib/` – site config (contact email, nav links), email validation, Firebase setup (`firebase.ts`), Firestore writes (`waitlist-store.ts`), and the welcome email (`welcome-email.ts`)
- `firestore.rules` – Firestore security rules for the `waitlist` collection
- `scripts/extract-mascot.mjs` – regenerates `public/nomi-mascot.png` and the app icons from `assets/nomi-original.png`, stripping the wordmark and keeping transparency

## Editing content

- Contact email, nav links, and site URL live in `lib/site.ts`.
- FAQ entries are at the top of `components/FAQ.tsx`.
- The welcome email's wording and design are in `lib/welcome-email.ts`.
- Doodle positions for the hero corners are in `components/doodles/HeroDoodles.tsx` (percent-based, so they scale per breakpoint).
