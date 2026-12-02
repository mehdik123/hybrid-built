/**
 * Part 3 test: Fast 4G + 4x CPU, load, wait 3s, scroll steadily to the bottom.
 * Reports frame stats and any image that was on screen but not decoded yet ("gaps").
 * Usage: node scripts/qa-scroll.mjs [baseUrl] [lang=en] [pxPerSec=1400]
 */
import { chromium } from "playwright";

const BASE = process.argv[2] || "http://127.0.0.1:4173";
const LANG = process.argv[3] || "en";
const SPEED = Number(process.argv[4] || 1400);

const PROFILES = [
  { name: "desktop 1440x900", viewport: { width: 1440, height: 900 }, mobile: false },
  { name: "mobile 390x844", viewport: { width: 390, height: 844 }, mobile: true },
];

const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const rows = [];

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
  await cdp.send("Network.enable");
  await cdp.send("Network.emulateNetworkConditions", {
    offline: false,
    latency: 165,
    downloadThroughput: (9 * 1024 * 1024) / 8,
    uploadThroughput: (1.5 * 1024 * 1024) / 8,
  });
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.goto(BASE, { waitUntil: "load", timeout: 180000 });
  await page.waitForTimeout(3000);

  await page.evaluate(() => {
    window.__f = [];
    window.__gaps = new Set();
    let last = performance.now();
    const loop = (t) => {
      window.__f.push(t - last); if (t - last > 50) (window.__slow = window.__slow || []).push([Math.round(t), Math.round(t - last), Math.round(scrollY)]);
      last = t;
      window.__id = requestAnimationFrame(loop);
    };
    window.__id = requestAnimationFrame(loop);
    window.__gapTimer = setInterval(() => {
      for (const img of document.images) {
        const r = img.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight || r.right < 0 || r.left > innerWidth) continue;
        if (r.width === 0 || r.height === 0) continue;
        if (getComputedStyle(img).visibility === "hidden") continue;
        if (!img.complete || img.naturalWidth === 0) window.__gaps.add(img.currentSrc || img.src);
      }
    }, 100);
  });

  const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  const stepMs = 16;
  const stepPx = (SPEED * stepMs) / 1000;
  if (p.mobile) {
    for (let y = 0; y < total; y += stepPx) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      await page.waitForTimeout(stepMs);
    }
  } else {
    await page.mouse.move(720, 450);
    for (let n = 0; n < total / stepPx + 40; n++) {
      await page.mouse.wheel(0, stepPx);
      await page.waitForTimeout(stepMs);
    }
  }
  await page.waitForTimeout(800);

  const res = await page.evaluate(() => {
    cancelAnimationFrame(window.__id);
    clearInterval(window.__gapTimer);
    const f = window.__f.slice(2).sort((a, b) => a - b);
    const avg = f.reduce((a, b) => a + b, 0) / f.length;
    return {
      frames: f.length,
      avgMs: +avg.toFixed(1),
      p95: +f[Math.floor(f.length * 0.95)].toFixed(1),
      over33: f.filter((x) => x > 33.4).length,
      over50: f.filter((x) => x > 50).length,
      maxMs: Math.round(f[f.length - 1]),
      reachedBottom: Math.round(scrollY),
      docH: document.documentElement.scrollHeight - innerHeight,
      gaps: [...window.__gaps].length,
      gapList: [...window.__gaps].slice(0, 5).join(" "), slow: JSON.stringify((window.__slow || []).slice(0, 25)),
    };
  });
  rows.push({ profile: p.name, lang: LANG, ...res });
  await ctx.close();
}
await browser.close();
console.table(rows);

