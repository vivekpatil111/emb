// Tatami fill for a polygon with holes: cut it with parallel scan rows at
// an angle, then walk the row segments in boustrophedon blocks so the needle
// travels as little as possible. Output is a list of runs in mm; each run is
// sewn without a jump.

import { insideRings, resample, ringArea, type Pt, type Ring } from "./geometry";
import type { FillPattern } from "./design";

export interface FillOptions {
  angleDeg: number;
  spacing: number;
  stitchLength: number;
  /** Needle layout. Underlay passes "plain" (no offset between rows). */
  pattern: FillPattern | "plain";
  /** Pull each row end in by this much (used for underlay), mm. */
  inset?: number;
  /** Pull compensation: run each row out by this much at both ends, mm. */
  pull?: number;
}

interface Segment {
  row: number;
  v: number;
  u0: number;
  u1: number;
  used: boolean;
}

const STAGGER = [0, 0.5, 0.25, 0.75];

/** Fraction of a stitch length by which row `row` is shifted. */
function rowPhase(pattern: FillOptions["pattern"], row: number): number {
  switch (pattern) {
    case "tatami":
      return STAGGER[row % 4];
    case "brick":
      return (row % 2) * 0.5;
    case "diagonal":
      return (row % 6) / 6;
    case "random": {
      // Deterministic hash so the design does not change on every redraw.
      const x = Math.sin(row * 12.9898) * 43758.5453;
      return x - Math.floor(x);
    }
    default:
      return 0;
  }
}

/** Satin fill: no needle points inside a row unless it is too long to sew. */
const SATIN_MAX = 7;
/** Rows shorter than this only make micro-stitches. */
const MIN_ROW = 0.8;

export function fillRings(rings: Ring[], o: FillOptions): Pt[][] {
  if (!rings.length || rings[0].length < 3) return [];
  const th = (o.angleDeg * Math.PI) / 180;
  const cos = Math.cos(th);
  const sin = Math.sin(th);

  // Rotate into (u along rows, v across rows).
  const rot = rings.map((r) => r.map(([x, y]) => [x * cos + y * sin, -x * sin + y * cos] as Pt));
  let vmin = Infinity, vmax = -Infinity;
  for (const r of rot)
    for (const [, v] of r) {
      if (v < vmin) vmin = v;
      if (v > vmax) vmax = v;
    }

  // 1. Scan rows into segments (even-odd rule).
  const inset = (o.inset ?? 0) - (o.pull ?? 0);
  const rows: Segment[][] = [];
  const nRows = Math.max(0, Math.ceil((vmax - vmin) / o.spacing));
  const xs: number[] = [];
  for (let k = 0; k < nRows; k++) {
    const v = vmin + (k + 0.5) * o.spacing;
    xs.length = 0;
    for (const r of rot) {
      for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
        const [ui, vi] = r[i];
        const [uj, vj] = r[j];
        if (vi > v !== vj > v) xs.push(ui + ((v - vi) * (uj - ui)) / (vj - vi));
      }
    }
    xs.sort((a, b) => a - b);
    const segs: Segment[] = [];
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const u0 = xs[i] + inset;
      const u1 = xs[i + 1] - inset;
      if (u1 - u0 >= MIN_ROW) segs.push({ row: k, v, u0, u1, used: false });
    }
    rows.push(segs);
  }

  // 2. Walk segments into blocks.
  const toXY = (u: number, v: number): Pt => [u * cos - v * sin, u * sin + v * cos];
  const L = o.stitchLength;

  const sew = (seg: Segment, forward: boolean, out: Pt[]) => {
    const a = forward ? seg.u0 : seg.u1;
    const b = forward ? seg.u1 : seg.u0;
    out.push(toXY(a, seg.v));
    if (o.pattern === "satin") {
      const n = Math.ceil(Math.abs(b - a) / SATIN_MAX);
      for (let i = 1; i < n; i++) out.push(toXY(a + ((b - a) * i) / n, seg.v));
      out.push(toXY(b, seg.v));
      return;
    }
    const phase = rowPhase(o.pattern, seg.row) * L;
    const lo = Math.min(a, b) + 0.5;
    const hi = Math.max(a, b) - 0.5;
    const inner: number[] = [];
    for (let n = Math.ceil((lo - phase) / L); n * L + phase <= hi; n++) inner.push(n * L + phase);
    if (!forward) inner.reverse();
    for (const u of inner) out.push(toXY(u, seg.v));
    out.push(toXY(b, seg.v));
  };

  const all = rows.flat();
  let remaining = all.length;
  const runs: Pt[][] = [];
  let cur: { u: number; v: number } | null = null;

  while (remaining > 0) {
    let pick: Segment | null = null;
    let pickForward = true;
    if (!cur) {
      pick = all.find((s) => !s.used) ?? null;
    } else {
      let bestD = Infinity;
      for (const s of all) {
        if (s.used) continue;
        const dv = s.v - cur.v;
        const d0 = (s.u0 - cur.u) ** 2 + dv * dv;
        const d1 = (s.u1 - cur.u) ** 2 + dv * dv;
        if (d0 < bestD) { bestD = d0; pick = s; pickForward = true; }
        if (d1 < bestD) { bestD = d1; pick = s; pickForward = false; }
      }
    }
    if (!pick) break;

    const run: Pt[] = [];
    let seg = pick;
    let forward = pickForward;
    let dir = 0;
    for (;;) {
      seg.used = true;
      remaining--;
      sew(seg, forward, run);
      const endU = forward ? seg.u1 : seg.u0;
      cur = { u: endU, v: seg.v };

      const tryRow = (d: number) => {
        const list = rows[seg.row + d];
        if (!list) return null;
        let best: Segment | null = null;
        let bestD = Infinity;
        let bestFwd = true;
        for (const s of list) {
          if (s.used || s.u1 < seg.u0 - 0.2 || s.u0 > seg.u1 + 0.2) continue;
          const d0 = Math.abs(s.u0 - endU);
          const d1 = Math.abs(s.u1 - endU);
          if (d0 < bestD) { bestD = d0; best = s; bestFwd = true; }
          if (d1 < bestD) { bestD = d1; best = s; bestFwd = false; }
        }
        if (best && bestD > L * 2) return null; // connector would show: travel instead
        return best ? { s: best, fwd: bestFwd } : null;
      };

      let next = dir ? tryRow(dir) : null;
      if (!dir) {
        next = tryRow(1);
        if (next) dir = 1;
        else {
          next = tryRow(-1);
          if (next) dir = -1;
        }
      }
      if (!next) break;
      seg = next.s;
      forward = next.fwd;
    }
    runs.push(run);
  }
  return runs;
}

