/**
 * Round 9 regression checks on the production preview:
 *  1. (static shell vs mounted hero lives in scripts/qa-shell.mjs)
 *  2. carousel never shows the same pair twice (up to 2560px wide) + counter total
 *  3. no backward scroll jumps during a steady scroll
 *  4. key content facts, app card colour, product covers, meta tags
 *  5. mobile bottom bar hidden over hero / testimonial stage / final CTA / footer
 *  6. hero screenshots on the brightest and darkest video frame (desktop + mobile)
 * Usage: node scripts/qa-regression.mjs [baseUrl]
 */
import fs from "node:fs";
import { chromium } from "playwright";

const BASE = process.argv[2] || "http://127.0.0.1:4173";
fs.mkdirSync("qa-shots", { recursive: true });
const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const log = (name, ok, extra = "") => console.log(`${ok ? "PASS" : "FAIL"}  ${name}${extra ? "  " + extra : ""}`);

const newPage = async (w, h, mobile, lang = "en", js = true) => {
  const ctx = await browser.newContext({
    viewport: { width: w, height: h },
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: mobile ? 2 : 1,
    javaScriptEnabled: js,
  });
  await ctx.addInitScript((l) => localStorage.setItem("hybrid-built-lang-v2", l), lang);
  return { ctx, page: await ctx.newPage() };
};

// 1. shell vs mounted hero: see scripts/qa-shell.mjs (blocks only the app bundle, all 3 languages)

// 2. carousel duplicates -----------------------------------------------------------------
for (const [w, h, m] of [[1366, 633, false], [1920, 1080, false], [2560, 1300, false], [390, 844, true]]) {
  const { ctx, page } = await newPage(w, h, m, "en");
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForSelector("#proof [data-card]", { timeout: 30000 });
  await page.evaluate(() => {
    const el = document.querySelector("#proof");
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 40);
  });
  let dupes = 0;
  let maxVisible = 0;
  for (let i = 0; i < 12; i++) {
    await page.waitForTimeout(1500);
    const r = await page.evaluate(() => {
      const cards = [...document.querySelectorAll("#proof [data-card]")].filter((c) => {
        const b = c.getBoundingClientRect();
        return b.right > 0 && b.left < innerWidth;
      });
      const ids = cards.map((c) => c.querySelector("img")?.getAttribute("src") || "");
      return { n: ids.length, dupes: ids.length - new Set(ids).size };
    });
    dupes += r.dupes;
    maxVisible = Math.max(maxVisible, r.n);
  }
  const total = await page.evaluate(() => document.querySelector("#proof .tabular-nums")?.textContent);
  log(`carousel: no duplicate pair visible @${w}`, dupes === 0, `maxVisible=${maxVisible} counter="${total}"`);
  await ctx.close();
}

// 3. backward scroll jumps ---------------------------------------------------------------
for (const [w, h, m] of [[1440, 900, false], [390, 844, true]]) {
  const { ctx, page } = await newPage(w, h, m, "en");
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForTimeout(4000);
  await page.evaluate(() => {
    window.__y = [];
    const loop = () => { window.__y.push(window.scrollY); window.__id = requestAnimationFrame(loop); };
    loop();
  });
  const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  if (m) {
    for (let y = 0; y < total; y += 24) { await page.evaluate((yy) => window.scrollTo(0, yy), y); await page.waitForTimeout(16); }
  } else {
    await page.mouse.move(720, 450);
    for (let n = 0; n < total / 30 + 30; n++) { await page.mouse.wheel(0, 30); await page.waitForTimeout(16); }
  }
  await page.waitForTimeout(600);
  const res = await page.evaluate(() => {
    cancelAnimationFrame(window.__id);
    let worst = 0, at = 0;
    for (let i = 1; i < window.__y.length; i++) {
      const d = window.__y[i - 1] - window.__y[i];
      if (d > worst) { worst = d; at = window.__y[i]; }
    }
    return { worst: Math.round(worst), at: Math.round(at), samples: window.__y.length };
  });
  log(`no backward scroll jump @${w}x${h}`, res.worst <= 2, `worst=${res.worst}px at y=${res.at}`);
  await ctx.close();
}

