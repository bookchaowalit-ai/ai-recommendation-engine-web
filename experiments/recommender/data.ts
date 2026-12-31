/** Made-up ratings from a seed. No real person, visitor or download is involved. */
import { CATEGORY_WEIGHTS, INTENTS, type Intent } from "../../lib/rank";
import { PROJECT_CATEGORIES } from "../../lib/related-projects";

export const ITEMS = PROJECT_CATEGORIES.flatMap((category) =>
  category.projects.map((project) => ({ slug: project.slug, name: project.name, categoryId: category.id })),
);

export type Rating = { user: number; item: number; value: number };

/** How much each hidden cause moves a rating. Equal weights give each cause about the same variance. */
export type Scenario = { appeal: number; intent: number; taste: number; noise: number };

export const SCENARIOS = {
  mixed: { appeal: 1, intent: 1, taste: 1, noise: 1 },
  intentOnly: { appeal: 0, intent: 1, taste: 0, noise: 1 },
  tasteOnly: { appeal: 0, intent: 0, taste: 1, noise: 1 },
  appealOnly: { appeal: 1, intent: 0, taste: 0, noise: 1 },
} satisfies Record<string, Scenario>;

export const USERS = 300;
export const RATED_PER_USER = 20;
export const TRAIN_PER_USER = 8;
const TASTE_DIMENSIONS = 3;

/** mulberry32: a small seeded generator, so a run can be repeated exactly. */
export function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function normal(next: () => number): number {
  return Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next());
}

export function shuffle<T>(values: T[], next: () => number): T[] {
  const copy = [...values];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function generate(seed: number, scenario: Scenario, users = USERS): { intents: Intent[]; ratings: Rating[] } {
  const next = random(seed);
  const draws = (n: number) => Array.from({ length: n }, () => normal(next));

  // The site's own hand-set weights, rescaled to mean 0 and variance 1.
  const weights = INTENTS.flatMap(({ id }) => ITEMS.map((item) => CATEGORY_WEIGHTS[item.categoryId]?.[id] ?? 0));
  const mean = weights.reduce((sum, w) => sum + w, 0) / weights.length;
  const spread = Math.sqrt(weights.reduce((sum, w) => sum + (w - mean) ** 2, 0) / weights.length);

  const appeal = draws(ITEMS.length);
  const itemTaste = ITEMS.map(() => draws(TASTE_DIMENSIONS));
  const scale = Math.hypot(scenario.appeal, scenario.intent, scenario.taste, scenario.noise);

  const intents: Intent[] = [];
  const ratings: Rating[] = [];
  for (let user = 0; user < users; user++) {
    const intent = INTENTS[user % INTENTS.length].id;
    intents.push(intent);
    const taste = draws(TASTE_DIMENSIONS);
    // Which items a user rates is uniformly random, unlike real browsing.
    for (const item of shuffle([...ITEMS.keys()], next).slice(0, RATED_PER_USER)) {
      const fit = ((CATEGORY_WEIGHTS[ITEMS[item].categoryId]?.[intent] ?? 0) - mean) / spread;
      const match = taste.reduce((sum, t, d) => sum + t * itemTaste[item][d], 0) / Math.sqrt(TASTE_DIMENSIONS);
      const latent = (scenario.appeal * appeal[item] + scenario.intent * fit + scenario.taste * match + scenario.noise * normal(next)) / scale;
      ratings.push({ user, item, value: Math.min(5, Math.max(1, Math.round(3 + 1.1 * latent))) });
    }
  }
  return { intents, ratings };
}

/** Per user, `trainPerUser` ratings go to training and the rest are held out. */
export function split(ratings: Rating[], seed: number, trainPerUser = TRAIN_PER_USER): { train: Rating[]; test: Rating[] } {
  const next = random(seed);
  const byUser = new Map<number, Rating[]>();
  for (const rating of ratings) byUser.set(rating.user, [...(byUser.get(rating.user) ?? []), rating]);
  const train: Rating[] = [];
  const test: Rating[] = [];
  for (const own of byUser.values()) {
    const shuffled = shuffle(own, next);
    train.push(...shuffled.slice(0, trainPerUser));
    test.push(...shuffled.slice(trainPerUser));
  }
  return { train, test };
}
