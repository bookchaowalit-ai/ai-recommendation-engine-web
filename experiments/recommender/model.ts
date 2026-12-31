import { noise, seededRandom, shuffle, type Rating } from "./data";

export type TrainOptions = { factors: number; epochs: number; learningRate: number; regularisation: number; seed: number };
/** `losses[0]` is the training loss before the first pass; one more entry follows each pass. */
export type Model = { predict: (user: number, item: number) => number; losses: number[] };

/** Set once by hand and not tuned on the held-out ratings. */
export const TRAIN_OPTIONS: Omit<TrainOptions, "seed"> = { factors: 4, epochs: 60, learningRate: 0.02, regularisation: 0.05 };

/**
 * Matrix factorisation by stochastic gradient descent:
 * rating ≈ mean + user bias + item bias + user factors · item factors.
 * A user with no training rating keeps a zero bias and zero factors, so gets the item averages.
 */
export function trainModel(train: Rating[], userCount: number, itemCount: number, options: TrainOptions): Model {
  if (train.length === 0) throw new Error("trainModel needs at least one rating");
  const { factors, epochs, learningRate, regularisation, seed } = options;
  const random = seededRandom(seed);
  const known = new Set(train.map((rating) => rating.user));
  const start = () => Array.from({ length: factors }, () => 0.1 * noise(random));
  const userFactors = Array.from({ length: userCount }, (_, user) => (known.has(user) ? start() : new Array<number>(factors).fill(0)));
  const itemFactors = Array.from({ length: itemCount }, start);
  const userBias = new Array<number>(userCount).fill(0);
  const itemBias = new Array<number>(itemCount).fill(0);
  const mean = train.reduce((sum, rating) => sum + rating.value, 0) / train.length;

  const predict = (user: number, item: number) =>
    userFactors[user].reduce((sum, value, k) => sum + value * itemFactors[item][k], mean + userBias[user] + itemBias[item]);
  const squares = (values: number[]) => values.reduce((sum, value) => sum + value * value, 0);
  // The quantity that each step below goes down on: squared error plus the penalty on the weights used.
  const loss = () =>
    train.reduce((sum, { user, item, value }) => {
      const penalty = squares([userBias[user], itemBias[item]]) + squares(userFactors[user]) + squares(itemFactors[item]);
      return sum + squares([value - predict(user, item)]) + regularisation * penalty;
    }, 0) / train.length;

  const losses = [loss()];
  for (let epoch = 0; epoch < epochs; epoch++) {
    for (const { user, item, value } of shuffle(train, random)) {
      const error = value - predict(user, item);
      userBias[user] += learningRate * (error - regularisation * userBias[user]);
      itemBias[item] += learningRate * (error - regularisation * itemBias[item]);
      for (let k = 0; k < factors; k++) {
        const p = userFactors[user][k];
        const q = itemFactors[item][k];
        userFactors[user][k] += learningRate * (error * q - regularisation * p);
        itemFactors[item][k] += learningRate * (error * p - regularisation * q);
      }
    }
    losses.push(loss());
  }
  return { predict, losses };
}
