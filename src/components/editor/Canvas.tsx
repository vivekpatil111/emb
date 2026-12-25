"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type MutableRefObject, type PointerEvent as RPointerEvent, type ReactNode } from "react";
import {
  columnRing,
  groupClosed,
  HOOPS,
  outlinePaths,
  shapeBox,
  shapeNodes,
  transformShape,
  withNodes,
  type Design,
  type FillShape,
  type Shape,
} from "@/lib/embroidery/design";
import {
  distToPath,
  insideRings,
  rotateAbout,
  scaleAbout,
  translate,
  unionBox,
  type Box,
  type Mat,
  type Pt,
} from "@/lib/embroidery/geometry";
import { renderDesign, type View } from "@/lib/embroidery/render";
import { circleRing, cleanStroke, makeColumn, makeFill, makeLine, rectRing, regionAt, type BackdropPixels } from "@/lib/embroidery/shapes";
import type { DigitizeResult } from "@/lib/embroidery/types";
import type { DesignStore } from "./useDesign";

export type Tool = "select" | "reshape" | "pan" | "angle" | "line" | "polygon" | "column" | "pen" | "circle" | "rect" | "magic" | "hole" | "text";

export const DRAW_TOOLS: Tool[] = ["line", "polygon", "column", "pen", "circle", "rect", "magic", "hole", "text"];

type Handle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "rot";

type Gesture =
  | { kind: "pan"; sx: number; sy: number; view: View }
  | { kind: "move"; sx: number; sy: number; start: Pt; base: Design; ids: Set<string>; moved: boolean }
  | { kind: "scale"; handle: Handle; box: Box; base: Design; ids: Set<string> }
  | { kind: "rotate"; center: Pt; a0: number; base: Design; ids: Set<string> }
  | { kind: "marquee"; sx: number; sy: number; cx: number; cy: number; base: string[] }
  | { kind: "node"; id: string; g: number; i: number; sx: number; sy: number; start: Pt; moved: boolean; base: Design }
  /** Stitch angle tool: a line dragged over fills sets their row direction. */
  | { kind: "angle"; a: Pt; b: Pt; ids: string[] };

type Draft =
  | { kind: "points"; tool: "line" | "polygon" | "column" | "hole"; pts: Pt[] }
  | { kind: "pen"; pts: Pt[] }
  | { kind: "box"; tool: "circle" | "rect"; a: Pt; b: Pt; square: boolean; centre: boolean };

const HANDLE_CURSOR: Record<Handle, string> = {
  nw: "nwse-resize",
  se: "nwse-resize",
  ne: "nesw-resize",
  sw: "nesw-resize",
  n: "ns-resize",
  s: "ns-resize",
  e: "ew-resize",
  w: "ew-resize",
  rot: "grab",
};

interface Props {
  store: DesignStore;
  plan: DigitizeResult;
  view: View;
  setView: (v: View | ((v: View) => View)) => void;
  onSize: (w: number, h: number) => void;
  tool: Tool;
  setTool: (t: Tool) => void;
  spacePan: boolean;
  showOutlines: boolean;
  showJumps: boolean;
  realistic: boolean;
  playPos: number | null;
  drawColor: string;
  tolerance: number;
  holeTarget: string | null;
  /** Problem spots to mark (quality check), mm. */
  marks?: Pt[];
  /** Editor forwards key presses here first; return true when handled. */
  keyRef: MutableRefObject<((e: KeyboardEvent) => boolean) | null>;
  onCreate: (s: Shape) => void;
  onText: (at: Pt) => void;
  toast: (msg: string) => void;
}

const sp = (p: Pt, v: View): Pt => [p[0] * v.scale + v.ox, p[1] * v.scale + v.oy];

