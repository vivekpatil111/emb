// The editable design: an ordered list of shapes. The list order is the
// sewing order. Stitches are generated from shapes (see compile.ts).

import { applyMat, bboxOf, mulMat, type Box, type Mat, type Pt, type Ring } from "./geometry";

export type OutlineStyle = "satin" | "run" | "triple" | "zigzag" | "estitch";

/** How needle points are laid out in a fill. */
export type FillPattern = "tatami" | "brick" | "diagonal" | "random" | "satin";

export type UnderlayType = "tatami" | "edge" | "edge+tatami";

export interface FillSettings {
  /** Fill angle, degrees. */
  angle: number;
  /** Row spacing, mm. */
  density: number;
  /** Max stitch length, mm. */
  stitchLength: number;
  underlay: boolean;
  /**
   * Underlay kind when `underlay` is on: an edge run just inside the outline
   * (crisp edges), a light tatami across the rows (body), or both.
   * Missing means tatami (designs saved before this existed).
   */
  underlayType?: UnderlayType;
  /** Missing on designs saved before patterns existed: means tatami. */
  pattern?: FillPattern;
  /**
   * Pull compensation: each row runs this much further at both ends, so the
   * fabric pulling in does not leave gaps, mm. Missing means 0.
   */
  pullComp?: number;
}

export interface OutlineSettings {
  style: OutlineStyle;
  /** Satin column width, mm. */
  width: number;
  /** Running stitch length, mm. */
  runLength: number;
  /** Zigzag / E-stitch: distance between swings, mm. */
  spacing?: number;
  /**
   * Where the satin column sits relative to the path: centred on it, or
   * entirely on one side (1 = left of the path direction, -1 = right).
   */
  side: 0 | 1 | -1;
  /** Satin: widen each side by this much to make up for fabric pull, mm. */
  pullComp?: number;
}

interface ShapeBase {
  id: string;
  name: string;
  color: string;
  visible: boolean;
  locked: boolean;
  /** Shapes with the same group id are selected and moved together. */
  group?: string;
}

/** Lettering parameters; the shape's rings are regenerated from these. */
export interface TextSpec {
  value: string;
  /** CSS font family. */
  font: string;
  /** Capital letter height, mm (before `matrix`). */
  height: number;
  bold: boolean;
  italic: boolean;
  /** Extra space between letters, mm. */
  letterSpacing: number;
  /** Line height as a multiple of the capital height. */
  lineSpacing: number;
  align: "left" | "center" | "right";
  /** Placement applied to the generated outlines (centred on 0,0). */
  matrix: Mat;
}

/** A filled region: first ring is the outline, any further rings are holes. */
export interface FillShape extends ShapeBase {
  kind: "fill";
  /** Present when this fill is lettering. */
  text?: TextSpec;
  rings: Ring[];
  fill: FillSettings;
}

/** A line sewn along a path (satin column, running or triple stitch). */
export interface OutlineShape extends ShapeBase {
  kind: "outline";
  path: Pt[];
  closed: boolean;
  /**
   * A line network (open paths only): more lines whose ends meet `path` or
   * each other. Sewn as one continuous line, travelling under lines already
   * sewn instead of trimming.
   */
  branches?: Pt[][];
  outline: OutlineSettings;
}

/**
 * A satin column drawn as two rails: the needle swings between matching
 * points of the left and right rail (Ember-style "satin blocks").
 */
export interface ColumnShape extends ShapeBase {
  kind: "column";
  /** Left and right rails, same length. */
  rails: [Pt[], Pt[]];
  column: ColumnSettings;
}

export interface ColumnSettings {
  /** Distance between satin stitches along the column, mm. */
  density: number;
  underlay: boolean;
  /** Widen each side by this much to make up for fabric pull, mm. */
  pullComp?: number;
}

export type Shape = FillShape | OutlineShape | ColumnShape;

/** A tracing image placed on the canvas (for click-to-stitch and manual tracing). */
export interface Backdrop {
  src: string;
  /** Top-left corner and size, mm. */
  x: number;
  y: number;
  w: number;
  h: number;
  opacity: number;
  visible: boolean;
}

export type HoopId = "100x100" | "130x180" | "160x260" | "200x200" | "200x300";

export const HOOPS: Record<HoopId, { w: number; h: number; label: string }> = {
  "100x100": { w: 100, h: 100, label: "100 × 100 mm (4 × 4 in)" },
  "130x180": { w: 130, h: 180, label: "130 × 180 mm (5 × 7 in)" },
  "160x260": { w: 160, h: 260, label: "160 × 260 mm (6 × 10 in)" },
  "200x200": { w: 200, h: 200, label: "200 × 200 mm (8 × 8 in)" },
  "200x300": { w: 200, h: 300, label: "200 × 300 mm (8 × 12 in)" },
};

