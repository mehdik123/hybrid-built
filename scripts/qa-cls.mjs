/**
 * Lists layout shifts (value, sources) during load, mobile and desktop, 4x CPU.
 * Usage: node scripts/qa-cls.mjs [baseUrl] [lang=en]
 */
import { chromium } from "playwright";

const BASE = process.argv[2] || "http://127.0.0.1:4173";
const LANG = process.argv[3] || "en";
const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
for (const p of [
  { name: "mobile", viewport: { width: 412, height: 823 }, mobile: true },
  { name: "desktop", viewport: { width: 1440, height: 900 }, mobile: false },
]) {
  const ctx = await browser.newContext({ locale: process.argv[4] || "en-US", viewport: p.viewport, isMobile: p.mobile, hasTouch: p.mobile, deviceScaleFactor: p.mobile ? 2 : 1 });
  await ctx.addInitScript((l) => {
    try { if (l !== "none") localStorage.setItem("hybrid-built-lang-v2", l); } catch {}
    window.__ls = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        window.__ls.push({
          t: Math.round(e.startTime),
          v: +e.value.toFixed(4),
          input: e.hadRecentInput,
          src: (e.sources || []).map((s) => {
            const n = s.node;
            const tag = n ? (n.nodeName + (n.className && typeof n.className === "string" ? "." + n.className.split(" ").slice(0, 2).join(".") : "")) : "?";
            const a = s.previousRect, b = s.currentRect;
            return `${tag} ${Math.round(a.y)}>${Math.round(b.y)} h${Math.round(a.height)}>${Math.round(b.height)} x${Math.round(a.x)}>${Math.round(b.x)} w${Math.round(a.width)}>${Math.round(b.width)}`;
          }),
        });
      }
    }).observe({ type: "layout-shift", buffered: true });
  }, LANG);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.goto(BASE, { waitUntil: "load", timeout: 120000 });
  await page.waitForTimeout(6000);
  const ls = await page.evaluate(() => window.__ls);
  const total = ls.filter((x) => !x.input).reduce((a, b) => a + b.v, 0);
  console.log(`\n== ${p.name} ${LANG}: CLS ${total.toFixed(4)} (${ls.length} shifts)`);
  for (const s of ls) console.log(`  t=${s.t} v=${s.v}${s.input ? " (input)" : ""}`, s.src.slice(0, 4).join(" | "));
  await ctx.close();
}
await browser.close();
