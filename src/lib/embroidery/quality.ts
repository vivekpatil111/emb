// Sew-out quality check: finds the spots and shapes likely to sew badly
// (thread breaks, loose satin, puckering) so they can be fixed before export.

import { shapeBox, shapeLabel, type Design, type Shape } from "./design";
import { ringArea, type Pt } from "./geometry";
import type { DigitizeResult } from "./types";

export type IssueKind = "dense" | "wide-satin" | "thin-satin" | "tight-fill" | "tiny";

export interface QualityIssue {
  kind: IssueKind;
  /** Short title, e.g. "3 dense spots". */
  title: string;
  /** What goes wrong and how to fix it. */
  advice: string;
  /** Where to mark it on the canvas, mm. */
  at: Pt[];
  /** Shapes to select to fix it. */
  shapeIds: string[];
}

/** Needle penetrations in one 1 mm² cell above which thread and needle suffer. */
export const DENSE_PER_MM2 = 12;
/** Thread per mm² (averaged over 3 × 3 mm) above which stitching is stacked too thick (over two layers), mm. */
export const THREAD_PER_MM2 = 7;
const SATIN_MAX = 7;
const SATIN_MIN = 0.8;
const FILL_MIN_SPACING = 0.35;
const TINY_MM2 = 0.6;

const centre = (s: Shape): Pt => {
  const b = shapeBox(s);
  return [(b.minX + b.maxX) / 2, (b.minY + b.maxY) / 2];
};
const names = (list: Shape[]) => {
  const shown = list.slice(0, 3).map((s) => s.name || shapeLabel(s)).join(", ");
  return list.length > 3 ? `${shown} and ${list.length - 3} more` : shown;
};

/** Widest and average width of a satin column, mm. */
function columnWidths(s: Extract<Shape, { kind: "column" }>) {
  const [L, R] = s.rails;
  const n = Math.min(L.length, R.length);
  let max = 0, sum = 0;
  for (let i = 0; i < n; i++) {
    const w = Math.hypot(L[i][0] - R[i][0], L[i][1] - R[i][1]);
    max = Math.max(max, w);
    sum += w;
  }
  return { max, mean: n ? sum / n : 0 };
}

