/**
 * Product rename + copy checks + screenshots.
 * Usage: node scripts/qa-blueprint.mjs [baseUrl]
 */
import fs from "node:fs";
import { chromium } from "playwright";

const BASE = process.argv[2] || "http://127.0.0.1:4173";
const OUT = "qa-shots";
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: "chrome" }).catch(() => chromium.launch());
let failed = false;

const checkRedirect = async (from, expectPath) => {
  const page = await browser.newPage();
  await page.goto(BASE + from, { waitUntil: "load", timeout: 60000 });
  await page.waitForTimeout(800);
  const url = new URL(page.url());
  const ok = url.pathname.replace(/\/$/, "") === expectPath.replace(/\/$/, "") || url.href.includes(expectPath);
  console.log(ok ? `PASS redirect ${from} -> ${url.pathname}${url.hash}` : `FAIL redirect ${from} got ${url.pathname}${url.hash}`);
  if (!ok) failed = true;
  await page.close();
};

await checkRedirect("/hybrid-build", "/hybrid-athlete-blueprint");
await checkRedirect("/products", "/");

for (const lang of ["en", "fr", "ar"]) {
  for (const vp of [
    { w: 1440, h: 900, name: "desk" },
    { w: 390, h: 844, name: "mob" },
  ]) {
    const ctx = await browser.newContext({
      viewport: { width: vp.w, height: vp.h },
      isMobile: vp.w < 768,
      hasTouch: vp.w < 768,
    });
    await ctx.addInitScript((l) => localStorage.setItem("hybrid-built-lang-v2", l), lang);
    const page = await ctx.newPage();
    await page.goto(BASE + "/", { waitUntil: "load", timeout: 120000 });
    await page.waitForTimeout(2500);

    // Products section
    await page.evaluate(() => document.querySelector("#products")?.scrollIntoView({ block: "start" }));
    await page.waitForTimeout(600);
    const homeFacts = await page.evaluate(() => {
      const sec = document.querySelector("#products");
      const text = (sec?.innerText || "").replace(/\s+/g, " ");
      return {
        title: [...sec.querySelectorAll("h3")].map((h) => h.textContent.trim()),
        hasOld: /HYBRID BUILD|Hybrid Build|meal plan|بلانات|Keep forever|tracker|تراكر/i.test(text),
        hasNew: /HYBRID ATHLETE BLUEPRINT/i.test(text),
        hasPrice: /240/.test(text),
      };
    });
    const homeOk = homeFacts.hasNew && !homeFacts.hasOld && homeFacts.hasPrice;
    console.log(
      homeOk
        ? `PASS home products ${lang} ${vp.name}`
        : `FAIL home products ${lang} ${vp.name} ${JSON.stringify(homeFacts)}`
    );
    if (!homeOk) failed = true;
    await page.screenshot({ path: `${OUT}/products-${lang}-${vp.name}.png`, fullPage: false });

    // Product page
    await page.goto(BASE + "/hybrid-athlete-blueprint", { waitUntil: "load", timeout: 120000 });
    await page.waitForTimeout(2000);
    const pageFacts = await page.evaluate(() => {
      const text = document.body.innerText.replace(/\s+/g, " ");
      const h1 = document.querySelector("h1")?.textContent?.trim() || "";
      return {
        h1,
        hasOld: /HYBRID BUILD(?!.*BLUEPRINT)|meal plan|بلانات|Keep forever|Workout tracker|تراكر التمارين|DM for access/i.test(text),
        hasBullet8: /8 weeks|8 semaines|8 سيمانات/i.test(text),
        hasGuide47: /47-page|47 pages|47 صفحة/i.test(text),
        hasDarija: /Darija|darija|الدارجة/i.test(text),
      };
    });
    const pageOk = pageFacts.h1.includes("HYBRID ATHLETE BLUEPRINT") && !pageFacts.hasOld && pageFacts.hasBullet8;
    console.log(
      pageOk
        ? `PASS product page ${lang} ${vp.name}`
        : `FAIL product page ${lang} ${vp.name} ${JSON.stringify(pageFacts)}`
    );
    if (!pageOk) failed = true;
    await page.screenshot({ path: `${OUT}/blueprint-${lang}-${vp.name}.png`, fullPage: false });
    await ctx.close();
  }
}

await browser.close();
process.exit(failed ? 1 : 0);
