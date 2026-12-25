// Factories for shapes drawn by hand, and click-to-stitch region capture.

import { traceContours } from "./autodigitize";
import {
  DEFAULT_COLUMN,
  DEFAULT_FILL,
  DEFAULT_OUTLINE,
  newId,
  type Backdrop,
  type ColumnShape,
  type FillShape,
  type OutlineShape,
  type Shape,
} from "./design";
import { ringArea, simplifyOpen, simplifyRing, smoothRing, type Pt, type Ring } from "./geometry";

let n = 0;
const nextName = (base: string) => `${base} ${++n}`;

export function makeFill(rings: Ring[], color: string, name = nextName("Shape")): FillShape {
  return { id: newId(), name, kind: "fill", color, visible: true, locked: false, rings, fill: { ...DEFAULT_FILL } };
}

export function makeLine(path: Pt[], closed: boolean, color: string, name = nextName("Line")): OutlineShape {
  return {
    id: newId(),
    name,
    kind: "outline",
    color,
    visible: true,
    locked: false,
    path,
    closed,
    outline: { ...DEFAULT_OUTLINE, style: "triple" },
  };
}

export function makeColumn(left: Pt[], right: Pt[], color: string): ColumnShape {
  return { id: newId(), name: nextName("Satin column"), kind: "column", color, visible: true, locked: false, rails: [left, right], column: { ...DEFAULT_COLUMN } };
}

export function circleRing(cx: number, cy: number, rx: number, ry: number): Ring {
  const r = Math.max(rx, ry);
  const count = Math.max(24, Math.min(160, Math.ceil((2 * Math.PI * r) / 1.2)));
  return Array.from({ length: count }, (_, i) => {
    const a = (i / count) * Math.PI * 2;
    return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry] as Pt;
  });
}

export function rectRing(x0: number, y0: number, x1: number, y1: number): Ring {
  return [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ];
}

/** Freehand stroke -> clean path: drop jitter, keep the shape. */
export function cleanStroke(points: Pt[], closed: boolean): Pt[] {
  if (points.length < 3) return points;
  if (closed) return simplifyRing(smoothRing(points, 2, 2), 0.15);
  return simplifyOpen(points, 0.15);
}

/** Chaikin corner cutting: rounds a path while keeping its overall shape. */
export function chaikin(p: Pt[], closed: boolean): Pt[] {
  if (p.length < 3) return p;
  const out: Pt[] = [];
  const count = closed ? p.length : p.length - 1;
  if (!closed) out.push(p[0]);
  for (let i = 0; i < count; i++) {
    const a = p[i];
    const b = p[(i + 1) % p.length];
    out.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
  }
  if (!closed) out.push(p[p.length - 1]);
  return out;
}

export function smoothShape(s: Shape): Shape {
  if (s.kind === "fill") return { ...s, rings: s.rings.map((r) => simplifyRing(chaikin(r, true), 0.05)) };
  if (s.kind === "outline")
    return {
      ...s,
      path: s.closed ? simplifyRing(chaikin(s.path, true), 0.05) : simplifyOpen(chaikin(s.path, false), 0.05),
      branches: s.branches?.map((b) => simplifyOpen(chaikin(b, false), 0.05)),
    };
  return s;
}

/** Pixels of a backdrop image, analysed at a fixed working size. */
export interface BackdropPixels {
  data: Uint8ClampedArray;
  w: number;
  h: number;
}

/**
 * Click to stitch: flood-fill the area of similar colour under (x, y) on the
 * backdrop and return it as a fill shape in that area's average colour.
 */
export function regionAt(bd: Backdrop, px: BackdropPixels, x: number, y: number, tolerance: number): FillShape | null {
  const { data, w, h } = px;
  const ix = Math.floor(((x - bd.x) / bd.w) * w);
  const iy = Math.floor(((y - bd.y) / bd.h) * h);
  if (ix < 0 || iy < 0 || ix >= w || iy >= h) return null;
  const s = (iy * w + ix) * 4;
  if (data[s + 3] < 128) return null;
  const r0 = data[s], g0 = data[s + 1], b0 = data[s + 2];
  const t2 = tolerance * tolerance * 3;

  const mask = new Uint8Array(w * h);
  const stack = new Int32Array(w * h);
  let sp = 0;
  stack[sp++] = iy * w + ix;
  mask[iy * w + ix] = 1;
  let sr = 0, sg = 0, sb = 0, count = 0;
  while (sp) {
    const p = stack[--sp];
    const i = p * 4;
    sr += data[i];
    sg += data[i + 1];
    sb += data[i + 2];
    count++;
    const px0 = p % w;
    const nb = [px0 > 0 ? p - 1 : -1, px0 < w - 1 ? p + 1 : -1, p >= w ? p - w : -1, p < w * (h - 1) ? p + w : -1];
    for (const q of nb) {
      if (q < 0 || mask[q]) continue;
      const j = q * 4;
      if (data[j + 3] < 128) continue;
      const dr = data[j] - r0, dg = data[j + 1] - g0, db = data[j + 2] - b0;
      if (dr * dr + dg * dg + db * db > t2) continue;
      mask[q] = 1;
      stack[sp++] = q;
    }
  }
  // Close pinholes so anti-aliasing noise doesn't become holes.
  const sx = bd.w / w;
  const sy = bd.h / h;
  const rings = traceContours(mask, w, h)
    .map((r) => r.map(([cx, cy]) => [bd.x + cx * sx, bd.y + cy * sy] as Pt))
    .map((r) => simplifyRing(smoothRing(r, 2, 2), Math.max(0.08, sx * 0.4)))
    .filter((r) => r.length >= 3)
    .sort((a, b) => Math.abs(ringArea(b)) - Math.abs(ringArea(a)));
  if (!rings.length || Math.abs(ringArea(rings[0])) < 1) return null;
  const holes = rings.slice(1).filter((r) => Math.abs(ringArea(r)) >= 1.5);
  const hex = "#" + [sr, sg, sb].map((v) => Math.round(v / count).toString(16).padStart(2, "0")).join("");
  return makeFill([rings[0], ...holes], hex, nextName("Area"));
}
