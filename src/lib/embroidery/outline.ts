// Stitches along a path: satin columns, running stitch and triple (bean) run.

import { resample, smoothRing, type Pt } from "./geometry";
import type { OutlineSettings } from "./design";

/** Unit left-normals (y down) from neighbouring points. */
function normals(pts: Pt[], closed: boolean): Pt[] {
  const n = pts.length;
  return pts.map((_, i) => {
    const a = closed ? pts[(i - 2 + n) % n] : pts[Math.max(0, i - 2)];
    const b = closed ? pts[(i + 2) % n] : pts[Math.min(n - 1, i + 2)];
    const tx = b[0] - a[0];
    const ty = b[1] - a[1];
    const len = Math.hypot(tx, ty) || 1;
    return [ty / len, -tx / len];
  });
}

function runAlong(path: Pt[], closed: boolean, len: number): Pt[] {
  const pts = resample(path, closed, len);
  if (closed && pts.length) pts.push(pts[0]);
  return pts;
}

/**
 * Runs for one outline shape. A satin column gets a running underlay down
 * its middle first; a triple run goes forward, back and forward again.
 */
/** Push matching points of two edges apart by `d` each (pull compensation). */
function widen(a: Pt[], b: Pt[], d: number): [Pt[], Pt[]] {
  if (!(d > 0)) return [a, b];
  const A: Pt[] = [], B: Pt[] = [];
  a.forEach((p, i) => {
    const q = b[i];
    const dx = p[0] - q[0], dy = p[1] - q[1];
    const len = Math.hypot(dx, dy);
    if (len < 1e-6) {
      A.push(p);
      B.push(q);
      return;
    }
    // Narrow tips get less, so points stay sharp.
    const k = Math.min(d, len * 0.25) / len;
    A.push([p[0] + dx * k, p[1] + dy * k]);
    B.push([q[0] - dx * k, q[1] - dy * k]);
  });
  return [A, B];
}

/**
 * @param underlay satin only: sew the centre-line underlay first (false when
 * the caller has already laid a run along the path, as line networks do).
 */
export function outlineRuns(path: Pt[], closed: boolean, o: OutlineSettings, underlay = true): Pt[][] {
  if (path.length < 2) return [];

  if (o.style === "run") return [runAlong(path, closed, o.runLength)];

  if (o.style === "triple") {
    const fwd = runAlong(path, closed, o.runLength);
    const back = fwd.slice().reverse();
    return [[...fwd, ...back.slice(1), ...fwd.slice(1)]];
  }

  if (o.style === "zigzag" || o.style === "estitch") return swingRuns(path, closed, o);

  // Satin
  const smooth = closed && path.length > 12 ? smoothRing(path, 1, 1) : path;
  const pts = resample(smooth, closed, 0.22);
  if (pts.length < 3) return [];
  const nr = normals(pts, closed);
  const w = o.width;
  // Offsets of the two column edges from the path.
  const [a, b] = o.side === 0 ? [w / 2, -w / 2] : o.side === 1 ? [0, w] : [0, -w];
  const [edgeA, edgeB] = widen(
    pts.map(([x, y], i) => [x + nr[i][0] * a, y + nr[i][1] * a] as Pt),
    pts.map(([x, y], i) => [x + nr[i][0] * b, y + nr[i][1] * b] as Pt),
    o.pullComp ?? 0,
  );
  const mid = pts.map(([x, y], i) => [x + nr[i][0] * (a + b) / 2, y + nr[i][1] * (a + b) / 2] as Pt);
  // Short stitches: on the inside of a tight curve the needle holes crowd
  // together. Where an edge's holes are much closer than on a straight line,
  // pull that end in toward the middle so the holes spread out.
  // Edge A is used at even points, edge B at odd ones.
  for (const [edge, parity] of [[edgeA, 0], [edgeB, 1]] as const) {
    for (let i = 2 + parity; i < edge.length; i += 2) {
      const gap = Math.hypot(edge[i][0] - edge[i - 2][0], edge[i][1] - edge[i - 2][1]);
      if (gap < 0.44 * 0.45) {
        edge[i] = [edge[i][0] + (mid[i][0] - edge[i][0]) * 0.45, edge[i][1] + (mid[i][1] - edge[i][1]) * 0.45];
      }
    }
  }

  const run: Pt[] = [];
  // Underlay: centre-line running stitch out and (for open paths) back.
  const step = Math.max(1, Math.round(2 / 0.22));
  const under: Pt[] = [];
  for (let i = 0; i < mid.length; i += step) under.push(mid[i]);
  if (closed) under.push(mid[0]);
  else {
    under.push(mid[mid.length - 1]);
    for (let i = under.length - 2; i >= 0; i--) under.push(under[i]);
  }
  if (underlay) run.push(...under);
  const n = pts.length;
  const total = closed ? n + 1 : n;
  for (let k = 0; k < total; k++) {
    const i = k % n;
    run.push(k % 2 === 0 ? edgeA[i] : edgeB[i]);
  }
  return [run];
}

