import type { Metadata } from "next";
import { Big_Shoulders, Public_Sans } from "next/font/google";
import { SITE_URL, SOCIAL_CARD } from "@/lib/site";
import "./globals.css";

// The font variables sit on <html>: the App shell tokens live on :root and read them from there.
// Public Sans carries the reading text; Big Shoulders, a tall scoreboard face, sets the titles, ranks and scores.
const bodySans = Public_Sans({ variable: "--font-rd-body", subsets: ["latin"] });
const podium = Big_Shoulders({ variable: "--font-rd-display", subsets: ["latin"], weight: ["700", "800"] });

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
  return (
    <html lang="en" className={`${bodySans.variable} ${podium.variable}`}>
      <body>{children}</body>
    </html>
  );
}
