/** Cost of one forced layout after a tiny write (4x CPU), with/without CSS containment on sections. */
import { chromium } from "playwright";
const BASE = process.argv[2] || "http://127.0.0.1:4173";
const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
await page.goto(BASE, { waitUntil: "load" });
await page.waitForTimeout(5000);
await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
const measure = () =>
  page.evaluate(() => {
    const el = document.querySelector("main section:last-of-type") || document.body;
    const times = [];
    for (let i = 0; i < 20; i++) {
      el.style.paddingTop = i % 2 ? "1px" : "0px";
      const t = performance.now();
      void document.documentElement.scrollTop;
      times.push(performance.now() - t);
    }
    return times.reduce((a, b) => a + b, 0) / times.length;
  });
console.log("tiny write in last section -> forced layout avg ms:", (await measure()).toFixed(1));
const heroOnly = await page.evaluate(() => {
  const el = document.querySelector(".hx-sub");
  const times = [];
  for (let i = 0; i < 20; i++) {
    el.style.opacity = i % 2 ? "0.99" : "1";
    const t = performance.now();
    void document.documentElement.scrollTop;
    times.push(performance.now() - t);
  }
  return times.reduce((a, b) => a + b, 0) / times.length;
});
console.log("opacity write in hero -> forced layout avg ms:", heroOnly.toFixed(1));
const sectionCount = await page.evaluate(() => ({ sections: document.querySelectorAll("main > section, main > div, main > footer").length, nodes: document.getElementsByTagName("*").length, imgs: document.images.length }));
console.log(sectionCount);
await browser.close();
