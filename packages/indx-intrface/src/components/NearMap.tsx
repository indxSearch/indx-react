// The near filter's drawing (30 Nov 2026): the circle the filter takes in, the point it is measured
// from, and the results on the page as squares, those inside in the ink. Under it, if the page gives
// one, an outline of its area: the water as shapes from coordinates and a few place names, the page's
// own silhouette rather than another service's map. Drawn in Web Mercator.
import React from 'react';
import { useSearchContext } from '../context/SearchContext';
import { circleView, distanceKm, pointOf } from '../core/geo';

/** An area's silhouette: the water as rings of [latitude, longitude], and places to name. */
export interface NearOutline {
  water?: [number, number][][];
  labels?: { text: string; latitude: number; longitude: number }[];
}

export interface NearMapClasses { root?: string; dot?: string; dotIn?: string; ring?: string; point?: string; water?: string; label?: string }

const W = 240, H = 160;

export function NearMap({ field, outline, classes }: { field: string; outline?: NearOutline; classes: NearMapClasses }) {
  const { state: { positionFilters, results } } = useSearchContext();
  const held = positionFilters?.[field];
  if (!held) return null;
  const view = circleView(held, held.meters, W, H);
  const centre = view.at(held);
  const dots = (results ?? []).map((r, i) => {
    const p = pointOf(r.document, field);
    if (!p) return null;
    const at = view.at(p);
    if (at.x < -4 || at.y < -4 || at.x > W + 4 || at.y > H + 4) return null;
    return { key: String(r.key ?? r.documentKey ?? i), ...at, inside: distanceKm(held, p) * 1000 <= held.meters };
  }).filter(Boolean) as { key: string; x: number; y: number; inside: boolean }[];
  return (
    <div data-slot="near-map" className={classes.root}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Within ${held.meters / 1000} km of ${held.label ?? 'the point'}`}>
        {outline?.water?.map((ring, i) => (
          <path key={i} className={classes.water}
            d={ring.map(([la, lo], j) => { const a = view.at({ latitude: la, longitude: lo }); return `${j ? 'L' : 'M'}${a.x.toFixed(1)},${a.y.toFixed(1)}`; }).join(' ') + ' Z'} />
        ))}
        {outline?.labels?.map(l => { const a = view.at(l); return <text key={l.text} x={a.x} y={a.y} textAnchor="middle" className={classes.label}>{l.text}</text>; })}
        <circle cx={centre.x} cy={centre.y} r={view.radius} className={classes.ring} />
        {/* Squares, as systm draws a point: no rounding. */}
        {dots.map(d => <rect key={d.key} x={d.x - 2.5} y={d.y - 2.5} width={5} height={5} className={d.inside ? classes.dotIn : classes.dot} />)}
        <rect x={centre.x - 3.5} y={centre.y - 3.5} width={7} height={7} className={classes.point} />
      </svg>
    </div>
  );
}
