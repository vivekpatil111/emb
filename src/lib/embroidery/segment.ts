// Colour segmentation for auto-digitizing, built for real artwork:
// watercolour and anti-aliased images have soft edges, so a plain k-means
// spends colours on "halo" shades and loses small but distinct colours.
//
// 1. Background: the border colour; only pixels close to it are removed.
// 2. Over-segment the remaining pixels in Lab space (perceptual distance).
// 3. Halo cleanup: thin regions whose colour lies between the background
//    and a neighbouring colour are soft edges, not objects: give each of
//    their pixels to whichever side it is closer to.
// 4. Merge the most similar colours until the requested count remains, so
//    a small but distinct colour (a thin green stem) keeps its own thread.



export type Lab = [number, number, number];

const srgb = (v: number) => {
  v /= 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const fLab = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);

export function rgbToLab(r: number, g: number, b: number): Lab {
  const R = srgb(r), G = srgb(g), B = srgb(b);
  const x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  const y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  const z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const fx = fLab(x), fy = fLab(y), fz = fLab(z);
  return [116 * fy - 16, 500 * (fx - fy), 200 * (fy - fz)];
}

const d2 = (a: ArrayLike<number>, i: number, b: ArrayLike<number>, j: number) => {
  const x = a[i] - b[j], y = a[i + 1] - b[j + 1], z = a[i + 2] - b[j + 2];
  return x * x + y * y + z * z;
};

function rand32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** k-means++ in Lab on a sample of the given pixel indices. */
function kmeansLab(lab: Float32Array, pixels: Int32Array, k: number): Float64Array {
  const rand = rand32(99);
  const m = Math.min(pixels.length, 24000);
  const S = new Float64Array(m * 3);
  for (let s = 0; s < m; s++) {
    const p = pixels[Math.floor(rand() * pixels.length)] * 3;
    S[s * 3] = lab[p];
    S[s * 3 + 1] = lab[p + 1];
    S[s * 3 + 2] = lab[p + 2];
  }
  k = Math.min(k, m);
  const C = new Float64Array(k * 3);
  const first = Math.floor(rand() * m) * 3;
  C.set(S.subarray(first, first + 3), 0);
  const best = new Float64Array(m).fill(Infinity);
  for (let c = 1; c < k; c++) {
    let sum = 0;
    for (let s = 0; s < m; s++) {
      const d = d2(S, s * 3, C, (c - 1) * 3);
      if (d < best[s]) best[s] = d;
      sum += best[s];
    }
    let t = rand() * sum;
    let pick = m - 1;
    for (let s = 0; s < m; s++) if ((t -= best[s]) <= 0) { pick = s; break; }
    C.set(S.subarray(pick * 3, pick * 3 + 3), c * 3);
  }
  const acc = new Float64Array(k * 4);
  for (let it = 0; it < 20; it++) {
    acc.fill(0);
    for (let s = 0; s < m; s++) {
      const c = nearestC(C, k, S, s * 3);
      acc[c * 4] += S[s * 3]; acc[c * 4 + 1] += S[s * 3 + 1]; acc[c * 4 + 2] += S[s * 3 + 2]; acc[c * 4 + 3]++;
    }
    let moved = 0;
    for (let c = 0; c < k; c++) {
      const n = acc[c * 4 + 3];
      if (!n) continue;
      for (let j = 0; j < 3; j++) {
        const v = acc[c * 4 + j] / n;
        moved += Math.abs(v - C[c * 3 + j]);
        C[c * 3 + j] = v;
      }
    }
    if (moved < 0.2) break;
  }
  return C;
}

function nearestC(C: ArrayLike<number>, k: number, P: ArrayLike<number>, i: number) {
  let best = 0, bd = Infinity;
  for (let c = 0; c < k; c++) {
    const d = d2(P, i, C, c * 3);
    if (d < bd) { bd = d; best = c; }
  }
  return best;
}

export interface Segmentation {
  /** Per pixel: palette index, or -1 for background/transparent. */
  labels: Int32Array;
  /** Mean RGB of each palette entry. */
  palette: [number, number, number][];
}

export interface SegmentOptions {
  /** Thread count, or 0 to pick automatically (every clearly different colour, up to 12). */
  colors: number;
  removeBackground: boolean;
  /** Regions smaller than this many pixels are merged into a neighbour. */
  minPixels: number;
  /** Test hook: sees the label map after each stage. */
  debug?: (stage: string, labels: Int32Array) => void;
}

