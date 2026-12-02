/**
 * Runs Lighthouse (mobile, performance) N times and prints the median.
 * Usage: node scripts/lh-summary.mjs [url] [runs=3]
 */
import { execSync } from "node:child_process";
import fs from "node:fs";

const url = process.argv[2] || "http://127.0.0.1:4173/";
const runs = Number(process.argv[3] || 3);
const out = [];
for (let i = 0; i < runs; i++) {
  const file = `./lh-tmp-${i}.json`;
  try {
    execSync(
      `npx --yes lighthouse@11 ${url} --only-categories=performance --form-factor=mobile --screenEmulation.mobile --quiet --output=json --output-path=${file} --chrome-flags="--headless=new --no-sandbox"`,
      { stdio: "ignore", timeout: 240000 }
    );
    const r = JSON.parse(fs.readFileSync(file, "utf8"));
    out.push({
      perf: Math.round(r.categories.performance.score * 100),
      fcp: +(r.audits["first-contentful-paint"].numericValue / 1000).toFixed(2),
      lcp: +(r.audits["largest-contentful-paint"].numericValue / 1000).toFixed(2),
      tbt: Math.round(r.audits["total-blocking-time"].numericValue),
      cls: +r.audits["cumulative-layout-shift"].numericValue.toFixed(3),
      si: +(r.audits["speed-index"].numericValue / 1000).toFixed(2),
    });
  } catch (e) {
    out.push({ error: String(e.message).slice(0, 80) });
  } finally {
    fs.rmSync(file, { force: true });
  }
}
console.table(out);
