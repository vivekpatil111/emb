// Auto digitize: image -> editable shapes. Reduce the image to thread
// colours, split each colour into connected areas, trace each area's outline
// and holes, smooth and simplify them, and emit fill (and optional satin
// edge) shapes in a sensible sewing order; thin strokes become satin or
// running-stitch lines along their centre. Runs in a Web Worker.

import { DEFAULT_FILL, DEFAULT_OUTLINE, newId, type FillShape, type OutlineShape, type Shape } from "./design";
import { insideRings, pathLength, ringArea, simplifyOpen, simplifyRing, smoothRing, type Pt, type Ring } from "./geometry";
import { segment } from "./segment";
import { skeletonPaths, thin } from "./skeleton";
import { autoAngle, toColumn } from "./smartstitch";

/** Areas whose average width is under this are sewn as lines, not fills (mm). */
const THIN_MM = 1.6;
/** Fills smaller than this after smoothing are dropped (mm²). */
const TINY_MM2 = 0.6;
import type { DigitizeSettings } from "./types";

/** Closed outlines of a binary mask, in pixel-edge units (marching squares). */
export function traceContours(mask: Uint8Array, w: number, h: number): Ring[] {
  const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < w && y < h ? mask[y * w + x] : 0);
  const W2 = 2 * w + 4;
  const key = (x2: number, y2: number) => (y2 + 2) * W2 + (x2 + 2);
  const adj = new Map<number, number[]>();
  const pos = new Map<number, Pt>();
  const link = (ax2: number, ay2: number, bx2: number, by2: number) => {
    const ka = key(ax2, ay2);
    const kb = key(bx2, by2);
    pos.set(ka, [ax2 / 2 + 0.5, ay2 / 2 + 0.5]);
    pos.set(kb, [bx2 / 2 + 0.5, by2 / 2 + 0.5]);
    (adj.get(ka) ?? adj.set(ka, []).get(ka)!).push(kb);
    (adj.get(kb) ?? adj.set(kb, []).get(kb)!).push(ka);
  };
  for (let y = -1; y < h; y++) {
    for (let x = -1; x < w; x++) {
      const a = at(x, y), b = at(x + 1, y), c = at(x + 1, y + 1), d = at(x, y + 1);
      const idx = (a << 3) | (b << 2) | (c << 1) | d;
      if (idx === 0 || idx === 15) continue;
      const T: [number, number] = [2 * x + 1, 2 * y];
      const R: [number, number] = [2 * x + 2, 2 * y + 1];
      const B: [number, number] = [2 * x + 1, 2 * y + 2];
      const L: [number, number] = [2 * x, 2 * y + 1];
      const seg = (p: [number, number], q: [number, number]) => link(p[0], p[1], q[0], q[1]);
      switch (idx) {
        case 1: case 14: seg(L, B); break;
        case 2: case 13: seg(B, R); break;
        case 3: case 12: seg(L, R); break;
        case 4: case 11: seg(T, R); break;
        case 6: case 9: seg(T, B); break;
        case 7: case 8: seg(L, T); break;
        case 5: seg(L, B); seg(T, R); break;
        case 10: seg(L, T); seg(B, R); break;
      }
    }
  }
  const loops: Ring[] = [];
  const visited = new Set<number>();
  for (const start of adj.keys()) {
    if (visited.has(start)) continue;
    const loop: Ring = [];
    let prev = -1;
    let cur = start;
    for (;;) {
      visited.add(cur);
      loop.push(pos.get(cur)!);
      const next = adj.get(cur)!.find((n) => n !== prev && !visited.has(n));
      if (next === undefined) break;
      prev = cur;
      cur = next;
    }
    if (loop.length >= 4) loops.push(loop);
  }
  return loops;
}

interface Component {
  label: number;
  rings: Ring[]; // mm, outer first
  /** Thin components: centre lines (mm) and the average stroke width. */
  paths?: Pt[][];
  width?: number;
  cx: number;
  cy: number;
  area: number;
}

