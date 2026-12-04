import localFont from "next/font/local";

// Self-hosted latin subsets from Google Fonts: the build-time Google download fails intermittently.
const text = localFont({
  src: "../fonts/figtree-latin.woff2",
  weight: "300 900",
  display: "swap",
  variable: "--site-text",
});
const display = localFont({
  src: "../fonts/inter-tight-latin.woff2",
  weight: "600 700",
  display: "swap",
  variable: "--site-display",
});

/** Applied to the header, footer and home page. Add to <body> to roll out across the site. */
export const siteFonts = `${text.className} ${display.variable}`;

/** Variables only, set on <body> so the dashboard theme reaches portals. Changes nothing by itself. */
export const siteFontVars = `${text.variable} ${display.variable}`;
