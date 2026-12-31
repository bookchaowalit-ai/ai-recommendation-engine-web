// Runs the offline experiment (`npm run experiment`) and writes scores.json and report.json next to this file.
// Node strips the types itself (22.18 or newer); the hook only adds the ".ts" that the repository's imports leave out.
import { writeFileSync } from "node:fs";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    const isLocalSource = specifier.startsWith(".") && !/\.[a-z]+$/.test(specifier);
    return nextResolve(isLocalSource ? `${specifier}.ts` : specifier, context);
  },
});

const { SEED, makeReport, runExperiment } = await import("./evaluate.ts");
const write = (name, value) => writeFileSync(new URL(name, import.meta.url), `${JSON.stringify(value, null, 2)}\n`);

const main = runExperiment(SEED);
const { users, items } = main.dataset;
const scoresOf = (row) => Object.fromEntries(items.map((slug, column) => [slug, Number(main.scores[row][column].toFixed(4))]));
write("scores.json", {
  seed: SEED,
  note: "Predicted ratings for made-up users. No real person is in this file.",
  users: Object.fromEntries(users.map((user, row) => [user.id, scoresOf(row)])),
});
const report = makeReport(main);
write("report.json", report);
console.table(report.groups);
console.log("Training loss:", report.loss, "Check seeds:", JSON.stringify(report.checkSeeds));
