import sharp from "sharp";
import fs from "fs";
import path from "path";

const pub = "public";
const files = fs
  .readdirSync(pub)
  .filter((f) => /^transformation-\d+-(before|after)\.png$/.test(f));

let total = 0;
for (const f of files) {
  const m = f.match(/transformation-(\d+)-(before|after)/);
  const out = path.join(pub, `transformation-${m[1]}-${m[2]}.webp`);
  const info = await sharp(path.join(pub, f))
    .resize({ width: 400, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(out);
  total += info.size;

  if (m[2] === "after") {
    const gout = path.join(pub, `transformation-${m[1]}-after-gray.webp`);
    const g = await sharp(path.join(pub, f))
      .resize({ width: 400, withoutEnlargement: true })
      .grayscale()
      .webp({ quality: 80 })
      .toFile(gout);
    total += g.size;
  }
}

if (fs.existsSync(path.join(pub, "hero-placeholder.jpg"))) {
  await sharp(path.join(pub, "hero-placeholder.jpg"))
    .resize({ width: 1280, withoutEnlargement: true })
    .grayscale()
    .webp({ quality: 80 })
    .toFile(path.join(pub, "hero-placeholder-gray.webp"));
}

const apps = fs.readdirSync(pub).filter((f) => /^app-.*\.jpe?g$/i.test(f));
for (const f of apps) {
  const base = f.replace(/\.jpe?g$/i, "");
  await sharp(path.join(pub, f))
    .resize({ width: 640, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(path.join(pub, `${base}-640.webp`));
  await sharp(path.join(pub, f))
    .resize({ width: 1280, withoutEnlargement: true })
    .webp({ quality: 80 })
    .toFile(path.join(pub, `${base}-1280.webp`));
}

const webs = fs
  .readdirSync(pub)
  .filter((f) => f.startsWith("transformation-") && f.endsWith(".webp"));
console.log(
  JSON.stringify(
    { transformWebps: webs.length, totalKB: Math.round(total / 1024), apps: apps.length },
    null,
    2
  )
);
