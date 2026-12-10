import { describe, expect, it } from "vitest";
import { INTENTS, QUERY_WEIGHT, rank } from "./rank";

const catalog = [
  { id: "dev-tools", label: "Dev tools", projects: [{ name: "Regex Tester", url: "https://r.test", slug: "regex", description: "Regex." }, { name: "Base64", url: "https://b.test", slug: "base64", description: "Base64." }] },
  { id: "main", label: "Main sites", projects: [{ name: "Wiki", url: "https://w.test", slug: "wiki", description: "Wiki." }] },
];

describe("rank", () => {
  it("orders by intent weight and breaks ties by name", () => {
    expect(rank("make", "", 5, catalog).map((r) => r.project.slug)).toEqual(["base64", "regex"]);
    expect(rank("learn", "", 5, catalog).map((r) => r.project.slug)).toEqual(["wiki"]);
  });

  it("lists equal scores A to Z by name, whatever the catalog order", () => {
    const tied = [{ id: "dev-tools", label: "Dev tools", projects: [{ name: "Zeta", url: "https://z.test", slug: "z", description: "Z." }, { name: "alpha", url: "https://a.test", slug: "a", description: "A." }, { name: "Mid", url: "https://m.test", slug: "m", description: "M." }] }];
    expect(rank("make", "", 5, tied).map((r) => r.project.name)).toEqual(["alpha", "Mid", "Zeta"]);
  });

  it("boosts query matches and explains every point", () => {
    const [top] = rank("learn", "regex", 5, catalog);
    expect(top.project.slug).toBe("regex");
    expect(top.score).toBe(QUERY_WEIGHT);
    expect(top.reasons).toEqual([`matches “regex”: +${QUERY_WEIGHT}`]);
  });

  it("returns nothing rather than inventing a match", () => {
    expect(rank("ship", "", 5, catalog)).toEqual([{ project: catalog[0].projects[1], category: "Dev tools", score: 1, reasons: ["Dev tools × ship: +1"], breakdown: [{ signal: "category", detail: "Dev tools × ship", points: 1 }] }, { project: catalog[0].projects[0], category: "Dev tools", score: 1, reasons: ["Dev tools × ship: +1"], breakdown: [{ signal: "category", detail: "Dev tools × ship", points: 1 }] }]);
    expect(rank("learn", "zzz", 5, [catalog[0]])).toEqual([]);
  });

  it("respects the limit on the real catalog", () => {
    expect(rank("ship")).toHaveLength(5);
  });
});

describe("rank breakdown", () => {
  it("adds up the signals to the score on every result of the real catalog", () => {
    for (const { id } of INTENTS) {
      for (const query of ["", "json encoder", "tracker", "zzz"]) {
        for (const result of rank(id, query, Number.POSITIVE_INFINITY)) {
          expect(result.breakdown.reduce((sum, signal) => sum + signal.points, 0)).toBe(result.score);
          expect(result.reasons).toEqual(result.breakdown.map((signal) => `${signal.detail}: +${signal.points}`));
        }
      }
    }
  });

  it("keeps the category and keyword signals apart", () => {
    const [top] = rank("make", "json encoder", 5);
    expect(top.breakdown).toEqual([
      { signal: "category", detail: "Dev tools × make", points: 3 },
      { signal: "keyword", detail: "matches “encoder”", points: QUERY_WEIGHT },
    ]);
  });
});

describe("rank edge cases", () => {
  const resume = [
    { id: "main", label: "Main sites", projects: [{ name: "Resume", url: "https://c.test", slug: "resume", description: "Resume." }] },
    { id: "communication", label: "Communication", projects: [{ name: "Sum Board", url: "https://s.test", slug: "sum-board", description: "Sum board." }] },
  ];

  it("folds accents and full-width letters instead of splitting words apart", () => {
    expect(rank("make", "Résumé", 5, resume).map((r) => r.project.slug)).toEqual(["resume", "sum-board"]);
    expect(rank("make", "Résumé", 5, resume)[0].score).toBe(QUERY_WEIGHT);
    expect(rank("learn", "ＲＥＧＥＸ", 5, catalog)[0].project.slug).toBe("regex");
  });

  it("treats a negative or non-finite limit as none / no limit instead of dropping results", () => {
    expect(rank("make", "", -1, catalog)).toEqual([]);
    expect(rank("make", "", Number.POSITIVE_INFINITY, catalog)).toHaveLength(2);
    expect(rank("make", "", Number.NaN, catalog)).toHaveLength(2);
  });
});
