// Projects country shapes once, so the browser gets finished SVG paths instead of a map library.
// Run again after changing the projection in map-server.ts: node scripts/build-map.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { geoNaturalEarth1, geoPath } from "d3-geo";
import { feature } from "topojson-client";

const world = JSON.parse(readFileSync("node_modules/world-atlas/countries-110m.json", "utf8"));
const projection = geoNaturalEarth1().rotate([-11, 0, 0]).scale(187).translate([500, 260]);
const path = geoPath(projection).digits(1);

/** Rewrites absolute coordinates as relative steps, which are about a third shorter. */
function compact(d) {
  let x = 0, y = 0;
  return d.replace(/([ML])(-?[\d.]+),(-?[\d.]+)/g, (_, command, a, b) => {
    const nx = Math.round(a * 10), ny = Math.round(b * 10);
    const step = command === "M" ? `M${nx / 10},${ny / 10}` : nx === x && ny === y ? "" : `l${(nx - x) / 10},${(ny - y) / 10}`;
    x = nx; y = ny;
    return step;
  });
}

const land = {};
feature(world, world.objects.countries).features.forEach((f, i) => {
  if (f.id === "010") return; // Antarctica
  const d = path(f);
  if (d) land[f.id ?? `x${i}`] = compact(d);
});
writeFileSync("src/components/connectivity-map/land.json", JSON.stringify(land));
console.log(`${Object.keys(land).length} countries written`);