/**
 * Satin column between two rails. Matching rail points are joined; between
 * them the needle swings across every `density` mm of the longer rail.
 * Underlay runs first: a centre line for narrow columns, or up one edge and
 * down the other for wide ones (it holds the edges crisp). Pull
 * compensation widens the satin so it does not shrink when sewn.
 */
export function columnRuns(rails: [Pt[], Pt[]], density: number, underlay: boolean, pullComp = 0): Pt[][] {
  const [L, R] = rails;
  const n = Math.min(L.length, R.length);
  if (n < 2) return [];
  const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

  // Cross-stitch positions along the whole column, start to end.
  const left: Pt[] = [];
  const right: Pt[] = [];
  for (let k = 0; k + 1 < n; k++) {
    const ll = Math.hypot(L[k + 1][0] - L[k][0], L[k + 1][1] - L[k][1]);
    const rl = Math.hypot(R[k + 1][0] - R[k][0], R[k + 1][1] - R[k][1]);
    const steps = Math.max(1, Math.ceil(Math.max(ll, rl) / Math.max(0.2, density)));
    for (let j = k === 0 ? 0 : 1; j <= steps; j++) {
      left.push(lerp(L[k], L[k + 1], j / steps));
      right.push(lerp(R[k], R[k + 1], j / steps));
    }
  }
  let width = 0;
  left.forEach((p, i) => (width += Math.hypot(p[0] - right[i][0], p[1] - right[i][1])));
  width /= Math.max(1, left.length);

  const run: Pt[] = [];
  let reverse = false;
  if (underlay && width > 2.5) {
    // Edge walk, 0.4 mm inside each rail: up the left, back down the right,
    // then satin from the start.
    const inset = (a: Pt, b: Pt) => {
      const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return lerp(a, b, len > 0 ? Math.min(0.4 / len, 0.3) : 0);
    };
    const edgeL = left.map((p, i) => inset(p, right[i]));
    const edgeR = right.map((p, i) => inset(p, left[i]));
    run.push(...resample(edgeL, false, 2), ...resample(edgeR, false, 2).reverse());
  } else if (underlay) {
    const mid = left.map((p, i) => lerp(p, right[i], 0.5));
    run.push(...resample(mid, false, 2));
    // Satin back from the end, so the needle does not travel back.
    reverse = true;
  }
  const [sl, sr] = widen(left, right, pullComp);
  // Near a point the stitches crowd into one spot: keep only those whose
  // ends move at least a stitch spacing from the last kept stitch.
  const keep: number[] = [];
  for (let i = 0; i < sl.length; i++) {
    const last = keep[keep.length - 1];
    const w = Math.hypot(sl[i][0] - sr[i][0], sl[i][1] - sr[i][1]);
    if (last !== undefined && i < sl.length - 1 && w < 1.2) {
      const moved = Math.min(Math.hypot(sl[i][0] - sl[last][0], sl[i][1] - sl[last][1]), Math.hypot(sr[i][0] - sr[last][0], sr[i][1] - sr[last][1]));
      if (moved < Math.max(0.2, density) * 1.5) continue;
    }
    keep.push(i);
  }
  const order = reverse ? keep.slice().reverse() : keep;
  order.forEach((i, k) => run.push(k % 2 === 0 ? sl[i] : sr[i]));
  return [run];
}

/**
 * Zigzag: open swings between both edges every `spacing` mm.
 * E-stitch (blanket): a run along the base line with a prong out to the
 * other edge and back every `spacing` mm, for appliqué and edges.
 */
function swingRuns(path: Pt[], closed: boolean, o: OutlineSettings): Pt[][] {
  const spacing = Math.max(0.5, o.spacing ?? 1.5);
  const base = closed && path.length > 12 ? smoothRing(path, 1, 1) : path;
  const w = o.width;
  const [a, b] = o.side === 0 ? [w / 2, -w / 2] : o.side === 1 ? [0, w] : [0, -w];

  if (o.style === "zigzag") {
    const pts = resample(base, closed, spacing / 2);
    if (pts.length < 2) return [];
    const nr = normals(pts, closed);
    const run = pts.map(([x, y], i) => {
      const off = i % 2 === 0 ? a : b;
      return [x + nr[i][0] * off, y + nr[i][1] * off] as Pt;
    });
    if (closed) run.push(run[0]);
    return [run];
  }

  // E-stitch: base edge is `b` for side 0 (prongs go left), else the path.
  const pts = resample(base, closed, spacing);
  if (pts.length < 2) return [];
  const nr = normals(pts, closed);
  const [from, to] = o.side === 0 ? [b, a] : [a, b];
  const run: Pt[] = [];
  pts.forEach(([x, y], i) => {
    const p0: Pt = [x + nr[i][0] * from, y + nr[i][1] * from];
    run.push(p0, [x + nr[i][0] * to, y + nr[i][1] * to], p0);
  });
  if (closed) run.push(run[0]);
  return [run];
}