/** Connected areas of one label, traced into rings (mm, centred on 0,0). */
function components(labels: Int32Array, w: number, h: number, label: number, px: number, minAreaMm2: number): Component[] {
  const seen = new Uint8Array(labels.length);
  const stack = new Int32Array(labels.length);
  const out: Component[] = [];
  const ox = (w * px) / 2;
  const oy = (h * px) / 2;
  const tol = Math.max(0.08, px * 0.4);

  for (let start = 0; start < labels.length; start++) {
    if (seen[start] || labels[start] !== label) continue;
    let sp = 0;
    stack[sp++] = start;
    seen[start] = 1;
    const pixels: number[] = [];
    let perim = 0;
    let touchBg = 0;
    const touchOther = new Map<number, number>();
    let x0 = w, y0 = h, x1 = 0, y1 = 0;
    while (sp) {
      const p = stack[--sp];
      pixels.push(p);
      const x = p % w;
      const y = (p - x) / w;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1]) {
        if (q < 0 || labels[q] !== label) {
          perim++;
          if (q < 0 || labels[q] < 0) touchBg++;
          else touchOther.set(labels[q], (touchOther.get(labels[q]) ?? 0) + 1);
          continue;
        }
        if (!seen[q]) { seen[q] = 1; stack[sp++] = q; }
      }
    }
    const areaMm2 = pixels.length * px * px;
    if (areaMm2 < Math.min(Math.max(minAreaMm2, 1), 1)) continue;

    // Trace this component alone in its own small mask.
    const bw = x1 - x0 + 1;
    const bh = y1 - y0 + 1;
    const sub = new Uint8Array(bw * bh);
    let sx = 0, sy = 0;
    for (const p of pixels) {
      const x = p % w;
      const y = (p - x) / w;
      sub[(y - y0) * bw + (x - x0)] = 1;
      sx += x;
      sy += y;
    }
    const raw = traceContours(sub, bw, bh);
    // Average stroke width from the distance of each pixel to the nearest
    // edge: a strip w pixels wide averages (w + 2) / 4. Unlike outline
    // length, this is right both for a leaf with veins (holes) and for a
    // web of joined lines (line art with hundreds of holes).
    const widthMm = Math.max(1, 4 * meanEdgeDistance(sub, bw, bh) - 2) * px;
    // A stroke is drawn over the background, or over one colour on both
    // sides. A thin piece wedged between several colours is a fragment of
    // a bigger area (a watercolour wash): satin along it would look wrong.
    const mostOther = Math.max(0, ...touchOther.values());
    const isStroke = touchBg >= perim * 0.6 || mostOther >= perim * 0.85;
    const thinShape = widthMm < THIN_MM && areaMm2 / widthMm > widthMm * 4 && isStroke;
    // Thin strokes are kept even when small: they are lines, not specks.
    if (!thinShape && areaMm2 < Math.max(minAreaMm2, 1)) continue;

    if (thinShape) {
      // Pad by one pixel so thinning sees a closed outline.
      const pw = bw + 2, ph = bh + 2;
      const m = new Uint8Array(pw * ph);
      for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) m[(y + 1) * pw + x + 1] = sub[y * bw + x];
      thin(m, pw, ph);
      const paths = skeletonPaths(m, pw, ph, Math.max(3, (widthMm / px) * 2))
        .map((pl) => pl.map(([x, y]) => [(x - 1 + x0 + 0.5) * px - ox, (y - 1 + y0 + 0.5) * px - oy] as Pt))
        // Chain pieces that meet at a junction into longer lines: fewer
        // shapes, fewer trims, and no gaps where branches meet.
        .reduce((acc: Pt[][], pl, _i, all) => (acc.length ? acc : chainPaths(all, Math.max(px * 2.5, 0.4))), [])
        .map((pl) => simplifyOpen(pl, Math.max(0.12, px * 0.5)))
        .filter((pl, _i, all) => {
          if (pathLength(pl, false) >= Math.max(1, widthMm)) return true;
          // A short piece between two junctions holds the network together: keep it.
          const tol = Math.max(px * 2.5, 0.4);
          const shared = (q: Pt) => all.some((o) => o !== pl && [o[0], o[o.length - 1]].some((e) => Math.hypot(e[0] - q[0], e[1] - q[1]) <= tol));
          return shared(pl[0]) && shared(pl[pl.length - 1]);
        });
      joinEnds(paths, Math.max(px * 2.5, widthMm * 1.3));
      if (paths.length) {
        out.push({ label, rings: [], paths, width: widthMm, cx: (sx / pixels.length + 0.5) * px - ox, cy: (sy / pixels.length + 0.5) * px - oy, area: areaMm2 });
        continue;
      }
    }
    const rings = raw
      .map((r) => r.map(([x, y]) => [(x + x0) * px - ox, (y + y0) * px - oy] as Pt))
      .map((r) => simplifyRing(smoothRing(r, 2, 2), tol))
      .filter((r) => r.length >= 3);
    if (!rings.length) continue;
    rings.sort((a, b) => Math.abs(ringArea(b)) - Math.abs(ringArea(a)));
    // Smoothing shrinks small dots; below this they only sew as a knot.
    if (Math.abs(ringArea(rings[0])) < TINY_MM2) continue;
    const outer = rings[0];
    const holes = rings.slice(1).filter((r) => Math.abs(ringArea(r)) >= Math.max(minAreaMm2, 1));
    out.push({
      label,
      rings: [outer, ...holes],
      cx: (sx / pixels.length + 0.5) * px - ox,
      cy: (sy / pixels.length + 0.5) * px - oy,
      area: areaMm2,
    });
  }
  return out;
}

