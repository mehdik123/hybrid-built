import sharp from "sharp";
import fs from "fs";

const W = 1200;
const H = 630;

const photo = await sharp("public/about-me.jpg")
  .resize(560, 630, { fit: "cover", position: "top" })
  .toBuffer();

const svg = Buffer.from(`<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <rect width="${W}" height="${H}" fill="#0a0a0a"/>
  <rect x="48" y="72" width="72" height="6" fill="#e8112d"/>
  <text x="48" y="170" font-family="Arial Black, Impact, sans-serif" font-size="64" font-weight="900" fill="#f5f0e8" letter-spacing="2">ONLINE</text>
  <text x="48" y="250" font-family="Arial Black, Impact, sans-serif" font-size="64" font-weight="900" fill="#f5f0e8" letter-spacing="2">COACHING</text>
  <text x="48" y="330" font-family="Arial Black, Impact, sans-serif" font-size="64" font-weight="900" fill="#f5f0e8" letter-spacing="2">WITH</text>
  <text x="48" y="410" font-family="Arial Black, Impact, sans-serif" font-size="64" font-weight="900" fill="#f5f0e8" letter-spacing="2">EL MEHDI</text>
  <text x="48" y="490" font-family="Arial Black, Impact, sans-serif" font-size="64" font-weight="900" fill="#f5f0e8" letter-spacing="2">KAMAL</text>
</svg>`);

await sharp(svg)
  .composite([{ input: photo, left: 640, top: 0 }])
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile("public/og-image.jpg");

console.log("wrote public/og-image.jpg", fs.statSync("public/og-image.jpg").size);
