import sharp from "sharp";
import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const publicDir = path.join(root, "public");

const failures = [];
const created = [];

async function convertResize(
  input,
  output,
  { maxWidth, quality = 80, grayscale = false }
) {
  try {
    await fs.access(input);
  } catch {
    failures.push({ output, reason: `missing input: ${input}` });
    return false;
  }
  try {
    let pipeline = sharp(input).rotate();
    const meta = await sharp(input).metadata();
    if (meta.width && meta.width > maxWidth) {
      pipeline = pipeline.resize({ width: maxWidth, withoutEnlargement: true });
    } else if (maxWidth && meta.width && meta.width <= maxWidth) {
      // keep native size when smaller than cap (except fixed width outputs below)
    }
    if (grayscale) {
      pipeline = pipeline.grayscale();
    }
    await pipeline.webp({ quality }).toFile(output);
    const stat = await fs.stat(output);
    created.push({ path: path.relative(root, output), bytes: stat.size });
    return true;
  } catch (err) {
    failures.push({ output, reason: err.message });
    return false;
  }
}

async function convertExactWidth(input, output, width, quality = 80, grayscale = false) {
  try {
    await fs.access(input);
  } catch {
    failures.push({ output, reason: `missing input: ${input}` });
    return false;
  }
  try {
    let pipeline = sharp(input)
      .rotate()
      .resize({ width, withoutEnlargement: true });
    if (grayscale) {
      pipeline = pipeline.grayscale();
    }
    await pipeline.webp({ quality }).toFile(output);
    const stat = await fs.stat(output);
    created.push({ path: path.relative(root, output), bytes: stat.size });
    return true;
  } catch (err) {
    failures.push({ output, reason: err.message });
    return false;
  }
}

async function main() {
  // Transformation pairs 1–16
  for (let n = 1; n <= 16; n++) {
    for (const kind of ["before", "after"]) {
      const input = path.join(publicDir, `transformation-${n}-${kind}.png`);
      const output = path.join(publicDir, `transformation-${n}-${kind}.webp`);
      await convertResize(input, output, { maxWidth: 400, quality: 80 });
    }
    const afterPng = path.join(publicDir, `transformation-${n}-after.png`);
    const afterGray = path.join(publicDir, `transformation-${n}-after-gray.webp`);
    await convertResize(afterPng, afterGray, {
      maxWidth: 400,
      quality: 80,
      grayscale: true,
    });
  }

  const portraits = [
    "about-me.jpg",
    "hero-placeholder.jpg",
    "hero-placeholder-v2.jpg",
    "hero-fallback.jpg",
    "hero-poster.jpg",
  ];

  for (const file of portraits) {
    const base = file.replace(/\.(jpg|jpeg|png)$/i, "");
    const input = path.join(publicDir, file);
    await convertExactWidth(input, path.join(publicDir, `${base}-640w.webp`), 640);
    await convertExactWidth(input, path.join(publicDir, `${base}-1280w.webp`), 1280);
  }

  // Statement scene grayscale portrait (ASSETS.statementPortrait → hero-placeholder.jpg)
  const heroPlaceholder = path.join(publicDir, "hero-placeholder.jpg");
  await convertExactWidth(
    heroPlaceholder,
    path.join(publicDir, "hero-placeholder-gray.webp"),
    1280,
    80,
    true
  );
  await convertExactWidth(
    heroPlaceholder,
    path.join(publicDir, "hero-placeholder-gray-640w.webp"),
    640,
    80,
    true
  );

  const entries = await fs.readdir(publicDir);
  const appJpgs = entries.filter((f) => /^app-.*\.jpg$/i.test(f));
  for (const file of appJpgs) {
    const base = file.replace(/\.jpg$/i, "");
    const input = path.join(publicDir, file);
    await convertExactWidth(input, path.join(publicDir, `${base}-640w.webp`), 640);
    await convertExactWidth(input, path.join(publicDir, `${base}-1280w.webp`), 1280);
  }

  const transformationWebps = created.filter((c) =>
    /transformation-\d+-(before|after|after-gray)\.webp$/.test(c.path.replace(/\\/g, "/"))
  );
  const totalTransformationBytes = transformationWebps.reduce((s, c) => s + c.bytes, 0);

  const report = {
    createdCount: created.length,
    createdFiles: created.map((c) => c.path).sort(),
    transformationWebpCount: transformationWebps.length,
    transformationWebpTotalBytes: totalTransformationBytes,
    transformationWebpTotalMB: (totalTransformationBytes / (1024 * 1024)).toFixed(3),
    failures,
  };

  console.log(JSON.stringify(report, null, 2));
}

main();