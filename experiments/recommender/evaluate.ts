/** Ranks each user's held-out items four ways and scores every order with NDCG@10. */
import { rank, type Intent } from "../../lib/rank";
import { generate, ITEMS, random, SCENARIOS, split, USERS, type Rating, type Scenario } from "./data";
import { train } from "./model";

export const CUTOFF = 10;
export const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
export const METHODS = ["model", "rules", "popularity", "random"] as const;
export type Method = (typeof METHODS)[number];

/** Gain of a 1-5 rating: 0, 1, 3, 7, 15. */
export const gain = (rating: number) => 2 ** (rating - 1) - 1;

/**
 * NDCG@k of gains listed in the order a method ranked them: DCG (gain / log2(place + 1))
 * over the DCG of the best order. Null when nothing has any gain, as no order can be judged.
 */
export function ndcg(gains: number[], k = CUTOFF): number | null {
  const dcg = (list: number[]) => list.slice(0, k).reduce((sum, g, index) => sum + g / Math.log2(index + 2), 0);
  const best = dcg([...gains].sort((a, b) => b - a));
  return best > 0 ? dcg(gains) / best : null;
}

const byName = (a: number, b: number) => ITEMS[a].name.localeCompare(ITEMS[b].name);

/** The order the live site shows for a brief with no keywords, from its own `rank`; items it leaves out follow, A to Z. */
export function siteOrder(intent: Intent): number[] {
  const listed = rank(intent, "", Number.POSITIVE_INFINITY).map((result) => ITEMS.findIndex((item) => item.slug === result.project.slug));
  return [...listed, ...[...ITEMS.keys()].filter((item) => !listed.includes(item)).sort(byName)];
}

/** Mean training rating per item, pulled toward the overall mean as if 5 more average ratings existed. */
export function popularity(ratings: Rating[], damping = 5): number[] {
  const mean = ratings.reduce((sum, r) => sum + r.value, 0) / ratings.length;
  return ITEMS.map((_, item) => {
    const own = ratings.filter((r) => r.item === item);
    return (own.reduce((sum, r) => sum + r.value, 0) + damping * mean) / (own.length + damping);
  });
}

export function run(seed: number, scenario: Scenario) {
  const { intents, ratings } = generate(seed, scenario);
  const parts = split(ratings, seed + 1000);
  const model = train(parts.train, USERS, ITEMS.length, seed + 2000);
  const popular = popularity(parts.train);
  const shuffled = random(seed + 3000);

  const sums: Record<Method, number> = { model: 0, rules: 0, popularity: 0, random: 0 };
  let judged = 0;
  for (let user = 0; user < USERS; user++) {
    const held = parts.test.filter((r) => r.user === user);
    const site = siteOrder(intents[user]);
    const scores: Record<Method, (item: number) => number> = {
      model: (item) => model.predict(user, item),
      rules: (item) => -site.indexOf(item),
      popularity: (item) => popular[item],
      random: () => shuffled(),
    };
    const results = METHODS.map((method) => {
      const scored = held.map((r) => ({ ...r, score: scores[method](r.item) }));
      scored.sort((a, b) => b.score - a.score || byName(a.item, b.item));
      return ndcg(scored.map((r) => gain(r.value)));
    });
    if (results.some((value) => value === null)) continue;
    judged++;
    METHODS.forEach((method, index) => (sums[method] += results[index] as number));
  }
  const scores = Object.fromEntries(METHODS.map((method) => [method, sums[method] / judged])) as Record<Method, number>;
  return { scores, judged, trained: parts.train.length, heldOut: parts.test.length, model, intents };
}

const round = (value: number) => Math.round(value * 1000) / 1000;

export function summarise(scenario: Scenario, seeds = SEEDS) {
  const runs = seeds.map((seed) => run(seed, scenario).scores);
  return Object.fromEntries(
    METHODS.map((method) => {
      const values = runs.map((scores) => scores[method]);
      return [method, {
        mean: round(values.reduce((sum, v) => sum + v, 0) / values.length),
        min: round(Math.min(...values)),
        max: round(Math.max(...values)),
        /** Seeds on which the trained model scores higher than this method. */
        beatenByModel: runs.filter((scores) => scores.model > scores[method]).length,
      }];
    }),
  ) as Record<Method, { mean: number; min: number; max: number; beatenByModel: number }>;
}

export function evaluate() {
  return Object.fromEntries(
    Object.entries(SCENARIOS).map(([name, scenario]) => [name, summarise(scenario)]),
  ) as Record<keyof typeof SCENARIOS, ReturnType<typeof summarise>>;
}

/** The README tables, built from the results so a test can hold the README to them. */
export function tables(results: ReturnType<typeof evaluate>): { headline: string; scenarios: string } {
  const labels: Record<Method, string> = { model: "Trained model", rules: "Site rules", popularity: "Popularity", random: "Random order" };
  const fixed = (value: number) => value.toFixed(3);
  const headline = [
    "| Method | Mean NDCG@10 | Lowest seed | Highest seed | Seeds where the model is higher |",
    "|---|---|---|---|---|",
    ...METHODS.map((method) => {
      const row = results.mixed[method];
      return `| ${labels[method]} | ${fixed(row.mean)} | ${fixed(row.min)} | ${fixed(row.max)} | ${method === "model" ? "-" : `${row.beatenByModel} of ${SEEDS.length}`} |`;
    }),
  ].join("\n");
  const scenarios = [
    `| Scenario | ${METHODS.map((method) => labels[method]).join(" | ")} |`,
    "|---|---|---|---|---|",
    ...Object.entries(results).map(([name, result]) => `| \`${name}\` | ${METHODS.map((method) => fixed(result[method].mean)).join(" | ")} |`),
  ].join("\n");
  return { headline, scenarios };
}
