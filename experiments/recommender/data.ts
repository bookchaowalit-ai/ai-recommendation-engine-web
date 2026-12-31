import { CATEGORY_WEIGHTS, INTENTS, type Intent } from "../../lib/rank";
import { PROJECT_CATEGORIES } from "../../lib/related-projects";

/** Everything here is made up from a seed: no person, no log and no download is behind any rating. */
export type User = { id: string; intent: Intent; isNew: boolean };
export type Rating = { user: number; item: number; value: number };
export type Dataset = { users: User[]; items: string[]; ratings: Rating[] };

export const RETURNING_USERS = 320;
export const NEW_USERS = 80;
const TASTES = 2;
const HELD_OUT_SHARE = 0.25;

/** Mulberry32: a small seeded generator, so that a run gives the same numbers every time. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Near-normal noise (mean 0, variance 1) from 12 uniform draws. */
export function noise(random: () => number): number {
  let sum = -6;
  for (let i = 0; i < 12; i++) sum += random();
  return sum;
}

export function shuffle<T>(values: T[], random: () => number): T[] {
  const out = [...values];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * Made-up users rate the real catalog from 1 to 5. A rating adds up the rule weight of the project
 * for the user's intent, a general appeal of the project, a match of hidden tastes, and noise. So
 * the rules know one true part of the data, and the hidden parts can only be learned from ratings.
 */
export function makeDataset(seed: number): Dataset {
  const random = seededRandom(seed);
  const tastes = () => Array.from({ length: TASTES }, () => noise(random));
  const projects = PROJECT_CATEGORIES.flatMap((category) =>
    category.projects.map((project) => ({
      slug: project.slug,
      weights: CATEGORY_WEIGHTS[category.id],
      appeal: noise(random),
      exposure: 0.5 + 1.5 * random(),
      traits: tastes(),
    })),
  );
  const users: User[] = [];
  const ratings: Rating[] = [];
  for (let user = 0; user < RETURNING_USERS + NEW_USERS; user++) {
    const intent = INTENTS[Math.floor(random() * INTENTS.length)].id;
    users.push({ id: `synthetic-${user + 1}`, intent, isNew: user >= RETURNING_USERS });
    const taste = tastes();
    const count = 6 + Math.floor(random() * 13);
    // Projects that are shown more often are rated more often.
    const seen = projects
      .map((project, item) => ({ project, item, draw: random() * project.exposure }))
      .sort((a, b) => b.draw - a.draw)
      .slice(0, count);
    for (const { project, item } of seen) {
      const match = taste.reduce((sum, value, k) => sum + value * project.traits[k], 0);
      const raw = 2.5 + 0.5 * project.weights[intent] + 0.5 * project.appeal + 0.5 * match + 0.5 * noise(random);
      ratings.push({ user, item, value: Math.min(5, Math.max(1, Math.round(raw))) });
    }
  }
  return { users, items: projects.map((project) => project.slug), ratings };
}

/** Holds out a quarter of each returning user's ratings, and every rating of a new user. */
export function splitRatings({ users, ratings }: Dataset, seed: number): { train: Rating[]; test: Rating[] } {
  const random = seededRandom(seed);
  const train: Rating[] = [];
  const test: Rating[] = [];
  users.forEach(({ isNew }, user) => {
    const own = shuffle(ratings.filter((rating) => rating.user === user), random);
    const heldOut = isNew ? own.length : Math.round(own.length * HELD_OUT_SHARE);
    test.push(...own.slice(0, heldOut));
    train.push(...own.slice(heldOut));
  });
  return { train, test };
}
