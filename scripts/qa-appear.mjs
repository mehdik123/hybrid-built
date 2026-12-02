/**
 * How long after a block enters the viewport until it is actually visible (clip-path open, image decoded).
 * Steady scroll at 4x CPU. Targets: app card, app phone screen, both product covers.
 * Usage: node scripts/qa-appear.mjs [baseUrl]
 */
import { chromium } from "playwright";

const BASE = process.argv[2] || "http://127.0.0.1:4173";
const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());

for (const [name, w, h, mobile] of [["mobile", 390, 844, true], ["desktop", 1440, 900, false]]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, isMobile: mobile, hasTouch: mobile, deviceScaleFactor: mobile ? 2 : 1 });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForTimeout(3000);

  await page.evaluate(() => {
    const targets = {
      appCard: document.querySelector('#app [style*="466"]'),
      appScreen: document.querySelector("#app [data-screen] img"),
      hybridCover: document.querySelectorAll("#products [data-clip-inner]")[0],
      splitCover: document.querySelectorAll("#products [data-clip-inner]")[1],
    };
    const t0 = performance.now();
    window.__appear = {};
    const visible = (el) => {
      let n = el;
      while (n && n !== document.body) {
        const cs = getComputedStyle(n);
        if (cs.opacity === "0" || cs.visibility === "hidden") return "opacity0:" + (n.className || n.tagName).toString().slice(0, 30);
        const cp = cs.clipPath;
        if (cp && cp !== "none" && !/inset\(0(%|px)? /.test(cp)) return "clip:" + cp.slice(0, 22);
        n = n.parentElement;
      }
      const img = el.tagName === "IMG" ? el : el.querySelector("img");
      if (img && !(img.complete && img.naturalWidth)) return "img-loading";
      return "ok";
    };
    const tick = () => {
      const now = performance.now() - t0;
      for (const [k, el] of Object.entries(targets)) {
        if (!el) continue;
        const r = el.getBoundingClientRect();
        const rec = (window.__appear[k] ??= { states: [] });
        const inView = r.top < innerHeight && r.bottom > 0;
        if (inView && rec.enter == null) rec.enter = Math.round(now);
        if (rec.enter != null) {
          const s = visible(el);
          const last = rec.states[rec.states.length - 1];
          if (!last || last[1] !== s) rec.states.push([Math.round(now) - rec.enter, s, Math.round(r.top)]);
          if (s === "ok" && rec.ok == null) rec.ok = Math.round(now) - rec.enter;
        }
      }
      if (now < 40000) setTimeout(tick, 50);
    };
    tick();
  });

  const target = await page.evaluate(() => document.querySelector("#products").getBoundingClientRect().bottom + scrollY);
  const pxPerSec = mobile ? 900 : 1400;
  const start = Date.now();
  let y = await page.evaluate(() => scrollY);
  while (y < target) {
    if (mobile) await page.evaluate((d) => window.scrollBy(0, d), pxPerSec / 20);
    else await page.mouse.wheel(0, pxPerSec / 20);
    await page.waitForTimeout(50);
    y = await page.evaluate(() => scrollY);
    if (Date.now() - start > 60000) break;
  }
  await page.waitForTimeout(3000);
  const res = await page.evaluate(() => window.__appear);
  console.log(`\n== ${name} ==`);
  for (const [k, v] of Object.entries(res)) {
    console.log(k.padEnd(12), "visibleAfterEnter=", v.ok ?? "NEVER", "ms  states:", JSON.stringify(v.states.slice(0, 6)));
  }
  await ctx.close();
}
await browser.close();