/** Distance in Lab below which a pixel counts as background. */
const BG_TOL = 9;
/** Pixels at least this opaque are ink (low so faint anti-aliased lines stay whole). */
const MIN_ALPHA = 40;
/** Soft edges are at most this wide (average, in working pixels). */
const HALO_PX = 10;
/** Colours closer than this (Lab ΔE) would look the same in thread. */
const SAME_THREAD = 10;
/** Auto colour count: colours closer than this are one thread. */
const AUTO_DE = 20;
const AUTO_MAX = 12;

export function segment(data: Uint8ClampedArray, w: number, h: number, o: SegmentOptions): Segmentation {
  const n = w * h;
  const lab = new Float32Array(n * 3);
  const cache = new Map<number, Lab>();
  for (let p = 0; p < n; p++) {
    const i = p * 4;
    const key = (data[i] << 16) | (data[i + 1] << 8) | data[i + 2];
    let v = cache.get(key);
    if (!v) {
      v = rgbToLab(data[i], data[i + 1], data[i + 2]);
      if (cache.size < 300000) cache.set(key, v);
    }
    lab[p * 3] = v[0]; lab[p * 3 + 1] = v[1]; lab[p * 3 + 2] = v[2];
  }

  // ---- 1. Background ----
  let bg: Lab | null = null;
  if (o.removeBackground) {
    const border: number[] = [];
    for (let x = 0; x < w; x++) border.push(x, (h - 1) * w + x);
    for (let y = 1; y < h - 1; y++) border.push(y * w, y * w + w - 1);
    const opaque = border.filter((p) => data[p * 4 + 3] >= MIN_ALPHA);
    if (opaque.length > border.length * 0.3) {
      const med = [0, 1, 2].map((j) => {
        const v = opaque.map((p) => lab[p * 3 + j]).sort((a, b) => a - b);
        return v[v.length >> 1];
      }) as Lab;
      const close = opaque.filter((p) => d2(lab, p * 3, med, 0) < 15 * 15).length;
      if (close >= opaque.length * 0.5) bg = med;
    }
  }
  const labels = new Int32Array(n);
  const fg: number[] = [];
  for (let p = 0; p < n; p++) {
    if (data[p * 4 + 3] < MIN_ALPHA || (bg && d2(lab, p * 3, bg, 0) < BG_TOL * BG_TOL)) labels[p] = -1;
    else fg.push(p);
  }
  if (!fg.length) throw new Error("Nothing to stitch: the image looks empty. Try turning off background removal.");

  o.debug?.("background", labels);
  // ---- 2. Over-segment ----
  const k0 = o.colors > 0 ? Math.min(28, Math.max(o.colors * 2 + 4, 10)) : 28;
  const C = kmeansLab(lab, Int32Array.from(fg), k0);
  const k = C.length / 3;
  for (const p of fg) labels[p] = nearestC(C, k, lab, p * 3);
  let L = smoothLabels(labels, w, h, k);
  bridgeDiagonals(L, w, h);

  o.debug?.("smooth", L);
  // ---- 3. Halo cleanup ----
  // Soft edges are often several bands deep: peel them until nothing changes.
  for (let pass = 0; pass < 5; pass++) {
    const next = cleanHalos(L, lab, w, h, k, C, bg, HALO_PX);
    let changed = 0;
    for (let p = 0; p < n; p++) if (next[p] !== L[p]) changed++;
    L = next;
    if (!changed) break;
  }
  o.debug?.("halos", L);
  removeSpecks(L, w, h, k, o.minPixels);
  o.debug?.("specks", L);

  // ---- 4. Merge similar colours down to the requested count ----
  // If a final colour ends up as a scrap after cleanup, it wasted a thread:
  // mark its source colours as scrap and merge again so the slot goes to a
  // real colour.
  const base = L;
  const sum = new Float64Array(k * 4);
  for (let p = 0; p < n; p++) {
    const c = base[p];
    if (c < 0) continue;
    sum[c * 4] += lab[p * 3]; sum[c * 4 + 1] += lab[p * 3 + 1]; sum[c * 4 + 2] += lab[p * 3 + 2]; sum[c * 4 + 3]++;
  }
  type Cl = { lab: Lab; n: number; members: number[]; scrap: boolean };
  const auto = !(o.colors > 0);
  const target = auto ? AUTO_MAX : Math.max(1, Math.round(o.colors));
  // In auto mode, keep merging until every remaining pair is clearly different.
  const mergeBelow = auto ? AUTO_DE : SAME_THREAD;
  const scrap = new Set<number>();
  let clusters: Cl[] = [];
  const rgb = new Float64Array(k * 4);
  for (let attempt = 0; attempt < 6; attempt++) {
    clusters = [];
    for (let c = 0; c < k; c++) {
      const cnt = sum[c * 4 + 3];
      if (cnt) clusters.push({ lab: [sum[c * 4] / cnt, sum[c * 4 + 1] / cnt, sum[c * 4 + 2] / cnt], n: cnt, members: [c], scrap: scrap.has(c) });
    }
    const fgTotal = clusters.reduce((t, c) => t + c.n, 0);
    const cheap = (c: Cl) => c.scrap || c.n < fgTotal * 0.006;
    while (clusters.length > 1) {
      let bi = 0, bj = 1, bd = Infinity;
      for (let i = 0; i < clusters.length; i++)
        for (let j = i + 1; j < clusters.length; j++) {
          const A = clusters[i], B = clusters[j];
          const raw = d2(A.lab, 0, B.lab, 0);
          // Within the requested count, only scraps and shades too close to
          // tell apart as threads are still merged.
          if (clusters.length <= target && !A.scrap && !B.scrap && raw >= mergeBelow * mergeBelow) continue;
          let score = raw * (1 + 0.15 * Math.min(1, Math.min(A.n, B.n) / (Math.max(A.n, B.n) + 1)));
          // Leftover scraps should never cost a thread of their own.
          if (cheap(A) || cheap(B)) score *= 0.15;
          if (A.scrap !== B.scrap) score *= 0.01;
          if (score < bd) { bd = score; bi = i; bj = j; }
        }
      if (bd === Infinity) break;
      const a = clusters[bi], b = clusters[bj];
      // The merged colour is the real one's (a scrap must not tint it).
      const wa = a.scrap && !b.scrap ? 0 : a.n, wb = b.scrap && !a.scrap ? 0 : b.n;
      const tot = wa + wb || 1;
      const merged: Cl = {
        lab: [0, 1, 2].map((t) => (a.lab[t] * wa + b.lab[t] * wb) / tot) as Lab,
        n: a.n + b.n,
        members: [...a.members, ...b.members],
        scrap: a.scrap && b.scrap,
      };
      clusters = clusters.filter((_, i) => i !== bi && i !== bj);
      clusters.push(merged);
    }
    const map = new Int32Array(k).fill(-1);
    clusters.forEach((cl, i) => cl.members.forEach((m) => (map[m] = i)));
    L = base.slice();
    for (let p = 0; p < n; p++) if (L[p] >= 0) L[p] = map[L[p]];

    // Merging turns some blends into thin bands of a final colour: clean again.
    const finalLab = new Float64Array(clusters.length * 3);
    clusters.forEach((cl, i) => finalLab.set(cl.lab, i * 3));
    for (let pass = 0; pass < 5; pass++) {
      const nextL = cleanHalos(L, lab, w, h, clusters.length, finalLab, bg, HALO_PX, 0.45);
      let changed = 0;
      for (let p = 0; p < n; p++) if (nextL[p] !== L[p]) changed++;
      L = nextL;
      if (!changed) break;
    }
    o.debug?.(`merge${attempt}-halos`, L);
    removeSpecks(L, w, h, clusters.length, o.minPixels);
    o.debug?.(`merge${attempt}-specks`, L);

    rgb.fill(0);
    for (let p = 0; p < n; p++) {
      const c = L[p];
      if (c < 0) continue;
      rgb[c * 4] += data[p * 4]; rgb[c * 4 + 1] += data[p * 4 + 1]; rgb[c * 4 + 2] += data[p * 4 + 2]; rgb[c * 4 + 3]++;
    }
    const total = clusters.reduce((t, _, c) => t + rgb[c * 4 + 3], 0);
    const scraps = clusters.filter((_, c) => rgb[c * 4 + 3] < total * 0.006);
    // A colour that would sew the same as a bigger one also wastes a thread.
    const means = clusters.map((_, c) => {
      const cnt = rgb[c * 4 + 3] || 1;
      return rgbToLab(rgb[c * 4] / cnt, rgb[c * 4 + 1] / cnt, rgb[c * 4 + 2] / cnt);
    });
    clusters.forEach((cl, c) => {
      if (scraps.includes(cl)) return;
      const dup = clusters.some((_, o) => o !== c && rgb[o * 4 + 3] > rgb[c * 4 + 3] && Math.hypot(means[o][0] - means[c][0], means[o][1] - means[c][1], means[o][2] - means[c][2]) < SAME_THREAD);
      if (dup) scraps.push(cl);
    });
    if (!scraps.length || clusters.length < 2) break;
    for (const cl of scraps) for (const m of cl.members) scrap.add(m);
  }

  // Drop any colour that ended up with no pixels.
  const keep = clusters.map((_, c) => rgb[c * 4 + 3] > 0);
  const idx = new Int32Array(clusters.length).fill(-1);
  let next = 0;
  keep.forEach((kp, c) => kp && (idx[c] = next++));
  for (let p = 0; p < n; p++) if (L[p] >= 0) L[p] = idx[L[p]];
  clusters = clusters.filter((_, c) => keep[c]);
  const counts = rgb;
  const kept = [...keep.keys()].filter((c) => keep[c]);
  // Thread colour: averaging very different shades (blue + pink) gives a
  // muddy colour that is in the artwork nowhere. Use the biggest source
  // colour of each group plus only the shades close to it.
  const near = new Uint8Array(k);
  for (const cl of clusters) {
    let dom = cl.members[0];
    for (const m of cl.members) if (sum[m * 4 + 3] > sum[dom * 4 + 3]) dom = m;
    const dl = [sum[dom * 4], sum[dom * 4 + 1], sum[dom * 4 + 2]].map((v) => v / sum[dom * 4 + 3]);
    for (const m of cl.members) {
      const ml = [sum[m * 4], sum[m * 4 + 1], sum[m * 4 + 2]].map((v) => v / (sum[m * 4 + 3] || 1));
      near[m] = Math.hypot(ml[0] - dl[0], ml[1] - dl[1], ml[2] - dl[2]) < 15 ? 1 : 0;
    }
  }
  const pure = new Float64Array(clusters.length * 4);
  for (let p = 0; p < n; p++) {
    const c = L[p];
    if (c < 0 || base[p] < 0 || !near[base[p]]) continue;
    pure[c * 4] += data[p * 4]; pure[c * 4 + 1] += data[p * 4 + 1]; pure[c * 4 + 2] += data[p * 4 + 2]; pure[c * 4 + 3]++;
  }
  const palette = kept.map((c, i) => {
    const src = pure[i * 4 + 3] ? pure.subarray(i * 4, i * 4 + 4) : counts.subarray(c * 4, c * 4 + 4);
    const cnt = src[3] || 1;
    return [Math.round(src[0] / cnt), Math.round(src[1] / cnt), Math.round(src[2] / cnt)] as [number, number, number];
  });
  // Final check on the real thread colours: two that would look the same
  // when sewn become one (the bigger area keeps its colour).
  const size = new Float64Array(palette.length);
  for (let p = 0; p < n; p++) if (L[p] >= 0) size[L[p]]++;
  const plab = palette.map(([r, g, b]) => rgbToLab(r, g, b));
  const into = palette.map((_, i) => i);
  const root = (i: number): number => (into[i] === i ? i : (into[i] = root(into[i])));
  const byArea = [...palette.keys()].sort((x, y) => size[y] - size[x]);
  for (const i of byArea)
    for (const j of byArea) {
      if (size[j] >= size[i] || root(i) === root(j) || root(j) !== j) continue;
      if (Math.hypot(plab[i][0] - plab[j][0], plab[i][1] - plab[j][1], plab[i][2] - plab[j][2]) < SAME_THREAD) into[j] = root(i);
    }
  const finalIdx = new Int32Array(palette.length).fill(-1);
  const finalPalette: [number, number, number][] = [];
  palette.forEach((c, i) => {
    if (root(i) === i) {
      finalIdx[i] = finalPalette.length;
      finalPalette.push(c);
    }
  });
  for (let p = 0; p < n; p++) if (L[p] >= 0) L[p] = finalIdx[root(L[p])];
  return { labels: L, palette: finalPalette };
}

