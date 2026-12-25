// Turns runs of points into a machine stitch list: tie-ins, tie-offs,
// trims, jumps, colour changes, no micro-stitches, no over-long stitches.

import type { Pt } from "./geometry";
import type { Stitch } from "./types";

/** Shortest stitch worth sewing, mm: anything shorter piles thread and breaks needles. */
const MIN_STITCH = 0.4;
/** Running-stitch length used when travelling inside a shape, mm. */
const TRAVEL_STITCH = 2.5;
/** Grid used to find a hidden travel route around corners, mm. */
const GRID = 0.5;
const NB8: [number, number][] = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];

export class StitchBuilder {
  stitches: Stitch[] = [];
  private x = NaN;
  private y = NaN;
  private sewing = false;
  private lastSewn: Pt | null = null;

  /**
   * Area the needle may travel through with running stitches instead of
   * jumping (the current shape, and areas sewn over later). Saves a jump
   * and a trim each time.
   */
  get travelArea(): ((x: number, y: number) => boolean) | null {
    return this.area;
  }
  set travelArea(f: ((x: number, y: number) => boolean) | null) {
    this.area = f;
    this.cells.clear();
  }
  private area: ((x: number, y: number) => boolean) | null = null;
  /** Grid cells already tested against `area` (key -> inside). */
  private cells = new Map<number, boolean>();

  /**
   * @param trimDistance cut the thread before travels longer than this (mm)
   * @param travelMax longest gap bridged with a visible stitch; longer gaps jump (mm)
   * @param splitMax longest single stitch; longer stitches are split (mm)
   */
  constructor(private trimDistance: number, private travelMax: number, private splitMax: number) {}

  get position(): Pt | null {
    return Number.isNaN(this.x) ? null : [this.x, this.y];
  }

  private push(x: number, y: number, cmd: Stitch["cmd"]) {
    this.stitches.push({ x: Math.round(x * 10), y: Math.round(y * 10), cmd });
    this.x = x;
    this.y = y;
  }