function ringPath(r: Pt[], closed: boolean, v: View) {
  if (!r.length) return "";
  let d = "";
  r.forEach((p, i) => {
    const [x, y] = sp(p, v);
    d += `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  return closed ? d + "Z" : d;
}

function shapePath(s: Shape, v: View) {
  if (s.kind === "fill") return s.rings.map((r) => ringPath(r, true, v)).join("");
  if (s.kind === "column") return ringPath(columnRing(s), true, v);
  return outlinePaths(s).map((p) => ringPath(p, s.closed, v)).join("");
}

/** Nearest point on any edge of a shape's node groups. */
function nearestEdge(s: Shape, p: Pt): { g: number; i: number; t: number; d: number } | null {
  let best: { g: number; i: number; t: number; d: number } | null = null;
  const groups = shapeNodes(s);
  const closed = groupClosed(s);
  groups.forEach((pts, g) => {
    const n = closed ? pts.length : pts.length - 1;
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % pts.length];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const l2 = dx * dx + dy * dy || 1;
      const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2));
      const d = Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]);
      if (!best || d < best.d) best = { g, i, t, d };
    }
  });
  return best;
}

export default function Canvas(props: Props) {
  const { store, plan, view, setView, onSize, tool, setTool, spacePan, showOutlines, showJumps, realistic, playPos, drawColor, tolerance, holeTarget, keyRef, onCreate, onText, toast, marks } = props;
  const { design, selection, selected, setSelection } = store;
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [gesture, setGesture] = useState<Gesture | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [cursorPt, setCursorPt] = useState<Pt | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [cursor, setCursor] = useState("default");
  const [activeNode, setActiveNode] = useState<{ id: string; g: number; i: number } | null>(null);
  const drawing = DRAW_TOOLS.includes(tool);
  const bd = design.backdrop;

  // ---- Size ----
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setSize({ w: el.clientWidth, h: el.clientHeight });
      onSize(el.clientWidth, el.clientHeight);
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, [onSize]);

  // ---- Backdrop image + pixels for click-to-stitch ----
  const [bdImage, setBdImage] = useState<HTMLImageElement | null>(null);
  const bdPixels = useRef<BackdropPixels | null>(null);
  const bdSrc = bd?.src;
  useEffect(() => {
    bdPixels.current = null;
    if (!bdSrc) return;
    const img = new Image();
    let cancelled = false;
    img.onload = () => {
      if (cancelled) return;
      const s = Math.min(1, 700 / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * s));
      const h = Math.max(1, Math.round(img.naturalHeight * s));
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const ctx = c.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(img, 0, 0, w, h);
      bdPixels.current = { data: ctx.getImageData(0, 0, w, h).data, w, h };
      setBdImage(img);
    };
    img.src = bdSrc;
    return () => {
      cancelled = true;
      setBdImage(null);
    };
  }, [bdSrc]);

  // ---- Draw: hoop, backdrop, stitches ----
  useEffect(() => {
    const c = canvasRef.current;
    if (!c || !size.w) return;
    const dpr = window.devicePixelRatio || 1;
    c.width = Math.round(size.w * dpr);
    c.height = Math.round(size.h * dpr);
    const ctx = c.getContext("2d")!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size.w, size.h);

    const hoop = HOOPS[design.hoop];
    const x = (-hoop.w / 2) * view.scale + view.ox;
    const y = (-hoop.h / 2) * view.scale + view.oy;
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.strokeStyle = "rgba(23,21,31,0.25)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    ctx.roundRect(x, y, hoop.w * view.scale, hoop.h * view.scale, Math.min(24, 12 * view.scale));
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(23,21,31,0.4)";
    ctx.font = "12px sans-serif";
    ctx.fillText(`Hoop ${hoop.w} × ${hoop.h} mm`, x + 8, y - 8);

    if (bd && bd.visible && bdImage) {
      ctx.globalAlpha = bd.opacity;
      ctx.drawImage(bdImage, bd.x * view.scale + view.ox, bd.y * view.scale + view.oy, bd.w * view.scale, bd.h * view.scale);
      ctx.globalAlpha = 1;
    }

    ctx.strokeStyle = "rgba(23,21,31,0.2)";
    ctx.beginPath();
    ctx.moveTo(view.ox - 8, view.oy);
    ctx.lineTo(view.ox + 8, view.oy);
    ctx.moveTo(view.ox, view.oy - 8);
    ctx.lineTo(view.ox, view.oy + 8);
    ctx.stroke();

    renderDesign(ctx, size.w, size.h, plan, { view, showJumps, plain: !realistic, limit: playPos ?? undefined });
  }, [plan, view, size, showJumps, realistic, playPos, design.hoop, bd, bdImage]);

  // ---- Coordinates & hit tests ----
  const toDesign = useCallback((sx: number, sy: number): Pt => [(sx - view.ox) / view.scale, (sy - view.oy) / view.scale], [view]);
  const local = (e: { clientX: number; clientY: number }) => {
    const r = boxRef.current!.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as Pt;
  };

  const hitShape = useCallback(
    (sx: number, sy: number): Shape | null => {
      const [x, y] = toDesign(sx, sy);
      const tol = 5 / view.scale;
      for (let i = design.shapes.length - 1; i >= 0; i--) {
        const s = design.shapes[i];
        if (!s.visible) continue;
        const b = shapeBox(s);
        if (x < b.minX - tol || x > b.maxX + tol || y < b.minY - tol || y > b.maxY + tol) continue;
        if (s.kind === "fill") {
          if (insideRings(s.rings, x, y) || s.rings.some((r) => distToPath(r, true, x, y) < tol)) return s;
        } else if (s.kind === "column") {
          const ring = columnRing(s);
          if (insideRings([ring], x, y) || distToPath(ring, true, x, y) < tol) return s;
        } else {
          const half = s.outline.style === "satin" ? s.outline.width / 2 : 0;
          if (outlinePaths(s).some((p) => distToPath(p, s.closed, x, y) < Math.max(half, tol))) return s;
        }
      }
      return null;
    },
    [design.shapes, toDesign, view.scale],
  );

  const selBox = useMemo(() => {
    let b: Box | null = null;
    for (const s of selected) if (s.visible) b = unionBox(b, shapeBox(s));
    return b;
  }, [selected]);
  const canTransform = tool === "select" && selected.length > 0 && selected.every((s) => !s.locked);

  const handles = useMemo(() => {
    if (!selBox || !canTransform) return [] as { h: Handle; x: number; y: number }[];
    const [x0, y0] = sp([selBox.minX, selBox.minY], view);
    const [x1, y1] = sp([selBox.maxX, selBox.maxY], view);
    const xm = (x0 + x1) / 2;
    const ym = (y0 + y1) / 2;
    return [
      { h: "nw" as Handle, x: x0, y: y0 },
      { h: "n" as Handle, x: xm, y: y0 },
      { h: "ne" as Handle, x: x1, y: y0 },
      { h: "e" as Handle, x: x1, y: ym },
      { h: "se" as Handle, x: x1, y: y1 },
      { h: "s" as Handle, x: xm, y: y1 },
      { h: "sw" as Handle, x: x0, y: y1 },
      { h: "w" as Handle, x: x0, y: ym },
      { h: "rot" as Handle, x: xm, y: y0 - 28 },
    ];
  }, [selBox, canTransform, view]);
  const hitHandle = (sx: number, sy: number) => handles.find((h) => Math.abs(h.x - sx) <= 7 && Math.abs(h.y - sy) <= 7)?.h ?? null;

  // Reshape: the one shape being edited.
  const editing = tool === "reshape" && selected.length === 1 ? selected[0] : null;
  const hitNode = (sx: number, sy: number) => {
    if (!editing) return null;
    const groups = shapeNodes(editing);
    for (let g = 0; g < groups.length; g++)
      for (let i = 0; i < groups[g].length; i++) {
        const [x, y] = sp(groups[g][i], view);
        if (Math.abs(x - sx) <= 6 && Math.abs(y - sy) <= 6) return { g, i };
      }
    return null;
  };

  const applyLive = (base: Design, ids: Set<string>, m: Mat, rotation = 0) => {
    store.setLive({ ...base, shapes: base.shapes.map((s) => (ids.has(s.id) ? transformShape(s, m, rotation) : s)) });
  };

  // ---- Drafting ----
  const snap = (p: Pt, from: Pt | undefined, on: boolean): Pt => {
    if (!on || !from) return p;
    const dx = p[0] - from[0];
    const dy = p[1] - from[1];
    const len = Math.hypot(dx, dy);
    const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 12)) * (Math.PI / 12);
    return [from[0] + Math.cos(a) * len, from[1] + Math.sin(a) * len];
  };

  const finishDraft = useCallback(
    (d: Draft | null = draft) => {
      setDraft(null);
      if (!d) return;
      if (d.kind === "box") {
        let [x0, y0] = d.a;
        let [x1, y1] = d.b;
        if (d.square) {
          const m = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
          x1 = x0 + Math.sign(x1 - x0 || 1) * m;
          y1 = y0 + Math.sign(y1 - y0 || 1) * m;
        }
        if (d.centre) {
          x0 = 2 * d.a[0] - x1;
          y0 = 2 * d.a[1] - y1;
        }
        const w = Math.abs(x1 - x0);
        const h = Math.abs(y1 - y0);
        if (w < 1 || h < 1) return;
        const ring =
          d.tool === "rect"
            ? rectRing(Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1))
            : circleRing((x0 + x1) / 2, (y0 + y1) / 2, w / 2, h / 2);
        onCreate(makeFill([ring], drawColor, d.tool === "rect" ? "Rectangle" : "Circle"));
        return;
      }
      if (d.kind === "pen") {
        if (d.pts.length < 3) return;
        const a = d.pts[0];
        const b = d.pts[d.pts.length - 1];
        const closed = Math.hypot(a[0] - b[0], a[1] - b[1]) < Math.max(3, 12 / view.scale);
        const path = cleanStroke(d.pts, closed);
        if (closed && path.length >= 3) onCreate(makeFill([path], drawColor, "Freehand"));
        else if (path.length >= 2) onCreate(makeLine(path, false, drawColor, "Freehand line"));
        return;
      }
      const pts = d.pts;
      if (d.tool === "line") {
        if (pts.length >= 2) onCreate(makeLine(pts, false, drawColor));
      } else if (d.tool === "polygon") {
        if (pts.length >= 3) onCreate(makeFill([pts], drawColor));
      } else if (d.tool === "column") {
        const pairs = Math.floor(pts.length / 2);
        if (pairs < 2) {
          toast("A satin column needs at least two pairs of points.");
          return;
        }
        const left = Array.from({ length: pairs }, (_, i) => pts[i * 2]);
        const right = Array.from({ length: pairs }, (_, i) => pts[i * 2 + 1]);
        onCreate(makeColumn(left, right, drawColor));
      } else if (d.tool === "hole") {
        const target = design.shapes.find((s) => s.id === holeTarget);
        if (pts.length < 3 || !target || target.kind !== "fill") {
          setTool("select");
          return;
        }
        const inside = pts.every((p) => insideRings([target.rings[0]], p[0], p[1]));
        if (!inside) {
          toast("A hole must be drawn completely inside the shape.");
          return;
        }
        store.updateShapes([target.id], (s) => (s.kind === "fill" ? ({ ...s, rings: [...s.rings, pts] } as FillShape) : s));
        setTool("select");
      }
    },
    [design.shapes, draft, drawColor, holeTarget, onCreate, setTool, store, toast, view.scale],
  );

  // Changing tools drops any half-drawn shape.
  const [lastTool, setLastTool] = useState(tool);
  if (lastTool !== tool) {
    setLastTool(tool);
    setDraft(null);
    setActiveNode(null);
  }

  // Keys while drafting / reshaping (Editor forwards them here first).
  useEffect(() => {
    keyRef.current = (e: KeyboardEvent) => {
      const k = e.key;
      if (draft) {
        if (k === "Enter") {
          finishDraft();
          return true;
        }
        if (k === "Escape") {
          setDraft(null);
          return true;
        }
        if ((k === "Backspace" || k === "Delete") && draft.kind === "points") {
          setDraft(draft.pts.length > 1 ? { ...draft, pts: draft.pts.slice(0, -1) } : null);
          return true;
        }
      }
      if (tool === "reshape" && activeNode && editing && (k === "Backspace" || k === "Delete")) {
        const groups = shapeNodes(editing).map((g) => g.slice());
        if (editing.kind === "column") {
          if (groups[0].length <= 2) return true;
          groups[0].splice(activeNode.i, 1);
          groups[1].splice(activeNode.i, 1);
        } else {
          const min = editing.kind === "fill" || (editing.kind === "outline" && editing.closed) ? 3 : 2;
          if (groups[activeNode.g].length <= min) return true;
          groups[activeNode.g].splice(activeNode.i, 1);
        }
        store.updateShapes([editing.id], (s) => withNodes(s, groups));
        setActiveNode(null);
        return true;
      }
      if (k === "Escape" && (drawing || tool === "reshape")) {
        setTool("select");
        return true;
      }
      return false;
    };
    return () => {
      keyRef.current = null;
    };
  }, [activeNode, draft, drawing, editing, finishDraft, keyRef, setTool, store, tool]);

  // ---- Pointer handling ----
  const onPointerDown = (e: RPointerEvent<HTMLDivElement>) => {
    const [sx, sy] = local(e);
    const p = toDesign(sx, sy);
    boxRef.current!.setPointerCapture(e.pointerId);
    if (tool === "pan" || spacePan || e.button === 1) {
      setGesture({ kind: "pan", sx, sy, view });
      return;
    }
    if (e.button !== 0) return;
    const snapOn = e.metaKey || e.ctrlKey;

    // ---- Drawing tools ----
    if (tool === "line" || tool === "polygon" || tool === "column" || tool === "hole") {
      const pts = draft?.kind === "points" ? draft.pts : [];
      if (e.detail >= 2 && pts.length) {
        finishDraft();
        return;
      }
      if ((tool === "polygon" || tool === "hole") && pts.length >= 3) {
        const [fx, fy] = sp(pts[0], view);
        if (Math.hypot(fx - sx, fy - sy) < 9) {
          finishDraft();
          return;
        }
      }
      const q = snap(p, tool === "column" ? pts[pts.length - 2] : pts[pts.length - 1], snapOn);
      setDraft({ kind: "points", tool, pts: [...pts, q] });
      return;
    }
    if (tool === "pen") {
      setDraft({ kind: "pen", pts: [p] });
      return;
    }
    if (tool === "circle" || tool === "rect") {
      setDraft({ kind: "box", tool, a: p, b: p, square: e.shiftKey, centre: e.altKey });
      return;
    }
    if (tool === "text") {
      onText(p);
      return;
    }
    if (tool === "magic") {
      if (!bd || !bdPixels.current) {
        toast("Add a tracing image first (Design panel → Tracing image), then click an area.");
        return;
      }
      const shape = regionAt(bd, bdPixels.current, p[0], p[1], tolerance);
      if (!shape) toast("Click on a coloured area of the tracing image.");
      else onCreate(shape);
      return;
    }

    // ---- Stitch angle ----
    if (tool === "angle") {
      let ids = selected.filter((x) => x.kind === "fill" && !x.locked).map((x) => x.id);
      if (!ids.length) {
        const hit = hitShape(sx, sy);
        if (hit?.kind === "fill" && !hit.locked) {
          ids = [hit.id];
          setSelection(ids);
        }
      }
      if (!ids.length) {
        toast("Start the line on a fill, or select fills first. Satin columns turn with their rails instead.");
        return;
      }
      setGesture({ kind: "angle", a: p, b: p, ids });
      return;
    }

    // ---- Reshape ----
    if (tool === "reshape") {
      const node = hitNode(sx, sy);
      if (editing && node) {
        setActiveNode({ id: editing.id, ...node });
        setGesture({ kind: "node", id: editing.id, ...node, sx, sy, start: p, moved: false, base: design });
        return;
      }
      if (editing && !editing.locked) {
        const edge = nearestEdge(editing, p);
        if (edge && edge.d * view.scale < 6) {
          // Insert a point on the edge and start dragging it.
          const groups = shapeNodes(editing).map((g) => g.slice());
          const lerp = (a: Pt, b: Pt): Pt => [a[0] + (b[0] - a[0]) * edge.t, a[1] + (b[1] - a[1]) * edge.t];
          if (editing.kind === "column") {
            for (const g of groups) g.splice(edge.i + 1, 0, lerp(g[edge.i], g[edge.i + 1]));
          } else {
            const g = groups[edge.g];
            g.splice(edge.i + 1, 0, lerp(g[edge.i], g[(edge.i + 1) % g.length]));
          }
          store.beginGesture();
          const next: Design = { ...design, shapes: design.shapes.map((s) => (s.id === editing.id ? withNodes(s, groups) : s)) };
          store.setLive(next);
          setActiveNode({ id: editing.id, g: edge.g, i: edge.i + 1 });
          setGesture({ kind: "node", id: editing.id, g: edge.g, i: edge.i + 1, sx, sy, start: p, moved: true, base: next });
          return;
        }
      }
      const hit = hitShape(sx, sy);
      setSelection(hit ? [hit.id] : []);
      setActiveNode(null);
      return;
    }

    // ---- Select ----
    const ids = new Set(selection);
    const h = hitHandle(sx, sy);
    if (h && selBox) {
      store.beginGesture();
      if (h === "rot") {
        const center: Pt = [(selBox.minX + selBox.maxX) / 2, (selBox.minY + selBox.maxY) / 2];
        setGesture({ kind: "rotate", center, a0: Math.atan2(p[1] - center[1], p[0] - center[0]), base: design, ids });
      } else {
        setGesture({ kind: "scale", handle: h, box: selBox, base: design, ids });
      }
      return;
    }
    const hit = hitShape(sx, sy);
    if (hit) {
      let next = selection;
      // Clicking any member of a group picks the whole group.
      const unit = hit.group ? design.shapes.filter((s) => s.group === hit.group).map((s) => s.id) : [hit.id];
      if (e.shiftKey) {
        setSelection(ids.has(hit.id) ? selection.filter((i) => !unit.includes(i)) : [...new Set([...selection, ...unit])]);
        return;
      }
      if (!ids.has(hit.id)) {
        next = unit;
        setSelection(next);
      }
      if (e.detail >= 2) {
        // Double-click: edit text, or edit a shape's points.
        setSelection([hit.id]);
        if (hit.kind === "fill" && hit.text) {
          setTimeout(() => (document.querySelector("[data-text-input]") as HTMLTextAreaElement | null)?.focus(), 50);
          return;
        }
        setTool("reshape");
        return;
      }
      const movable = design.shapes.filter((s) => next.includes(s.id) && !s.locked);
      if (movable.length) setGesture({ kind: "move", sx, sy, start: p, base: design, ids: new Set(movable.map((s) => s.id)), moved: false });
      return;
    }
    if (!e.shiftKey) setSelection([]);
    setGesture({ kind: "marquee", sx, sy, cx: sx, cy: sy, base: e.shiftKey ? selection : [] });
  };

  const onPointerMove = (e: RPointerEvent<HTMLDivElement>) => {
    const [sx, sy] = local(e);
    const p = toDesign(sx, sy);
    const g = gesture;

    if (draft) {
      if (draft.kind === "pen" && e.buttons & 1) {
        const last = draft.pts[draft.pts.length - 1];
        if (Math.hypot(p[0] - last[0], p[1] - last[1]) * view.scale > 2) setDraft({ ...draft, pts: [...draft.pts, p] });
      } else if (draft.kind === "box" && e.buttons & 1) {
        setDraft({ ...draft, b: p, square: e.shiftKey, centre: e.altKey });
      } else if (draft.kind === "points") {
        const pts = draft.pts;
        setCursorPt(snap(p, draft.tool === "column" ? pts[pts.length - 2] : pts[pts.length - 1], e.metaKey || e.ctrlKey));
      }
    } else if (drawing) setCursorPt(p);

    if (!g) {
      if (tool === "pan" || spacePan) return setCursor("grab");
      if (drawing) return setCursor(tool === "magic" ? "cell" : tool === "text" ? "text" : "crosshair");
      if (tool === "angle") return setCursor("crosshair");
      if (tool === "reshape") {
        if (hitNode(sx, sy)) return setCursor("move");
        const edge = editing && nearestEdge(editing, p);
        if (edge && edge.d * view.scale < 6) return setCursor("copy");
        const hit = hitShape(sx, sy);
        setHover(hit?.id ?? null);
        return setCursor(hit ? "pointer" : "default");
      }
      const h = hitHandle(sx, sy);
      if (h) {
        setHover(null);
        return setCursor(HANDLE_CURSOR[h]);
      }
      const hit = hitShape(sx, sy);
      setHover(hit?.id ?? null);
      return setCursor(hit ? (hit.locked ? "not-allowed" : "move") : "default");
    }

    if (g.kind === "angle") {
      let b = p;
      if (e.shiftKey) {
        // Snap to 15° steps.
        const len = Math.hypot(p[0] - g.a[0], p[1] - g.a[1]);
        const ang = Math.round(Math.atan2(p[1] - g.a[1], p[0] - g.a[0]) / (Math.PI / 12)) * (Math.PI / 12);
        b = [g.a[0] + Math.cos(ang) * len, g.a[1] + Math.sin(ang) * len];
      }
      setGesture({ ...g, b });
      return;
    }
    if (g.kind === "pan") {
      setView({ ...g.view, ox: g.view.ox + sx - g.sx, oy: g.view.oy + sy - g.sy });
      return;
    }
    if (g.kind === "marquee") {
      setGesture({ ...g, cx: sx, cy: sy });
      const [ax, ay] = toDesign(Math.min(g.sx, sx), Math.min(g.sy, sy));
      const [bx, by] = toDesign(Math.max(g.sx, sx), Math.max(g.sy, sy));
      const inBox = design.shapes
        .filter((s) => {
          if (!s.visible) return false;
          const b = shapeBox(s);
          return b.minX < bx && b.maxX > ax && b.minY < by && b.maxY > ay;
        })
        .map((s) => s.id);
      const groups = new Set(design.shapes.filter((s) => inBox.includes(s.id) && s.group).map((s) => s.group));
      const withGroups = design.shapes.filter((s) => s.group && groups.has(s.group)).map((s) => s.id);
      setSelection([...new Set([...g.base, ...inBox, ...withGroups])]);
      return;
    }
    if (g.kind === "node") {
      if (!g.moved && Math.hypot(sx - g.sx, sy - g.sy) < 3) return;
      if (!g.moved) {
        store.beginGesture();
        setGesture({ ...g, moved: true });
      }
      const base = g.base.shapes.find((s) => s.id === g.id);
      if (!base || base.locked) return;
      const groups = shapeNodes(base).map((x) => x.slice());
      const orig = groups[g.g][g.i];
      groups[g.g][g.i] = [orig[0] + p[0] - g.start[0], orig[1] + p[1] - g.start[1]];
      store.setLive({ ...g.base, shapes: g.base.shapes.map((s) => (s.id === g.id ? withNodes(s, groups) : s)) });
      return;
    }
    if (g.kind === "move") {
      if (!g.moved && Math.hypot(sx - g.sx, sy - g.sy) < 3) return;
      if (!g.moved) {
        store.beginGesture();
        setGesture({ ...g, moved: true });
      }
      let dx = p[0] - g.start[0];
      let dy = p[1] - g.start[1];
      if (e.shiftKey) {
        if (Math.abs(dx) > Math.abs(dy)) dy = 0;
        else dx = 0;
      }
      applyLive(g.base, g.ids, translate(dx, dy));
      return;
    }
    if (g.kind === "rotate") {
      let a = Math.atan2(p[1] - g.center[1], p[0] - g.center[0]) - g.a0;
      if (e.shiftKey) a = Math.round(a / (Math.PI / 12)) * (Math.PI / 12);
      applyLive(g.base, g.ids, rotateAbout(a, g.center[0], g.center[1]), a);
      return;
    }
    if (g.kind === "scale") {
      const b = g.box;
      const h = g.handle;
      const fromCenter = e.altKey;
      const cx = (b.minX + b.maxX) / 2;
      const cy = (b.minY + b.maxY) / 2;
      const fx = fromCenter ? cx : h.includes("w") ? b.maxX : b.minX;
      const fy = fromCenter ? cy : h.includes("n") ? b.maxY : b.minY;
      const k = fromCenter ? 2 : 1;
      let sxF = h === "n" || h === "s" ? 1 : (Math.abs(p[0] - fx) * k) / (b.maxX - b.minX || 1);
      let syF = h === "e" || h === "w" ? 1 : (Math.abs(p[1] - fy) * k) / (b.maxY - b.minY || 1);
      if (h.length === 2 && !e.shiftKey) sxF = syF = Math.max(sxF, syF);
      applyLive(g.base, g.ids, scaleAbout(Math.max(0.02, sxF), Math.max(0.02, syF), fx, fy));
    }
  };

  const onPointerUp = () => {
    if (draft && (draft.kind === "pen" || draft.kind === "box")) finishDraft();
    const g = gesture;
    setGesture(null);
    if (!g) return;
    if (g.kind === "angle") {
      const dx = g.b[0] - g.a[0], dy = g.b[1] - g.a[1];
      if (Math.hypot(dx, dy) * view.scale < 8) return;
      const angle = Math.round((((Math.atan2(dy, dx) * 180) / Math.PI) % 180 + 180) % 180);
      store.updateShapes(g.ids, (x) => (x.kind === "fill" ? { ...x, fill: { ...x.fill, angle } } : x));
      return;
    }
    if ((g.kind === "move" || g.kind === "node") && !g.moved) return;
    if (g.kind === "move" || g.kind === "scale" || g.kind === "rotate" || g.kind === "node") store.endGesture();
  };

  // ---- Wheel zoom ----
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      const mx = e.clientX - r.left;
      const my = e.clientY - r.top;
      const f = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015));
      setView((v) => {
        const scale = Math.min(80, Math.max(0.3, v.scale * f));
        const k = scale / v.scale;
        return { scale, ox: mx - (mx - v.ox) * k, oy: my - (my - v.oy) * k };
      });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [setView]);

  const hovered = !drawing && hover && !selection.includes(hover) ? design.shapes.find((s) => s.id === hover) : null;
  const effectiveCursor = gesture?.kind === "pan" ? "grabbing" : tool === "pan" || spacePan ? "grab" : cursor;
  const holeShape = tool === "hole" ? design.shapes.find((s) => s.id === holeTarget) : null;

  // ---- Draft preview ----
  let draftEl: ReactNode = null;
  if (draft?.kind === "points") {
    const pts = draft.pts;
    if (draft.tool === "column") {
      const left = pts.filter((_, i) => i % 2 === 0);
      const right = pts.filter((_, i) => i % 2 === 1);
      const rungs = [];
      for (let i = 0; i < right.length; i++) {
        const [ax, ay] = sp(left[i], view);
        const [bx, by] = sp(right[i], view);
        rungs.push(<line key={i} x1={ax} y1={ay} x2={bx} y2={by} stroke="#ff5a36" strokeWidth={1} strokeDasharray="3 3" />);
      }
      const next = cursorPt ? (pts.length % 2 === 0 ? [...left, cursorPt] : left) : left;
      const nextR = cursorPt && pts.length % 2 === 1 ? [...right, cursorPt] : right;
      draftEl = (
        <>
          <path d={ringPath(next, false, view)} fill="none" stroke={drawColor} strokeWidth={2} />
          <path d={ringPath(nextR, false, view)} fill="none" stroke={drawColor} strokeWidth={2} />
          {rungs}
        </>
      );
    } else {
      const withCursor = cursorPt ? [...pts, cursorPt] : pts;
      draftEl = <path d={ringPath(withCursor, draft.tool !== "line", view)} fill={draft.tool === "line" ? "none" : `${drawColor}33`} stroke={drawColor} strokeWidth={2} />;
    }
    draftEl = (
      <>
        {draftEl}
        {pts.map((q, i) => {
          const [x, y] = sp(q, view);
          return <circle key={i} cx={x} cy={y} r={i === 0 ? 5 : 3.5} fill={i === 0 ? "#fff" : drawColor} stroke="#17151f" strokeWidth={1.2} />;
        })}
      </>
    );
  } else if (draft?.kind === "pen") {
    draftEl = <path d={ringPath(draft.pts, false, view)} fill="none" stroke={drawColor} strokeWidth={2} />;
  } else if (draft?.kind === "box") {
    let [x0, y0] = draft.a;
    let [x1, y1] = draft.b;
    if (draft.square) {
      const m = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
      x1 = x0 + Math.sign(x1 - x0 || 1) * m;
      y1 = y0 + Math.sign(y1 - y0 || 1) * m;
    }
    if (draft.centre) {
      x0 = 2 * draft.a[0] - x1;
      y0 = 2 * draft.a[1] - y1;
    }
    const [a, b] = [sp([Math.min(x0, x1), Math.min(y0, y1)], view), sp([Math.max(x0, x1), Math.max(y0, y1)], view)];
    draftEl = (
      <>
        {draft.tool === "rect" ? (
          <rect x={a[0]} y={a[1]} width={b[0] - a[0]} height={b[1] - a[1]} fill={`${drawColor}33`} stroke={drawColor} strokeWidth={2} />
        ) : (
          <ellipse cx={(a[0] + b[0]) / 2} cy={(a[1] + b[1]) / 2} rx={(b[0] - a[0]) / 2} ry={(b[1] - a[1]) / 2} fill={`${drawColor}33`} stroke={drawColor} strokeWidth={2} />
        )}
        <text x={b[0] + 8} y={b[1] + 14} fontSize={11} fill="#17151f">
          {Math.abs(x1 - x0).toFixed(1)} × {Math.abs(y1 - y0).toFixed(1)} mm
        </text>
      </>
    );
  }

  return (
    <div
      ref={boxRef}
      className="fabric relative h-full w-full touch-none select-none overflow-hidden"
      style={{ cursor: effectiveCursor }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerLeave={() => {
        if (!gesture) setHover(null);
        setCursorPt(null);
      }}
      onContextMenu={(e) => e.preventDefault()}
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      <svg className="pointer-events-none absolute inset-0" width={size.w} height={size.h}>
        {showOutlines &&
          design.shapes.filter((s) => s.visible).map((s) => <path key={s.id} d={shapePath(s, view)} fill="none" stroke="rgba(23,21,31,0.55)" strokeWidth={1} />)}
        {hovered && <path d={shapePath(hovered, view)} fill="none" stroke="#ff5a36" strokeWidth={1.5} opacity={0.7} />}
        {holeShape && <path d={shapePath(holeShape, view)} fill="rgba(255,90,54,0.06)" stroke="#ff5a36" strokeWidth={1.5} strokeDasharray="5 3" />}
        {!drawing &&
          selected
            .filter((s) => s.visible)
            .slice(0, 400)
            .map((s) => <path key={s.id} d={shapePath(s, view)} fill="none" stroke="#ff5a36" strokeWidth={1.5} strokeDasharray={tool === "reshape" ? undefined : "5 3"} />)}

        {/* Satin column rungs while reshaping, so the pairing is visible */}
        {editing?.kind === "column" &&
          editing.rails[0].map((l, i) => {
            const r = editing.rails[1][i];
            if (!r) return null;
            const [ax, ay] = sp(l, view);
            const [bx, by] = sp(r, view);
            return <line key={i} x1={ax} y1={ay} x2={bx} y2={by} stroke="#ff5a36" strokeWidth={1} strokeDasharray="3 3" />;
          })}

        {/* Reshape nodes */}
        {editing &&
          shapeNodes(editing).map((grp, g) =>
            grp.map((q, i) => {
              const [x, y] = sp(q, view);
              const on = activeNode && activeNode.id === editing.id && activeNode.g === g && activeNode.i === i;
              return <rect key={`${g}-${i}`} x={x - 3.5} y={y - 3.5} width={7} height={7} fill={on ? "#ff5a36" : "#fff"} stroke="#17151f" strokeWidth={1.2} />;
            }),
          )}

        {/* Transform box */}
        {selBox && tool === "select" && (
          <rect
            x={sp([selBox.minX, 0], view)[0]}
            y={sp([0, selBox.minY], view)[1]}
            width={(selBox.maxX - selBox.minX) * view.scale}
            height={(selBox.maxY - selBox.minY) * view.scale}
            fill="none"
            stroke={canTransform ? "#17151f" : "#999"}
            strokeWidth={1}
            strokeDasharray={canTransform ? undefined : "4 3"}
          />
        )}
        {handles.length > 0 && <line x1={handles[1].x} y1={handles[1].y} x2={handles[8].x} y2={handles[8].y} stroke="#17151f" strokeWidth={1} />}
        {handles.map((h) =>
          h.h === "rot" ? (
            <circle key={h.h} cx={h.x} cy={h.y} r={5.5} fill="#ff5a36" stroke="#fff" strokeWidth={1.5} />
          ) : (
            <rect key={h.h} x={h.x - 4.5} y={h.y - 4.5} width={9} height={9} fill="#fff" stroke="#17151f" strokeWidth={1.2} />
          ),
        )}
        {gesture?.kind === "marquee" && (
          <rect
            x={Math.min(gesture.sx, gesture.cx)}
            y={Math.min(gesture.sy, gesture.cy)}
            width={Math.abs(gesture.cx - gesture.sx)}
            height={Math.abs(gesture.cy - gesture.sy)}
            fill="rgba(255,90,54,0.08)"
            stroke="#ff5a36"
            strokeDasharray="4 3"
          />
        )}
        {selBox && (gesture?.kind === "scale" || gesture?.kind === "move") && (
          <text x={sp([selBox.maxX, 0], view)[0] + 8} y={sp([0, selBox.maxY], view)[1] + 16} fontSize={11} fill="#17151f">
            {(selBox.maxX - selBox.minX).toFixed(1)} × {(selBox.maxY - selBox.minY).toFixed(1)} mm
          </text>
        )}
        {draftEl}

        {/* Quality check marks */}
        {marks?.slice(0, 500).map((q, i) => {
          const [x, y] = sp(q, view);
          return <circle key={i} cx={x} cy={y} r={Math.max(10, view.scale * 1.5)} fill="rgba(220,38,38,0.15)" stroke="#dc2626" strokeWidth={2} />;
        })}

        {/* Stitch angle line */}
        {gesture?.kind === "angle" &&
          (() => {
            const [ax, ay] = sp(gesture.a, view);
            const [bx, by] = sp(gesture.b, view);
            const len = Math.hypot(bx - ax, by - ay);
            if (len < 2) return null;
            const ux = (bx - ax) / len, uy = (by - ay) / len;
            const deg = Math.round((((Math.atan2(gesture.b[1] - gesture.a[1], gesture.b[0] - gesture.a[0]) * 180) / Math.PI) % 180 + 180) % 180);
            // Rows preview: short parallel ticks either side of the line.
            const ticks = [-2, -1, 1, 2].map((k) => {
              const ox = -uy * k * 10, oy = ux * k * 10;
              return <line key={k} x1={ax + ox} y1={ay + oy} x2={bx + ox} y2={by + oy} stroke="#ff5a36" strokeWidth={1} opacity={0.35} />;
            });
            return (
              <>
                {ticks}
                <line x1={ax} y1={ay} x2={bx} y2={by} stroke="#ff5a36" strokeWidth={2} />
                <path d={`M${bx} ${by} L${bx - ux * 10 - uy * 5} ${by - uy * 10 + ux * 5} L${bx - ux * 10 + uy * 5} ${by - uy * 10 - ux * 5} Z`} fill="#ff5a36" />
                <text x={bx + 10} y={by + 4} fontSize={12} fontWeight={600} fill="#17151f">{deg}°</text>
              </>
            );
          })()}
      </svg>
    </div>
  );
}
