/** Offline experiment: `node --import ./experiments/recommender/register.mjs experiments/recommender/run.ts` */
import { mkdirSync, writeFileSync } from "node:fs";
import { ITEMS, SCENARIOS, USERS } from "./data";
import { evaluate, run, SEEDS, tables } from "./evaluate";

const here = new URL(".", import.meta.url);
const results = evaluate();
writeFileSync(new URL("results.json", here), `${JSON.stringify(results, null, 2)}\n`);

// The trained model's score for every made-up user and project, for the first seed.
const first = run(SEEDS[0], SCENARIOS.mixed);
const rows = ["user,intent,slug,predicted_rating"];
for (let user = 0; user < USERS; user++) {
  ITEMS.forEach((item, index) => rows.push(`${user},${first.intents[user]},${item.slug},${first.model.predict(user, index).toFixed(3)}`));
}
mkdirSync(new URL("out/", here), { recursive: true });
writeFileSync(new URL("out/scores.csv", here), `${rows.join("\n")}\n`);

const { headline, scenarios } = tables(results);
console.log(`Seed ${SEEDS[0]}: ${first.trained} training ratings, ${first.heldOut} held out, ${first.judged} users judged.`);
console.log(`Training error (MSE) ${first.model.losses[0].toFixed(3)} -> ${first.model.losses.at(-1)?.toFixed(3)}\n`);
console.log(`${headline}\n\n${scenarios}`);