  private tie(towardX: number, towardY: number) {
    const dx = towardX - this.x;
    const dy = towardY - this.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.01) return;
    const ux = (dx / len) * 0.6;
    const uy = (dy / len) * 0.6;
    const ox = this.x;
    const oy = this.y;
    this.push(ox + ux, oy + uy, "stitch");
    this.push(ox, oy, "stitch");
    this.push(ox + ux, oy + uy, "stitch");
    this.push(ox, oy, "stitch");
  }

  private straight(ax: number, ay: number, bx: number, by: number) {
    const inside = this.area!;
    const n = Math.ceil(Math.hypot(bx - ax, by - ay) / 0.3);
    for (let i = 1; i < n; i++) if (!inside(ax + ((bx - ax) * i) / n, ay + ((by - ay) * i) / n)) return false;
    return true;
  }

  /**
   * A hidden way from the needle to (x, y) through the travel area: straight
   * if it can, else around corners on a 0.5 mm grid. Null when there is
   * none, or it is much longer than a jump.
   */
  private walkPath(x: number, y: number): Pt[] | null {
    if (!this.area) return null;
    const d = Math.hypot(x - this.x, y - this.y);
    if (d > 40) return null;
    if (this.straight(this.x, this.y, x, y)) return [[x, y]];
    const C = GRID;
    const pad = Math.min(10, 3 + d / 2);
    const ox = Math.min(this.x, x) - pad, oy = Math.min(this.y, y) - pad;
    const W = Math.ceil((Math.abs(x - this.x) + 2 * pad) / C) + 1, H = Math.ceil((Math.abs(y - this.y) + 2 * pad) / C) + 1;
    const cell = (cx: number, cy: number) => {
      if (cx < 0 || cy < 0 || cx >= W || cy >= H) return false;
      const px = ox + cx * C, py = oy + cy * C;
      const key = Math.round(px / C) * 100003 + Math.round(py / C);
      let v = this.cells.get(key);
      if (v === undefined) {
        const f = this.area!;
        const m = 0.3;
        v = f(px, py) && f(px + m, py) && f(px - m, py) && f(px, py + m) && f(px, py - m);
        this.cells.set(key, v);
      }
      return v;
    };
    const sx = Math.round((this.x - ox) / C), sy = Math.round((this.y - oy) / C);
    const tx = Math.round((x - ox) / C), ty = Math.round((y - oy) / C);
    // The ends sit on stitches at the shape's edge: let them be outside.
    const free = (cx: number, cy: number) => (Math.abs(cx - sx) <= 2 && Math.abs(cy - sy) <= 2) || (Math.abs(cx - tx) <= 2 && Math.abs(cy - ty) <= 2) || cell(cx, cy);
    // A* with 8 neighbours.
    const g = new Float64Array(W * H).fill(Infinity);
    const from = new Int32Array(W * H).fill(-1);
    const open = new Heap();
    const h = (i: number) => Math.hypot((i % W) - tx, Math.floor(i / W) - ty);
    const start = sy * W + sx, goal = ty * W + tx;
    g[start] = 0;
    open.push(h(start), start);
    let budget = 6000;
    let found = false;
    while (open.size && budget-- > 0) {
      const [f, i] = open.pop();
      if (i === goal) { found = true; break; }
      if (f - h(i) > g[i] + 1e-9) continue;
      const cx = i % W, cy = (i - cx) / W;
      for (const [dx, dy] of NB8) {
        const nx = cx + dx, ny = cy + dy;
        if (!free(nx, ny)) continue;
        const j = ny * W + nx;
        const ng = g[i] + (dx && dy ? Math.SQRT2 : 1);
        if (ng < g[j]) {
          g[j] = ng;
          from[j] = i;
          open.push(ng + h(j), j);
        }
      }
    }
    if (!found || g[goal] * C > Math.max(d * 2.5, d + 10)) return null;
    const cellsPath: Pt[] = [];
    for (let i = goal; i !== -1; i = from[i]) cellsPath.push([ox + (i % W) * C, oy + Math.floor(i / W) * C]);
    cellsPath.reverse();
    cellsPath[0] = [this.x, this.y];
    cellsPath[cellsPath.length - 1] = [x, y];
    // Pull the path straight where the area allows.
    const out: Pt[] = [];
    let k = 0;
    while (k < cellsPath.length - 1) {
      let j = cellsPath.length - 1;
      while (j > k + 1 && !this.straight(cellsPath[k][0], cellsPath[k][1], cellsPath[j][0], cellsPath[j][1])) j--;
      out.push(cellsPath[j]);
      k = j;
    }
    return out;
  }

  /** Sew a run of points; travels to its start first. */
  run(points: Pt[], maxStitch = this.splitMax) {
    if (!points.length) return;
    const [sx, sy] = points[0];
    if (!this.sewing) {
      this.push(sx, sy, "jump");
    } else {
      const d = Math.hypot(sx - this.x, sy - this.y);
      const walk = d > this.travelMax ? this.walkPath(sx, sy) : null;
      if (walk) {
        for (const [wx, wy] of walk) this.stitchTo(wx, wy, TRAVEL_STITCH);
      } else if (d > this.travelMax) {
        this.endThread(d > this.trimDistance);
        this.push(sx, sy, "jump");
      } else {
        this.stitchTo(sx, sy, this.splitMax);
      }
    }
    if (!this.sewing) {
      const nxt = points.find(([px, py]) => Math.hypot(px - sx, py - sy) > 0.3) ?? points[0];
      this.tie(nxt[0], nxt[1]);
      this.sewing = true;
    }
    for (let i = 1; i < points.length; i++) this.stitchTo(points[i][0], points[i][1], maxStitch);
  }

  /** Stitch to a point: skip micro-stitches, split long ones. */
  private stitchTo(x: number, y: number, maxLen: number) {
    const d = Math.hypot(x - this.x, y - this.y);
    if (d < MIN_STITCH) return;
    const n = Math.ceil(d / maxLen);
    const fx = this.x;
    const fy = this.y;
    for (let i = 1; i <= n; i++) this.push(fx + ((x - fx) * i) / n, fy + ((y - fy) * i) / n, "stitch");
    this.lastSewn = [fx, fy];
  }

  /** Lock the thread; optionally cut it. */
  endThread(trim: boolean) {
    if (!this.sewing) return;
    if (this.lastSewn) this.tie(this.lastSewn[0], this.lastSewn[1]);
    if (trim) this.push(this.x, this.y, "trim");
    this.sewing = false;
  }

  colorChange() {
    this.endThread(true);
    if (this.position) this.push(this.x, this.y, "color");
  }

  end() {
    this.endThread(true);
    if (this.position) this.push(this.x, this.y, "end");
  }
}

/** Min-heap of (priority, value) pairs. */
class Heap {
  private k: number[] = [];
  private v: number[] = [];
  get size() {
    return this.k.length;
  }
  push(key: number, val: number) {
    const k = this.k, v = this.v;
    let i = k.length;
    k.push(key);
    v.push(val);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (k[p] <= key) break;
      k[i] = k[p];
      v[i] = v[p];
      i = p;
    }
    k[i] = key;
    v[i] = val;
  }
  pop(): [number, number] {
    const k = this.k, v = this.v;
    const top: [number, number] = [k[0], v[0]];
    const lk = k.pop()!, lv = v.pop()!;
    const n = k.length;
    if (n) {
      let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1;
        let m = i, mk = lk;
        if (l < n && k[l] < mk) { m = l; mk = k[l]; }
        if (r < n && k[r] < mk) m = r;
        if (m === i) break;
        k[i] = k[m];
        v[i] = v[m];
        i = m;
      }
      k[i] = lk;
      v[i] = lv;
    }
    return top;
  }
}

/** Order runs so the next one starts near where the last ended. */
export function orderRuns(runs: Pt[][], from: Pt | null): Pt[][] {
  const left = runs.slice();
  const out: Pt[][] = [];
  let at = from;
  while (left.length) {
    let bi = 0;
    if (at) {
      let bd = Infinity;
      for (let i = 0; i < left.length; i++) {
        const [x, y] = left[i][0];
        const d = (x - at[0]) ** 2 + (y - at[1]) ** 2;
        if (d < bd) {
          bd = d;
          bi = i;
        }
      }
    }
    const r = left.splice(bi, 1)[0];
    out.push(r);
    at = r[r.length - 1];
  }
  return out;
}