export function checkQuality(design: Design, plan: DigitizeResult): QualityIssue[] {
  const issues: QualityIssue[] = [];
  const shapes = design.shapes.filter((s) => s.visible);

  // 1. Dense spots: count needle penetrations per 1 mm cell (stitches are in 0.1 mm).
  const cells = new Map<number, number>();
  const key = (cx: number, cy: number) => (cx + 50000) * 100000 + (cy + 50000);
  // A hole the needle goes back into (tie-in/tie-off locks) is one hole.
  const holes = new Set<number>();
  for (const st of plan.stitches) {
    if (st.cmd !== "stitch") continue;
    const h = (st.x + 500000) * 1000000 + (st.y + 500000);
    if (holes.has(h)) continue;
    holes.add(h);
    const k = key(Math.floor(st.x / 10), Math.floor(st.y / 10));
    cells.set(k, (cells.get(k) ?? 0) + 1);
  }
  // Thread laid per 1 mm cell (mm of thread per mm²): one layer of fill or
  // satin is about 2.5–3.5; stacked layers make a stiff, bullet-proof patch.
  const thread = new Map<number, number>();
  let prev: { x: number; y: number } | null = null;
  for (const st of plan.stitches) {
    if (st.cmd !== "stitch") {
      prev = st.cmd === "jump" || st.cmd === "trim" || st.cmd === "color" ? null : prev;
      if (st.cmd === "jump") prev = st;
      continue;
    }
    if (prev) {
      const len = Math.hypot(st.x - prev.x, st.y - prev.y) / 10;
      const n = Math.max(1, Math.ceil(len / 0.25));
      for (let i = 0; i < n; i++) {
        const t = (i + 0.5) / n;
        const k = key(Math.floor((prev.x + (st.x - prev.x) * t) / 10), Math.floor((prev.y + (st.y - prev.y) * t) / 10));
        thread.set(k, (thread.get(k) ?? 0) + len / n);
      }
    }
    prev = st;
  }
  const dense: Pt[] = [];
  const flagged = new Set<number>();
  // Average over 3×3 mm: single cells are noisy (row turns, edges), and a
  // narrow satin should not count as a thick patch.
  for (const k of thread.keys()) {
    const cx = Math.floor(k / 100000) - 50000;
    const cy = (k % 100000) - 50000;
    let sum = 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) sum += thread.get(key(cx + dx, cy + dy)) ?? 0;
    if (sum / 9 > THREAD_PER_MM2) flagged.add(k);
  }
  for (const [k, n] of cells) if (n >= DENSE_PER_MM2) flagged.add(k);
  for (const k of flagged) {
    const cx = Math.floor(k / 100000) - 50000;
    const cy = (k % 100000) - 50000;
    dense.push([cx + 0.5, cy + 0.5]);
  }
  // Mark areas, not every cell: keep one mark per 3 mm.
  const marks: Pt[] = [];
  for (const p of dense) if (!marks.some((m) => Math.abs(m[0] - p[0]) < 3 && Math.abs(m[1] - p[1]) < 3)) marks.push(p);
  if (dense.length) {
    // Shapes that cover a dense spot, so the user can select them.
    const hit = shapes.filter((s) => {
      const b = shapeBox(s);
      return dense.some(([x, y]) => x >= b.minX - 0.5 && x <= b.maxX + 0.5 && y >= b.minY - 0.5 && y <= b.maxY + 0.5);
    });
    issues.push({
      kind: "dense",
      title: `${marks.length} too-dense area${marks.length > 1 ? "s" : ""}`,
      advice: `Stitches pile up here (stacked shapes, or too many needle holes in one spot): thread can break and the fabric turns stiff. Remove the overlap, cut a hole in the shape underneath, or increase row spacing.`,
      at: marks,
      shapeIds: hit.map((s) => s.id),
    });
  }

  // 2. Satin that will not lie well.
  const wide: Shape[] = [];
  const thin: Shape[] = [];
  for (const s of shapes) {
    if (s.kind === "column") {
      const w = columnWidths(s);
      if (w.max > SATIN_MAX + 0.5) wide.push(s);
      else if (w.mean < SATIN_MIN) thin.push(s);
    } else if (s.kind === "outline" && s.outline.style === "satin") {
      if (s.outline.width > SATIN_MAX) wide.push(s);
      else if (s.outline.width < SATIN_MIN) thin.push(s);
    }
  }
  if (wide.length)
    issues.push({
      kind: "wide-satin",
      title: `${wide.length} satin too wide`,
      advice: `${names(wide)}: satin wider than ${SATIN_MAX} mm is loose and snags. Make it narrower, or change it to a fill.`,
      at: wide.map(centre),
      shapeIds: wide.map((s) => s.id),
    });
  if (thin.length)
    issues.push({
      kind: "thin-satin",
      title: `${thin.length} satin too thin`,
      advice: `${names(thin)}: satin under ${SATIN_MIN} mm piles up. Make it wider, or use a triple run.`,
      at: thin.map(centre),
      shapeIds: thin.map((s) => s.id),
    });

  // 3. Fills packed too tight.
  const tight = shapes.filter((s) => s.kind === "fill" && s.fill.density < FILL_MIN_SPACING);
  if (tight.length)
    issues.push({
      kind: "tight-fill",
      title: `${tight.length} fill too dense`,
      advice: `${names(tight)}: rows closer than ${FILL_MIN_SPACING} mm make the design stiff and can pucker. 0.4–0.5 mm suits most fabric.`,
      at: tight.map(centre),
      shapeIds: tight.map((s) => s.id),
    });

  // 4. Shapes too small to sew cleanly.
  const tiny = shapes.filter((s) => s.kind === "fill" && !s.text && Math.abs(ringArea(s.rings[0])) < TINY_MM2);
  if (tiny.length)
    issues.push({
      kind: "tiny",
      title: `${tiny.length} tiny shape${tiny.length > 1 ? "s" : ""}`,
      advice: `${names(tiny)}: smaller than ${TINY_MM2} mm², they sew as a knot. Delete them or make them bigger.`,
      at: tiny.map(centre),
      shapeIds: tiny.map((s) => s.id),
    });

  return issues;
}
