/** Blurred side backdrop for the pinned testimonial stage (desktop). */
import sharp from "sharp";

await sharp("public/testimonial-frame-2s.jpg")
  .resize({ width: 480 })
  .blur(28)
  .modulate({ brightness: 0.85 })
  .webp({ quality: 55 })
  .toFile("public/testimonial-backdrop.webp");

console.log("wrote public/testimonial-backdrop.webp");
