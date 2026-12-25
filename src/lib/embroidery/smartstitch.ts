// Stitch choices made from a shape's geometry: which way the stitches run,
// and whether a narrow shape is better sewn as a turning satin column.

import { DEFAULT_COLUMN, type ColumnShape, type FillShape, type Shape } from "./design";
import { insideRings, pathLength, type Pt, type Ring } from "./geometry";

/** Widest satin that still lies flat, mm. */
export const SATIN_MAX_WIDTH = 6.5;
/** Shapes whose length/width ratio is under this look round: no main direction. */
const ROUND = 1.3;

export interface Axis {
  /** Centre of area. */
  cx: number;
  cy: number;
  /** Direction of the long axis, degrees in [0, 180). */
  angle: number;
  /** Long-axis / short-axis spread (1 = round). */
  ratio: number;
}

/** Main direction of a shape, from the second moments of its outline. */
export function shapeAxis(ring: Ring): Axis | null {
  const n = ring.length;
  if (n < 3) return null;
  let A = 0, cx = 0, cy = 0, sxx = 0, syy = 0, sxy = 0;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[(i + 1) % n];
    const c = x0 * y1 - x1 * y0;
    A += c;
    cx += (x0 + x1) * c;
    cy += (y0 + y1) * c;
    sxx += (x0 * x0 + x0 * x1 + x1 * x1) * c;
    syy += (y0 * y0 + y0 * y1 + y1 * y1) * c;
    sxy += (x0 * y1 + 2 * x0 * y0 + 2 * x1 * y1 + x1 * y0) * c;
  }
  A /= 2;
  if (Math.abs(A) < 1e-9) return null;
  cx /= 6 * A;
  cy /= 6 * A;
  const mxx = sxx / 12 / A - cx * cx;
  const myy = syy / 12 / A - cy * cy;
  const mxy = sxy / 24 / A - cx * cy;
  const half = (mxx + myy) / 2;
  const d = Math.hypot((mxx - myy) / 2, mxy);
  const l1 = half + d, l2 = Math.max(1e-9, half - d);
  let angle = (0.5 * Math.atan2(2 * mxy, mxx - myy) * 180) / Math.PI;
  angle = ((angle % 180) + 180) % 180;
  return { cx, cy, angle, ratio: Math.sqrt(Math.max(l1, 0) / l2) };
}

/** Chords across a shape, perpendicular to `angle`, every `step` mm along it. */
function chordsAcross(rings: Ring[], angle: number, step = 0.4) {
  const th = (angle * Math.PI) / 180;
  const cos = Math.cos(th), sin = Math.sin(th);
  const rot = rings.map((r) => r.map(([x, y]) => [x * cos + y * sin, -x * sin + y * cos] as Pt));
  let umin = Infinity, umax = -Infinity;
  for (const [u] of rot[0]) {
    if (u < umin) umin = u;
    if (u > umax) umax = u;
  }
  let max = 0, sum = 0, stations = 0, split = 0;
  const vs: number[] = [];
  for (let u = umin + step / 2; u < umax; u += step) {
    vs.length = 0;
    for (const r of rot)
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const [ui, vi] = r[i], [uj, vj] = r[j];
        if (ui > u !== uj > u) vs.push(vi + ((u - ui) * (vj - vi)) / (uj - ui));
      }
    vs.sort((a, b) => a - b);
    if (vs.length < 2) continue;
    stations++;
    if (vs.length > 2) split++;
    for (let i = 0; i + 1 < vs.length; i += 2) {
      const c = vs[i + 1] - vs[i];
      if (c > max) max = c;
      sum += c;
    }
  }
  return { length: umax - umin, maxWidth: max, meanWidth: stations ? sum / stations : 0, splitShare: stations ? split / stations : 1 };
}

/** `n` points evenly spaced along an open path. */
function resampleN(p: Pt[], n: number): Pt[] {
  const total = pathLength(p, false);
  if (n < 2 || total <= 0) return p.slice(0, 1);
  const out: Pt[] = [p[0]];
  let seg = 0, segStart = 0;
  for (let k = 1; k < n - 1; k++) {
    const target = (total * k) / (n - 1);
    for (;;) {
      const len = Math.hypot(p[seg + 1][0] - p[seg][0], p[seg + 1][1] - p[seg][1]);
      if (segStart + len >= target || seg >= p.length - 2) {
        const t = len > 0 ? (target - segStart) / len : 0;
        out.push([p[seg][0] + (p[seg + 1][0] - p[seg][0]) * t, p[seg][1] + (p[seg + 1][1] - p[seg][1]) * t]);
        break;
      }
      segStart += len;
      seg++;
    }
  }
  out.push(p[p.length - 1]);
  return out;
}