export interface Design {
  name: string;
  hoop: HoopId;
  shapes: Shape[];
  backdrop?: Backdrop | null;
}

export const DEFAULT_FILL: FillSettings = { angle: 45, density: 0.45, stitchLength: 3.5, underlay: true, underlayType: "edge+tatami", pullComp: 0.2 };
export const DEFAULT_OUTLINE: OutlineSettings = { style: "satin", width: 2, runLength: 2.5, side: 0, pullComp: 0.15 };
export const DEFAULT_COLUMN: ColumnSettings = { density: 0.4, underlay: true, pullComp: 0.2 };

export function emptyDesign(): Design {
  return { name: "Untitled design", hoop: "130x180", shapes: [] };
}

let counter = 0;
export function newId(): string {
  counter = (counter + 1) % 1e6;
  return `s${Date.now().toString(36)}${counter.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

/** Outline of a column as one closed ring: left rail, then right rail backwards. */
export function columnRing(s: ColumnShape): Ring {
  return [...s.rails[0], ...s.rails[1].slice().reverse()];
}

/** Every line of an outline shape: its path, then any branches. */
export function outlinePaths(s: OutlineShape): Pt[][] {
  return s.branches?.length ? [s.path, ...s.branches] : [s.path];
}

export function shapeRings(s: Shape): Ring[] {
  if (s.kind === "fill") return s.rings;
  if (s.kind === "column") return [columnRing(s)];
  return outlinePaths(s);
}

export function shapeBox(s: Shape): Box {
  const b = bboxOf(shapeRings(s));
  if (s.kind === "outline") {
    const pad = s.outline.style === "satin" ? s.outline.width / 2 : 0.3;
    return { minX: b.minX - pad, minY: b.minY - pad, maxX: b.maxX + pad, maxY: b.maxY + pad };
  }
  return b;
}

/** Apply an affine transform to a shape's geometry (and keep fill angles aligned). */
export function transformShape(s: Shape, m: Mat, rotation = 0): Shape {
  const t = (p: Pt[]) => p.map((q) => applyMat(m, q));
  const det = m[0] * m[3] - m[1] * m[2];
  if (s.kind === "fill") {
    let angle = s.fill.angle;
    if (rotation) angle = (((angle + (rotation * 180) / Math.PI) % 180) + 180) % 180;
    if (det < 0) angle = (180 - angle) % 180; // mirrored
    const text = s.text ? { ...s.text, matrix: mulMat(m, s.text.matrix) } : undefined;
    return { ...s, rings: s.rings.map(t), text, fill: { ...s.fill, angle: Math.round(angle * 10) / 10 } };
  }
  if (s.kind === "column") return { ...s, rails: [t(s.rails[0]), t(s.rails[1])] };
  // Mirroring flips which side "left" is.
  const side = det < 0 ? ((-s.outline.side) as OutlineSettings["side"]) : s.outline.side;
  return { ...s, path: t(s.path), branches: s.branches?.map(t), outline: { ...s.outline, side } };
}

export const KIND_LABEL: Record<string, string> = {
  fill: "Fill",
  column: "Satin column",
  satin: "Satin",
  run: "Run",
  triple: "Triple run",
  zigzag: "Zigzag",
  estitch: "E-stitch",
  text: "Text",
};

export function shapeLabel(s: Shape) {
  if (s.kind === "fill" && s.text) return KIND_LABEL.text;
  return s.kind === "outline" ? KIND_LABEL[s.outline.style] : KIND_LABEL[s.kind];
}

/** Editable points of a shape, grouped by ring/path/rail. */
export function shapeNodes(s: Shape): Pt[][] {
  if (s.kind === "fill") return s.rings;
  if (s.kind === "column") return s.rails;
  return outlinePaths(s);
}

/** Replace a shape's point groups (inverse of shapeNodes). */
export function withNodes(s: Shape, groups: Pt[][]): Shape {
  if (s.kind === "fill") return { ...s, rings: groups };
  if (s.kind === "column") return { ...s, rails: [groups[0], groups[1]] };
  return { ...s, path: groups[0], branches: groups.length > 1 ? groups.slice(1) : s.branches && [] };
}

/** Whether a group of nodes forms a closed loop (rings and closed paths). */
export function groupClosed(s: Shape): boolean {
  return s.kind === "fill" || (s.kind === "outline" && s.closed);
}
