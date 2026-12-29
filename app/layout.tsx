import type { Metadata } from "next";
import { bodySans, podium, preloadFonts } from "./fonts";
import { SITE_URL, SOCIAL_CARD } from "@/lib/site";
import "./globals.css";

const description = "Pick a goal and get Bookchaowalit projects ranked by hand-set rules and your keywords, with every point of every score shown. No machine-learning model.";

export const metadata: Metadata = {
  title: "Ranking Desk | Bookchaowalit",
  description,
  keywords: ["recommendation engine", "rule-based ranking", "bookchaowalit"],
  authors: [{ name: "Bookchaowalit", url: "https://bookchaowalit.com" }],
  creator: "Bookchaowalit",
  metadataBase: new URL(SITE_URL),
  alternates: { canonical: "/" },
  openGraph: { type: "website", locale: "en_US", url: "/", title: "Ranking Desk | Bookchaowalit", description, siteName: "Bookchaowalit", ...SOCIAL_CARD.openGraph },
  twitter: SOCIAL_CARD.twitter,
  robots: { index: true, follow: true },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  preloadFonts(bodySans, podium);
  return (
    <html lang="en" className={`${bodySans.variable} ${podium.variable}`}>
      <body>{children}</body>
    </html>
  );
}
