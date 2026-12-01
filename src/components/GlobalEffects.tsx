/**
 * Fixed grain + crosshair hairlines.
 * Grain opacity: 0.08 light / 0.12 dark via [data-surface] on <html> or body.
 */
const GRAIN_SVG = encodeURIComponent(
  `<svg viewBox="0 0 256 256" xmlns="http://www.w3.org/2000/svg">
    <filter id="n">
      <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch"/>
    </filter>
    <rect width="100%" height="100%" filter="url(#n)"/>
  </svg>`
);

const GlobalEffects = () => (
  <>
    <div className="site-grain" aria-hidden>
      <div
        className="site-grain__noise"
        style={{ backgroundImage: `url("data:image/svg+xml,${GRAIN_SVG}")` }}
      />
    </div>
    <div className="site-crosshair" aria-hidden>
      <span className="site-crosshair__h" />
      <span className="site-crosshair__v" />
    </div>
  </>
);

export default GlobalEffects;
