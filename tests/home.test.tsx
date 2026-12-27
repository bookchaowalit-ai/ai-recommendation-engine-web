// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import Home from "@/app/page";
import RootLayout from "@/app/layout";
import { CATEGORY_WEIGHTS } from "@/lib/rank";
import { PROJECT_CATEGORIES } from "@/lib/related-projects";

vi.mock("next/font/google", () => ({ Public_Sans: () => ({ variable: "font-body" }), Big_Shoulders: () => ({ variable: "font-display" }) }));
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root;
let host: HTMLDivElement;
const $ = <T extends Element = HTMLElement>(selector: string) => host.querySelector(selector) as T | null;
const brief = (label: string) => [...host.querySelectorAll(".as-lists button")].find((b) => b.textContent?.startsWith(label)) as HTMLButtonElement;
const press = (el: Element) => act(() => { el.dispatchEvent(new MouseEvent("click", { bubbles: true })); });
const search = (value: string) => {
  const input = $('input[type="search"]') as HTMLInputElement;
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
};
const picks = () => [...host.querySelectorAll(".rd-row h3")].map((h) => h.textContent);
const rows = () => [...host.querySelectorAll(".rd-row")] as HTMLElement[];
const scores = () => [...host.querySelectorAll(".rd-row .as-pill")].map((pill) => pill.textContent);

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root.render(<Home />));
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

describe("Ranking Desk on the App shell", () => {
  it("opens on Make with two keywords, and the picks score differently", () => {
    expect($("h1")?.textContent).toBe("Find a practical next move");
    expect(brief("Make").getAttribute("aria-current")).toBe("true");
    expect(($('input[type="search"]') as HTMLInputElement).value).toBe("json encoder");
    expect(picks()).toEqual(["Base64 Encoder", "JSON Converter", "URL Encoder", "Cron Expression", "Date Calculator"]);
    expect(scores()).toEqual(["Score 7", "Score 7", "Score 7", "Score 3", "Score 3"]);
    expect(new Set(scores()).size).toBeGreaterThan(1);
    expect($(".rd-row a")?.getAttribute("href")).toBe("https://devtools.bookchaowalit.com/base64");
    expect($(".rd-row a")?.getAttribute("target")).toBeNull();
    expect(host.textContent).toContain("not a model");
    expect(host.textContent).toContain("catalog of 25 projects");
  });

  it("shows each pick's description and category under its name", () => {
    expect(rows()[0].querySelector(".rd-desc")?.textContent).toBe("Encode and decode Base64 text in the browser, UTF-8 safe.");
    expect(rows()[0].querySelector(".rd-cat")?.textContent).toBe("Dev tools");
    expect(rows()[4].querySelector(".rd-cat")?.textContent).toBe("Content tools");
  });

  it("lists the signals behind each score and the signals add up to the score", () => {
    const signals = (row: HTMLElement) => [...row.querySelectorAll(".rd-why li")].map((li) => li.textContent);
    expect(signals(rows()[0])).toEqual(["Dev tools × make+3", "matches “encoder”+4"]);
    expect(signals(rows()[1])).toEqual(["Dev tools × make+3", "matches “json”+4"]);
    expect(signals(rows()[3])).toEqual(["Dev tools × make+3"]);
    rows().forEach((row, index) => {
      const sumText = row.querySelector(".rd-sum")!.textContent!;
      expect(sumText).toMatch(/^Total: [\d +]+ = \d+$/);
      const [parts, total] = sumText.replace("Total: ", "").split(" = ");
      expect(parts.split(" + ").reduce((sum, points) => sum + Number(points), 0)).toBe(Number(total));
      expect(Number(total)).toBe(Number(scores()[index]!.replace("Score ", "")));
    });
  });

  it("states the tie-break on every tied row", () => {
    // Base64 Encoder, JSON Converter and URL Encoder share 7; Cron Expression and Date Calculator share 3 with the other Make projects.
    expect(rows()[0].querySelector(".rd-tie")?.textContent).toBe("Tied at 7 with 2 others; listed A to Z.");
    expect(rows()[3].querySelector(".rd-tie")?.textContent).toBe("Tied at 3 with 7 others; listed A to Z.");
    expect(host.textContent).toContain("Projects with the same score are listed A to Z by name");
  });

  it("switches the brief and the weights in the scoring note", () => {
    press(brief("Ship"));
    expect(brief("Ship").getAttribute("aria-current")).toBe("true");
    expect($("h1")?.textContent).toBe("Find the next thing to finish");
    expect($(".as-section")?.textContent).toContain("For ship: Productivity 3 · Dev tools 1");
  });

  it("boosts keyword matches, counts per brief and offers a way out of an empty result", () => {
    search("regex");
    expect(picks()[0]).toBe("Regex Tester");
    expect(rows()[0].querySelector(".rd-why")?.textContent).toBe("Dev tools × make+3matches “regex”+4");
    expect($(".as-head p")?.textContent).toContain("with “regex”");
    search("zzzz");
    // An unknown keyword adds nothing: Make still lists five picks from its category, and every brief counts all the
    // projects it can rank (not just the five shown), so the counts tell the briefs apart.
    expect(picks()).toHaveLength(5);
    expect(scores()).toEqual(["Score 3", "Score 3", "Score 3", "Score 3", "Score 3"]);
    const eligible = (intent: "learn" | "make" | "ship") => PROJECT_CATEGORIES.filter((c) => (CATEGORY_WEIGHTS[c.id]?.[intent] ?? 0) > 0).reduce((sum, c) => sum + c.projects.length, 0);
    expect([...host.querySelectorAll(".as-lists .as-count")].map((c) => c.textContent)).toEqual([eligible("learn"), eligible("make"), eligible("ship")].map(String));
  });

  it("shows the empty state when nothing scores and clears the keywords from it", async () => {
    const rank = await import("@/lib/rank");
    const spy = vi.spyOn(rank, "rank").mockReturnValue([]);
    act(() => root.render(<Home />));
    search("nothing");
    expect($(".as-empty")?.textContent).toContain("Nothing matches “nothing”");
    press([...host.querySelectorAll(".as-empty button")][0]);
    expect(($('input[type="search"]') as HTMLInputElement).value).toBe("");
    spy.mockRestore();
  });

  it("keeps the ranked list a list in Safari/VoiceOver and reads each pick's rank aloud", () => {
    const list = $("ol.as-list")!;
    expect(list.getAttribute("role")).toBe("list");
    const rank = $(".rd-row .rd-rank")!;
    expect(rank.getAttribute("aria-hidden")).toBeNull();
    expect(rank.textContent).toBe("Rank 1");
    expect($(".as-section ul.as-list")?.getAttribute("role")).toBe("list");
    expect($(".as-section")?.textContent).toContain("name, category or slug");
  });

  it("has a skip link, a footer back to the hub and the real source repo", () => {
    expect($(".as-skip")?.getAttribute("href")).toBe("#main");
    expect($("#main")?.getAttribute("tabindex")).toBe("-1");
    const links = [...host.querySelectorAll(".as-foot a")].map((a) => a.getAttribute("href"));
    expect(links).toContain("https://bookchaowalit.com/");
    expect(links).toContain("https://github.com/bookchaowalit-ai/ai-recommendation-engine-web");
  });
});