/**
 * Greedily join open paths whose ends touch (within tol) into longer paths,
 * longest first. Ends may be reversed to make a join.
 */
function chainPaths(paths: Pt[][], tol: number): Pt[][] {
  const left = paths.map((p) => p.slice()).sort((a, b) => pathLength(b, false) - pathLength(a, false));
  const out: Pt[][] = [];
  const near = (a: Pt, b: Pt) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= tol;
  while (left.length) {
    let cur = left.shift()!;
    for (let grown = true; grown; ) {
      grown = false;
      for (let i = 0; i < left.length; i++) {
        const p = left[i];
        const end = cur[cur.length - 1], start = cur[0];
        let joined: Pt[] | null = null;
        if (near(end, p[0])) joined = [...cur, ...p];
        else if (near(end, p[p.length - 1])) joined = [...cur, ...p.slice().reverse()];
        else if (near(start, p[p.length - 1])) joined = [...p, ...cur];
        else if (near(start, p[0])) joined = [...p.slice().reverse(), ...cur];
        if (joined) {
          cur = joined;
          left.splice(i, 1);
          grown = true;
          break;
        }
      }
    }
    out.push(cur);
  }
  return out;
}

/** Mean distance (pixels, chamfer 3-4) from each set pixel to the nearest unset one. */
function meanEdgeDistance(m: Uint8Array, w: number, h: number): number {
  const INF = 1 << 28;
  const d = new Int32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = m[i] ? INF : 0;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!d[i]) continue;
      d[i] = Math.min(d[i], at(x - 1, y) + 3, at(x, y - 1) + 3, at(x - 1, y - 1) + 4, at(x + 1, y - 1) + 4);
    }
  let sum = 0, n = 0;
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (!d[i]) continue;
      d[i] = Math.min(d[i], at(x + 1, y) + 3, at(x, y + 1) + 3, at(x + 1, y + 1) + 4, at(x - 1, y + 1) + 4);
      sum += d[i] / 3;
      n++;
    }
  return n ? sum / n : 0;
}

/**
 * Skeleton lines stop short of the junction where they meet (by about the
 * stroke width). Move ends that are within `tol` of each other onto their
 * common centre, so the lines join without gaps and form one network.
 */
function joinEnds(paths: Pt[][], tol: number) {
  const ends: { p: Pt[]; first: boolean }[] = [];
  for (const p of paths) ends.push({ p, first: true }, { p, first: false });
  const at = (e: (typeof ends)[number]) => (e.first ? e.p[0] : e.p[e.p.length - 1]);
  const used = new Set<number>();
  for (let i = 0; i < ends.length; i++) {
    if (used.has(i)) continue;
    const group = [i];
    const a = at(ends[i]);
    for (let j = i + 1; j < ends.length; j++) {
      if (used.has(j) || ends[j].p === ends[i].p) continue;
      const b = at(ends[j]);
      if (Math.hypot(a[0] - b[0], a[1] - b[1]) <= tol) group.push(j);
    }
    if (group.length < 2) continue;
    let cx = 0, cy = 0;
    for (const g of group) {
      used.add(g);
      const q = at(ends[g]);
      cx += q[0];
      cy += q[1];
    }
    const c: Pt = [cx / group.length, cy / group.length];
    for (const g of group) {
      const e = ends[g];
      if (e.first) e.p[0] = c;
      else e.p[e.p.length - 1] = c;
    }
  }
}

