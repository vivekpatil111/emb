// A line network (branching line art) sewn as one continuous line: every
// line is sewn once; to reach the next unsewn line the needle travels with
// a running stitch along lines already sewn, where the top stitching hides
// it, instead of trimming and jumping.

import type { OutlineSettings } from "./design";
import { pathLength, resample, type Pt } from "./geometry";
import { outlineRuns } from "./outline";

interface Edge {
  a: number;
  b: number;
  pts: Pt[];
  len: number;
  done: boolean;
}

/** Ends closer than this (mm) are one junction. */
const JOIN = 0.8;
/** Travel stitch length along sewn lines, mm. */
const TRAVEL = 2;

export function networkRuns(paths: Pt[][], o: OutlineSettings): Pt[][] {
  const lines = paths.filter((p) => p.length >= 2 && pathLength(p, false) > 0.05);
  if (lines.length <= 1) return lines.length ? outlineRuns(lines[0], false, o) : [];

  // 1. Graph: junctions are clusters of line ends.
  const nodes: Pt[] = [];
  const nodeAt = (p: Pt) => {
    for (let i = 0; i < nodes.length; i++) if (Math.hypot(nodes[i][0] - p[0], nodes[i][1] - p[1]) <= JOIN) return i;
    nodes.push(p);
    return nodes.length - 1;
  };
  const edges: Edge[] = lines.map((pts) => ({ a: nodeAt(pts[0]), b: nodeAt(pts[pts.length - 1]), pts, len: pathLength(pts, false), done: false }));
  // Pieces of one stroke can fail to meet exactly at a junction. Bridge the
  // closest ends of separate pieces (walk only, never sewn) so the whole
  // stroke is reachable without a trim. Kruskal on short end-to-end gaps.
  const bridgeMax = o.style === "satin" ? Math.max(2.5, o.width * 2) : 2.5;
  const root = nodes.map((_, i) => i);
  const find = (i: number): number => (root[i] === i ? i : (root[i] = find(root[i])));
  for (const e of edges) root[find(e.a)] = find(e.b);
  const gaps: [number, number, number][] = [];
  for (let i = 0; i < nodes.length; i++)
    for (let j = i + 1; j < nodes.length; j++) {
      const d = Math.hypot(nodes[i][0] - nodes[j][0], nodes[i][1] - nodes[j][1]);
      if (d <= bridgeMax) gaps.push([d, i, j]);
    }
  gaps.sort((x, y) => x[0] - y[0]);
  for (const [d, i, j] of gaps) {
    if (find(i) === find(j)) continue;
    root[find(i)] = find(j);
    edges.push({ a: i, b: j, pts: [nodes[i], nodes[j]], len: d, done: true });
  }

  const incident: number[][] = nodes.map(() => []);
  edges.forEach((e, i) => {
    incident[e.a].push(i);
    if (e.b !== e.a) incident[e.b].push(i);
  });
  const other = (e: Edge, n: number) => (e.a === n ? e.b : e.a);
  const oriented = (e: Edge, from: number) => (e.a === from ? e.pts : e.pts.slice().reverse());

  /** Shortest walk over the network from `from` to a node with unsewn lines. */
  const pathToWork = (from: number): { node: number; pts: Pt[] } | null => {
    const dist = new Array<number>(nodes.length).fill(Infinity);
    const via = new Array<number>(nodes.length).fill(-1);
    dist[from] = 0;
    const open = new Set([from]);
    while (open.size) {
      let n = -1;
      for (const m of open) if (n < 0 || dist[m] < dist[n]) n = m;
      open.delete(n);
      if (n !== from && incident[n].some((i) => !edges[i].done)) {
        // Rebuild the walk.
        const steps: Pt[][] = [];
        for (let cur = n; cur !== from; ) {
          const e = edges[via[cur]];
          const prev = other(e, cur);
          steps.unshift(oriented(e, prev));
          cur = prev;
        }
        return { node: n, pts: steps.flat() };
      }
      for (const i of incident[n]) {
        const m = other(edges[i], n);
        const d = dist[n] + edges[i].len;
        if (d < dist[m]) {
          dist[m] = d;
          via[m] = i;
          open.add(m);
        }
      }
    }
    return null;
  };

  // 2a. Satin: depth-first. Going out along a line lays a running stitch
  // (it is the satin's underlay); coming back sews the satin over it. Every
  // travel is then under satin, and each line gets one underlay + one satin.
  if (o.style === "satin") return satinTour(nodes, edges, incident, other, oriented, o);

  // 2. Start at a free end (a node with one line), so no line is sewn twice.
  let cur = incident.findIndex((l) => l.length === 1);
  if (cur < 0) cur = 0;
  const runs: Pt[][] = [];
  let run: Pt[] = [];
  let left = edges.filter((e) => !e.done).length;
  while (left > 0) {
    // Prefer a line ending in a free end: sewing spurs first keeps travel short.
    const todo = incident[cur].filter((i) => !edges[i].done);
    if (todo.length) {
      todo.sort((i, j) => {
        const di = incident[other(edges[i], cur)].length === 1 ? 0 : 1;
        const dj = incident[other(edges[j], cur)].length === 1 ? 0 : 1;
        return di - dj || edges[i].len - edges[j].len;
      });
      const e = edges[todo[0]];
      e.done = true;
      left--;
      for (const r of outlineRuns(oriented(e, cur), false, o)) run.push(...r);
      cur = other(e, cur);
      continue;
    }
    const walk = pathToWork(cur);
    if (walk) {
      // Hidden travel: a running stitch along lines already sewn.
      run.push(...resample(walk.pts, false, TRAVEL));
      cur = walk.node;
      continue;
    }
    // A separate piece of the network: jump to its nearest unsewn line.
    if (run.length) runs.push(run);
    run = [];
    const here = nodes[cur];
    let best = -1, bd = Infinity;
    edges.forEach((e) => {
      if (e.done) return;
      for (const n of [e.a, e.b]) {
        const d = Math.hypot(nodes[n][0] - here[0], nodes[n][1] - here[1]);
        if (d < bd) { bd = d; best = n; }
      }
    });
    if (best < 0) break;
    cur = best;
  }
  if (run.length) runs.push(run);
  return runs;
}

