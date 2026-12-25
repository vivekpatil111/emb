// Design (shapes) -> stitch plan. Stitch runs are cached per shape object,
// so an edit only regenerates the shapes it touched.

import { StitchBuilder, orderRuns } from "./builder";
import { outlinePaths, type Design, type Shape } from "./design";
import { edgeRuns, fillRings } from "./fill";
import { bboxOf, type Pt } from "./geometry";
import { networkRuns } from "./network";
import { columnRuns, outlineRuns } from "./outline";
import type { DigitizeResult, Thread } from "./types";

type Parts = { kind: "fill"; edge: Pt[][]; body: Pt[][]; top: Pt[][] } | { kind: "path"; variants: Map<string, Pt[][]> };
const cache = new WeakMap<Shape, Parts>();

/** Underlay + top runs of one shape, in sewing order. */
export function shapeRuns(s: Shape): Pt[][] {
  return shapeRunsFrom(s, null);
}

/**
 * Runs of one shape, starting as close as it can to `at` (where the needle
 * is) and, for fills, ending near `next` (points of the shape sewn after it,
 * in the same thread): fewer jumps and trims between shapes.
 */
export function shapeRunsFrom(s: Shape, at: Pt | null, next: Pt[] | null = null): Pt[][] {
  let parts = cache.get(s);
  if (s.kind === "fill") {
    if (!parts) {
      const top = fillRings(s.rings, { angleDeg: s.fill.angle, spacing: s.fill.density, stitchLength: s.fill.stitchLength, pattern: s.fill.pattern ?? "tatami", pull: s.fill.pullComp ?? 0 });
      const kind = s.fill.underlayType ?? "tatami";
      const edge = s.fill.underlay && kind !== "tatami" ? edgeRuns(s.rings) : [];
      const body = s.fill.underlay && kind !== "edge" ? fillRings(s.rings, { angleDeg: s.fill.angle + 90, spacing: 2, stitchLength: 3, pattern: "plain", inset: 0.4 }) : [];
      parts = { kind: "fill", edge, body, top };
      cache.set(s, parts);
    }
    if (parts.kind !== "fill") return [];
    // Edge first (it outlines the area), then the body underlay, then the top,
    // each starting near where the last ended.
    const out: Pt[][] = [];
    let pos = at;
    const underlay = parts.edge.length + parts.body.length > 0;
    for (const group of [parts.edge, parts.body, parts.top]) {
      let runs = orderRunsNear(group, pos);
      // The top may instead be sewn toward the next shape: the walk to its
      // start goes over underlay the top then covers.
      if (group === parts.top && next?.length && underlay && runs.length) {
        const back = orderRunsNear(group, nearestTo(next, runs[runs.length - 1][runs[runs.length - 1].length - 1]));
        const toward = back.reverse().map((r) => r.slice().reverse());
        const endOf = (rs: Pt[][]) => rs[rs.length - 1][rs[rs.length - 1].length - 1];
        if (gapTo(next, endOf(toward)) < gapTo(next, endOf(runs)) - 2) runs = toward;
      }
      for (const r of runs) {
        out.push(r);
        pos = r[r.length - 1];
      }
    }
    return out;
  }
  if (!parts || parts.kind !== "path") {
    parts = { kind: "path", variants: new Map() };
    cache.set(s, parts);
  }
  const variants = parts.variants;
  const get = (key: string, make: () => Pt[][]) => {
    let r = variants.get(key);
    if (!r) variants.set(key, (r = make()));
    return r;
  };
  if (s.kind === "column") {
    const fwd = () => columnRuns(s.rails, s.column.density, s.column.underlay, s.column.pullComp ?? 0);
    const base = get("f", fwd);
    if (!at || !base.length) return base;
    const n = s.rails[0].length - 1;
    const dStart = Math.min(dist(at, s.rails[0][0]), dist(at, s.rails[1][0]));
    const dEnd = Math.min(dist(at, s.rails[0][n]), dist(at, s.rails[1][n]));
    if (dEnd >= dStart - 1) return base;
    const rails: [Pt[], Pt[]] = [s.rails[1].slice().reverse(), s.rails[0].slice().reverse()];
    return get("r", () => columnRuns(rails, s.column.density, s.column.underlay, s.column.pullComp ?? 0));
  }
  if (!s.closed && s.branches?.length) return get("n", () => networkRuns([s.path, ...s.branches!], s.outline));
  const p = s.path;
  if (!at || p.length < 2) return get("f", () => outlineRuns(p, s.closed, s.outline));
  if (s.closed) {
    // Start the loop at its point nearest the needle (in steps of a few
    // points, so a moving needle does not rebuild it every time).
    let bi = 0, bd = Infinity;
    p.forEach((q, i) => {
      const d = dist(at, q);
      if (d < bd) { bd = d; bi = i; }
    });
    const step = Math.max(1, Math.round(p.length / 24));
    bi = Math.round(bi / step) * step % p.length;
    return get("c" + bi, () => outlineRuns(bi ? [...p.slice(bi), ...p.slice(0, bi)] : p, true, s.outline));
  }
  if (dist(at, p[p.length - 1]) < dist(at, p[0]) - 1) return get("r", () => outlineRuns(p.slice().reverse(), false, s.outline));
  return get("f", () => outlineRuns(p, false, s.outline));
}

