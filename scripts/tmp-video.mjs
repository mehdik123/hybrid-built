import fs from "node:fs";
let p = "src/components/sections/ClientStoryVideo.tsx";
let s = fs.readFileSync(p, "utf8");
const crlf = s.includes("\r\n");
s = s.replace(/\r\n/g, "\n");
const rep = (a, b) => {
  if (!s.includes(a)) throw new Error("missing: " + a.slice(0, 70));
  s = s.replace(a, b);
};
rep(
  `  // Attach the source only when the section is close (keeps first load light)
  useEffect(() => {
    const section = sectionRef.current;
    const video = videoRef.current;
    if (!section || !video) return;
    return observeInView(
      section,
      (near) => {
        if (!near || video.getAttribute("src")) return;
        video.preload = "auto";
        video.src = VIDEO_SRC;
        video.load();
      },
      "1200px 0px"
    );`,
  `  // The element carries preload="metadata" from the start (a few KB). The full ~28MB download
  // starts a few screens before the stage, so it is ready by the time the user gets here.
  useEffect(() => {
    const section = sectionRef.current;
    const video = videoRef.current;
    if (!section || !video) return;
    return observeInView(
      section,
      (near) => {
        if (!near || video.preload === "auto") return;
        video.preload = "auto";
        video.load();
      },
      "2600px 0px"
    );`
);
rep(`              controls
              preload="none"`, `              controls
              src={VIDEO_SRC}
              preload="metadata"`);
rep(`            loop={false}
            preload="none"`, `            loop={false}
            src={VIDEO_SRC}
            preload="metadata"`);
rep(`            className="absolute inset-0 h-full w-full object-cover opacity-0"
            loading="lazy"`, `            className="absolute inset-0 h-full w-full object-cover opacity-0"
            width={1600}
            height={900}
            loading="eager"`);
fs.writeFileSync(p, crlf ? s.replace(/\n/g, "\r\n") : s);

// eager imgs
for (const f of ["src/components/sections/EntryProductsSection.tsx", "src/components/sections/StatementScene.tsx"]) {
  let t = fs.readFileSync(f, "utf8");
  t = t.replaceAll('loading="lazy"', 'loading="eager"');
  fs.writeFileSync(f, t);
}
let sm = fs.readFileSync("src/components/SmartImage.tsx", "utf8");
sm = sm.replace('loading={priority ? "eager" : "lazy"}', 'loading="eager"');
sm = sm.replace("Explicit dimensions + lazy by default.", "Explicit dimensions, eager + async decode (everything is preloaded after the hero paints).");
fs.writeFileSync("src/components/SmartImage.tsx", sm);
console.log("ok");