/** Import the metadata modules fresh with NEXT_PUBLIC_SITE_URL set (or unset) first. */
async function freshSiteModules(siteUrl: string | undefined) {
  vi.resetModules();
  vi.stubEnv("NEXT_PUBLIC_SITE_URL", siteUrl);
  const [{ default: Layout, metadata: meta }, { default: freshRobots }, { default: freshSitemap }] = await Promise.all([
    import("@/app/layout"),
    import("@/app/robots"),
    import("@/app/sitemap"),
  ]);
  return { Layout, meta, freshRobots, freshSitemap };
}

describe("layout and metadata", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("puts the body and display font variables on <html>", () => {
    expect(renderToString(<RootLayout><p>child</p></RootLayout>)).toContain('<html lang="en" class="font-body font-display">');
  });

  it("defaults to the site's own domain when NEXT_PUBLIC_SITE_URL is unset", async () => {
    const { meta, freshRobots, freshSitemap } = await freshSiteModules(undefined);
    expect(String(meta.metadataBase)).toBe("https://recommendation-engine.bookchaowalit.com/");
    expect(freshSitemap().map((entry) => entry.url)).toEqual(["https://recommendation-engine.bookchaowalit.com"]);
    expect(freshRobots().sitemap).toBe("https://recommendation-engine.bookchaowalit.com/sitemap.xml");
  });

  it("uses NEXT_PUBLIC_SITE_URL for metadata, sitemap and robots when it is set", async () => {
    const { meta, freshRobots, freshSitemap } = await freshSiteModules("https://example.test/");
    expect(String(meta.metadataBase)).toBe("https://example.test/");
    expect(freshSitemap().map((entry) => entry.url)).toEqual(["https://example.test"]);
    expect(freshRobots().sitemap).toBe("https://example.test/sitemap.xml");
  });
});
