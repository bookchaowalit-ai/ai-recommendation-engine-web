// Lets Node run the TypeScript as written: relative imports without an extension resolve to `.ts`,
// so the experiment imports the site's real `lib/rank.ts` with no extra dependency.
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, nextResolve) {
    const extensionless = specifier.startsWith(".") && !/\.[a-z]+$/.test(specifier);
    const result = nextResolve(extensionless ? `${specifier}.ts` : specifier, context);
    // The package declares no module type, so say what these files are instead of having Node guess.
    return result.url.endsWith(".ts") ? { ...result, format: "module-typescript" } : result;
  },
});
