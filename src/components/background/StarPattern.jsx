import { useId } from 'react';

// 8-point star (two overlapping squares) as a 16-vertex polygon centred on (cx, cy).
function starPoints(cx, cy, R) {
  const r = (R * Math.cos(Math.PI / 4)) / Math.cos(Math.PI / 8); // inner vertex radius for a true Rub el Hizb
  const pts = [];
  for (let i = 0; i < 16; i++) {
    const rad = i % 2 === 0 ? R : r;
    const a = (i * Math.PI) / 8 - Math.PI / 2;
    pts.push(`${(cx + rad * Math.cos(a)).toFixed(2)},${(cy + rad * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(' ');
}

const TILE = 120; // the drift animation moves exactly one tile, so the loop is seamless

/**
 * Subtle, slowly drifting Islamic geometric background (SVG pattern — no images).
 * Fixed behind the page; decorative only, hidden from screen readers.
 * The drift stops automatically for users who prefer reduced motion (see index.css).
 */
export default function StarPattern({ fixed = true, className = '' }) {
  const id = useId().replace(/:/g, '');
  const c = TILE / 2;
  const d = 21.2; // 30 * cos(45°): the star's diagonal tips
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none ${fixed ? 'fixed' : 'absolute'} inset-0 -z-10 overflow-hidden ${className}`}
    >
      <div className="absolute -inset-[120px] animate-drift text-gold-600/[0.13] dark:text-gold-400/[0.075]">
        <svg width="100%" height="100%">
          <defs>
            <pattern id={`p-${id}`} width={TILE} height={TILE} patternUnits="userSpaceOnUse">
              <g fill="none" stroke="currentColor" strokeWidth="1">
                <polygon points={starPoints(c, c, 30)} />
                <polygon points={starPoints(c, c, 16)} />
                {/* lines from the star's tips to the tile edges and corners make the lattice */}
                <path d={`M${c} 0V${c - 30}M${c} ${TILE}V${c + 30}M0 ${c}H${c - 30}M${TILE} ${c}H${c + 30}`} />
                <path
                  d={`M0 0L${c - d} ${c - d}M${TILE} 0L${c + d} ${c - d}M0 ${TILE}L${c - d} ${c + d}M${TILE} ${TILE}L${c + d} ${c + d}`}
                />
                {/* rosettes at the corners (each shared by four tiles) */}
                {[
                  [0, 0],
                  [TILE, 0],
                  [0, TILE],
                  [TILE, TILE],
                ].map(([x, y]) => (
                  <polygon key={`${x}-${y}`} points={starPoints(x, y, 14)} />
                ))}
              </g>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#p-${id})`} />
        </svg>
      </div>
      {/* soft vignette so content stays readable */}
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,transparent_0%,var(--color-ivory-100)_75%)] opacity-70 dark:bg-[radial-gradient(ellipse_at_top,transparent_0%,var(--color-navy-900)_75%)]" />
    </div>
  );
}
