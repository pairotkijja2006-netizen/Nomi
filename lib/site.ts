export const site = {
  name: "Nomi",
  title: "Nomi — Less waste. More taste.",
  description:
    "Your personal AI cooking companion that helps you waste less food, discover delicious recipes, and build healthier eating habits — all through a simple text.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  contactEmail: "hello@nomi.app",
  copyrightYear: 2026,
  nav: [
    { label: "About", href: "/#about" },
    { label: "How It Works", href: "/#how-it-works" },
    { label: "FAQ", href: "/#faq" },
  ],
} as const;