/**
 * Two rails for a turning satin column, running tip to tip along both
 * sides of the outline; null when the shape cannot be sewn that way
 * (too wide, branching, holes, or the stitches would leave the shape).
 */
export function satinRails(rings: Ring[]): [Pt[], Pt[]] | null {
  if (rings.length !== 1) return null;
  const ring = rings[0];
  const ax = shapeAxis(ring);
  if (!ax || ax.ratio < 1.6) return null;
  const c = chordsAcross(rings, ax.angle);
  if (c.maxWidth > SATIN_MAX_WIDTH || c.meanWidth < 0.8 || c.splitShare > 0.12 || c.length < c.maxWidth * 1.8) return null;

  // Tips: the outline points furthest along the long axis.
  const th = (ax.angle * Math.PI) / 180;
  const along = ([x, y]: Pt) => x * Math.cos(th) + y * Math.sin(th);
  let iA = 0, iB = 0;
  ring.forEach((p, i) => {
    if (along(p) < along(ring[iA])) iA = i;
    if (along(p) > along(ring[iB])) iB = i;
  });
  const n = ring.length;
  const side1: Pt[] = [];
  for (let i = iA; ; i = (i + 1) % n) {
    side1.push(ring[i]);
    if (i === iB) break;
  }
  const side2: Pt[] = [];
  for (let i = iA; ; i = (i - 1 + n) % n) {
    side2.push(ring[i]);
    if (i === iB) break;
  }
  const l1 = pathLength(side1, false), l2 = pathLength(side2, false);
  if (side1.length < 2 || side2.length < 2 || Math.max(l1, l2) > 2.2 * Math.min(l1, l2)) return null;

  const count = Math.max(4, Math.ceil(Math.max(l1, l2) / 0.8) + 1);
  const L = resampleN(side1, count);
  const R = resampleN(side2, count);
  // Every stitch must stay inside the shape and be short enough to lie flat.
  let bad = 0;
  for (let k = 1; k < count - 1; k++) {
    const [a, b] = [L[k], R[k]];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let ok = len <= SATIN_MAX_WIDTH * 1.1;
    for (const t of [0.25, 0.5, 0.75]) if (ok && !insideRings(rings, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)) ok = false;
    if (!ok) bad++;
  }
  if (bad > Math.max(1, count * 0.06)) return null;
  // Too thin on average (long tapering points): a satin that thin piles up.
  let sum = 0;
  for (let k = 0; k < count; k++) sum += Math.hypot(R[k][0] - L[k][0], R[k][1] - L[k][1]);
  if (sum / count < 1) return null;
  return [L, R];
}

/** Stitch direction that follows the shape, or null for round shapes. */
export function autoAngle(rings: Ring[]): number | null {
  const ax = rings.length ? shapeAxis(rings[0]) : null;
  if (!ax || ax.ratio < ROUND) return null;
  return Math.round(ax.angle);
}

/** Fill -> satin column, when the shape suits one. */
export function toColumn(s: FillShape, pullComp = 0.2): ColumnShape | null {
  const rails = s.text ? null : satinRails(s.rings);
  if (!rails) return null;
  return {
    id: s.id,
    name: s.name,
    color: s.color,
    visible: s.visible,
    locked: s.locked,
    group: s.group,
    kind: "column",
    rails,
    column: { ...DEFAULT_COLUMN, pullComp },
  };
}

/**
 * Best stitches for an auto-digitized area: a turning satin for narrow
 * shapes, otherwise a fill whose rows follow the shape's length.
 */
export function smartStitch(s: FillShape): Shape {
  const col = toColumn(s, s.fill.pullComp ?? 0.2);
  if (col) return col;
  const a = autoAngle(s.rings);
  return a === null ? s : { ...s, fill: { ...s.fill, angle: a } };
}
