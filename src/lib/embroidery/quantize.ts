// Colour reduction: k-means++ on a sample of opaque pixels, then label
// every pixel and clean the label map so the fill does not stitch specks.

import type { Thread } from "./types";

const TRANSPARENT = -1;

/** Small deterministic PRNG so the same image always digitizes the same way. */
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Perceptually weighted RGB distance (cheap stand-in for Lab).
function dist(r1: number, g1: number, b1: number, r2: number, g2: number, b2: number) {
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return 2 * dr * dr + 4 * dg * dg + 3 * db * db;
}

export function kmeans(data: Uint8ClampedArray, k: number): Float64Array {
  const rand = mulberry32(1234567);
  const opaque: number[] = [];
  for (let i = 0; i < data.length; i += 4) if (data[i + 3] >= 128) opaque.push(i);
  if (opaque.length === 0) throw new Error("The image is fully transparent.");

  const sampleCount = Math.min(opaque.length, 20000);
  const samples = new Float64Array(sampleCount * 3);
  for (let s = 0; s < sampleCount; s++) {
    const i = opaque[Math.floor(rand() * opaque.length)];
    samples[s * 3] = data[i];
    samples[s * 3 + 1] = data[i + 1];
    samples[s * 3 + 2] = data[i + 2];
  }

  // k-means++ seeding
  const centers = new Float64Array(k * 3);
  const first = Math.floor(rand() * sampleCount);
  centers.set(samples.subarray(first * 3, first * 3 + 3), 0);
  const d2 = new Float64Array(sampleCount).fill(Infinity);
  for (let c = 1; c < k; c++) {
    let sum = 0;
    for (let s = 0; s < sampleCount; s++) {
      const d = dist(
        samples[s * 3], samples[s * 3 + 1], samples[s * 3 + 2],
        centers[(c - 1) * 3], centers[(c - 1) * 3 + 1], centers[(c - 1) * 3 + 2],
      );
      if (d < d2[s]) d2[s] = d;
      sum += d2[s];
    }
    let target = rand() * sum;
    let pick = sampleCount - 1;
    for (let s = 0; s < sampleCount; s++) {
      target -= d2[s];
      if (target <= 0) {
        pick = s;
        break;
      }
    }
    centers.set(samples.subarray(pick * 3, pick * 3 + 3), c * 3);
  }

  // Lloyd iterations
  const sums = new Float64Array(k * 4);
  for (let iter = 0; iter < 15; iter++) {
    sums.fill(0);
    for (let s = 0; s < sampleCount; s++) {
      const c = nearest(centers, k, samples[s * 3], samples[s * 3 + 1], samples[s * 3 + 2]);
      sums[c * 4] += samples[s * 3];
      sums[c * 4 + 1] += samples[s * 3 + 1];
      sums[c * 4 + 2] += samples[s * 3 + 2];
      sums[c * 4 + 3]++;
    }
    let moved = 0;
    for (let c = 0; c < k; c++) {
      const n = sums[c * 4 + 3];
      if (!n) continue;
      for (let j = 0; j < 3; j++) {
        const v = sums[c * 4 + j] / n;
        moved += Math.abs(v - centers[c * 3 + j]);
        centers[c * 3 + j] = v;
      }
    }
    if (moved < 0.5) break;
  }
  return centers;
}

function nearest(centers: Float64Array, k: number, r: number, g: number, b: number) {
  let best = 0;
  let bestD = Infinity;
  for (let c = 0; c < k; c++) {
    const d = dist(r, g, b, centers[c * 3], centers[c * 3 + 1], centers[c * 3 + 2]);
    if (d < bestD) {
      bestD = d;
      best = c;
    }
  }
  return best;
}

export function labelPixels(data: Uint8ClampedArray, centers: Float64Array, k: number): Int32Array {
  const n = data.length / 4;
  const labels = new Int32Array(n);
  for (let p = 0; p < n; p++) {
    const i = p * 4;
    labels[p] = data[i + 3] < 128 ? TRANSPARENT : nearest(centers, k, data[i], data[i + 1], data[i + 2]);
  }
  return labels;
}

/** 3x3 majority filter; removes salt-and-pepper noise from the label map. */
export function modeFilter(labels: Int32Array, w: number, h: number, k: number): Int32Array {
  const out = new Int32Array(labels.length);
  const counts = new Int32Array(k + 1);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      counts.fill(0);
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= w) continue;
          counts[labels[yy * w + xx] + 1]++;
        }
      }
      const own = labels[y * w + x];
      let best = own;
      let bestN = counts[own + 1];
      for (let c = 0; c <= k; c++) {
        if (counts[c] > bestN) {
          bestN = counts[c];
          best = c - 1;
        }
      }
      out[y * w + x] = best;
    }
  }
  return out;
}

/** The label covering most of the image border, if it covers at least 35% of it. */
export function borderLabel(labels: Int32Array, w: number, h: number, k: number): number {
  const counts = new Int32Array(k + 1);
  let total = 0;
  const add = (p: number) => {
    counts[labels[p] + 1]++;
    total++;
  };
  for (let x = 0; x < w; x++) {
    add(x);
    add((h - 1) * w + x);
  }
  for (let y = 1; y < h - 1; y++) {
    add(y * w);
    add(y * w + w - 1);
  }
  let best = -1;
  let bestN = 0;
  for (let c = 1; c <= k; c++) {
    if (counts[c] > bestN) {
      bestN = counts[c];
      best = c - 1;
    }
  }
  return bestN / total >= 0.35 ? best : -1;
}

/**
 * Merge connected regions smaller than minPixels into the neighbouring
 * label they touch most (or transparent when isolated).
 */
export function removeSpecks(labels: Int32Array, w: number, h: number, k: number, minPixels: number) {
  const seen = new Uint8Array(labels.length);
  const stack = new Int32Array(labels.length);
  const region: number[] = [];
  const neighbourCounts = new Int32Array(k + 1);

  for (let start = 0; start < labels.length; start++) {
    if (seen[start] || labels[start] === TRANSPARENT) continue;
    const lab = labels[start];
    region.length = 0;
    neighbourCounts.fill(0);
    let sp = 0;
    stack[sp++] = start;
    seen[start] = 1;
    while (sp) {
      const p = stack[--sp];
      region.push(p);
      const x = p % w;
      const y = (p - x) / w;
      const nbrs = [
        x > 0 ? p - 1 : -1,
        x < w - 1 ? p + 1 : -1,
        y > 0 ? p - w : -1,
        y < h - 1 ? p + w : -1,
      ];
      for (const q of nbrs) {
        if (q < 0) continue;
        if (labels[q] === lab) {
          if (!seen[q]) {
            seen[q] = 1;
            stack[sp++] = q;
          }
        } else {
          neighbourCounts[labels[q] + 1]++;
        }
      }
    }
    if (region.length >= minPixels) continue;
    let best = TRANSPARENT;
    let bestN = 0;
    for (let c = 0; c <= k; c++) {
      if (neighbourCounts[c] > bestN) {
        bestN = neighbourCounts[c];
        best = c - 1;
      }
    }
    for (const p of region) labels[p] = best;
  }
}

export function toThread(centers: Float64Array, c: number): Thread {
  const r = Math.round(centers[c * 3]);
  const g = Math.round(centers[c * 3 + 1]);
  const b = Math.round(centers[c * 3 + 2]);
  const hex = "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
  return { r, g, b, hex };
}