/** Which side of a closed ring the shape lies on (1 = left, -1 = right). */
function insideSide(ring: Ring, shapeRings: Ring[]): 1 | -1 {
  const n = ring.length;
  let vote = 0;
  const stepI = Math.max(1, Math.floor(n / 24));
  for (let i = 0; i < n; i += stepI) {
    const a = ring[(i - 1 + n) % n];
    const b = ring[(i + 1) % n];
    const tx = b[0] - a[0];
    const ty = b[1] - a[1];
    const len = Math.hypot(tx, ty) || 1;
    const nx = ty / len;
    const ny = -tx / len;
    const [x, y] = ring[i];
    vote += insideRings(shapeRings, x + nx * 0.3, y + ny * 0.3) ? 1 : 0;
    vote -= insideRings(shapeRings, x - nx * 0.3, y - ny * 0.3) ? 1 : 0;
  }
  return vote >= 0 ? 1 : -1;
}

function nearestOrder<T extends { cx: number; cy: number }>(items: T[], from: Pt | null): T[] {
  const left = items.slice();
  const out: T[] = [];
  let at = from;
  while (left.length) {
    let bi = 0;
    if (at) {
      let bd = Infinity;
      left.forEach((c, i) => {
        const d = (c.cx - at![0]) ** 2 + (c.cy - at![1]) ** 2;
        if (d < bd) { bd = d; bi = i; }
      });
    }
    const c = left.splice(bi, 1)[0];
    out.push(c);
    at = [c.cx, c.cy];
  }
  return out;
}

/** Colour regions of an image: what the colour check step shows and edits. */
export interface ColourMap {
  w: number;
  h: number;
  /** Per pixel: palette index, or -1 for background. */
  labels: Int32Array;
  palette: [number, number, number][];
}

/** Step 1: split the image into thread colours. */
/** Usual work resolution: finer detail cannot be sewn and only breaks areas up. */
export const WORK_MM_PER_PX = 0.25;
/** Line art is traced finer, so close parallel lines do not merge. */
export const LINE_MM_PER_PX = 0.19;
/** Share of ink in strokes about 3 px wide or less above which an image is line art. */
const LINE_ART_SHARE = 0.4;

/**
 * Step 1: the image's thread colours, pixel by pixel. `image` is at about
 * WORK_MM_PER_PX; `fine` (optional, about LINE_MM_PER_PX) is used instead
 * when the image turns out to be line art.
 */
export function colourMap(image: ImageData, s: DigitizeSettings, fine?: ImageData): ColourMap {
  return colourMapAndImage(image, s, fine).map;
}

/** The colour map and the image it was traced from (pixel for pixel). */
export function colourMapAndImage(image: ImageData, s: DigitizeSettings, fine?: ImageData): { map: ColourMap; image: ImageData } {
  const map = segmentImage(image, s);
  if (fine && Math.max(fine.width, fine.height) > Math.max(image.width, image.height) * 1.15 && thinShare(map) > LINE_ART_SHARE) {
    return { map: segmentImage(fine, s), image: fine };
  }
  return { map, image };
}

function segmentImage(image: ImageData, s: DigitizeSettings): ColourMap {
  const { width: w, height: h, data } = image;
  const px = s.sizeMm / Math.max(w, h);
  const { labels, palette } = segment(data, w, h, {
    colors: s.colors > 0 ? Math.max(1, Math.min(12, Math.round(s.colors))) : 0,
    removeBackground: s.removeBackground,
    minPixels: Math.max(4, s.minAreaMm2 / (px * px)),
  });
  return { w, h, labels, palette };
}

/** Share of coloured pixels lying in strokes about 3 px wide or less. */
function thinShare({ w, h, labels }: ColourMap): number {
  const L = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? -1 : labels[y * w + x]);
  let ink = 0, thin = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const l = labels[y * w + x];
      if (l < 0) continue;
      ink++;
      const ex = (L(x - 1, y) !== l || L(x - 2, y) !== l) && (L(x + 1, y) !== l || L(x + 2, y) !== l);
      const ey = (L(x, y - 1) !== l || L(x, y - 2) !== l) && (L(x, y + 1) !== l || L(x, y + 2) !== l);
      if (ex || ey) thin++;
    }
  }
  return ink ? thin / ink : 0;
}

/** Image straight to shapes, with no colour check in between. */
export function autoDigitize(image: ImageData, s: DigitizeSettings, fine?: ImageData): Shape[] {
  return shapesFromColours(colourMap(image, s, fine), s);
}

