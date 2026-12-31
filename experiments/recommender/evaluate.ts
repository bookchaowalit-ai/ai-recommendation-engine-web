import { INTENTS, rank, type Intent } from "../../lib/rank";
import { PROJECT_CATEGORIES } from "../../lib/related-projects";
import { makeDataset, seededRandom, shuffle, splitRatings, type Dataset, type Rating } from "./data";
import { TRAIN_OPTIONS, trainModel } from "./model";

export const SEED = 20261231;
/** The same comparison on other made-up datasets, to see if the result depends on the main seed. */
export const CHECK_SEEDS = Array.from({ length: 10 }, (_, index) => index + 1);
export const CUTOFF = 10;

export type Method = "model" | "rules" | "popularity" | "random";
export type GroupResult = { users: number } & Record<Method, number>;

/** A 4 is worth 1 and a 5 is worth 2; anything lower is not a good recommendation. */
export const gain = (rating: number) => Math.max(0, rating - 3);

/**
 * NDCG@k: the gains in ranked order, each divided by log2(position + 1), over the same sum for the
 * best possible order. Null when nothing has a gain, because then no order is better than another.
 */
export function ndcg(gains: number[], k: number): number | null {
  const dcg = (values: number[]) => values.slice(0, k).reduce((sum, value, index) => sum + value / Math.log2(index + 2), 0);
  const best = dcg([...gains].sort((a, b) => b - a));
  return best === 0 ? null : dcg(gains) / best;
}

/** The order the live page gives for an intent with no keywords, then the projects it leaves out, A to Z. */
export function ruleOrder(intent: Intent): string[] {
  const listed = rank(intent, "", Number.POSITIVE_INFINITY).map((result) => result.project.slug);
  const rest = PROJECT_CATEGORIES.flatMap((category) => category.projects)
    .filter((project) => !listed.includes(project.slug))
    .sort((a, b) => a.name.localeCompare(b.name));
  return [...listed, ...rest.map((project) => project.slug)];
}

/** Items by the number of good training ratings (4 or 5), highest first. */
export function popularityOrder(train: Rating[], itemCount: number): number[] {
  const counts = new Array<number>(itemCount).fill(0);
  for (const { item, value } of train) if (gain(value) > 0) counts[item]++;
  return counts.map((_, item) => item).sort((a, b) => counts[b] - counts[a] || a - b);
}

const round = (value: number) => Math.round(value * 10000) / 10000;

export type Experiment = {
  dataset: Dataset;
  train: Rating[];
  test: Rating[];
  losses: number[];
  /** Predicted rating of every user (row) for every item (column). */
  scores: number[][];
  groups: Record<string, GroupResult>;
};

export function runExperiment(seed: number): Experiment {
  const dataset = makeDataset(seed);
  const { users, items } = dataset;
  const { train, test } = splitRatings(dataset, seed + 1);
  const { predict, losses } = trainModel(train, users.length, items.length, { ...TRAIN_OPTIONS, seed: seed + 2 });
  const random = seededRandom(seed + 3);
  const all = items.map((_, item) => item);
  const scores = users.map((_, user) => all.map((item) => predict(user, item)));
  const popular = popularityOrder(train, items.length);

  const perUser = users.flatMap((user, index) => {
    // Every method ranks the same candidates: all projects the user has no training rating for.
    const seen = new Set(train.filter((rating) => rating.user === index).map((rating) => rating.item));
    const heldOut = new Map(test.filter((rating) => rating.user === index).map((rating) => [rating.item, rating.value]));
    // A user with no good held-out rating cannot tell the methods apart, so is left out for all of them.
    if (![...heldOut.values()].some((value) => gain(value) > 0)) return [];
    const measure = (order: number[]) =>
      ndcg(order.filter((item) => !seen.has(item)).map((item) => gain(heldOut.get(item) ?? 0)), CUTOFF) ?? 0;
    const result: Record<Method, number> = {
      model: measure([...all].sort((a, b) => scores[index][b] - scores[index][a] || a - b)),
      rules: measure(ruleOrder(user.intent).map((slug) => items.indexOf(slug))),
      popularity: measure(popular),
      random: measure(shuffle(all, random)),
    };
    return [{ user, result }];
  });

  const summarise = (rows: typeof perUser): GroupResult => {
    const average = (method: Method) => round(rows.reduce((sum, row) => sum + row.result[method], 0) / rows.length);
    return { users: rows.length, model: average("model"), rules: average("rules"), popularity: average("popularity"), random: average("random") };
  };
  const returning = perUser.filter((row) => !row.user.isNew);
  const groups: Record<string, GroupResult> = { returning: summarise(returning) };
  for (const { id } of INTENTS) groups[`returning, ${id}`] = summarise(returning.filter((row) => row.user.intent === id));
  groups.new = summarise(perUser.filter((row) => row.user.isNew));
  return { dataset, train, test, losses, scores, groups };
}

/** The numbers that the README quotes; `report.json` is this value for the main seed. */
export function makeReport(main: Experiment) {
  const checks = CHECK_SEEDS.map((seed) => runExperiment(seed).groups);
  const wins = (group: string, other: Method) => checks.filter((groups) => groups[group].model > groups[group][other]).length;
  const compare = (group: string) => ({ rules: wins(group, "rules"), popularity: wins(group, "popularity") });
  return {
    seed: SEED,
    measure: `NDCG@${CUTOFF}`,
    training: TRAIN_OPTIONS,
    ratings: { train: main.train.length, heldOut: main.test.length },
    loss: { before: round(main.losses[0]), after: round(main.losses[main.losses.length - 1]) },
    groups: main.groups,
    checkSeeds: { count: CHECK_SEEDS.length, modelWins: { returning: compare("returning"), new: compare("new") } },
  };
}
