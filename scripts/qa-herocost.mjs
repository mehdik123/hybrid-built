/**
 * Diagnostic: frame cost while scrolling the first 1400px (hero), 4x CPU, desktop 1440x900,
 * with variants that switch off one hero ingredient at a time.
 * Usage: node scripts/qa-herocost.mjs [baseUrl]
 */
import { chromium } from "playwright";

const BASE = process.argv[2] || "http://127.0.0.1:4173";
const VARIANTS = {
  baseline: "",
  willChange: ".hx-frame-in{will-change:transform} .hx-wm-text{will-change:transform} .hx-text{will-change:transform,opacity}",
  noScale: ".hx-frame-in{transform:none !important}",
  videoRadius: ".hx-frame-in{overflow:visible !important;border-radius:0 !important;background:none !important} .hx-media{border-radius:16px}",
  noVideo: ".hx-frame video{display:none !important}",
};

const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const rows = [];
for (const [name, css] of Object.entries(VARIANTS)) {
  for (let run = 0; run < 4; run++) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await ctx.addInitScript(() => localStorage.setItem("hybrid-built-lang-v2", "en"));
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    await page.goto(BASE, { waitUntil: "load", timeout: 120000 });
    await page.waitForTimeout(3500);
    if (css) await page.addStyleTag({ content: css });
    if (name === "noScrub") await page.evaluate(() => window.ScrollTrigger?.getAll().forEach((t) => t.vars.scrub && t.kill()));
    await page.evaluate(() => {
      window.__f = [];
      let last = performance.now();
      const loop = (t) => { window.__f.push(t - last); last = t; window.__id = requestAnimationFrame(loop); };
      window.__id = requestAnimationFrame(loop);
    });
    await page.mouse.move(720, 450);
    for (let n = 0; n < 62; n++) {
      await page.mouse.wheel(0, 22.4);
      await page.waitForTimeout(16);
    }
    await page.waitForTimeout(300);
    const r = await page.evaluate(() => {
      cancelAnimationFrame(window.__id);
      const f = window.__f.slice(2);
      return {
        frames: f.length,
        avg: +(f.reduce((a, b) => a + b, 0) / f.length).toFixed(1),
        over33: f.filter((x) => x > 33.4).length,
        over50: f.filter((x) => x > 50).length,
        max: Math.round(Math.max(...f)),
      };
    });
    rows.push({ variant: name, run, ...r });
    await ctx.close();
  }
}
await browser.close();
console.table(rows);