/**
 * Edge-run underlay: a running stitch `inset` mm inside every outline and
 * hole edge. It holds the edges down so the top stitches end crisply.
 */
export function edgeRuns(rings: Ring[], inset = 0.5, stitch = 2): Pt[][] {
  const out: Pt[][] = [];
  for (const ring of rings) {
    if (ring.length < 3 || Math.abs(ringArea(ring)) < 6) continue;
    const pts = resample(ring, true, Math.min(stitch, 1));
    const n = pts.length;
    if (n < 4) continue;
    const normal = (i: number): Pt => {
      const a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
      const tx = b[0] - a[0], ty = b[1] - a[1];
      const len = Math.hypot(tx, ty) || 1;
      return [ty / len, -tx / len];
    };
    // Which side of this edge is the shape? Vote along the ring.
    let vote = 0;
    for (let i = 0; i < n; i += Math.max(1, Math.floor(n / 24))) {
      const [nx, ny] = normal(i);
      const [x, y] = pts[i];
      vote += insideRings(rings, x + nx * 0.3, y + ny * 0.3) ? 1 : 0;
      vote -= insideRings(rings, x - nx * 0.3, y - ny * 0.3) ? 1 : 0;
    }
    const side = vote >= 0 ? 1 : -1;
    const moved: Pt[] = [];
    for (let i = 0; i < n; i++) {
      const [nx, ny] = normal(i);
      const q: Pt = [pts[i][0] + nx * inset * side, pts[i][1] + ny * inset * side];
      // Skip points that would leave the shape (narrow necks).
      if (insideRings(rings, q[0], q[1])) moved.push(q);
    }
    if (moved.length < 4) continue;
    const run = resample(moved, true, stitch);
    if (run.length >= 3) out.push([...run, run[0]]);
  }
  return out;
}
