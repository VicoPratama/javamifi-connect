import { geoOrthographic, geoPath } from "d3-geo";
import shapes from "./globe.json";

export interface GlobePoint { code: string; iso: string | null; lon: number; lat: number }
/** Moves an element that sits on the globe. Hidden when its place is on the far side. */
export type Place = (id: string, x: number, y: number, visible: boolean) => void;

const HUB = { lon: 106.8, lat: -6.2 }; // Jakarta
const RAD = Math.PI / 180;
const COLOR = { sea: "#0077b6", land: "#55c6f2", onSale: "#ffffff", chosen: "#ffe600" };
type Ring = number[][];
type Shape = { type: "MultiPolygon"; coordinates: Ring[][] };
const toShape = (g: { type: string; coordinates: unknown }): Shape => ({ type: "MultiPolygon", coordinates: (g.type === "Polygon" ? [g.coordinates] : g.coordinates) as Ring[][] });
const land = toShape({ type: "MultiPolygon", coordinates: shapes.land.flatMap((g) => toShape(g).coordinates) });
const countries: Record<string, Shape> = Object.fromEntries(Object.entries(shapes.countries).map(([iso, g]) => [iso, toShape(g)]));

/** Keeps points at least `gap` degrees apart and drops shapes that end up with almost none. */
function simplify(shape: Shape, gap: number): Shape {
  const thin = (ring: Ring) => {
    let last = ring[0];
    const kept = ring.filter((p, i) => { const keep = i === 0 || i === ring.length - 1 || Math.hypot(p[0] - last[0], p[1] - last[1]) >= gap; if (keep) last = p; return keep; });
    return kept.length > 4 ? kept : ring.length > 12 ? ring : [];
  };
  return { ...shape, coordinates: shape.coordinates.map((polygon) => polygon.map(thin).filter((ring) => ring.length)).filter((polygon) => polygon.length) };
}
const rough = { land: simplify(land, 2.5), countries: Object.fromEntries(Object.entries(countries).map(([iso, s]) => [iso, simplify(s, 1.5)])) };
const fine = { land, countries };

type Vec = [number, number, number];
const vec = (lon: number, lat: number): Vec => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)];
/** Point at `t` on the shortest path between two places. */
function between(a: Vec, b: Vec, t: number): Vec {
  const angle = Math.acos(Math.min(1, Math.max(-1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2])));
  if (angle < 1e-4) return a;
  const p = Math.sin((1 - t) * angle) / Math.sin(angle), q = Math.sin(t * angle) / Math.sin(angle);
  return [a[0] * p + b[0] * q, a[1] * p + b[1] * q, a[2] * p + b[2] * q];
}
const ease = (t: number) => 1 - (1 - t) ** 3;
const clampLat = (n: number) => Math.min(55, Math.max(-45, n));

/**
 * Draws on two canvases: the countries, and the route with the plane above them. At rest the
 * globe sways a little. A slow device skips the sway and turns with simpler coastlines, then
 * draws the detailed ones once it has stopped.
 */
