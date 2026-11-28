# Nomi

Waitlist landing page for **Nomi**, an AI grocery and cooking companion for university students.

Built with Next.js (App Router), TypeScript, Tailwind CSS v4, and Framer Motion.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Waitlist storage

Signups are posted to `POST /api/waitlist` and saved in a real database. Emails are trimmed and lowercased, and the `email` column is unique, so the same person can't join twice.

| Environment | Storage |
| --- | --- |
| `DATABASE_URL` set | Postgres (e.g. Neon, Supabase, Vercel Postgres). The `waitlist` table is created automatically. |
| No `DATABASE_URL` | SQLite file at `data/waitlist.db` (override with `WAITLIST_DB_PATH`). |

SQLite is great for local development or a long-running server (VPS, Railway, Fly with a volume). On serverless hosts like Vercel the filesystem isn't persistent, so set `DATABASE_URL` there.

View local signups:

```bash
sqlite3 data/waitlist.db "select email, created_at from waitlist order by created_at;"
```

Copy `.env.example` to `.env.local` to configure the database and site URL.

## Project layout

- `app/` – pages (`/`, `/privacy`), the waitlist API route, and favicons
- `components/` – page sections (`Hero`, `MeetNomi`, `HowItWorks`, `FAQ`, `Footer`) and UI pieces (`Navbar`, `WaitlistForm`, `SparkleBurst`, …)
- `components/doodles/` – hand-drawn SVG kitchen illustrations and the hero corner layouts
- `lib/` – site config (contact email, nav links), email validation, and the database layer
- `scripts/extract-mascot.mjs` – regenerates `public/nomi-mascot.png` and the app icons from `assets/nomi-original.png`, stripping the wordmark and keeping transparency

## Editing content

- Contact email, nav links, and site URL live in `lib/site.ts`.
- FAQ entries are at the top of `components/FAQ.tsx`.
- Doodle positions for the hero corners are in `components/doodles/HeroDoodles.tsx` (percent-based, so they scale per breakpoint).