// 4. content facts -----------------------------------------------------------------------
{
  const { ctx, page } = await newPage(1440, 900, false, "en");
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForTimeout(3000);
  const f = await page.evaluate(() => {
    const text = document.body.innerText;
    const cardEl = document.querySelector("[style*='aspect-ratio: 466 / 600'], [style*='466 / 600']");
    const covers = [...document.querySelectorAll("#products img, img[src*='cover']")].map((i) => ({
      src: i.getAttribute("src"), w: i.naturalWidth, h: i.naturalHeight, box: i.getBoundingClientRect().width / Math.max(1, i.getBoundingClientRect().height),
    }));
    return {
      price: /240\s*درهم/.test(text) && /\$24/.test(text),
      proof: text.includes("4+ years coaching. 500+ clients. 534K on Instagram."),
      cardBg: cardEl ? getComputedStyle(cardEl).backgroundColor : null,
      covers,
      metaDomain: [...document.querySelectorAll("meta[content*='mehdikamal.com'], link[href*='mehdikamal.com']")].length,
      metaBad: [...document.querySelectorAll("meta[content], link[href]")].filter((e) => /lovable|vercel\.app|localhost/.test(e.getAttribute("content") || e.getAttribute("href") || "")).length,
      ogImage: document.querySelector("meta[property='og:image']")?.getAttribute("content"),
    };
  });
  log("price 240 درهم / $24 present", f.price);
  log("'4+ years coaching. 500+ clients. 534K on Instagram.' present", f.proof);
  log("app card is crimson", f.cardBg === "rgb(232, 17, 45)", String(f.cardBg));
  for (const c of f.covers) log(`product cover not cropped ${c.src}`, Math.abs(c.box - c.w / c.h) < 0.04, `box=${c.box.toFixed(3)} native=${(c.w / c.h).toFixed(3)}`);
  log("meta tags use mehdikamal.com", f.metaDomain >= 4 && f.metaBad === 0, `tags=${f.metaDomain} bad=${f.metaBad} og=${f.ogImage}`);
  await ctx.close();
}
{
  const { ctx, page } = await newPage(1440, 900, false, "ar");
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForTimeout(2500);
  const rtl = await page.evaluate(() => ({ dir: document.documentElement.dir, lang: document.documentElement.lang, price: /240\s*درهم/.test(document.body.innerText) && /\$24/.test(document.body.innerText) }));
  log("Arabic is RTL and shows the price", rtl.dir === "rtl" && rtl.lang === "ar" && rtl.price, JSON.stringify(rtl));
  await ctx.close();
}

// 5. mobile bottom bar -------------------------------------------------------------------
{
  const { ctx, page } = await newPage(390, 844, true, "en");
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForTimeout(3500);
  const opacity = () => page.evaluate(() => {
    const bar = [...document.querySelectorAll("div")].find((d) => d.className?.includes?.("md:hidden") && d.className.includes("fixed inset-x-0 bottom-0"));
    return bar ? parseFloat(getComputedStyle(bar).opacity) : -1;
  });
  const at = async (sel, offset = 0) => {
    await page.evaluate(([s, o]) => {
      const el = document.querySelector(s);
      window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY + o);
    }, [sel, offset]);
    await page.waitForTimeout(900);
    return opacity();
  };
  const hero = await at("section.hx", 200);
  log("bottom bar hidden over hero", hero === 0, `opacity=${hero}`);
  // reveal the bar by scrolling up through a mid section, then check each hide zone
  await page.evaluate(() => window.scrollTo(0, document.querySelector("#offer").getBoundingClientRect().top + window.scrollY + 300));
  await page.waitForTimeout(500);
  await page.evaluate(() => window.scrollBy(0, -80));
  await page.waitForTimeout(900);
  const mid = await opacity();
  log("bottom bar shows when scrolling up mid-page", mid > 0.9, `opacity=${mid}`);
  const story = await at("#video-testimonial", 400);
  log("bottom bar hidden over testimonial stage", story === 0, `opacity=${story}`);
  const fin = await at("#final-cta", 100);
  log("bottom bar hidden over final CTA", fin === 0, `opacity=${fin}`);
  const foot = await at("footer", 0);
  log("bottom bar hidden over footer", foot === 0, `opacity=${foot}`);
  await ctx.close();
}

// 6. hero screenshots on the brightest / darkest video frame ----------------------------
for (const [name, w, h, m] of [["desktop", 1440, 900, false], ["mobile", 390, 844, true]]) {
  const { ctx, page } = await newPage(w, h, m, "en");
  await page.goto(BASE, { waitUntil: "load" });
  await page.waitForTimeout(4500);
  const picks = await page.evaluate(async () => {
    const v = document.querySelector("section.hx video");
    v.pause();
    const c = document.createElement("canvas");
    c.width = 32; c.height = 32;
    const g = c.getContext("2d");
    const out = [];
    for (let t = 0; t < v.duration; t += 0.4) {
      v.currentTime = t;
      await new Promise((r) => v.addEventListener("seeked", r, { once: true }));
      g.drawImage(v, 0, 0, 32, 32);
      const d = g.getImageData(0, 0, 32, 32).data;
      let s = 0;
      for (let i = 0; i < d.length; i += 4) s += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2];
      out.push([t, s / 1024]);
    }
    out.sort((a, b) => a[1] - b[1]);
    return { dark: out[0], bright: out[out.length - 1] };
  });
  for (const kind of ["bright", "dark"]) {
    await page.evaluate(async (t) => {
      const v = document.querySelector("section.hx video");
      v.play = () => Promise.resolve();
      v.pause();
      v.currentTime = t;
      await new Promise((r) => v.addEventListener("seeked", r, { once: true }));
    }, picks[kind][0]);
    await page.waitForTimeout(500);
    await page.screenshot({ path: `qa-shots/hero-${kind}-${name}.png` });
  }
  console.log(`hero ${name}: dark frame @${picks.dark[0].toFixed(1)}s lum=${picks.dark[1].toFixed(0)}, bright @${picks.bright[0].toFixed(1)}s lum=${picks.bright[1].toFixed(0)}`);
  await ctx.close();
}
await browser.close();
