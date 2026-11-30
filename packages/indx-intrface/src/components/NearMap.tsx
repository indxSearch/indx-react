// The near filter's drawing (30 Nov 2026): the circle the filter takes in, the point it is measured
// from, and the results on the page as dots, those inside in the ink. No map by default: a map is
// another service's tiles, which a page turns on with `tiles` (a URL template with {z}, {x} and {y},
// and the attribution its terms ask for). Drawn in Web Mercator, as tiles are, so they line up.
import React from 'react';
import { useSearchContext } from '../context/SearchContext';
import { circleView, distanceKm, pointOf } from '../core/geo';

export interface NearMapTiles {
  /** A tile URL with {z}, {x} and {y}: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'. */
  url: string;
  /** What the tiles' terms ask to be shown: '© OpenStreetMap contributors'. */
  attribution: string;
}

export interface NearMapClasses { root?: string; dot?: string; dotIn?: string; ring?: string; point?: string; attribution?: string }

const W = 240, H = 160;

export function NearMap({ field, tiles, classes }: { field: string; tiles?: NearMapTiles; classes: NearMapClasses }) {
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
        {tiles && view.tiles.map(t => (
          <image key={t.key} href={tiles.url.replace('{z}', String(t.z)).replace('{x}', String(t.tx)).replace('{y}', String(t.ty))}
            x={t.x} y={t.y} width={256} height={256} preserveAspectRatio="none" />
        ))}
        <circle cx={centre.x} cy={centre.y} r={view.radius} className={classes.ring} />
        {dots.map(d => <circle key={d.key} cx={d.x} cy={d.y} r={3} className={d.inside ? classes.dotIn : classes.dot} />)}
        <circle cx={centre.x} cy={centre.y} r={4} className={classes.point} />
      </svg>
      {tiles && <span className={classes.attribution}>{tiles.attribution}</span>}
    </div>
  );
}
