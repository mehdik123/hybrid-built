/**
 * Load-time CPU profile (4x CPU throttle): top self-time functions and long tasks while the page mounts.
 * Usage: node scripts/qa-profile.mjs [baseUrl] [lang=en]
 */
import { chromium } from "playwright";

const BASE = process.argv[2] || "http://127.0.0.1:4173";
const LANG = process.argv[3] || "en";
const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
await ctx.addInitScript((l) => localStorage.setItem("hybrid-built-lang-v2", l), LANG);
const page = await ctx.newPage();
const cdp = await ctx.newCDPSession(page);
await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
await cdp.send("Profiler.enable");
await cdp.send("Profiler.setSamplingInterval", { interval: 500 });
await page.addInitScript(() => {
  window.__lt = [];
  new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push([Math.round(e.startTime), Math.round(e.duration)]))).observe({ type: "longtask", buffered: true });
});
await cdp.send("Profiler.start");
await page.goto(BASE, { waitUntil: "load" });
await page.waitForTimeout(6000);
const { profile } = await cdp.send("Profiler.stop");
const lt = await page.evaluate(() => window.__lt);

const nodes = new Map(profile.nodes.map((n) => [n.id, n]));
const self = new Map();
const dt = profile.timeDeltas;
profile.samples.forEach((id, i) => {
  const n = nodes.get(id);
  const k = `${n.callFrame.functionName || "(anon)"} ${n.callFrame.url.split("/").pop()}:${n.callFrame.lineNumber}`;
  self.set(k, (self.get(k) || 0) + (dt[i] || 0) / 1000);
});
// inclusive time per app-chunk function
const parent = new Map(); profile.nodes.forEach((n) => (n.children || []).forEach((c) => parent.set(c, n.id)));
const incl = new Map(); profile.samples.forEach((id, i) => { const seen = new Set(); let cur = id; while (cur) { const n = nodes.get(cur); const k = (n.callFrame.functionName || "(anon)") + " " + n.callFrame.url.split("/").pop() + ":" + n.callFrame.lineNumber + ":" + n.callFrame.columnNumber; if (!seen.has(k)) { seen.add(k); incl.set(k, (incl.get(k) || 0) + (dt[i] || 0) / 1000); } cur = parent.get(cur); } });
console.log("TOP INCLUSIVE (app chunk)"); [...incl.entries()].filter(([k]) => k.includes("index-")).sort((a, b) => b[1] - a[1]).slice(0, 30).forEach(([k, v]) => console.log(v.toFixed(0).padStart(6), k));
const top = [...self.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25);
console.log("TOP SELF TIME (ms, 4x throttled)");
for (const [k, v] of top) console.log(v.toFixed(0).padStart(6), k);
console.log("\nLONG TASKS [start, dur]:", JSON.stringify(lt.slice(0, 30)));
console.log("total long-task time:", lt.reduce((a, b) => a + b[1], 0), "ms in", lt.length, "tasks");
await browser.close();


