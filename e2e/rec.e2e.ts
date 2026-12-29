import { expect, open, test } from "./fixtures";
import type { Page } from "@playwright/test";
import { CATEGORY_WEIGHTS } from "../lib/rank";
import { PROJECT_CATEGORIES } from "../lib/related-projects";

const picks = (page: Page) => page.locator("ol.as-list > li");
const keywords = (page: Page) => page.getByRole("searchbox");
const brief = (page: Page, name: string) =>
  page.getByRole("navigation", { name: "Briefs" }).getByRole("button", { name });

/** Projects whose category carries weight for the brief: the most that can be picked with no keywords. */
const eligible = (intent: "learn" | "make" | "ship") =>
  PROJECT_CATEGORIES.filter((c) => (CATEGORY_WEIGHTS[c.id]?.[intent] ?? 0) > 0).reduce(
    (sum, c) => sum + c.projects.length,
    0,
  );

test("the desk opens on a brief with five ranked picks whose working adds up", async ({ page }) => {
  await open(page);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Find a practical next move");
  await expect(picks(page)).toHaveCount(5);
  await expect(page.getByText("Top 5 for make with “json encoder”")).toBeVisible();

  let previous = Infinity;
  for (let i = 0; i < 5; i++) {
    const row = picks(page).nth(i);
    await expect(row.locator(".rd-rank")).toHaveText(`Rank ${i + 1}`);
    const total = (await row.locator(".rd-sum").innerText()).match(/^Total: (.+) = (\d+)$/)!;
    const parts = total[1].split(" + ").map(Number);
    expect(parts.reduce((a, b) => a + b, 0)).toBe(Number(total[2]));
    // The signals listed above the total are the same numbers.
    const shown = (await row.locator(".rd-why li span").allInnerTexts()).map((t) =>
      Number(t.slice(1)),
    );
    expect(shown).toEqual(parts);
    await expect(row.locator(".as-pill")).toHaveText(`Score ${total[2]}`);
    expect(Number(total[2])).toBeLessThanOrEqual(previous);
    previous = Number(total[2]);
    await expect(row.getByRole("link").first()).toHaveAttribute("href", /^https:\/\//);
  }
});

test("each brief's count is the number of projects it can pick", async ({ page }) => {
  await open(page);
  await keywords(page).fill("");
  for (const [name, intent] of [
    ["Learn", "learn"],
    ["Make", "make"],
    ["Ship", "ship"],
  ] as const)
    await expect(brief(page, name).locator(".as-count")).toHaveText(String(eligible(intent)));
});

test("choosing another brief changes the picks, and a keyword lifts a project to the top", async ({
  page,
}) => {
  await open(page);
  await brief(page, "Ship").click();
  await expect(brief(page, "Ship")).toHaveAttribute("aria-current", "true");
  await expect(brief(page, "Make")).not.toHaveAttribute("aria-current", "true");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Find the next thing to finish");

  await keywords(page).fill("pomodoro");
  const top = picks(page).first();
  await expect(top).toContainText("Pomodoro Timer");
  await expect(top.locator(".rd-sum")).toHaveText("Total: 3 + 4 = 7");
  await expect(top).toContainText("matches “pomodoro”");

  // Accents and capitals are folded; extra spaces do not matter.
  await keywords(page).fill("  PÓMODORO  ");
  await expect(picks(page).first()).toContainText("Pomodoro Timer");

  // Two keywords add up.
  await keywords(page).fill("habit tracker");
  await expect(picks(page).first().locator(".rd-sum")).toHaveText("Total: 3 + 8 = 11");
});

test("ties are said out loud and listed A to Z; unmatched keywords still leave the brief's picks", async ({
  page,
}) => {
  await open(page);
  await brief(page, "Ship").click();
  await keywords(page).fill("");
  await expect(picks(page).first().locator(".rd-tie")).toContainText("listed A to Z");
  const names = await picks(page).locator("h3").allInnerTexts();
  expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));

  const withoutKeywords = await picks(page).locator("h3").allInnerTexts();
  await keywords(page).fill("zzzzqqq");
  await expect(picks(page)).toHaveCount(5);
  // The same five picks, each scored by its category alone: no keyword signal on any row.
  await expect(page.getByText("Top 5 for ship with “zzzzqqq”")).toBeVisible();
  expect(await picks(page).locator("h3").allInnerTexts()).toEqual(withoutKeywords);
  await expect(page.locator(".rd-why li").filter({ hasText: "matches" })).toHaveCount(0);
});

test("the desk works with the keyboard alone", async ({ page }) => {
  await open(page);
  await brief(page, "Learn").focus();
  await page.keyboard.press("Enter");
  await expect(brief(page, "Learn")).toHaveAttribute("aria-current", "true");
  await keywords(page).focus();
  await page.keyboard.press("ControlOrMeta+A");
  await page.keyboard.type("json");
  await expect(page.getByText("Top 5 for learn with “json”")).toBeVisible();
});

test("a new visit starts from the same view; nothing is kept or sent", async ({ page }) => {
  await open(page);
  // From here on, nothing the visitor does may send a request of any kind, GET included.
  const sent: string[] = [];
  page.on("request", (request) => sent.push(`${request.method()} ${request.url()}`));
  await brief(page, "Learn").click();
  await keywords(page).fill("secret words");
  await expect(page.getByText("Top 5 for learn with “secret words”")).toBeVisible();
  expect(sent).toEqual([]);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Find a practical next move");
  await expect(keywords(page)).toHaveValue("json encoder");
  // The reload itself fetches the page again, but never carries what was typed.
  expect(sent.filter((entry) => /secret|words/i.test(entry))).toEqual([]);
  expect(sent.filter((entry) => !entry.startsWith("GET "))).toEqual([]);
  expect(await page.evaluate(() => localStorage.length + sessionStorage.length)).toBe(0);
  expect(await page.context().cookies()).toEqual([]);
});

test("the MCP endpoint describes the app and refuses what it cannot do", async ({ request }) => {
  const rpc = (data: unknown) => request.post("/api/mcp", { data });
  const list = await (await rpc({ jsonrpc: "2.0", id: 1, method: "tools/list" })).json();
  expect(list.result.tools).toHaveLength(1);
  const call = await (
    await rpc({
      jsonrpc: "2.0",
      id: 2,
      method: "tools/call",
      params: { name: list.result.tools[0].name },
    })
  ).json();
  expect(JSON.stringify(call.result)).toContain("Recommendation Engine");
  expect((await rpc({ jsonrpc: "2.0", method: "notifications/initialized" })).status()).toBe(202);
  const broken = await request.post("/api/mcp", {
    data: Buffer.from("{oops"),
    headers: { "content-type": "application/json" },
  });
  expect(broken.status()).toBe(400);
});

test.describe("missing page", () => {
  test.use({ missing: "/no-such-page" });
  test("security headers, and a real 404 page", async ({ page, request }) => {
    const home = await request.get("/");
    expect(home.headers()).toMatchObject({
      "x-content-type-options": "nosniff",
      "referrer-policy": "strict-origin-when-cross-origin",
    });
    expect(home.headers()["content-security-policy"]).toBe(
      "frame-ancestors 'self' https://bookchaowalit.com https://*.bookchaowalit.com",
    );
    const response = await page.goto("/no-such-page");
    expect(response?.status()).toBe(404);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});
