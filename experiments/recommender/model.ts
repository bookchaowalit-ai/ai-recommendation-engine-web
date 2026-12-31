/** Matrix factorisation with user and item biases, trained by stochastic gradient descent. */
import { normal, random, shuffle, type Rating } from "./data";

/** Fixed before the first run and not tuned afterwards. */
export const SETTINGS = { factors: 4, rate: 0.02, penalty: 0.1, epochs: 60 };

export function train(ratings: Rating[], users: number, items: number, seed: number, settings = SETTINGS) {
  const { factors, rate, penalty, epochs } = settings;
  const next = random(seed);
  const vectors = (n: number) => Array.from({ length: n }, () => Array.from({ length: factors }, () => 0.1 * normal(next)));
  const P = vectors(users);
  const Q = vectors(items);
  const userBias = new Array<number>(users).fill(0);
  const itemBias = new Array<number>(items).fill(0);
  const mean = ratings.reduce((sum, r) => sum + r.value, 0) / ratings.length;
  const predict = (user: number, item: number) =>
    mean + userBias[user] + itemBias[item] + P[user].reduce((sum, p, f) => sum + p * Q[item][f], 0);
  const error = () => ratings.reduce((sum, r) => sum + (r.value - predict(r.user, r.item)) ** 2, 0) / ratings.length;

  /** Mean squared error on the training ratings: before training, then after each pass. */
  const losses = [error()];
  for (let epoch = 0; epoch < epochs; epoch++) {
    for (const { user, item, value } of shuffle(ratings, next)) {
      const miss = value - predict(user, item);
      userBias[user] += rate * (miss - penalty * userBias[user]);
      itemBias[item] += rate * (miss - penalty * itemBias[item]);
      for (let f = 0; f < factors; f++) {
        const p = P[user][f];
        const q = Q[item][f];
        P[user][f] += rate * (miss * q - penalty * p);
        Q[item][f] += rate * (miss * p - penalty * q);
      }
    }
    losses.push(error());
  }
  return { predict, losses };
}
