export type RelatedProject = { name: string; url: string; slug: string; description: string };
export type ProjectCategory = { id: string; label: string; projects: RelatedProject[] };

const devtools = (path: string) => `https://devtools.bookchaowalit.com/${path}`;
const site = (host: string) => `https://${host}.bookchaowalit.com`;

/**
 * The Bookchaowalit project catalog the recommender ranks.
 * Checked 2026-12-11: every URL answers HTTP 200, and none is archived or paused in
 * repository-catalog/registries/vercel-projects.yaml. Sites archived on 2026-12-10 (Vercel project
 * paused, site offline) are left out. The Dev tools paths are served by devtools-suite-web; their
 * older per-tool registry entries are archived twins that redirect to those same paths.
 * Each description is one line. Where the project's own page answered, the wording follows its
 * meta description.
 */
export const PROJECT_CATEGORIES: ProjectCategory[] = [
  {
    id: "productivity",
    label: "Productivity",
    projects: [
      { name: "Pomodoro Timer", url: site("pomodoro-timer"), slug: "pomodoro-timer", description: "Focus and break timer that runs in the tab, with no saved history." },
      { name: "Habit Tracker", url: site("habit-tracker"), slug: "habit-tracker", description: "Tick off small daily habits and see the last 14 days, saved in this browser." },
      { name: "Goal Tracker", url: site("goal-tracker"), slug: "goal-tracker", description: "Break a goal into steps and tick them off, saved in this browser." },
      { name: "Todo Board", url: site("todo-board"), slug: "todo-board", description: "A local, priority-aware todo board." },
    ],
  },
  {
    id: "dev-tools",
    label: "Dev tools",
    projects: [
      { name: "JSON Converter", url: devtools("jsonconverter"), slug: "json-converter", description: "Format JSON and convert simple data between JSON and YAML in the browser." },
      { name: "Base64 Encoder", url: devtools("base64"), slug: "base64", description: "Encode and decode Base64 text in the browser, UTF-8 safe." },
      { name: "Regex Tester", url: devtools("regex"), slug: "regex", description: "Test a JavaScript regular expression against text and see every match." },
      { name: "Hash Generator", url: devtools("hashgen"), slug: "hashgen", description: "Generate SHA fingerprints locally with the Web Crypto API." },
      { name: "Cron Expression", url: devtools("cron"), slug: "cron", description: "Build and explain 5-field cron expressions and preview the next run times." },
      { name: "Diff Checker", url: devtools("diffchecker"), slug: "diffchecker", description: "Compare two texts line by line and highlight additions and removals." },
      { name: "Minifier", url: devtools("minifier"), slug: "minifier", description: "Shrink JS, CSS, HTML or JSON, running entirely in the browser." },
      { name: "URL Encoder", url: devtools("url-encoder"), slug: "url-encoder", description: "Encode and decode URL components in the browser." },
    ],
  },
  {
    id: "content-tools",
    label: "Content tools",
    projects: [
      { name: "Markdown Editor", url: devtools("markdown-editor"), slug: "markdown-editor", description: "Split-pane Markdown editor with a live preview." },
      { name: "Number Converter", url: devtools("number-converter"), slug: "number-converter", description: "Convert integers between binary, octal, decimal and hexadecimal." },
      { name: "Date Calculator", url: devtools("date-calculator"), slug: "date-calculator", description: "Find the difference between dates, or add and subtract days, weeks or months." },
    ],
  },
  {
    id: "webmaster",
    label: "Webmaster",
    projects: [
      { name: "SEO Analyzer", url: site("seo-analyzer"), slug: "seo-analyzer", description: "Paste an HTML snapshot and read six basic on-page SEO checks, no crawl." },
      { name: "Analytics Dashboard", url: site("analytics-dashboard"), slug: "analytics-dashboard", description: "Summarise a CSV export of events in your browser, with nothing uploaded." },
      { name: "Webhook Tester", url: site("webhook-tester"), slug: "webhook-tester", description: "Create a temporary address that captures incoming webhook requests." },
    ],
  },
  {
    id: "communication",
    label: "Communication",
    projects: [
      { name: "Chat Playground", url: site("chat-playground"), slug: "chat-playground", description: "Send one prompt to several AI models and compare the replies side by side." },
    ],
  },
  {
    id: "main",
    label: "Main sites",
    projects: [
      { name: "Portfolio", url: "https://bookchaowalit.com", slug: "portfolio", description: "The owner's main site: background and selected work." },
      { name: "Blog", url: site("techblog"), slug: "techblog", description: "Technical writing on web development, React, Next.js and TypeScript." },
      { name: "DevHub", url: site("devhub"), slug: "devhub", description: "API developer portal to explore and test five MCP APIs, with code examples." },
      { name: "Wiki", url: site("wiki"), slug: "wiki", description: "Technical notes, reference docs and unbuilt ideas, kept as searchable files." },
      { name: "TechSpace", url: site("techspace"), slug: "techspace", description: "A catalogue of the tools used, each with a short write-up." },
      { name: "Tracking", url: site("tracking"), slug: "tracking", description: "Track manga, anime, movies, books and games in one place." },
    ],
  },
];