const dist = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const gapTo = (pts: Pt[], p: Pt) => dist(nearestTo(pts, p), p);
function nearestTo(pts: Pt[], p: Pt): Pt {
  let best = pts[0], bd = Infinity;
  for (const q of pts) {
    const d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2;
    if (d < bd) { bd = d; best = q; }
  }
  return best;
}

/** A few points along a shape's outline: where the next shape can be entered. */
function shapePoints(s: Shape): Pt[] {
  const all = s.kind === "fill" ? s.rings.flat() : s.kind === "column" ? [...s.rails[0], ...s.rails[1]] : outlinePaths(s).flat();
  const step = Math.max(1, Math.floor(all.length / 200));
  return all.filter((_, i) => i % step === 0);
}

/**
 * Greedy order: each next run is the one with an end nearest to where the
 * last ended, sewn from that end (fill sections and edge runs read the same
 * either way round).
 */
function orderRunsNear(runs: Pt[][], from: Pt | null): Pt[][] {
  if (!from) return orderRuns(runs, null);
  const left = runs.slice();
  const out: Pt[][] = [];
  let at = from;
  while (left.length) {
    let bi = 0, bd = Infinity, rev = false;
    for (let i = 0; i < left.length; i++) {
      const r = left[i];
      const a = dist(at, r[0]);
      const b = dist(at, r[r.length - 1]);
      if (a < bd) { bd = a; bi = i; rev = false; }
      if (b < bd) { bd = b; bi = i; rev = true; }
    }
    const r = left.splice(bi, 1)[0];
    const o = rev ? r.slice().reverse() : r;
    out.push(o);
    at = o[o.length - 1];
  }
  return out;
}

