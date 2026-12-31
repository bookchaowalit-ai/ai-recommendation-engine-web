# Ranking Desk — Recommendation Engine

A transparent, rule-based recommender over the Bookchaowalit project catalog
(`lib/related-projects.ts`). Pick an intent (learn / make / ship), optionally
add keywords, and the desk ranks projects with hand-set category weights plus
keyword overlap. Every score is printed with its reasons.

## Honesty

- The site uses no machine-learning model, embeddings, or user tracking: weights
  live in `lib/rank.ts` and are editorial.
- The catalog is static and shipped with the app.
- The trained model below is an offline experiment on made-up data. No page or
  API of the site uses it.

## Offline experiment: a trained recommender beside the rules

`experiments/recommender` trains a small matrix factorisation model and compares
it with the rules of the site, a popularity baseline and a random order.

```bash
npm run experiment
```

This needs Node 22.18 or newer, and no download or extra package. It writes the
predicted rating of every user for every project to `scores.json` (not
committed) and the numbers below to `report.json`. The tests run the experiment
again and fail if `report.json` or this section differs.

**The data is made up.** A fixed seed (20261231) makes 400 synthetic users who
rate the real catalog from 1 to 5. No real person is behind any rating. A rating
adds up the rule weight for the user's intent, a general appeal of the project,
a match of hidden tastes, and noise.

**The comparison.** There are 2861 ratings for training and 2036 held out: a
quarter of the ratings of each of 320 returning users, and all ratings of 80 new
users. Training lowers the loss from 1.2923 to 0.3397. Each method ranks the
projects that the user has no training rating for. The measure is NDCG@10: 1 is
the best possible order, a held-out 4 is worth 1 and a 5 is worth 2. Projects
with no held-out rating count as 0. Users with no held-out 4 or 5 are left out.

| Users | Count | Model | Rules | Popularity | Random |
| --- | --- | --- | --- | --- | --- |
| Returning, all | 232 | 0.5924 | 0.4953 | 0.5810 | 0.3152 |
| Returning, learn | 70 | 0.5320 | 0.4882 | 0.5134 | 0.3453 |
| Returning, make | 75 | 0.5454 | 0.4358 | 0.5558 | 0.3285 |
| Returning, ship | 87 | 0.6815 | 0.5523 | 0.6571 | 0.2795 |
| New (no training ratings) | 79 | 0.4743 | 0.5046 | 0.5251 | 0.2889 |

The same comparison on 10 other seeds shows how stable this is:

- For returning users the model beat the rules in 10 of 10 and popularity in 8 of 10.
- For new users the model beat the rules in 2 of 10 and popularity in 0 of 10.

**What it means.** When a user has past ratings, the model can learn things the
rules do not know. Its lead over the rules is clear on this data, but its lead
over plain popularity is small.

**Where the model is worse:**

- For new users it is behind both the rules and popularity. It can only give
  them the project averages, while the rules know the intent. Visitors of this
  site are all new in this sense, because the site keeps no ratings.
- For returning users with the "make" intent it is behind popularity.
- It is not told the intent, ignores typed keywords, and cannot give the reasons
  that the rules print with each score.

**What it does not show.** The result depends on how the ratings are made up:
the rule weights are part of them, which helps the rules, and so are hidden
tastes, which help the model. It says nothing about real visitors. The model
settings were set once by hand and not tuned. The live page keeps using the rules.

## Run

```bash
npm ci
npm run dev
```

## Checks

```bash
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

CI (`.github/workflows/ci.yml`) runs the same checks on pushes to `main` and on pull requests through the shared `platform-ci-workflows` `ci-node.yml`, plus its `security.yml` scans (Gitleaks, Semgrep, OSV-Scanner, Trivy). Reviewed OSV exceptions live in `osv-scanner.toml`.

## Configuration

- `NEXT_PUBLIC_SITE_URL` (optional): canonical origin used for metadata, `/sitemap.xml`, `/robots.txt` and the MCP app info. Defaults to `https://bookchaowalit-recommendation-engine-frontend.vercel.app`; must be an absolute http(s) URL.
