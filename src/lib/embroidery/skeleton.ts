// Centre lines of thin shapes (stems, lines, lettering strokes) so they can
// be sewn as satin or running stitch instead of a fill that cannot fit.

import type { Pt } from "./geometry";

/** Zhang–Suen thinning; mask is modified in place (1 = ink). */
export function thin(mask: Uint8Array, w: number, h: number) {
  const del: number[] = [];
  const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < w && y < h ? mask[y * w + x] : 0);
  for (let changed = true; changed; ) {
    changed = false;
    for (let pass = 0; pass < 2; pass++) {
      del.length = 0;
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          if (!mask[y * w + x]) continue;
          const p2 = at(x, y - 1), p3 = at(x + 1, y - 1), p4 = at(x + 1, y), p5 = at(x + 1, y + 1);
          const p6 = at(x, y + 1), p7 = at(x - 1, y + 1), p8 = at(x - 1, y), p9 = at(x - 1, y - 1);
          const B = p2 + p3 + p4 + p5 + p6 + p7 + p8 + p9;
          if (B < 2 || B > 6) continue;
          const seq = [p2, p3, p4, p5, p6, p7, p8, p9, p2];
          let A = 0;
          for (let i = 0; i < 8; i++) if (!seq[i] && seq[i + 1]) A++;
          if (A !== 1) continue;
          if (pass === 0 ? p2 * p4 * p6 || p4 * p6 * p8 : p2 * p4 * p8 || p2 * p6 * p8) continue;
          del.push(y * w + x);
        }
      for (const p of del) mask[p] = 0;
      if (del.length) changed = true;
    }
  }
}

const N8 = [
  [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1],
];

/**
 * Split a 1-px skeleton into polylines (pixel coordinates). Branches that
 * end in a short spur (< minSpur px) are dropped.
 */
export function skeletonPaths(mask: Uint8Array, w: number, h: number, minSpur: number): Pt[][] {
  const on = (x: number, y: number) => x >= 0 && y >= 0 && x < w && y < h && mask[y * w + x] === 1;
  const nbrs = (p: number) => {
    const x = p % w, y = (p - x) / w;
    const out: number[] = [];
    for (const [dx, dy] of N8) if (on(x + dx, y + dy)) out.push((y + dy) * w + x + dx);
    return out;
  };
  // Branches leaving a pixel: separate groups of set neighbours around it
  // (crossing number). Counting neighbours instead would call every corner
  // of a diagonal staircase a junction and break diagonal lines into
  // two-pixel scraps.
  const RING: [number, number][] = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
  const deg = new Uint8Array(w * h);
  const pts: number[] = [];
  for (let p = 0; p < w * h; p++) {
    if (!mask[p]) continue;
    const x = p % w, y = (p - x) / w;
    let groups = 0;
    for (let i = 0; i < 8; i++) {
      const [ax, ay] = RING[i];
      const [bx, by] = RING[(i + 1) % 8];
      if (!on(x + ax, y + ay) && on(x + bx, y + by)) groups++;
    }
    deg[p] = groups;
    pts.push(p);
  }

  const usedEdge = new Set<string>();
  const ek = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`);
  const isNode = (p: number) => deg[p] !== 2;
  const paths: { pts: number[]; endA: number; endB: number }[] = [];

  const seen = new Uint8Array(w * h);
  const is4 = (a: number, b: number) => Math.abs(a - b) === 1 || Math.abs(a - b) === w;
  /** Next pixels from `cur`: unvisited ones (or junctions), straight steps first. */
  const nextFrom = (cur: number, prev: number) =>
    nbrs(cur)
      .filter((q) => q !== prev && !usedEdge.has(ek(cur, q)) && (!seen[q] || isNode(q)))
      .sort((a, b) => (is4(a, cur) ? 0 : 1) - (is4(b, cur) ? 0 : 1));

  const walk = (start: number, next: number) => {
    const line = [start];
    seen[start] = 1;
    let prev = start, cur = next;
    usedEdge.add(ek(prev, cur));
    for (;;) {
      line.push(cur);
      const stop = (isNode(cur) && cur !== start) || cur === start;
      seen[cur] = 1;
      if (stop) break;
      const cand = nextFrom(cur, prev);
      if (!cand.length) break;
      prev = cur;
      cur = cand[0];
      usedEdge.add(ek(prev, cur));
    }
    paths.push({ pts: line, endA: line[0], endB: line[line.length - 1] });
  };

  for (const p of pts) {
    if (!isNode(p)) continue;
    seen[p] = 1;
    for (let c = nextFrom(p, -1); c.length; c = nextFrom(p, -1)) walk(p, c[0]);
  }
  // Pure loops (no junctions or ends): start anywhere not yet traced.
  for (const p of pts) {
    if (seen[p]) continue;
    const c = nextFrom(p, -1);
    if (c.length) walk(p, c[0]);
    seen[p] = 1;
  }

  // Drop short spurs: a branch with one free end (degree 1) when the shape has other branches.
  const result = paths.filter((pa) => {
    if (paths.length === 1) return true;
    const spur = deg[pa.endA] === 1 || deg[pa.endB] === 1;
    return !(spur && pa.pts.length < minSpur);
  });
  // Many tiny pieces between neighbouring junction pixels carry no shape.
  return result.filter((pa) => pa.pts.length >= 3).map((pa) => pa.pts.map((p) => [p % w, Math.floor(p / w)] as Pt));
}
