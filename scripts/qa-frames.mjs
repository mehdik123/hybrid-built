/**
 * Frame-time QA on the production preview.
 * Records (a) a full-page wheel scroll and (b) 10s idle on the transformations carousel,
 * on desktop (no throttle) and mobile emulation (4x CPU throttle).
 *
 * Usage: node scripts/qa-frames.mjs [baseUrl]
 */
import { chromium } from "playwright";

const BASE = process.argv[2] || "http://127.0.0.1:4173";

const PROFILES = [
  { name: "desktop", viewport: { width: 1440, height: 900 }, mobile: false, cpu: 1 },
  { name: "mobile-4x", viewport: { width: 390, height: 844 }, mobile: true, cpu: 4 },
];

const startSampler = () => {
  window.__frames = [];
  let last = performance.now();
  window.__slow = [];
  const loop = (t) => {
    const d = t - last;
    window.__frames.push(d);
    if (d > 33.4) {
      const at = [...document.querySelectorAll("main > section, main > div > section, footer")].find((s) => {
        const r = s.getBoundingClientRect();
        return r.top <= innerHeight / 2 && r.bottom >= innerHeight / 2;
      });
      window.__slow.push(`${Math.round(d)}ms@${at?.id || at?.className?.split(" ")[0] || "?"}`);
    }
    last = t;
    window.__rafId = requestAnimationFrame(loop);
  };
  window.__rafId = requestAnimationFrame(loop);
};

const stopSampler = () => {
  cancelAnimationFrame(window.__rafId);
  const f = window.__frames.slice(2);
  const avg = f.reduce((a, b) => a + b, 0) / Math.max(1, f.length);
  return {
    frames: f.length,
    avg: Math.round(avg * 10) / 10,
    over33: f.filter((x) => x > 33.4).length,
    over50: f.filter((x) => x > 50).length,
    max: Math.round(Math.max(0, ...f)),
    slow: window.__slow.slice(0, 40).join(" "),
  };
};

const launch = async () => {
  try {
    return await chromium.launch({
      channel: "chrome",
      headless: true,
      args: process.env.GPU ? ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"] : [],
    });
  } catch {
    return chromium.launch({ headless: true });
  }
};

const browser = await launch();
const results = [];

for (const p of PROFILES) {
  const context = await browser.newContext({
    viewport: p.viewport,
    isMobile: p.mobile,
    hasTouch: p.mobile,
    deviceScaleFactor: p.mobile ? 2 : 1,
  });
  await context.addInitScript(() => {
    try {
      localStorage.setItem("hybrid-built-lang-v2", "en");
    } catch {
      /* ignore */
    }
  });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  await page.goto(BASE, { waitUntil: "networkidle", timeout: 120000 });
  await page.waitForTimeout(1500);
  if (p.cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: p.cpu });

  // (a) full-page scroll with wheel events (drives Lenis on desktop, native on mobile)
  await page.evaluate(startSampler);
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  if (p.mobile) {
    for (let y = 0; y < total; y += 120) {
      await page.evaluate((yy) => window.scrollTo(0, yy), y);
      await page.waitForTimeout(16);
    }
  } else {
    for (let i = 0; i < Math.ceil(total / 100); i++) {
      await page.mouse.wheel(0, 100);
      await page.waitForTimeout(16);
    }
  }
  await page.waitForTimeout(800);
  const scroll = await page.evaluate(stopSampler);

  // (b) 10s idle on the carousel
  await page.evaluate(() => {
    const el = document.querySelector("#proof");
    const top = el ? el.getBoundingClientRect().top + window.scrollY : 0;
    window.scrollTo(0, top);
  });
  await page.waitForTimeout(1500);
  await page.evaluate(startSampler);
  await page.waitForTimeout(10000);
  const idle = await page.evaluate(stopSampler);

  if (p.cpu > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate: 1 });
  results.push({ profile: p.name, scroll, idleCarousel: idle });
  await context.close();
}

await browser.close();
console.log(JSON.stringify(results, null, 2));
