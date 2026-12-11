import Link from "next/link";
import { AppFoot, AppTop } from "@/components/app-shell";

const SOURCE_URL = "https://github.com/bookchaowalit-ai/ai-recommendation-engine-web";

// Not-found page keeps the same skip link and main landmark as the home page (ADR-0007 design floor).
export default function NotFound() {
  return (
    <div className="as">
      <a className="as-skip" href="#main">Skip to content</a>
      <AppTop name="Ranking Desk" tagline="Rule-based picks, with the working shown" />
      <main id="main">
        <h1>Page not found</h1>
        <p>This page does not exist. <Link href="/">Back to the ranking desk</Link></p>
      </main>
      <AppFoot source={SOURCE_URL} />
    </div>
  );
}