export function hexToThread(hex: string): Thread {
  const n = parseInt(hex.replace("#", "").padEnd(6, "0").slice(0, 6), 16) || 0;
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return { r, g, b, hex: "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("") };
}

/** Cell size of the cover masks, mm. */
const G = 0.5;

/** Cells (G mm, aligned to the origin) whose centres a shape covers. */
interface Mask {
  x0: number;
  y0: number;
  w: number;
  h: number;
  bits: Uint8Array;
}
const maskCache = new WeakMap<Shape, Mask | null>();

/**
 * Where a shape's stitches will cover thread laid before it: inside a fill or
 * column, or the middle of a wide satin line. Null for shapes too thin to
 * hide anything (running stitch lines).
 */
function coverMask(s: Shape): Mask | null {
  if (maskCache.has(s)) return maskCache.get(s)!;
  let m: Mask | null = null;
  if (s.kind === "fill") m = polygonMask(s.rings);
  else if (s.kind === "column") m = polygonMask([[...s.rails[0], ...s.rails[1].slice().reverse()]]);
  else if (s.outline.style === "satin" && s.outline.width >= 1.6 && s.outline.side === 0) m = bandMask(outlinePaths(s), s.closed, s.outline.width / 2);
  // (The builder keeps travel 0.3 mm in from these edges.)
  maskCache.set(s, m);
  return m;
}

function emptyMask(rings: Pt[][], pad: number): Mask {
  const b = bboxOf(rings);
  const x0 = Math.floor((b.minX - pad) / G), y0 = Math.floor((b.minY - pad) / G);
  const w = Math.max(1, Math.ceil((b.maxX + pad) / G) - x0 + 1), h = Math.max(1, Math.ceil((b.maxY + pad) / G) - y0 + 1);
  return { x0, y0, w, h, bits: new Uint8Array(w * h) };
}

/** Even-odd scanline fill of rings at cell centres. */
function polygonMask(rings: Pt[][]): Mask | null {
  if (!rings.length || !rings[0].length) return null;
  const m = emptyMask(rings, 0);
  const xs: number[] = [];
  for (let j = 0; j < m.h; j++) {
    const y = (m.y0 + j + 0.5) * G;
    xs.length = 0;
    for (const r of rings) {
      for (let i = 0, k = r.length - 1; i < r.length; k = i++) {
        const [ax, ay] = r[k], [bx, by] = r[i];
        if (ay > y !== by > y) xs.push(ax + ((y - ay) / (by - ay)) * (bx - ax));
      }
    }
    xs.sort((a, b) => a - b);
    for (let t = 0; t + 1 < xs.length; t += 2) {
      const a = Math.max(0, Math.ceil(xs[t] / G - 0.5) - m.x0), b = Math.min(m.w - 1, Math.floor(xs[t + 1] / G - 0.5) - m.x0);
      for (let i = a; i <= b; i++) m.bits[j * m.w + i] = 1;
    }
  }
  return m;
}

/** Cells within r of any of the paths. */
function bandMask(paths: Pt[][], closed: boolean, r: number): Mask | null {
  if (!paths.length) return null;
  const m = emptyMask(paths, r);
  for (const p of paths) {
    const n = closed && p === paths[0] ? p.length : p.length - 1;
    for (let k = 0; k < n; k++) {
      const [ax, ay] = p[k], [bx, by] = p[(k + 1) % p.length];
      const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - r) / G) - m.x0), i1 = Math.min(m.w - 1, Math.ceil((Math.max(ax, bx) + r) / G) - m.x0);
      const j0 = Math.max(0, Math.floor((Math.min(ay, by) - r) / G) - m.y0), j1 = Math.min(m.h - 1, Math.ceil((Math.max(ay, by) + r) / G) - m.y0);
      const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
      for (let j = j0; j <= j1; j++) {
        for (let i = i0; i <= i1; i++) {
          const x = (m.x0 + i + 0.5) * G, y = (m.y0 + j + 0.5) * G;
          const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L2));
          if (Math.hypot(x - ax - t * dx, y - ay - t * dy) < r) m.bits[j * m.w + i] = 1;
        }
      }
    }
  }
  return m;
}

const inMask = (m: Mask, x: number, y: number) => {
  const i = Math.floor(x / G) - m.x0, j = Math.floor(y / G) - m.y0;
  return i >= 0 && j >= 0 && i < m.w && j < m.h && m.bits[j * m.w + i] === 1;
};

/**
 * For every cell, the last shape (by sewing order, of `color` if given)
 * whose stitches cover it, or -1. A travel under cell c while sewing shape i is hidden when
 * last[c] >= i.
 */