export function createGlobe(base: HTMLCanvasElement, top: HTMLCanvasElement, points: GlobePoint[], place: Place, reduced: boolean) {
  const ground = base.getContext("2d")!, sky = top.getContext("2d")!;
  // precision(0) skips curve smoothing: the outlines are already dense, and it is most of the drawing time.
  const projection = geoOrthographic().clipAngle(90).precision(0);
  const draw = geoPath(projection, ground);
  const hub = vec(HUB.lon, HUB.lat);
  const view = { lon: 20, lat: 5 };
  let size = 0, radius = 0, chosen = points[0], frame = 0, running = false, playing = !reduced, stale = true, started = 0;
  let turn: { from: typeof view; to: typeof view; at: number; ms: number } | null = null;
  let spin = { x: 0, y: 0 };
  let sway = 0, rested = 0, cost = 0, slow = false, held = false, moved = 0;

  const project = ([x, y, z]: Vec) => {
    const lon = view.lon * RAD, lat = view.lat * RAD;
    const forward = x * Math.cos(lon) + y * Math.sin(lon), side = y * Math.cos(lon) - x * Math.sin(lon);
    const px = side, py = Math.cos(lat) * z - Math.sin(lat) * forward;
    const depth = Math.sin(lat) * z + Math.cos(lat) * forward;
    return { x: size / 2 + px * radius, y: size / 2 - py * radius, visible: depth > 0.02 };
  };

  const drawGround = (moving: boolean) => {
    const { land, countries } = slow && moving ? rough : fine;
    projection.scale(radius).translate([size / 2, size / 2]).rotate([-view.lon, -view.lat]);
    ground.clearRect(0, 0, size, size);
    ground.beginPath(); ground.arc(size / 2, size / 2, radius, 0, Math.PI * 2); ground.fillStyle = COLOR.sea; ground.fill();
    ground.beginPath(); draw(land); ground.fillStyle = COLOR.land; ground.fill();
    ground.beginPath();
    for (const p of points) if (p.iso && p !== chosen && countries[p.iso]) draw(countries[p.iso]);
    ground.fillStyle = COLOR.onSale; ground.fill();
    if (chosen?.iso && countries[chosen.iso]) { ground.beginPath(); draw(countries[chosen.iso]); ground.fillStyle = COLOR.chosen; ground.fill(); }
    for (const p of points) { const at = project(vec(p.lon, p.lat)); place(p.code, at.x, at.y, at.visible); }
  };

  const drawSky = (now: number) => {
    sky.clearRect(0, 0, size, size);
    if (!chosen) return;
    const goal = vec(chosen.lon, chosen.lat);
    const at = project(goal), home = project(hub);
    // The photo sits past the destination, on the line that comes from Jakarta.
    const dx = at.x - home.x, dy = at.y - home.y, length = Math.hypot(dx, dy);
    const reach = size * 0.2;
    const edge = size * 0.15;
    const inside = (n: number) => Math.min(size - edge, Math.max(edge, n));
    const bubble = length < 8 ? { x: at.x, y: at.y - reach } : { x: inside(at.x + (dx / length) * reach), y: inside(at.y + (dy / length) * reach) };
    place("photo", bubble.x, bubble.y, at.visible);
    if (at.visible) { sky.beginPath(); sky.moveTo(at.x, at.y); sky.lineTo(bubble.x, bubble.y); sky.strokeStyle = "#0e1829"; sky.lineWidth = 2; sky.stroke(); }

    const flight = reduced ? 1 : Math.min(1, Math.max(0, (now - started) / 1100));
    if (length >= 8) {
      // Bent to one side on screen, because a route seen from straight above would be a plain line.
      const bend = (dx > 0 ? 1 : -1) * Math.min(0.22 * length, size * 0.12);
      const arc = (t: number) => {
        const p = project(between(hub, goal, t)), k = bend * Math.sin(Math.PI * t);
        return { x: p.x + (dy / length) * k, y: p.y - (dx / length) * k, visible: p.visible };
      };
      sky.beginPath();
      let pen = false;
      for (let i = 0; i <= 48 * flight; i++) { const p = arc(i / 48); if (p.visible) { if (pen) sky.lineTo(p.x, p.y); else sky.moveTo(p.x, p.y); } pen = p.visible; }
      sky.strokeStyle = COLOR.chosen; sky.lineWidth = 3; sky.lineCap = "round"; sky.stroke();
      const t = reduced ? 0.55 : flight < 1 ? flight : ((now - started - 1100) / 3600) % 1;
      const p = arc(t), q = arc(Math.min(1, t + 0.01)), r = arc(Math.max(0, t - 0.01));
      if (p.visible) {
        const grow = Math.min(1, Math.min(t, 1 - t) * 12);
        sky.save(); sky.translate(p.x, p.y); sky.rotate(Math.atan2(q.y - r.y, q.x - r.x)); sky.scale(1.35 * grow, 1.35 * grow);
        sky.beginPath();
        for (const [x, y] of [[13, 0], [9, -2], [3, -2], [-3, -11], [-6, -11], [-3, -2], [-8, -2], [-10, -5], [-12, -5], [-11, 0], [-12, 5], [-10, 5], [-8, 2], [-3, 2], [-6, 11], [-3, 11], [3, 2], [9, 2]]) sky.lineTo(x, y);
        sky.closePath(); sky.fillStyle = "#ffffff"; sky.strokeStyle = "#0e1829"; sky.lineWidth = 1.5; sky.lineJoin = "round"; sky.fill(); sky.stroke();
        sky.restore();
      }
    }
    if (home.visible) { sky.beginPath(); sky.arc(home.x, home.y, 5, 0, Math.PI * 2); sky.fillStyle = "#0e1829"; sky.fill(); }
    if (at.visible) {
      const pulse = playing ? ((now / 1800) % 1) : 0.4;
      sky.beginPath(); sky.arc(at.x, at.y, 7 + pulse * 16, 0, Math.PI * 2); sky.strokeStyle = `rgb(14 24 41 / ${0.7 * (1 - pulse)})`; sky.lineWidth = 2; sky.stroke();
      sky.beginPath(); sky.arc(at.x, at.y, 6, 0, Math.PI * 2); sky.fillStyle = "#0e1829"; sky.fill();
    }
  };

  const step = (now: number) => {
    frame = 0;
    if (turn) {
      const t = Math.min(1, Math.max(0, (now - turn.at) / turn.ms)), k = ease(t);
      view.lon = turn.from.lon + (turn.to.lon - turn.from.lon) * k;
      view.lat = turn.from.lat + (turn.to.lat - turn.from.lat) * k;
      if (t === 1) turn = null;
      stale = true;
    } else if (!held && Math.abs(spin.x) + Math.abs(spin.y) > 0.02) {
      view.lon += spin.x; view.lat = clampLat(view.lat + spin.y);
      spin = { x: spin.x * 0.9, y: spin.y * 0.9 };
      stale = true;
    } else if (playing && !slow && !held) {
      if (!rested) { rested = now; sway = 0; }
      const next = 7 * Math.sin((now - rested) / 3200);
      view.lon += next - sway; sway = next;
      stale = true;
    }
    if (size) {
      const moving = turn !== null || Math.abs(spin.x) + Math.abs(spin.y) > 0.02;
      if (stale) {
        const t = performance.now();
        drawGround(moving);
        if (!slow) { cost += (performance.now() - t - cost) * 0.2; slow = cost > 5; }
      }
      stale = slow && moving; // one more, detailed, when it stops
      drawSky(now);
    }
    if (running && (playing || turn || Math.abs(spin.x) + Math.abs(spin.y) > 0.02 || now - started < 1200)) wake();
  };
  const wake = () => { if (!frame && running) frame = requestAnimationFrame(step); };

  return {
    /** Turns so both Jakarta and the destination are in view. */
    fly(code: string, first = false) {
      chosen = points.find((p) => p.code === code) ?? chosen;
      if (!chosen) return;
      const [x, y, z] = between(hub, vec(chosen.lon, chosen.lat), 0.6);
      const lon = Math.atan2(y, x) / RAD, lat = clampLat(Math.asin(z) / RAD);
      const shortest = ((((lon - view.lon) % 360) + 540) % 360) - 180;
      const now = performance.now();
      rested = 0;
      spin = { x: 0, y: 0 };
      turn = { from: { ...view }, to: { lon: view.lon + shortest, lat }, at: now, ms: reduced ? 1 : first ? 1500 : 1000 };
      started = now + (reduced ? 0 : 350);
      stale = true;
      wake();
    },
    drag(dx: number, dy: number) {
      turn = null; rested = 0;
      const degrees = 57 / Math.max(1, radius);
      spin = { x: -dx * degrees, y: dy * degrees };
      view.lon += spin.x; view.lat = clampLat(view.lat + spin.y);
      moved = performance.now();
      stale = true;
      wake();
    },
    hold() { held = true; turn = null; rested = 0; spin = { x: 0, y: 0 }; },
    /** Lets go. It glides on only if the pointer was still moving. */
    release() { held = false; if (performance.now() - moved > 60) spin = { x: 0, y: 0 }; stale = true; wake(); },
    resize(next: number) {
      const ratio = Math.min(2, devicePixelRatio || 1);
      size = next; radius = next * 0.46;
      for (const [canvas, context] of [[base, ground], [top, sky]] as const) { canvas.width = canvas.height = Math.round(next * ratio); context.setTransform(ratio, 0, 0, ratio, 0, 0); }
      stale = true;
      wake();
    },
    /** Off screen the loop stops completely. */
    show(on: boolean) { running = on; if (on) wake(); else { cancelAnimationFrame(frame); frame = 0; } },
    play(on: boolean) { playing = on; wake(); },
    destroy() { running = false; cancelAnimationFrame(frame); },
  };
}
export type GlobeEngine = ReturnType<typeof createGlobe>;
