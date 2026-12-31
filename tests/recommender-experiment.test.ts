import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { makeDataset, splitRatings, type Rating } from "@/experiments/recommender/data";
import { SEED, gain, makeReport, ndcg, popularityOrder, ruleOrder, runExperiment } from "@/experiments/recommender/evaluate";
import { TRAIN_OPTIONS, trainModel } from "@/experiments/recommender/model";
import { rank } from "@/lib/rank";

const read = (path: string) => readFileSync(join(process.cwd(), path), "utf8");
const main = runExperiment(SEED);
const report = makeReport(main);

describe("made-up ratings", () => {
  it("are the same for the same seed and different for another", () => {
    expect(makeDataset(7)).toEqual(makeDataset(7));
    expect(makeDataset(7).ratings).not.toEqual(makeDataset(8).ratings);
  });

  it("are whole numbers from 1 to 5, at most one per user and project", () => {
    const { ratings } = main.dataset;
    for (const { value } of ratings) expect([1, 2, 3, 4, 5]).toContain(value);
    expect(new Set(ratings.map(({ user, item }) => `${user}:${item}`)).size).toBe(ratings.length);
  });
});

describe("split", () => {
  const { train, test } = splitRatings(main.dataset, 1);
  const key = ({ user, item }: Rating) => `${user}:${item}`;

  it("puts every rating in exactly one part", () => {
    const trained = new Set(train.map(key));
    expect(test.filter((rating) => trained.has(key(rating)))).toEqual([]);
    expect([...train, ...test].map(key).sort()).toEqual(main.dataset.ratings.map(key).sort());
  });

  it("trains on every returning user and on no new user", () => {
    const trained = new Set(train.map((rating) => rating.user));
    main.dataset.users.forEach(({ isNew }, user) => expect(trained.has(user)).toBe(!isNew));
  });
});

describe("training", () => {
  it("lowers the loss", () => {
    const { losses } = main;
    expect(losses).toHaveLength(TRAIN_OPTIONS.epochs + 1);
    expect(losses[1]).toBeLessThan(losses[0]);
    expect(losses[losses.length - 1]).toBeLessThan(losses[0] / 2);
  });

  it("learns opposite tastes that averages cannot show", () => {
    const train = [[0, 0, 5], [0, 1, 1], [1, 0, 1], [1, 1, 5]].map(([user, item, value]) => ({ user, item, value }));
    const { predict } = trainModel(train, 3, 2, { ...TRAIN_OPTIONS, epochs: 500, seed: 1 });
    expect(predict(0, 0)).toBeGreaterThan(predict(0, 1) + 2);
    expect(predict(1, 1)).toBeGreaterThan(predict(1, 0) + 2);
    // User 2 has no rating, so gets about the average.
    expect(Math.abs(predict(2, 0) - 3)).toBeLessThan(0.5);
  });

  it("refuses to train on nothing", () => {
    expect(() => trainModel([], 1, 1, { ...TRAIN_OPTIONS, seed: 1 })).toThrow("at least one rating");
  });
});

describe("NDCG", () => {
  it("matches answers worked out by hand", () => {
    expect(ndcg([2, 1, 0], 10)).toBe(1);
    // Second place only: (1 / log2 3) / 1 = 0.63093.
    expect(ndcg([0, 1], 10)).toBeCloseTo(0.63093, 5);
    // (2 / log2 3 + 1 / log2 4) / (2 / log2 2 + 1 / log2 3) = 1.76186 / 2.63093 = 0.66967.
    expect(ndcg([0, 2, 1], 10)).toBeCloseTo(0.66967, 5);
  });

  it("counts nothing below the cut-off, and has no value when nothing is relevant", () => {
    expect(ndcg([0, 0, 1], 2)).toBe(0);
    expect(ndcg([0, 0], 10)).toBeNull();
  });

  it("gives a gain only to a 4 or a 5", () => {
    expect([1, 2, 3, 4, 5].map(gain)).toEqual([0, 0, 0, 1, 2]);
  });
});

describe("baselines", () => {
  it("orders by the number of good ratings", () => {
    const train = [[0, 0, 1], [1, 0, 2], [2, 0, 3], [0, 1, 4], [0, 2, 5], [1, 2, 4]].map(([user, item, value]) => ({ user, item, value }));
    expect(popularityOrder(train, 4)).toEqual([2, 1, 0, 3]);
  });

  it("starts with the live rule order and covers the whole catalog once", () => {
    const listed = rank("ship", "", Number.POSITIVE_INFINITY).map((result) => result.project.slug);
    const order = ruleOrder("ship");
    expect(order.slice(0, listed.length)).toEqual(listed);
    expect([...order].sort()).toEqual([...main.dataset.items].sort());
  });
});

describe("reported result", () => {
  it("is what a new run gives", () => {
    expect(JSON.parse(read("experiments/recommender/report.json"))).toEqual(report);
  });

  it("is what the README says", () => {
    const readme = read("README.md");
    const labels = { returning: "Returning, all", "returning, learn": "Returning, learn", "returning, make": "Returning, make", "returning, ship": "Returning, ship", new: "New (no training ratings)" };
    expect(Object.keys(report.groups)).toEqual(Object.keys(labels));
    for (const [group, label] of Object.entries(labels)) {
      const { users, ...scores } = report.groups[group];
      const cells = [scores.model, scores.rules, scores.popularity, scores.random].map((value) => value.toFixed(4));
      expect(readme).toContain(`| ${[label, users, ...cells].join(" | ")} |`);
    }
    const { count, modelWins } = report.checkSeeds;
    expect(readme).toContain(`${report.ratings.train} ratings for training and ${report.ratings.heldOut} held out`);
    expect(readme).toContain(`from ${report.loss.before.toFixed(4)} to ${report.loss.after.toFixed(4)}`);
    expect(readme).toContain(`beat the rules in ${modelWins.returning.rules} of ${count} and popularity in ${modelWins.returning.popularity} of ${count}`);
    expect(readme).toContain(`beat the rules in ${modelWins.new.rules} of ${count} and popularity in ${modelWins.new.popularity} of ${count}`);
  });

  it("stays offline: no site code uses the experiment", () => {
    const files = ["app", "components", "lib"].flatMap((folder) =>
      readdirSync(folder, { recursive: true, encoding: "utf8" }).filter((name) => /\.tsx?$/.test(name)).map((name) => join(folder, name)),
    );
    expect(files).toContain(join("components", "ranking-desk.tsx"));
    for (const file of files) expect(read(file), file).not.toContain("experiments/");
  });
});