function satinTour(
  nodes: Pt[],
  edges: Edge[],
  incident: number[][],
  other: (e: Edge, n: number) => number,
  oriented: (e: Edge, from: number) => Pt[],
  o: OutlineSettings,
): Pt[][] {
  const used = new Uint8Array(edges.length);
  const visited = new Uint8Array(nodes.length);
  const runs: Pt[][] = [];
  // Bridges (done from the start) are walked, never sewn.
  // At a junction the first satin covers the centre; later ones stop half
  // a width short so satin ends do not pile up on one spot.
  const covered = new Uint8Array(nodes.length);
  const junction = (n: number) => incident[n].filter((i) => !edges[i].done).length >= 3;
  const sewBack = (e: Edge, from: number, run: Pt[]) => {
    let pts = oriented(e, from);
    if (e.done) {
      run.push(...resample(pts, false, TRAVEL));
      return;
    }
    const to = other(e, from);
    const cut = Math.min(o.width * 0.5, e.len * 0.3);
    if (junction(from) && covered[from]) pts = trimStart(pts, cut);
    if (junction(to) && covered[to]) pts = trimStart(pts.slice().reverse(), cut).reverse();
    covered[from] = covered[to] = 1;
    // The needle is at `from`: walk (hidden under the satin) to the cut start.
    run.push(pts[0]);
    for (const r of outlineRuns(pts, false, o, false)) run.push(...r);
  };
  const order = nodes.map((_, i) => i).sort((a, b) => (incident[a].length === 1 ? 0 : 1) - (incident[b].length === 1 ? 0 : 1));
  for (const root of order) {
    if (visited[root] || !incident[root].length) continue;
    visited[root] = 1;
    const run: Pt[] = [nodes[root]];
    const stack: { n: number; i: number; back: number }[] = [{ n: root, i: 0, back: -1 }];
    while (stack.length) {
      const f = stack[stack.length - 1];
      if (f.i < incident[f.n].length) {
        const ei = incident[f.n][f.i++];
        if (used[ei]) continue;
        used[ei] = 1;
        const e = edges[ei];
        const m = other(e, f.n);
        run.push(...resample(oriented(e, f.n), false, TRAVEL));
        if (!visited[m]) {
          visited[m] = 1;
          stack.push({ n: m, i: 0, back: ei });
        } else sewBack(e, m, run); // a loop closes here: satin straight back
      } else {
        stack.pop();
        if (f.back >= 0) sewBack(edges[f.back], f.n, run);
      }
    }
    if (run.length > 1) runs.push(run);
  }
  return runs;
}

/** The path without its first `d` mm. */
function trimStart(p: Pt[], d: number): Pt[] {
  let left = d;
  for (let i = 1; i < p.length; i++) {
    const seg = Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]);
    if (seg >= left) {
      const t = seg > 0 ? left / seg : 0;
      return [[p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t], ...p.slice(i)];
    }
    left -= seg;
  }
  return p.slice(-2);
}
