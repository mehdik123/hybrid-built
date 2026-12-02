/**
 * Statement scene QA (Round 9, Part 4).
 * Scrubs the pinned scene at a steady pace and reports frame times plus the number of Layout and
 * Recalculate-Style passes that happened during the scrub (CDP Performance metrics). Screenshots at
 * several progress points land in qa-shots/.
 *
 * Usage: node scripts/qa-scene.mjs [baseUrl] [lang=en]
 */
import fs from "node:fs";
import { chromium } from "playwright";

const BASE = process.argv[2] || "http://127.0.0.1:4173";
const LANG = process.argv[3] || "en";
fs.mkdirSync("qa-shots", { recursive: true });

const PROFILES = [
  { name: "desktop", viewport: { width: 1440, height: 900 }, mobile: false, cpu: 1 },
  { name: "mobile", viewport: { width: 390, height: 844 }, mobile: true, cpu: 1 },
  { name: "mobile-4x", viewport: { width: 390, height: 844 }, mobile: true, cpu: 4 },
];

const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const out = [];

for (const p of PROFILES) {
  const ctx = await browser.newContext({
    viewport: p.viewport,
    isMobile: p.mobile,
    hasTouch: p.mobile,
    deviceScaleFactor: p.mobile ? 2 : 1,
  });
  await ctx.addInitScript((l) => localStorage.setItem("hybrid-built-lang-v2", l), LANG);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Performance.enable");
  await page.goto(BASE, { waitUntil: "load", timeout: 120000 });
  await page.waitForTimeout(6000);

  const geo = await page.evaluate(() => {
    const portrait = document.querySelector("[data-portrait]");
    const stage = portrait.parentElement;
    const spacer = stage.parentElement;
    const top = spacer.getBoundingClientRect().top + window.scrollY;
    return { top, len: spacer.offsetHeight - stage.offsetHeight };
  });

  // Park just before the pin so the entrance tween has played, then rebuild baseline
  await page.evaluate((y) => window.scrollTo(0, y - 200), geo.top);
  await page.waitForTimeout(1500);
  if (p.cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: p.cpu });

  const metric = async () => {
    const m = await cdp.send("Performance.getMetrics");
    const g = (n) => m.metrics.find((x) => x.name === n)?.value ?? 0;
    return { layout: g("LayoutCount"), style: g("RecalcStyleCount"), layoutDur: g("LayoutDuration"), styleDur: g("RecalcStyleDuration") };
  };

  await page.evaluate(() => {
    window.__f = [];
    let last = performance.now();
    const loop = (t) => {
      window.__f.push(t - last);
      last = t;
      window.__id = requestAnimationFrame(loop);
    };
    window.__id = requestAnimationFrame(loop);
  });
  const before = await metric();
  const shots = [0.05, 0.3, 0.5, 0.7, 0.85, 0.97];
  const step = 12;
  const end = geo.top + geo.len + 200;
  let shotIdx = 0;
  for (let y = geo.top - 200; y <= end; y += step) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(16);
    const prog = (y - geo.top) / geo.len;
    if (shotIdx < shots.length && prog >= shots[shotIdx]) {
      if (p.cpu === 1) {
        await page.waitForTimeout(700);
        await page.screenshot({ path: `qa-shots/scene-${LANG}-${p.name}-${Math.round(shots[shotIdx] * 100)}.png` });
      }
      shotIdx++;
    }
  }
  const after = await metric();
  const f = await page.evaluate(() => {
    cancelAnimationFrame(window.__id);
    return window.__f.slice(2);
  });
  f.sort((a, b) => a - b);
  const avg = f.reduce((a, b) => a + b, 0) / f.length;
  out.push({
    profile: p.name,
    frames: f.length,
    avgMs: +avg.toFixed(1),
    p95: +f[Math.floor(f.length * 0.95)].toFixed(1),
    over33: f.filter((x) => x > 33.4).length,
    over50: f.filter((x) => x > 50).length,
    layoutPasses: after.layout - before.layout,
    stylePasses: after.style - before.style,
    layoutMs: +((after.layoutDur - before.layoutDur) * 1000).toFixed(1),
    styleMs: +((after.styleDur - before.styleDur) * 1000).toFixed(1),
  });
  if (p.cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  await ctx.close();
}
await browser.close();
console.table(out);
