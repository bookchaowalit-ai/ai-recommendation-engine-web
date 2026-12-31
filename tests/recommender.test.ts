import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { generate, ITEMS, RATED_PER_USER, SCENARIOS, split, TRAIN_PER_USER, USERS } from "@/experiments/recommender/data";
import { evaluate, gain, ndcg, siteOrder, tables } from "@/experiments/recommender/evaluate";
import { SETTINGS, train } from "@/experiments/recommender/model";
import { rank } from "@/lib/rank";

const data = generate(1, SCENARIOS.mixed);
const read = (path: string) => readFileSync(new URL(`../experiments/recommender/${path}`, import.meta.url), "utf8");

describe("made-up data", () => {
  it("is the same for the same seed and differs for another", () => {
    expect(generate(1, SCENARIOS.mixed)).toEqual(data);
    expect(generate(2, SCENARIOS.mixed)).not.toEqual(data);
  });

  it("splits so that no rating is in both parts and none is lost", () => {
    const { train: kept, test } = split(data.ratings, 7);
    const key = (r: { user: number; item: number }) => `${r.user}:${r.item}`;
    const trained = new Set(kept.map(key));
    expect(test.filter((r) => trained.has(key(r)))).toEqual([]);
    expect(new Set([...kept, ...test].map(key)).size).toBe(data.ratings.length);
    expect(kept).toHaveLength(USERS * TRAIN_PER_USER);
    expect(test).toHaveLength(USERS * (RATED_PER_USER - TRAIN_PER_USER));
  });
});

describe("training", () => {
  it("lowers the error on the training ratings", () => {
    const { losses } = train(split(data.ratings, 7).train, USERS, ITEMS.length, 3);
    expect(losses).toHaveLength(SETTINGS.epochs + 1);
    expect(losses[1]).toBeLessThan(losses[0]);
    expect(losses[losses.length - 1]).toBeLessThan(losses[0] / 2);
  });
});

describe("NDCG", () => {
  it("matches answers worked by hand", () => {
    expect(ndcg([3, 2, 1])).toBe(1);
    // One useful item in second place: 1 / log2(3).
    expect(ndcg([0, 1])).toBeCloseTo(0.63093, 5);
    // DCG 3 + 2/1.58496 + 3/2 + 0 + 1/2.58496 + 2/2.80735 = 6.86113; best order 3,3,2,2,1,0 = 7.14099.
    expect(ndcg([3, 2, 3, 0, 1, 2])).toBeCloseTo(0.96081, 5);
    // Cut at 2: (1 + 3/1.58496) / (3 + 1/1.58496).
    expect(ndcg([1, 3, 0], 2)).toBeCloseTo(0.7967, 4);
    expect(ndcg([0, 0, 1], 2)).toBe(0);
    expect(ndcg([0, 0])).toBeNull();
    expect([1, 2, 3, 4, 5].map(gain)).toEqual([0, 1, 3, 7, 15]);
  });
});

describe("site rules in the comparison", () => {
  it("orders items exactly as the site's own rank does", () => {
    const shown = rank("ship", "", Number.POSITIVE_INFINITY).map((r) => r.project.slug);
    const order = siteOrder("ship").map((item) => ITEMS[item].slug);
    expect(order.slice(0, shown.length)).toEqual(shown);
    expect(new Set(order).size).toBe(ITEMS.length);
  });
});

describe("published numbers", () => {
  it("come out of a fresh run and are the ones in results.json and the README", { timeout: 60_000 }, () => {
    const results = evaluate();
    expect(results).toEqual(JSON.parse(read("results.json")));
    const { headline, scenarios } = tables(results);
    expect(read("README.md")).toContain(headline);
    expect(read("README.md")).toContain(scenarios);
  });
});
