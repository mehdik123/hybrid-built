/**
 * Language QA (Round 10).
 *  - 3 fresh loads (en, fr, ar) and the 6 switching orders (en>fr, en>ar, fr>en, fr>ar, ar>en, ar>fr)
 *  - EN / FR: no Arabic character in the visible text (except the price "240 درهم")
 *  - AR: no full English or French sentence (brand words and units are allowed)
 *  - every h1 / h2 equals the text rendered by a fresh load in the target language (same translation keys)
 *  - the check runs twice per switch: right after it (page mid-way down, so some headings are
 *    revealed and some are still below the viewport) and again after scrolling the whole page
 * Run at 1440x900 and 390x844.
 * Usage: node scripts/qa-i18n.mjs [baseUrl]
 */
import { chromium } from "playwright";

const BASE = process.argv[2] || "http://127.0.0.1:4173";
const QUICK = process.argv[3] === "quick"; // one viewport, ar > en only (used to prove the test catches the old bug)
const KEY = "hybrid-built-lang-v2";
const LANGS = ["en", "fr", "ar"];
const LABEL = { en: "English", fr: "Français", ar: "العربية" };
const ORDERS = [
  ["en", "fr"], ["en", "ar"], ["fr", "en"], ["fr", "ar"], ["ar", "en"], ["ar", "fr"],
];
const VIEWPORTS = [
  { name: "1440x900", width: 1440, height: 900, mobile: false },
  { name: "390x844", width: 390, height: 844, mobile: true },
];

const ALLOWED = [
  "instagram", "tiktok", "pdf", "coaching", "hybrid athlete blueprint", "split finder", "el mehdi kamal", "mehdi kamal",
  "unbreakables", "whatsapp", "check-ins", "nutrition", "training", "app", "dm", "workouts", "progressive overload",
  "private coaching", "online coaching", "1-on-1", "$24", "534k", "4+", "500+", "gumroad", "pdfs",
].sort((a, b) => b.length - a.length);

const norm = (s) => s.replace(/\s+/g, " ").trim();
const ARABIC = /[\u0600-\u06FF]/;

const arabicLeak = (text) => {
  const cleaned = text.replace(/240\s*درهم/g, "");
  const m = cleaned.match(/[^\n]{0,24}[\u0600-\u06FF]+[^\n]{0,24}/g);
  return m ? m.slice(0, 3) : [];
};

const latinSentences = (text) => {
  // runs of Latin words; allowed brand words/units are removed first
  let t = text.toLowerCase();
  for (const a of ALLOWED) t = t.split(a).join(" ");
  const runs = t.match(/[a-zà-ÿ][a-zà-ÿ'’-]*(?:[ ]+[a-zà-ÿ][a-zà-ÿ'’-]*){2,}/g) || [];
  return runs.slice(0, 3);
};

const pageState = (page) =>
  page.evaluate(() => {
    const visibleText = document.body.innerText;
    const heads = [...document.querySelectorAll("h1, h2")]
      .filter((h) => {
        const cs = getComputedStyle(h);
        return cs.display !== "none" && cs.visibility !== "hidden";
      })
      .map((h) => h.innerText.replace(/\s+/g, " ").trim());
    return { text: visibleText, heads, lang: document.documentElement.lang, dir: document.documentElement.dir };
  });

const scrollAll = async (page) => {
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = 500;
  for (let y = 0; y <= total; y += step) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await page.waitForTimeout(110);
  }
  await page.waitForTimeout(1600);
};

const newPage = async (browser, vp, lang) => {
  const ctx = await browser.newContext({
    viewport: { width: vp.width, height: vp.height },
    isMobile: vp.mobile,
    hasTouch: vp.mobile,
    deviceScaleFactor: 1,
  });
  await ctx.addInitScript(([k, l]) => localStorage.setItem(k, l), [KEY, lang]);
  const page = await ctx.newPage();
  await page.goto(BASE, { waitUntil: "load", timeout: 120000 });
  await page.waitForTimeout(3200);
  return { ctx, page };
};

const clickLanguage = async (page, to) => {
  const ok = await page.evaluate((label) => {
    const btn = [...document.querySelectorAll(`button[aria-label="${label}"]`)].find((b) => b.getBoundingClientRect().width > 0);
    if (!btn) return false;
    btn.click();
    return true;
  }, LABEL[to]);
  if (!ok) throw new Error("language button not found: " + to);
};

const checkLang = (lang, st, baselineHeads) => {
  const problems = [];
  if (st.lang !== lang) problems.push(`html lang=${st.lang}`);
  if ((lang === "ar") !== (st.dir === "rtl")) problems.push(`dir=${st.dir}`);
  if (lang !== "ar") {
    const leak = arabicLeak(st.text);
    if (leak.length) problems.push("Arabic in " + lang.toUpperCase() + ": " + JSON.stringify(leak));
  } else {
    const sent = latinSentences(st.text);
    if (sent.length) problems.push("Latin sentence in AR: " + JSON.stringify(sent));
  }
  if (baselineHeads) {
    const a = st.heads.map(norm);
    const b = baselineHeads.map(norm);
    const diff = [];
    for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) diff.push(`#${i} got "${a[i] ?? "-"}" want "${b[i] ?? "-"}"`);
    if (diff.length) problems.push("headings: " + diff.slice(0, 4).join(" | "));
  }
  return problems;
};

const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
const rows = [];
let failed = 0;

for (const vp of VIEWPORTS) {
  // fresh loads (also the heading ground truth for each language)
  const baseline = {};
  for (const lang of LANGS) {
    const { ctx, page } = await newPage(browser, vp, lang);
    await scrollAll(page);
    const st = await pageState(page);
    baseline[lang] = st.heads;
    const problems = checkLang(lang, st, null);
    if (st.heads.length < 8) problems.push(`only ${st.heads.length} headings found`);
    rows.push({ vp: vp.name, case: `fresh ${lang}`, headings: st.heads.length, result: problems.length ? "FAIL" : "PASS", detail: problems.join("; ") });
    if (problems.length) failed++;
    await ctx.close();
  }

  for (const [from, to] of QUICK ? [["ar", "en"]] : ORDERS) {
    const { ctx, page } = await newPage(browser, vp, from);
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.evaluate((y) => window.scrollTo(0, y), Math.round(total * 0.4));
    await page.waitForTimeout(1500);
    await clickLanguage(page, to);
    await page.waitForTimeout(2200);
    const mid = await pageState(page);
    const p1 = checkLang(to, mid, null); // headings below the viewport are checked after the full scroll
    await scrollAll(page);
    const end = await pageState(page);
    const p2 = checkLang(to, end, baseline[to]);
    // and straight back to the first language: nothing may be left over from the second one
    await clickLanguage(page, from);
    await page.waitForTimeout(2200);
    const back = await pageState(page);
    const p3 = checkLang(from, back, baseline[from]);
    const problems = [...p1.map((p) => "after switch: " + p), ...p2.map((p) => "after scroll: " + p), ...p3.map((p) => "switched back: " + p)];
    rows.push({ vp: vp.name, case: `${from} > ${to} (> ${from})`, headings: end.heads.length, result: problems.length ? "FAIL" : "PASS", detail: problems.join("; ") });
    if (problems.length) failed++;
    await ctx.close();
  }
}
await browser.close();
console.table(rows.map((r) => ({ ...r, detail: r.detail.slice(0, 230) })));
console.log(failed ? `\n${failed} case(s) FAILED` : "\nAll cases PASS");
process.exit(failed ? 1 : 0);