/**
 * A region is a halo (soft edge) when it is thin, hugs another colour, and
 * its own colour is a blend of that colour and what lies on its other side
 * (another colour or the background). Each of its pixels then goes to the
 * nearer of the two. Real strokes (a stem over a leaf) do not hug one side
 * or are not a blend, so they stay.
 */
/**
 * 3×3 majority filter among colours only: removes salt-and-pepper noise
 * between colours, but never turns ink into background, so 1-px lines
 * (line art, fine outlines) survive.
 */
function smoothLabels(L: Int32Array, w: number, h: number, k: number): Int32Array {
  const out = L.slice();
  const counts = new Int32Array(k);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = y * w + x;
      const own = L[p];
      if (own < 0) continue;
      counts.fill(0);
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= w) continue;
          const c = L[yy * w + xx];
          if (c >= 0) counts[c]++;
        }
      }
      let best = own;
      for (let c = 0; c < k; c++) if (counts[c] > counts[best]) best = c;
      out[p] = best;
    }
  return out;
}

/**
 * Thin diagonal lines are only corner-connected, so 4-connected region
 * code sees them as a trail of specks. Fill one pixel of each corner-only
 * joint so strokes stay whole.
 */
function bridgeDiagonals(L: Int32Array, w: number, h: number) {
  for (let y = 0; y + 1 < h; y++)
    for (let x = 0; x + 1 < w; x++) {
      const a = y * w + x, b = a + 1, c = a + w, d = c + 1;
      if (L[a] >= 0 && L[a] === L[d] && L[b] !== L[a] && L[c] !== L[a]) {
        if (L[b] < 0) L[b] = L[a];
        else if (L[c] < 0) L[c] = L[a];
      } else if (L[b] >= 0 && L[b] === L[c] && L[a] !== L[b] && L[d] !== L[b]) {
        if (L[a] < 0) L[a] = L[b];
        else if (L[d] < 0) L[d] = L[b];
      }
    }
}

