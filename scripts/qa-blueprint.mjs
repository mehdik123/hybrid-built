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

await checkRedirect("/hybrid-build", "/");
await checkRedirect("/hybrid-athlete-blueprint", "/");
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

    // Coming soon popup from the product card, no product page
    await page.evaluate(() => document.querySelector("#products button.btn-secondary")?.click());
    await page.waitForTimeout(400);
    const popup = await page.evaluate(() => {
      const dialog = document.querySelector('[role="dialog"][aria-labelledby="coming-soon-title"]');
      return {
        open: Boolean(dialog),
        text: (dialog?.innerText || "").replace(/\s+/g, " "),
        url: location.pathname,
      };
    });
    const popupOk = popup.open && popup.url === "/" && /coming soon|bientôt|قريب/i.test(popup.text);
    console.log(
      popupOk
        ? `PASS coming soon popup ${lang} ${vp.name}`
        : `FAIL coming soon popup ${lang} ${vp.name} ${JSON.stringify(popup)}`
    );
    if (!popupOk) failed = true;
    await page.screenshot({ path: `${OUT}/blueprint-${lang}-${vp.name}.png`, fullPage: false });
    await ctx.close();
  }
}

await browser.close();
process.exit(failed ? 1 : 0);
