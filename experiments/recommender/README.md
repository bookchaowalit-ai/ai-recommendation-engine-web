# Experiment: a trained recommender beside the site's rules

Offline only. **All ratings are made up** by `data.ts` from a fixed seed: no real person, visitor or
download. The live page does not use any of this; it keeps ranking with the rules in `lib/rank.ts`.

## Run it

From the repository root, on Node 22.18 or later (checked on Node 26), after `npm ci`:

```bash
node --import ./experiments/recommender/register.mjs experiments/recommender/run.ts
```

It takes a few seconds. It writes `results.json` (committed; every number below) and
`out/scores.csv` (not committed): the trained model's predicted rating for each made-up user and
project, for seed 1. `tests/recommender.test.ts` reruns the experiment in CI and fails if
`results.json` or the tables here no longer match.

## What is compared

300 made-up users each rate 20 of the 26 catalog projects from 1 to 5. For each user 8 ratings are
for training and the other 12 are held out. Each method orders those 12, scored by NDCG@10
(1.000 is the best possible order; gain `2^(rating-1) - 1`). Ten seeds, 1 to 10.

- **Trained model:** matrix factorisation with user and item biases (4 factors, learning rate 0.02,
  penalty 0.1, 60 passes). These settings were fixed before the first run and not tuned.
- **Site rules:** the order `rank()` from `lib/rank.ts` gives for the user's intent, with no keywords.
  The code is imported, not copied.
- **Popularity:** each project's mean training rating, pulled toward the overall mean.
- **Random order:** the floor. It is high because only 12 items are ordered and 10 of them count.

## Result

The headline scenario, `mixed`, gives equal weight to four causes of a rating: how good a project is
for everyone, how well its category fits the user's intent, a hidden personal taste, and noise.

| Method | Mean NDCG@10 | Lowest seed | Highest seed | Seeds where the model is higher |
|---|---|---|---|---|
| Trained model | 0.865 | 0.822 | 0.885 | - |
| Site rules | 0.810 | 0.789 | 0.839 | 10 of 10 |
| Popularity | 0.811 | 0.773 | 0.854 | 10 of 10 |
| Random order | 0.669 | 0.649 | 0.683 | 10 of 10 |

The model comes first **in this made-up world**. That says little about real visitors, because the
winner depends on what the generator puts into the ratings. The same code under other generators
(mean over the same ten seeds, each with noise added):

| Scenario | Trained model | Site rules | Popularity | Random order |
|---|---|---|---|---|
| `mixed` | 0.865 | 0.810 | 0.811 | 0.669 |
| `intentOnly` | 0.830 | 0.865 | 0.661 | 0.655 |
| `tasteOnly` | 0.776 | 0.668 | 0.672 | 0.672 |
| `appealOnly` | 0.863 | 0.665 | 0.884 | 0.670 |

## Where the model is worse

- `intentOnly`: when only the intent matters and the hand-set weights are right, the rules beat the
  model (0.865 against 0.830).
- `appealOnly`: when everyone likes the same things, plain popularity beats the model (0.884 against
  0.863).
- It needs ratings. The site collects none, and a new visitor has none; the rules work on the first
  visit. This experiment only scores users with 8 ratings already.
- It gives a number with no reason. The rules show which signal added each point.

## How the generator could favour a method

- **The model:** the hidden taste is a dot product of user and item vectors, the same form matrix
  factorisation learns (3 hidden dimensions, the model has 4).
- **The rules:** the intent fit is built from the site's own `CATEGORY_WEIGHTS`, so it assumes the
  editor's weights are true. Where intent plays no part (`tasteOnly`, `appealOnly`) the rules do no
  better than random.
- **Against the rules:** they get no keywords, so the part of the site that reads them is not tested.
- **Popularity:** the shared "good for everyone" term is what it estimates.
- Which projects a user rates is uniformly random. Real visitors rate what they were shown and
  chose, which this does not model.

Deciding whether a trained model is worth using needs real ratings, collected with consent.