/**
 * Merge specks (regions under minPixels) into the colour they touch most,
 * or the background. Long thin pieces are not specks: a 1-px line can have
 * fewer pixels than the limit and still be a real line, so a region is
 * only a speck when it is also compact.
 */
function removeSpecks(L: Int32Array, w: number, h: number, k: number, minPixels: number) {
  const seen = new Uint8Array(L.length);
  const stack = new Int32Array(L.length);
  const region: number[] = [];
  const touch = new Int32Array(k + 1);
  const minExtent = Math.sqrt(minPixels) * 2.5;
  for (let start = 0; start < L.length; start++) {
    if (seen[start] || L[start] < 0) continue;
    const own = L[start];
    region.length = 0;
    touch.fill(0);
    let x0 = w, x1 = 0, y0 = h, y1 = 0;
    let sp = 0;
    stack[sp++] = start;
    seen[start] = 1;
    while (sp) {
      const p = stack[--sp];
      region.push(p);
      const x = p % w, y = (p - x) / w;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1]) {
        if (q < 0) continue;
        if (L[q] === own) {
          if (!seen[q]) { seen[q] = 1; stack[sp++] = q; }
        } else touch[L[q] + 1]++;
      }
    }
    if (region.length >= minPixels) continue;
    if (Math.max(x1 - x0, y1 - y0) + 1 >= minExtent && region.length >= 6) continue; // a line, not a speck
    // Prefer joining a neighbouring colour: a small coloured detail
    // (a berry on a stem, a petal tip) is part of something, not dust. Only
    // pieces surrounded by background vanish.
    let best = -1, bestN = 0;
    for (let c = 1; c <= k; c++) if (touch[c] > bestN) { bestN = touch[c]; best = c - 1; }
    for (const p of region) L[p] = best;
  }
}

