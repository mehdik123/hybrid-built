import fs from "node:fs";
const p = "src/components/sections/ResultsSlider.tsx";
let s = fs.readFileSync(p, "utf8");
const crlf = s.includes("\r\n");
s = s.replace(/\r\n/g, "\n");
const rep = (a, b) => {
  if (!s.includes(a)) throw new Error("missing: " + a.slice(0, 60));
  s = s.replace(a, b);
};
// wipe engine
const w1 = s.indexOf("    const wiped = new WeakSet<HTMLElement>();");
const w2 = s.indexOf("    let lastIdx = -1;");
s = s.slice(0, w1) + s.slice(w2);
rep("      if (best < cardW * 0.6 && !wiped.has(card)) playWipe(card);\n", "");
rep("// Drift engine: one gsap.ticker callback owns track x, centre zoom, counter and wipes.", "// Drift engine: one gsap.ticker callback owns track x, centre zoom and counter.");
// copies
rep(
  "  const copies = reduced ? 1 : 2;",
  `  // One loop is ~15 cards wide (>= 6000px on desktop). Two copies keep every pair at least one loop
  // apart; if a loop were ever shorter than 2x the viewport, a third copy keeps duplicates off screen.
  const pairW = (isDesktopW() ? 200 : 118) * 2 + 2 + (isDesktopW() ? 16 : 12);
  const copies = reduced ? 1 : pairW * PAIR_COUNT < 2 * window.innerWidth ? 3 : 2;`
);
rep(
  "const pad2 = (n: number) => String(n).padStart(2, \"0\");",
  "const pad2 = (n: number) => String(n).padStart(2, \"0\");\nconst isDesktopW = () => typeof window !== \"undefined\" && window.matchMedia(\"(min-width: 768px)\").matches;"
);
// wipe prop
rep("      wipe={!reduced}\n", "");
rep("  wipe,\n}: {", "}: {");
rep("  priority: boolean;\n  wipe?: boolean;\n}) => {\n  const [visible", "  priority: boolean;\n}) => {\n  const [visible");
rep(
  `      <div data-after={wipe ? "" : undefined} className="absolute inset-0" style={{ clipPath: "inset(0 0% 0 0)" }}>`,
  `      <div className="absolute inset-0">`
);
const l1 = s.indexOf("      {wipe ? (");
const l2 = s.indexOf("      ) : null}\n      <span\n        className={cn(\n          \"absolute top-2 start-2");
if (l1 < 0 || l2 < 0) throw new Error("wipe line markers");
s = s.slice(0, l1) + s.slice(l2 + "      ) : null}\n".length);
fs.writeFileSync(p, crlf ? s.replace(/\n/g, "\r\n") : s);

const q = "src/content/testimonials.ts";
let t = fs.readFileSync(q, "utf8");
t = t.replace("  16, 1, 7, 9, 12, 15, 2, 6, 4, 8, 14, 3, 5, 10, 13, 11,", "  16, 7, 9, 12, 15, 2, 6, 4, 8, 14, 3, 5, 10, 13, 11,");
fs.writeFileSync(q, t);
console.log("ok");
