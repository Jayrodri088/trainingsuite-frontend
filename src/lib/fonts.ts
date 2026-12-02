import { Figtree, Inter_Tight } from "next/font/google";

const text = Figtree({ subsets: ["latin"], display: "swap", variable: "--site-text" });
const display = Inter_Tight({ subsets: ["latin"], display: "swap", weight: ["600", "700"], variable: "--site-display" });

/** Applied to the header, footer and home page. Add to <body> to roll out across the site. */
export const siteFonts = `${text.className} ${display.variable}`;

/** Variables only, set on <body> so the dashboard theme reaches portals. Changes nothing by itself. */
export const siteFontVars = `${text.variable} ${display.variable}`;
