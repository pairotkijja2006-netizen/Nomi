import type { Metadata, Viewport } from "next";
import { Fredoka, Nunito } from "next/font/google";
import { MotionProvider } from "@/components/MotionProvider";
import { WobbleFilter } from "@/components/doodles/WobbleFilter";
import { site } from "@/lib/site";
import "./globals.css";

const fredoka = Fredoka({
  variable: "--font-fredoka",
  subsets: ["latin"],
});

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: site.title,
  description: site.description,
  openGraph: {
    title: site.title,
    description: site.description,
    siteName: site.name,
    images: [{ url: "/nomi-mascot.png", width: 840, height: 907, alt: "Nomi" }],
    type: "website",
  },
  twitter: {
    card: "summary",
    title: site.title,
    description: site.description,
    images: ["/nomi-mascot.png"],
  },
};

export const viewport: Viewport = {
  themeColor: "#FFFCF7",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${fredoka.variable} ${nunito.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col font-sans">
        <WobbleFilter />
        <MotionProvider>{children}</MotionProvider>
      </body>
    </html>
  );
}
