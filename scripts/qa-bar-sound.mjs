/**
 * QA: (1) the mobile bottom CTA is visible at every scroll position, (2) the testimonial plays with sound
 * after a tap, (3) the testimonial controls sit above the bottom bar.
 * Usage: node scripts/qa-bar-sound.mjs [baseUrl]
 */
import { chromium } from "playwright";

const BASE = process.argv[2] || "http://127.0.0.1:4173";
const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: false, deviceScaleFactor: 1 });
await ctx.addInitScript(() => localStorage.setItem("hybrid-built-lang-v2", "en"));
const page = await ctx.newPage();
await page.goto(BASE, { waitUntil: "load", timeout: 120000 });
await page.waitForTimeout(2500);

const barState = () =>
  page.evaluate(() => {
    const bar = document.querySelector("div.fixed.inset-x-0.bottom-0.z-50");
    if (!bar) return { found: false };
    const r = bar.getBoundingClientRect();
    const cs = getComputedStyle(bar);
    return {
      found: true,
      top: Math.round(r.top),
      bottom: Math.round(r.bottom),
      opacity: cs.opacity,
      transform: cs.transform,
      inView: r.top < innerHeight && r.bottom > innerHeight - 2,
    };
  });

const maxY = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
const stops = [0, 0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1];
const barRows = [];
for (const f of stops) {
  await page.evaluate((y) => window.scrollTo(0, y), Math.round(maxY * f));
  await page.waitForTimeout(700);
  barRows.push({ at: `${Math.round(f * 100)}%`, ...(await barState()) });
}
console.table(barRows);
const barOk = barRows.every((r) => r.found && r.inView && Number(r.opacity) === 1);
console.log(barOk ? "PASS bar visible at every scroll position" : "FAIL bar hidden at some scroll position");

// Testimonial: scroll into the pinned stage, tap the card, then check sound and the controls' position.
await page.evaluate(() => document.querySelector("#video-testimonial")?.scrollIntoView());
await page.waitForTimeout(800);
await page.evaluate(() => {
  const st = window.ScrollTrigger?.getAll().find((t) => t.trigger?.id === "" && t.pin);
  const sec = document.querySelector("#video-testimonial");
  const top = sec.getBoundingClientRect().top + window.scrollY;
  window.scrollTo(0, top + sec.offsetHeight * 0.1);
});
await page.waitForTimeout(1000);
const wrapBox = await page.evaluate(() => {
  const v = document.querySelector("#video-testimonial video");
  const b = v.parentElement.getBoundingClientRect();
  return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
});
await page.touchscreen.tap(wrapBox.x, wrapBox.y).catch(async () => {
  await page.mouse.click(wrapBox.x, wrapBox.y);
});
await page.waitForTimeout(2500);
const vid = await page.evaluate(() => {
  const v = document.querySelector("#video-testimonial video");
  const btn = v.closest("[data-stage]") ? null : null;
  const playBtn = [...document.querySelectorAll("#video-testimonial button")].find((b) => b.getAttribute("aria-label") === "Play" || b.getAttribute("aria-label") === "Pause");
  const bar = document.querySelector("div.fixed.inset-x-0.bottom-0.z-50");
  return {
    paused: v.paused,
    muted: v.muted,
    time: Math.round(v.currentTime * 10) / 10,
    stage: document.documentElement.dataset.stage || null,
    playBtnBottom: playBtn ? Math.round(playBtn.getBoundingClientRect().bottom) : null,
    barTop: bar ? Math.round(bar.getBoundingClientRect().top) : null,
    soundButtons: [...document.querySelectorAll("#video-testimonial button")].filter((b) => /sound|son|صوت/i.test(b.textContent || "")).length,
  };
});
console.table([vid]);
const soundOk = vid.stage === "video" && !vid.paused && !vid.muted && vid.soundButtons === 0;
const controlsOk = vid.playBtnBottom === null || vid.barTop === null || vid.playBtnBottom <= vid.barTop;
console.log(soundOk ? "PASS testimonial plays with sound after a tap, no sound button" : "FAIL testimonial sound (see table)");
console.log(controlsOk ? "PASS play control sits above the bottom bar" : "FAIL play control under the bottom bar");

await browser.close();
process.exit(barOk && soundOk && controlsOk ? 0 : 1);
