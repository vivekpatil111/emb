// Small geometry toolkit. All design geometry is in millimetres, y down,
// with the hoop centre at (0, 0).

export type Pt = [number, number];
export type Ring = Pt[];

export interface Box {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function bboxOf(rings: Ring[]): Box {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const r of rings)
    for (const [x, y] of r) {
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
    }
  return { minX, minY, maxX, maxY };
}

export function unionBox(a: Box | null, b: Box): Box {
  if (!a) return { ...b };
  return {
    minX: Math.min(a.minX, b.minX),
    minY: Math.min(a.minY, b.minY),
    maxX: Math.max(a.maxX, b.maxX),
    maxY: Math.max(a.maxY, b.maxY),
  };
}

/** Signed area (shoelace). */
export function ringArea(r: Ring): number {
  let s = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j][0] * r[i][1] - r[i][0] * r[j][1];
  return s / 2;
}

export function pathLength(p: Pt[], closed: boolean): number {
  let s = 0;
  const n = closed ? p.length : p.length - 1;
  for (let i = 0; i < n; i++) {
    const a = p[i];
    const b = p[(i + 1) % p.length];
    s += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return s;
}

/** Even-odd point-in-polygon over all rings (outer + holes). */
export function insideRings(rings: Ring[], x: number, y: number): boolean {
  let inside = false;
  for (const r of rings) {
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [xi, yi] = r[i];
      const [xj, yj] = r[j];
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
    }
  }
  return inside;
}

function segDist2(px: number, py: number, a: Pt, b: Pt) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const l2 = dx * dx + dy * dy;
  let t = l2 ? ((px - a[0]) * dx + (py - a[1]) * dy) / l2 : 0;
  t = Math.max(0, Math.min(1, t));
  const qx = a[0] + t * dx - px;
  const qy = a[1] + t * dy - py;
  return qx * qx + qy * qy;
}

export function distToPath(p: Pt[], closed: boolean, x: number, y: number): number {
  let best = Infinity;
  const n = closed ? p.length : p.length - 1;
  for (let i = 0; i < n; i++) best = Math.min(best, segDist2(x, y, p[i], p[(i + 1) % p.length]));
  return Math.sqrt(best);
}

/** Douglas–Peucker simplification of a closed ring. */
export function simplifyRing(r: Ring, tol: number): Ring {
  if (r.length < 8) return r;
  // Split at the two farthest-apart points so the closed ring simplifies well.
  let far = 0;
  let farD = -1;
  for (let i = 1; i < r.length; i++) {
    const d = (r[i][0] - r[0][0]) ** 2 + (r[i][1] - r[0][1]) ** 2;
    if (d > farD) {
      farD = d;
      far = i;
    }
  }
  const a = simplifyOpen(r.slice(0, far + 1), tol);
  const b = simplifyOpen([...r.slice(far), r[0]], tol);
  return [...a.slice(0, -1), ...b.slice(0, -1)];
}

export function simplifyOpen(p: Pt[], tol: number): Pt[] {
  if (p.length < 3) return p;
  const keep = new Uint8Array(p.length);
  keep[0] = keep[p.length - 1] = 1;
  const stack: [number, number][] = [[0, p.length - 1]];
  const t2 = tol * tol;
  while (stack.length) {
    const [s, e] = stack.pop()!;
    let idx = -1;
    let maxD = t2;
    for (let i = s + 1; i < e; i++) {
      const d = segDist2(p[i][0], p[i][1], p[s], p[e]);
      if (d > maxD) {
        maxD = d;
        idx = i;
      }
    }
    if (idx >= 0) {
      keep[idx] = 1;
      stack.push([s, idx], [idx, e]);
    }
  }
  return p.filter((_, i) => keep[i]);
}

/** Circular moving average; removes pixel staircases from traced outlines. */
export function smoothRing(p: Ring, radius: number, passes: number): Ring {
  let cur = p;
  const n = p.length;
  if (n < 2 * radius + 3) return p;
  for (let k = 0; k < passes; k++) {
    const out: Ring = new Array(n);
    for (let i = 0; i < n; i++) {
      let sx = 0, sy = 0;
      for (let j = -radius; j <= radius; j++) {
        const q = cur[(i + j + n) % n];
        sx += q[0];
        sy += q[1];
      }
      out[i] = [sx / (2 * radius + 1), sy / (2 * radius + 1)];
    }
    cur = out;
  }
  return cur;
}

/** Points every `spacing` mm along a path. */
export function resample(p: Pt[], closed: boolean, spacing: number): Pt[] {
  if (p.length < 2) return p.slice();
  const out: Pt[] = [p[0]];
  let carry = 0;
  const n = closed ? p.length : p.length - 1;
  for (let i = 0; i < n; i++) {
    const a = p[i];
    const b = p[(i + 1) % p.length];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len === 0) continue;
    let t = spacing - carry;
    while (t <= len) {
      out.push([a[0] + ((b[0] - a[0]) * t) / len, a[1] + ((b[1] - a[1]) * t) / len]);
      t += spacing;
    }
    carry = len - (t - spacing);
  }
  if (closed) {
    const f = out[0];
    const l = out[out.length - 1];
    if (out.length > 1 && Math.hypot(f[0] - l[0], f[1] - l[1]) < spacing * 0.5) out.pop();
  } else {
    const last = p[p.length - 1];
    const l = out[out.length - 1];
    if (Math.hypot(last[0] - l[0], last[1] - l[1]) > spacing * 0.2) out.push(last);
  }
  return out;
}

/** 2D affine matrix [a, b, c, d, e, f]: x' = a x + c y + e, y' = b x + d y + f. */
export type Mat = [number, number, number, number, number, number];

export const IDENTITY: Mat = [1, 0, 0, 1, 0, 0];

export function applyMat(m: Mat, [x, y]: Pt): Pt {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

/** Matrix product: apply `b` first, then `a`. */
export function mulMat(a: Mat, b: Mat): Mat {
  return [
    a[0] * b[0] + a[2] * b[1],
    a[1] * b[0] + a[3] * b[1],
    a[0] * b[2] + a[2] * b[3],
    a[1] * b[2] + a[3] * b[3],
    a[0] * b[4] + a[2] * b[5] + a[4],
    a[1] * b[4] + a[3] * b[5] + a[5],
  ];
}

export function translate(dx: number, dy: number): Mat {
  return [1, 0, 0, 1, dx, dy];
}

/** Scale about a fixed point. */
export function scaleAbout(sx: number, sy: number, cx: number, cy: number): Mat {
  return [sx, 0, 0, sy, cx - sx * cx, cy - sy * cy];
}

/** Rotate (radians) about a point. */
export function rotateAbout(theta: number, cx: number, cy: number): Mat {
  const c = Math.cos(theta);
  const s = Math.sin(theta);
  return [c, s, -s, c, cx - c * cx + s * cy, cy - s * cx - c * cy];
}
