import { preload } from "react-dom";
import "./fonts.css";

// The font files are in public/fonts, their CSS in fonts.css. The classes set the --font-* variables.
// The font variables sit on <html>: the App shell tokens live on :root and read them from there.
// Public Sans carries the reading text; Big Shoulders, a tall scoreboard face, sets the titles, ranks and scores.
export const bodySans = {
  variable: "ff-rd-body",
  preload: ["/fonts/public-sans-latin.c1b6da51.woff2"],
};

export const podium = {
  variable: "ff-rd-display",
  preload: ["/fonts/big-shoulders-latin.5faff1f8.woff2"],
};

/** Asks for the main files before the CSS is read. Call it in the layout with the fonts the page uses. */
export function preloadFonts(...fonts: { readonly preload: readonly string[] }[]) {
  for (const href of fonts.flatMap((font) => font.preload)) {
    preload(href, { as: "font", type: "font/woff2", crossOrigin: "anonymous" });
  }
}
