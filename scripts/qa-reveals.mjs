/**
 * QA: after scrolling the coaching page, no heading/paragraph stays hidden
 * (opacity < 1 or non-zero translate on itself / SplitText line wrappers).
 *
 * Usage: node scripts/qa-reveals.mjs [baseUrl]
 * Expects a running preview (e.g. npx vite preview --port 4173).
 */
import { chromium } from "playwright";

const BASE = process.argv[2] || "http://127.0.0.1:4173";
const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 900 },
  { name: "mobile", width: 390, height: 844 },
];

const checkHidden = () => {
  const bad = [];
  const nodes = Array.from(document.querySelectorAll("h1, h2, h3, p"));
  for (const el of nodes) {
    if (el.closest("[aria-hidden='true']") || el.getAttribute("aria-hidden") === "true") {
      continue;
    }
    const text = (el.textContent || "").replace(/\s+/g, " ").trim();
    if (!text) continue;
    const rect = el.getBoundingClientRect();
    if (rect.width < 1 && rect.height < 1) continue;
    // Decorative / mid-pin overlays intentionally fade out
    if (el.classList.contains("text-paper") && el.parentElement?.getAttribute("aria-hidden") === "true") {
      continue;
    }

    const style = getComputedStyle(el);
    const opacity = parseFloat(style.opacity);
    const transform = style.transform;
    const matrixHidden =
      transform &&
      transform !== "none" &&
      (() => {
        const m = new DOMMatrixReadOnly(transform);
        return Math.abs(m.m41) > 0.5 || Math.abs(m.m42) > 0.5 || Math.abs(m.f) > 0.5;
      })();

    if (opacity < 0.99 || matrixHidden) {
      bad.push({
        tag: el.tagName,
        text: text.slice(0, 80),
        opacity,
        transform,
        where: "self",
      });
      continue;
    }

    const lines = el.querySelectorAll(".line, [class*='line']");
    for (const line of lines) {
      const ls = getComputedStyle(line);
      const lo = parseFloat(ls.opacity);
      const lt = ls.transform;
      let ty = 0;
      if (lt && lt !== "none") {
        try {
          const m = new DOMMatrixReadOnly(lt);
          ty = Math.abs(m.m42 || m.f || 0);
        } catch {
          /* ignore */
        }
      }
      // SplitText masks use overflow hidden + child translateY — check children too
      const kids = line.querySelectorAll("*");
      for (const kid of [line, ...kids]) {
        const ks = getComputedStyle(kid);
        const ko = parseFloat(ks.opacity);
        let kty = 0;
        if (ks.transform && ks.transform !== "none") {
          try {
            const m = new DOMMatrixReadOnly(ks.transform);
            kty = Math.abs(m.m42 || m.f || 0);
          } catch {
            /* ignore */
          }
        }
        if (ko < 0.99 || kty > 1) {
          bad.push({
            tag: el.tagName,
            text: text.slice(0, 80),
            opacity: ko,
            transform: ks.transform,
            where: "line-wrapper",
          });
          break;
        }
      }
      if (lo < 0.99 || ty > 1) {
        bad.push({
          tag: el.tagName,
          text: text.slice(0, 80),
          opacity: lo,
          transform: lt,
          where: "line",
        });
      }
    }
  }
  return bad;
};

const scrollPage = async (page) => {
  await page.evaluate(async () => {
    const step = 300;
    const pause = 120;
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const max = Math.max(
      document.documentElement.scrollHeight,
      document.body.scrollHeight
    );
    for (let y = 0; y < max + window; y += step) {
      window.scrollTo(0, y);
      await sleep(pause);
    }
    for (let y = max; y >= 0; y -= step) {
      window.scrollTo(0, y);
      await sleep(pause);
    }
    window.scrollTo(0, max);
    await sleep(400);
  });
};

let failed = false;

const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch({ headless: true }));
for (const vp of VIEWPORTS) {
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
  await page.goto(BASE, { waitUntil: "networkidle", timeout: 120000 });
  // Dismiss language modal if present
  await page.evaluate(() => {
    try {
      localStorage.setItem("hybrid-built-lang-v2", "en");
    } catch {
      /* ignore */
    }
  });
  await page.reload({ waitUntil: "networkidle" });
  // Close modal overlay if still there
  const close = page.locator("button", { hasText: /English|EN|Français|العربية/i }).first();
  try {
    if (await close.isVisible({ timeout: 2000 })) await close.click();
  } catch {
    /* no modal */
  }
  await page.waitForTimeout(800);
  await scrollPage(page);
  const bad = await page.evaluate(checkHidden);
  if (bad.length) {
    failed = true;
    console.error(`FAIL ${vp.name} (${vp.width}x${vp.height}): ${bad.length} hidden text node(s)`);
    for (const b of bad.slice(0, 20)) {
      console.error(`  - <${b.tag}> [${b.where}] opacity=${b.opacity} transform=${b.transform} "${b.text}"`);
    }
  } else {
    console.log(`PASS ${vp.name} (${vp.width}x${vp.height}): all h1/h2/h3/p visible`);
  }
  // Right after language switches (EN > FR > AR > EN) nothing may be re-hidden.
  for (const [label, name] of [["Français", "fr"], ["العربية", "ar"], ["English", "en"]]) {
    await page.evaluate((l) => {
      const b = [...document.querySelectorAll(`button[aria-label="${l}"]`)].find((x) => x.getBoundingClientRect().width > 0);
      if (b) b.click();
    }, label);
    await page.waitForTimeout(300);
    const right = await page.evaluate(checkHidden);
    await scrollPage(page);
    const later = await page.evaluate(checkHidden);
    for (const [when, list] of [["right after switch", right], ["after scroll", later]]) {
      if (list.length) {
        failed = true;
        console.error(`FAIL ${vp.name} -> ${name} ${when}: ${list.length} hidden text node(s)`);
        for (const b of list.slice(0, 10)) console.error(`  - <${b.tag}> [${b.where}] opacity=${b.opacity} "${b.text}"`);
      } else {
        console.log(`PASS ${vp.name} -> ${name} ${when}`);
      }
    }
  }
  await page.close();
}
await browser.close();
process.exit(failed ? 1 : 0);