/** Is colour P a mix of colours A and B (lies near the segment between them)? */
function isBlend(P: ArrayLike<number>, A: ArrayLike<number>, B: ArrayLike<number>, loose = 0.2): boolean {
  const ab = [B[0] - A[0], B[1] - A[1], B[2] - A[2]];
  const len2 = ab[0] ** 2 + ab[1] ** 2 + ab[2] ** 2;
  // Neighbours nearly the same colour: a band between them that matches
  // either one is just a shade step, not a separate object.
  if (len2 < 100) return Math.min(Math.hypot(P[0] - A[0], P[1] - A[1], P[2] - A[2]), Math.hypot(P[0] - B[0], P[1] - B[1], P[2] - B[2])) < 10;
  const t = ((P[0] - A[0]) * ab[0] + (P[1] - A[1]) * ab[1] + (P[2] - A[2]) * ab[2]) / len2;
  if (t < 0.03 || t > 0.97) return false;
  const off = Math.hypot(A[0] + t * ab[0] - P[0], A[1] + t * ab[1] - P[1], A[2] + t * ab[2] - P[2]);
  return off <= 6 + Math.sqrt(len2) * loose;
}

function cleanHalos(L: Int32Array, lab: Float32Array, w: number, h: number, k: number, C: ArrayLike<number>, bg: Lab | null, maxWidthPx: number, loose = 0.2): Int32Array {
  const out = L.slice();
  const seen = new Uint8Array(L.length);
  const stack = new Int32Array(L.length);
  const touch = new Int32Array(k + 1);
  const region: number[] = [];
  const colourOf = (c: number): ArrayLike<number> | null => (c < 0 ? bg : [C[c * 3], C[c * 3 + 1], C[c * 3 + 2]]);
  // Soft edges are only a couple of pixels deep: pixels further from the
  // background than that belong to the object even if pale.
  const nearBg = new Uint8Array(L.length);
  if (bg) {
    let front: number[] = [];
    for (let p = 0; p < L.length; p++) if (L[p] < 0) { nearBg[p] = 1; front.push(p); }
    for (let d = 0; d < 2; d++) {
      const next: number[] = [];
      for (const p of front) {
        const x = p % w;
        for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p >= w ? p - w : -1, p < L.length - w ? p + w : -1])
          if (q >= 0 && !nearBg[q]) { nearBg[q] = 1; next.push(q); }
      }
      front = next;
    }
  }

  for (let start = 0; start < L.length; start++) {
    const own = L[start];
    if (seen[start] || own < 0) continue;
    region.length = 0;
    touch.fill(0);
    let perim = 0;
    let sp = 0;
    let l0 = 0, l1 = 0, l2 = 0;
    stack[sp++] = start;
    seen[start] = 1;
    while (sp) {
      const p = stack[--sp];
      region.push(p);
      l0 += lab[p * 3]; l1 += lab[p * 3 + 1]; l2 += lab[p * 3 + 2];
      const x = p % w;
      const nb = [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p >= w ? p - w : -1, p < L.length - w ? p + w : -1];
      for (const q of nb) {
        if (q < 0) { perim++; continue; }
        if (L[q] === own) {
          if (!seen[q]) { seen[q] = 1; stack[sp++] = q; }
        } else {
          perim++;
          touch[L[q] + 1]++;
        }
      }
    }
    const width = (2 * region.length) / Math.max(1, perim);
    if (width > maxWidthPx) continue;

    // Strongest neighbours (index 0 in `touch` is the background).
    const nbrs: { c: number; n: number }[] = [];
    for (let c = -1; c < k; c++) if (touch[c + 1] && (c >= 0 || bg)) nbrs.push({ c, n: touch[c + 1] });
    nbrs.sort((x, y) => y.n - x.n);
    // A halo wraps an object: its border is shared roughly evenly between
    // the object and what lies outside. A pale leaf with a dark vein
    // touches mostly background and only a little vein: it is real.
    const top = nbrs.slice(0, 3).filter((x) => x.n >= perim * 0.22);
    if (top.length < 2) continue;
    // The region's real average colour (its label may be a far-off thread).
    const P = [l0 / region.length, l1 / region.length, l2 / region.length];
    let pair: [number, number] | null = null;
    for (let i = 0; i < top.length && !pair; i++)
      for (let j = i + 1; j < top.length && !pair; j++)
        if (isBlend(P, colourOf(top[i].c)!, colourOf(top[j].c)!, loose)) pair = [top[i].c, top[j].c];
    if (!pair) continue;
    const [a, b] = pair;
    const A = colourOf(a)!, B = colourOf(b)!;
    for (const p of region) {
      let to = d2(lab, p * 3, A, 0) < d2(lab, p * 3, B, 0) ? a : b;
      if (to < 0 && !nearBg[p]) to = a < 0 ? b : a;
      out[p] = to;
    }
  }
  return out;
}