/** Step 2: trace each colour region into shapes. */
export function shapesFromColours(map: ColourMap, s: DigitizeSettings): Shape[] {
  const { w, h, labels, palette } = map;
  const px = s.sizeMm / Math.max(w, h);
  const k = palette.length;

  const area = new Int32Array(k);
  for (let p = 0; p < labels.length; p++) if (labels[p] >= 0) area[labels[p]]++;
  const order = [...Array(k).keys()].filter((c) => area[c] > 0).sort((a, b) => area[b] - area[a]);
  if (!order.length) throw new Error("Nothing to stitch: try turning off background removal.");

  const fill = { ...DEFAULT_FILL, angle: s.angle, density: s.density, stitchLength: s.stitchLength, underlay: s.underlay, pullComp: s.pullComp };
  const shapes: Shape[] = [];
  let at: Pt | null = null;
  let nFill = 0;
  let nLine = 0;
  let nSatin = 0;

  for (const c of order) {
    const color = "#" + palette[c].map((v) => v.toString(16).padStart(2, "0")).join("");
    for (const comp of nearestOrder(components(labels, w, h, c, px, s.minAreaMm2), at)) {
      if (comp.paths) {
        // Thin stroke: satin along its centre line, or a triple run when too narrow for satin.
        const narrow = comp.width! < 0.9;
        // One shape per connected stroke: branching line art becomes one
        // line network, sewn without trims (see network.ts).
        const [path, ...branches] = comp.paths;
        nLine++;
        shapes.push({
          id: newId(),
          name: `Line ${nLine}`,
          kind: "outline",
          color,
          visible: true,
          locked: false,
          path,
          ...(branches.length ? { branches } : {}),
          closed: false,
          outline: narrow
            ? { ...DEFAULT_OUTLINE, style: "triple", runLength: 2 }
            : { ...DEFAULT_OUTLINE, style: "satin", width: Math.min(3.5, Math.max(1, comp.width! * 1.05)), side: 0 },
        });
        at = [comp.cx, comp.cy];
        continue;
      }
      // Narrow areas (petals, leaves, stems) become turning satin columns;
      // other fills run their rows along the shape's length.
      const base: FillShape = {
        id: newId(),
        name: "",
        kind: "fill",
        color,
        visible: true,
        locked: false,
        rings: comp.rings,
        fill: { ...fill },
      };
      const col = s.smartStitch && s.border !== "match" ? toColumn(base) : null;
      if (col) {
        nSatin++;
        shapes.push({ ...col, name: `Satin ${nSatin}` });
        at = [comp.cx, comp.cy];
        continue;
      }
      nFill++;
      const angle = s.smartStitch ? autoAngle(comp.rings) : null;
      const f: FillShape = { ...base, name: `Fill ${nFill}`, fill: angle === null ? base.fill : { ...base.fill, angle } };
      shapes.push(f);
      if (s.border === "match") {
        comp.rings.forEach((ring, i) => {
          if (ring.length < 6) return;
          const e: OutlineShape = {
            id: newId(),
            name: `${f.name} edge${comp.rings.length > 1 ? ` ${i + 1}` : ""}`,
            kind: "outline",
            color,
            visible: true,
            locked: false,
            path: ring,
            closed: true,
            outline: { ...DEFAULT_OUTLINE, style: "satin", width: s.borderWidth, side: insideSide(ring, comp.rings) },
          };
          shapes.push(e);
        });
      }
      at = [comp.cx, comp.cy];
    }
  }

  if (s.border === "outline") {
    const all = new Int32Array(labels.length);
    for (let p = 0; p < labels.length; p++) all[p] = labels[p] >= 0 ? 0 : -1;
    let n = 0;
    for (const comp of nearestOrder(components(all, w, h, 0, px, Math.max(s.minAreaMm2, 10)), at)) {
      const ring = comp.rings[0];
      if (ring.length < 6) continue;
      n++;
      shapes.push({
        id: newId(),
        name: n > 1 ? `Border ${n}` : "Border",
        kind: "outline",
        color: s.borderColor,
        visible: true,
        locked: false,
        path: ring,
        closed: true,
        outline: { ...DEFAULT_OUTLINE, style: "satin", width: s.borderWidth, side: insideSide(ring, [ring]) },
      });
    }
  }
  return shapes;
}
