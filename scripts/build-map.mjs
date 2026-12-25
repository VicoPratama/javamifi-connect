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

// The homepage globe turns, so it keeps longitudes and latitudes: one outline for all land, plus the countries on sale.
const round = (c) => (typeof c[0] === "number" ? c.map((n) => Math.round(n * 10) / 10) : c.map(round));
const outline = JSON.parse(readFileSync("node_modules/world-atlas/land-110m.json", "utf8"));
const ON_SALE = ["392", "702", "410", "840", "036", "250", "764", "360", "826", "276", "784"];
const globe = {
  land: feature(outline, outline.objects.land).features.map((f) => ({ type: f.geometry.type, coordinates: round(f.geometry.coordinates) })),
  countries: Object.fromEntries(feature(world, world.objects.countries).features.filter((f) => ON_SALE.includes(f.id)).map((f) => [f.id, { type: f.geometry.type, coordinates: round(f.geometry.coordinates) }])),
};
writeFileSync("src/components/storefront/globe.json", JSON.stringify(globe));
console.log(`globe: ${Object.keys(globe.countries).length} countries on sale`);
