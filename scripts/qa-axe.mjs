/**
 * WCAG 2.1 AA contrast + basic a11y with axe-core, desktop and mobile, per language.
 * Scrolls the page first so reveal animations have finished (axe reads computed colours/opacity).
 * Usage: node scripts/qa-axe.mjs [baseUrl] [langs=en,fr,ar]
 */
import fs from "node:fs";
import { createRequire } from "node:module";
import { chromium } from "playwright";

const require = createRequire(import.meta.url);
const axeSource = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8");
const BASE = process.argv[2] || "http://127.0.0.1:4173";
const LANGS = (process.argv[3] || "en,fr,ar").split(",");

const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const rows = [];
const details = [];

for (const lang of LANGS) {
  for (const p of [
    { name: "desktop", viewport: { width: 1440, height: 900 }, mobile: false },
    { name: "mobile", viewport: { width: 390, height: 844 }, mobile: true },
  ]) {
    const ctx = await browser.newContext({ viewport: p.viewport, isMobile: p.mobile, hasTouch: p.mobile });
    await ctx.addInitScript((l) => localStorage.setItem("hybrid-built-lang-v2", l), lang);
    const page = await ctx.newPage();
    await page.goto(BASE, { waitUntil: "load", timeout: 120000 });
    await page.waitForTimeout(3500);
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < total; y += 400) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      await page.waitForTimeout(60);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(1200);
    await page.evaluate(axeSource);
    const result = await page.evaluate(async () => {
      // eslint-disable-next-line no-undef
      const r = await axe.run(document, {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] },
        resultTypes: ["violations"],
      });
      return r.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.slice(0, 6).map((n) => ({
          target: n.target.join(" "),
          summary: (n.any[0]?.message || n.failureSummary || "").slice(0, 160),
        })),
        count: v.nodes.length,
      }));
    });
    const contrast = result.find((v) => v.id === "color-contrast");
    rows.push({
      lang,
      vp: p.name,
      violations: result.length,
      contrastNodes: contrast?.count ?? 0,
      other: result.filter((v) => v.id !== "color-contrast").map((v) => `${v.id}(${v.count})`).join(" ") || "-",
    });
    details.push({ lang, vp: p.name, result });
    await ctx.close();
  }
}
await browser.close();
console.table(rows);
fs.writeFileSync("qa-shots/axe-report.json", JSON.stringify(details, null, 2));
for (const d of details) {
  for (const v of d.result) {
    console.log(`\n[${d.lang}/${d.vp}] ${v.id} (${v.impact}) x${v.count}`);
    for (const n of v.nodes) console.log("   ", n.target, "|", n.summary);
  }
}