function lastCover(shapes: Shape[], color?: string) {
  const masks = shapes.map((s) => (s.kind === "fill" && (s.fill.pattern === "satin" || s.fill.density > 1)) || (color !== undefined && s.color.toLowerCase() !== color) ? null : coverMask(s));
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const m of masks) {
    if (!m) continue;
    x0 = Math.min(x0, m.x0); y0 = Math.min(y0, m.y0);
    x1 = Math.max(x1, m.x0 + m.w); y1 = Math.max(y1, m.y0 + m.h);
  }
  if (x0 === Infinity) return () => -1;
  const W = x1 - x0, H = y1 - y0;
  const last = new Int32Array(W * H).fill(-1);
  masks.forEach((m, si) => {
    if (!m) return;
    for (let j = 0; j < m.h; j++) {
      const row = (m.y0 + j - y0) * W + (m.x0 - x0);
      for (let i = 0; i < m.w; i++) if (m.bits[j * m.w + i]) last[row + i] = si;
    }
  });
  return (x: number, y: number) => {
    const i = Math.floor(x / G) - x0, j = Math.floor(y / G) - y0;
    return i >= 0 && j >= 0 && i < W && j < H ? last[j * W + i] : -1;
  };
}

export interface CompileOptions {
  trimDistance: number;
}

export function compileDesign(d: Design, o: CompileOptions = { trimDistance: 6 }): DigitizeResult {
  const shapes = d.shapes.filter((s) => s.visible);
  let maxFill = 3.5;
  for (const s of shapes) if (s.kind === "fill") maxFill = Math.max(maxFill, s.fill.stitchLength);
  const travelMax = Math.min(Math.max(3.5 * 1.3, 3), 5);
  const b = new StitchBuilder(o.trimDistance, travelMax, Math.max(travelMax, maxFill * 1.4));

  // Shapes sewn later hide travel stitches laid under them: the needle can
  // walk there instead of jumping and trimming.
  // Only thread of the same colour: dark travel can show through a light fill.
  const lastByColor = new Map<string, ReturnType<typeof lastCover>>();
  const threads: Thread[] = [];
  let color: string | null = null;
  for (let si = 0; si < shapes.length; si++) {
    const s = shapes[si];
    const nx = shapes[si + 1];
    const runs = shapeRunsFrom(s, b.position, nx && nx.color.toLowerCase() === s.color.toLowerCase() ? shapePoints(nx) : null);
    if (!runs.length) continue;
    const c = s.color.toLowerCase();
    if (c !== color) {
      if (color !== null) b.colorChange();
      threads.push(hexToThread(c));
      color = c;
    }
    const own = s.kind === "fill" ? coverMask(s) : null;
    let lastAt = lastByColor.get(c);
    if (!lastAt) lastByColor.set(c, (lastAt = lastCover(shapes, c)));
    const under = lastAt;
    b.travelArea = (x, y) => under(x, y) >= si || (own !== null && inMask(own, x, y));
    // Satin stitches span the column: never split them (up to 7 mm).
    let split: number | undefined;
    if (s.kind === "outline" && s.outline.style === "satin") split = Math.min(Math.max(s.outline.width * 1.5, 4), 7);
    if (s.kind === "column") split = 7;
    // Satin fill rows are already cut to at most 7 mm; keep them long.
    if (s.kind === "fill" && s.fill.pattern === "satin") split = 7.2;
    for (const r of runs) b.run(r, split);
  }
  b.end();

  const st = b.stitches;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of st) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  if (!st.length) minX = minY = maxX = maxY = 0;
  return {
    stitches: st,
    threads,
    bounds: { minX, minY, maxX, maxY },
    stats: {
      stitchCount: st.filter((p) => p.cmd === "stitch").length,
      colorChanges: Math.max(0, threads.length - 1),
      trims: st.filter((p) => p.cmd === "trim").length,
      widthMm: (maxX - minX) / 10,
      heightMm: (maxY - minY) / 10,
    },
  };
}
