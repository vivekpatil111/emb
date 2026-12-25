"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { compileDesign } from "@/lib/embroidery/compile";
import { checkQuality } from "@/lib/embroidery/quality";
import { emptyDesign, HOOPS, newId, transformShape, type Backdrop, type Design, type FillShape, type Shape, type TextSpec } from "@/lib/embroidery/design";
import { ensureFont, textRings } from "@/lib/embroidery/lettering";
import { FONTS } from "./fonts";
import { writeDST } from "@/lib/embroidery/formats/dst";
import { writeEXP } from "@/lib/embroidery/formats/exp";
import { writePES } from "@/lib/embroidery/formats/pes";
import { translate } from "@/lib/embroidery/geometry";
import { fitView, renderDesign, type View } from "@/lib/embroidery/render";
import type { ColourMap } from "@/lib/embroidery/autodigitize";
import { DEFAULT_SETTINGS, type DigitizeSettings, type WorkerRequest, type WorkerResponse } from "@/lib/embroidery/types";
import AutoDigitizeDialog, { type AutoDigitizeRequest } from "./AutoDigitizeDialog";
import Canvas, { DRAW_TOOLS, type Tool } from "./Canvas";
import LayersPanel from "./LayersPanel";
import PropertiesPanel from "./PropertiesPanel";
import { SAMPLE_IMAGE } from "./sample";
import { IconButton, Spinner } from "./ui";
import { useDesign } from "./useDesign";

const STORAGE_KEY = "loomiq:design:v1";
/**
 * Auto digitize looks at the image at about stitch resolution (0.25 mm per
 * pixel): finer detail cannot be sewn and only breaks areas into fragments.
 * Line art is the exception: thin lines close together merge at that scale,
 * so a finer copy goes along and is used when the image is mostly lines.
 */
const workSize = (sizeMm: number, mmPerPx = 0.25) => Math.round(Math.min(1200, Math.max(300, sizeMm / mmPerPx)));
const workImages = (img: HTMLImageElement, sizeMm: number) => {
  const image = imageToData(img, workSize(sizeMm));
  const fine = imageToData(img, workSize(sizeMm, 0.19));
  return { image, fine: fine.width > image.width ? fine : undefined };
};
type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
const BASE_SCALE = 3; // px per mm shown as "100%"

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not read that image."));
    img.src = src;
  });
}

function imageToData(img: HTMLImageElement, max: number): ImageData {
  const iw = img.naturalWidth || 600;
  const ih = img.naturalHeight || 600;
  const s = Math.min(1.5, max / Math.max(iw, ih));
  const w = Math.max(1, Math.round(iw * s));
  const h = Math.max(1, Math.round(ih * s));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h);
}

/** Shrink an image for use as a tracing backdrop (kept small for autosave). */
function backdropSrc(img: HTMLImageElement): string {
  const s = Math.min(1, 1000 / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round((img.naturalWidth || 600) * s));
  c.height = Math.max(1, Math.round((img.naturalHeight || 600) * s));
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL("image/webp", 0.85);
}

function download(bytes: Uint8Array | Blob, name: string) {
  const blob = bytes instanceof Blob ? bytes : new Blob([bytes as BlobPart], { type: "application/octet-stream" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function fileSafe(name: string) {
  return name.replace(/[^\w\- ]+/g, "").trim().replace(/\s+/g, "-") || "design";
}

const ic = (d: string, fill = false) => (
  <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden>
    <path d={d} fill={fill ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round" />
  </svg>
);

const TOOLS: [Tool, string, ReactNode][] = [
  ["line", "Line (1)", ic("M2 13 L7 5 L14 9")],
  ["polygon", "Shape (2)", ic("M3 4 L13 2 L14 11 L6 14 Z")],
  ["column", "Satin column (3)", ic("M3 13 L5 3 M6 13 L8 3 M9 13 L11 3 M12 13 L14 3")],
  ["pen", "Pen (4)", ic("M2 12 C 5 2, 8 14, 14 4")],
  ["circle", "Circle (5)", ic("M8 2.5 A5.5 5.5 0 1 1 7.99 2.5 Z")],
  ["rect", "Rectangle (6)", ic("M2.5 3.5 H13.5 V12.5 H2.5 Z")],
  ["text", "Text (T)", ic("M3 3.5 H13 M8 3.5 V13 M6 13 H10")],
  ["angle", "Stitch angle (D)", ic("M2 14 L14 2 M2 9 L9 2 M7 14 L14 7 M11 2 H14 V5")],
  ["magic", "Click to stitch (7)", ic("M3 13 L10 6 M11 2 V4 M14 5 H12 M13 2.5 L11.8 3.7 M9 3 L10 4.5 M12.5 7 L11 8")],
];

const TOOL_HINTS: Partial<Record<Tool, string>> = {
  line: "Click to add points. Double-click or Enter to finish. ⌘ snaps angles.",
  polygon: "Click to add corners. Click the first point, double-click or Enter to close.",
  column: "Click left, then right, for each pair across the column. Enter to finish.",
  pen: "Drag to draw. End near the start for a filled shape.",
  circle: "Drag to draw. Shift for a circle, Alt from the centre.",
  rect: "Drag to draw. Shift for a square, Alt from the centre.",
  text: "Click where the text should go, then type in the panel on the right.",
  magic: "Click an area of the tracing image to turn it into a fill.",
  hole: "Draw the hole inside the shape. Click the first point or Enter to cut it.",
  reshape: "Drag points to move them. Click an edge to add one. Delete removes the red point.",
  angle: "Drag across a fill in the direction the stitches should run. Shift snaps to 15°. Selected fills all change.",
};

export default function Editor() {
  const store = useDesign();
  const { design, selection, selected, setSelection, undo, redo } = store;
  const plan = useMemo(() => compileDesign(design), [design]);
  const issues = useMemo(() => checkQuality(design, plan), [design, plan]);
  const [showIssues, setShowIssues] = useState(false);
  const marks = useMemo(() => (showIssues ? issues.flatMap((i) => i.at) : undefined), [issues, showIssues]);

  const [view, setView] = useState<View>({ scale: BASE_SCALE, ox: 400, oy: 300 });
  const size = useRef({ w: 800, h: 600, measured: false });
  const pendingFit = useRef<Design | null>(null);
  const [tool, setTool] = useState<Tool>("select");
  const [spacePan, setSpacePan] = useState(false);
  const [showOutlines, setShowOutlines] = useState(false);
  const [showJumps, setShowJumps] = useState(false);
  const [realistic, setRealistic] = useState(true);
  const [playPos, setPlayPos] = useState<number | null>(null);
  const [exportOpen, setExportOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [digitizeSettings, setDigitizeSettings] = useState<DigitizeSettings>(DEFAULT_SETTINGS);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const loaded = useRef(false);
  const [drawColor, setDrawColor] = useState("#1f3a5f");
  const [tolerance, setTolerance] = useState(40);
  const [holeTarget, setHoleTarget] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const canvasKeys = useRef<((e: KeyboardEvent) => boolean) | null>(null);
  const backdropInput = useRef<HTMLInputElement>(null);
  const toast = useCallback((m: string) => setToastMsg(m), []);
  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3500);
    return () => clearTimeout(t);
  }, [toastMsg]);

  // ---- View ----
  const fitTo = useCallback((d: Design) => {
    if (!size.current.measured) {
      pendingFit.current = d;
      return;
    }
    const { w, h } = size.current;
    const p = compileDesign(d);
    if (p.stitches.length) setView(fitView(p, w, h, 72));
    else {
      const hoop = HOOPS[d.hoop];
      setView({ scale: Math.min((w - 96) / hoop.w, (h - 96) / hoop.h), ox: w / 2, oy: h / 2 });
    }
  }, []);
  const onSize = useCallback(
    (w: number, h: number) => {
      size.current = { w, h, measured: true };
      if (pendingFit.current) {
        const d = pendingFit.current;
        pendingFit.current = null;
        fitTo(d);
      }
    },
    [fitTo],
  );
  const zoomBy = useCallback((f: number) => {
    setView((v) => {
      const { w, h } = size.current;
      const scale = Math.min(80, Math.max(0.3, v.scale * f));
      const k = scale / v.scale;
      return { scale, ox: w / 2 - (w / 2 - v.ox) * k, oy: h / 2 - (h / 2 - v.oy) * k };
    });
  }, []);

  // ---- Auto digitize worker ----
  const workerRef = useRef<Worker | null>(null);
  const reqId = useRef(0);
  const waiting = useRef(new Map<number, (r: WorkerResponse) => void>());
  /** Send one job to the worker; resolves with its answer. */
  const ask = useCallback((req: DistributiveOmit<WorkerRequest, "id">): Promise<WorkerResponse> => {
    const id = ++reqId.current;
    return new Promise((resolve) => {
      waiting.current.set(id, resolve);
      workerRef.current?.postMessage({ ...req, id } as WorkerRequest);
    });
  }, []);
  /** Only the latest auto digitize run may change the design. */
  const latestRun = useRef(0);

  const applyShapes = useCallback(
    (shapes: Design["shapes"], mode: "replace" | "add", name: string, backdrop: Backdrop | null) => {
      if (mode === "replace") {
        store.update((d) => {
          const next: Design = { ...d, name, shapes, backdrop: backdrop ?? d.backdrop };
          fitTo(next);
          return next;
        });
        setSelection([]);
      } else {
        store.update((d) => ({ ...d, shapes: [...d.shapes, ...shapes], backdrop: backdrop ?? d.backdrop }));
        setSelection(shapes.map((s) => s.id));
      }
    },
    [fitTo, setSelection, store],
  );
  // Keeps runAutoDigitize stable: the load effect below must run once only.
  const applyRef = useRef(applyShapes);
  useEffect(() => {
    applyRef.current = applyShapes;
  }, [applyShapes]);
  useEffect(() => {
    const w = new Worker(new URL("../../lib/embroidery/autodigitize.worker.ts", import.meta.url), { type: "module" });
    const waits = waiting.current;
    w.onmessage = (e: MessageEvent<WorkerResponse>) => {
      const done = waits.get(e.data.id);
      waits.delete(e.data.id);
      done?.(e.data);
    };
    workerRef.current = w;
    return () => {
      w.terminate();
      waits.clear();
    };
  }, []);

  /** Colour check step: the image's colour regions, and the image itself at the same size. */
  const previewColours = useCallback(
    async (src: string, settings: DigitizeSettings): Promise<{ map: ColourMap; image: ImageData }> => {
      const img = await loadImage(src);
      const full = { ...DEFAULT_SETTINGS, ...settings };
      const { image, fine } = workImages(img, full.sizeMm);
      const res = await ask({ type: "colours", image, fine, settings: full });
      if (!res.ok) throw new Error(res.error);
      if (!res.map) throw new Error("Could not read the colours of this image.");
      // The worker may trace at another size; the colour check needs the image it used.
      return { map: res.map, image: res.image ?? image };
    },
    [ask],
  );

  const runAutoDigitize = useCallback(
    async (r: AutoDigitizeRequest) => {
      const run = ++latestRun.current;
      try {
        setBusy(true);
        setError(null);
        const img = await loadImage(r.src);
        const settings = { ...DEFAULT_SETTINGS, ...r.settings };
        // The digitized shapes are centred on the hoop; place the image the same way.
        const iw = img.naturalWidth || 600;
        const ih = img.naturalHeight || 600;
        const k = settings.sizeMm / Math.max(iw, ih);
        const backdrop: Backdrop | null = r.keepBackdrop
          ? { src: backdropSrc(img), x: (-iw * k) / 2, y: (-ih * k) / 2, w: iw * k, h: ih * k, opacity: 0.35, visible: true }
          : null;
        const res = r.map
          ? await ask({ type: "shapes", map: r.map, settings })
          : await ask({ type: "digitize", ...workImages(img, settings.sizeMm), settings });
        if (run !== latestRun.current) return;
        setBusy(false);
        if (!res.ok) {
          setError(res.error);
          return;
        }
        if (!res.shapes?.length) {
          setError("Nothing to stitch: every colour was removed.");
          return;
        }
        setDialogOpen(false);
        applyRef.current(res.shapes, r.mode, r.name, backdrop);
      } catch (e) {
        if (run !== latestRun.current) return;
        setBusy(false);
        setError(e instanceof Error ? e.message : String(e));
      }
    },
    [ask],
  );

  // ---- Load the saved design (or the sample) once ----
  const resetRef = useRef(store.reset);
  useEffect(() => {
    const t = setTimeout(() => {
      loaded.current = true;
      if (new URLSearchParams(window.location.search).has("sample")) {
        runAutoDigitize({ src: SAMPLE_IMAGE, name: "LoomIQ sample", settings: DEFAULT_SETTINGS, mode: "replace", keepBackdrop: false });
        return;
      }
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        const d = raw ? ({ ...emptyDesign(), ...JSON.parse(raw) } as Design) : null;
        if (d && Array.isArray(d.shapes)) {
          resetRef.current(d);
          fitTo(d);
          return;
        }
      } catch {
        /* ignore a corrupt save */
      }
      fitTo(emptyDesign());
    }, 0);
    return () => clearTimeout(t);
  }, [fitTo, runAutoDigitize]);

  // ---- Autosave ----
  const [saveState, setSaveState] = useState<"saved" | "failed" | null>(null);
  useEffect(() => {
    if (!loaded.current) return;
    const t = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(design));
        setSaveState("saved");
      } catch {
        setSaveState("failed");
      }
    }, 600);
    return () => clearTimeout(t);
  }, [design]);

  // ---- Sew-out playback ----
  const playing = playPos !== null;
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const total = plan.stitches.length;
    const perFrame = Math.max(8, Math.round(total / 600));
    const tick = () => {
      setPlayPos((p) => (p === null ? null : p + perFrame >= total ? null : p + perFrame));
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, plan]);

  // ---- Keyboard shortcuts ----
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]") || dialogOpen) return;
      if (canvasKeys.current?.(e)) {
        e.preventDefault();
        return;
      }
      const mod = e.metaKey || e.ctrlKey;
      const k = e.key.toLowerCase();
      if (k === " ") {
        e.preventDefault();
        setSpacePan(true);
      } else if (mod && k === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if (mod && k === "y") {
        e.preventDefault();
        redo();
      } else if (mod && k === "g") {
        e.preventDefault();
        if (e.shiftKey) {
          const groups = new Set(store.selected.map((s) => s.group).filter(Boolean));
          store.update((d) => ({ ...d, shapes: d.shapes.map((s) => (s.group && groups.has(s.group) ? { ...s, group: undefined } : s)) }));
        } else if (selection.length > 1) {
          const g = newId();
          store.updateShapes(selection, (s) => ({ ...s, group: g }));
        }
      } else if (mod && k === "d") {
        e.preventDefault();
        store.duplicateShapes(selection);
      } else if (mod && k === "a") {
        e.preventDefault();
        setSelection(design.shapes.filter((s) => s.visible).map((s) => s.id));
      } else if (mod && k === "l") {
        e.preventDefault();
        const lock = selected.some((s) => !s.locked);
        store.updateShapes(selection, (s) => ({ ...s, locked: lock }));
      } else if (mod && k === "0") {
        e.preventDefault();
        fitTo(design);
      } else if (mod) {
        return;
      } else if (k === "delete" || k === "backspace") {
        e.preventDefault();
        store.deleteShapes(selection);
      } else if (k === "escape") {
        setSelection([]);
        setPlayPos(null);
      } else if (k.startsWith("arrow") && selection.length) {
        e.preventDefault();
        const st = e.shiftKey ? 5 : 0.5;
        const dx = k === "arrowleft" ? -st : k === "arrowright" ? st : 0;
        const dy = k === "arrowup" ? -st : k === "arrowdown" ? st : 0;
        store.updateShapes(selection, (s) => (s.locked ? s : transformShape(s, translate(dx, dy))));
      } else if (k === "v" && e.shiftKey) setShowOutlines((v) => !v);
      else if (k === "v") setTool("select");
      else if (k === "h") setTool("pan");
      else if (k === "r") setTool("reshape");
      else if (k === "t") setTool("text");
      else if (k === "d") setTool("angle");
      else if (k >= "1" && k <= "7") setTool((["line", "polygon", "column", "pen", "circle", "rect", "magic"] as Tool[])[Number(k) - 1]);
      else if (k === "=" || k === "+") zoomBy(1.25);
      else if (k === "-") zoomBy(0.8);
      else if (k === "a") setDialogOpen(true);
    };
    const onUp = (e: KeyboardEvent) => {
      if (e.key === " ") setSpacePan(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onUp);
    };
  }, [design, dialogOpen, fitTo, redo, selected, selection, setSelection, store, undo, zoomBy]);

  // ---- Export ----
  const base = fileSafe(design.name);
  const hasStitches = plan.stitches.length > 0;
  const exportPng = () => {
    const c = document.createElement("canvas");
    const { minX, minY, maxX, maxY } = plan.bounds;
    const ratio = (maxX - minX) / Math.max(1, maxY - minY);
    c.width = ratio >= 1 ? 1600 : Math.round(1600 * ratio);
    c.height = ratio >= 1 ? Math.round(1600 / ratio) : 1600;
    renderDesign(c.getContext("2d")!, c.width, c.height, plan, {});
    c.toBlob((b) => b && download(b, `${base}.png`), "image/png");
  };
  const exports: [string, string, () => void][] = [
    ["PES", "Brother, Babylock", () => download(writePES(plan, base), `${base}.pes`)],
    ["DST", "Tajima, Janome, most machines", () => download(writeDST(plan, base), `${base}.dst`)],
    ["EXP", "Melco, Bernina", () => download(writeEXP(plan), `${base}.exp`)],
    ["PNG", "Picture of the stitches", exportPng],
  ];

  const onCreate = useCallback(
    (shape: Shape) => {
      store.update((d) => ({ ...d, shapes: [...d.shapes, shape] }));
      setSelection([shape.id]);
      if (tool !== "magic") setTool("select");
    },
    [setSelection, store, tool],
  );

  const onText = useCallback(
    async (at: [number, number]) => {
      const spec: TextSpec = {
        value: "Text",
        font: FONTS[0].family,
        height: 12,
        bold: true,
        italic: false,
        letterSpacing: 0.4,
        lineSpacing: 1.6,
        align: "center",
        matrix: translate(at[0], at[1]),
      };
      await ensureFont(spec);
      const rings = textRings(spec);
      if (!rings.length) return toast("Could not draw that font. Try another one.");
      const shape: FillShape = {
        id: newId(),
        name: "Text: Text",
        kind: "fill",
        color: drawColor,
        visible: true,
        locked: false,
        rings,
        text: spec,
        // Tatami at 0.4 mm with underlay reads well for lettering.
        fill: { angle: 45, density: 0.4, stitchLength: 3, underlay: true, pattern: "tatami" },
      };
      store.update((d) => ({ ...d, shapes: [...d.shapes, shape] }));
      setSelection([shape.id]);
      setTool("select");
      setTimeout(() => {
        const el = document.querySelector("[data-text-input]") as HTMLTextAreaElement | null;
        el?.focus();
        el?.select();
      }, 60);
    },
    [drawColor, setSelection, store, toast],
  );

  const addBackdropFile = async (file: File | undefined) => {
    if (!file || !file.type.startsWith("image/")) return;
    const url = await new Promise<string>((res) => {
      const r = new FileReader();
      r.onload = () => res(String(r.result));
      r.readAsDataURL(file);
    });
    const img = await loadImage(url);
    const w = 100;
    const h = (w * (img.naturalHeight || 1)) / (img.naturalWidth || 1);
    store.update((d) => ({ ...d, backdrop: { src: backdropSrc(img), x: -w / 2, y: -h / 2, w, h, opacity: 0.5, visible: true } }));
    toast("Tracing image added. Draw over it, or use Click to stitch (7).");
  };

  const newDesign = () => {
    if (design.shapes.length && !window.confirm("Start a new design? (You can undo this.)")) return;
    store.update((d) => ({ ...emptyDesign(), hoop: d.hoop }));
    setSelection([]);
  };

  return (
    <div className="flex h-dvh flex-col bg-paper text-ink">
      {/* Top bar */}
      <header className="flex h-14 shrink-0 items-center gap-2 border-b border-ink/10 bg-white px-3">
        <Link href="/" className="mr-1 flex items-center gap-2 font-display text-lg font-bold">
          <Logo /> <span className="hidden sm:inline">LoomIQ</span>
        </Link>
        <input
          value={design.name}
          onChange={(e) => store.update((d) => ({ ...d, name: e.target.value }))}
          className="w-36 min-w-0 rounded-md px-2 py-1 text-sm font-medium outline-none hover:bg-ink/5 focus:bg-ink/5 md:w-52"
          aria-label="Design name"
        />
        <span className="hidden text-xs text-ink/40 xl:inline">
          {saveState === "saved" ? "Saved in this browser" : saveState === "failed" ? "Too big to autosave" : ""}
        </span>
        <div className="flex items-center">
          <IconButton title="Undo (⌘Z)" onClick={undo} disabled={!store.canUndo}>↶</IconButton>
          <IconButton title="Redo (⌘⇧Z)" onClick={redo} disabled={!store.canRedo}>↷</IconButton>
        </div>
        <div className="mx-auto hidden items-center gap-1 rounded-lg bg-ink/5 p-0.5 text-sm md:flex">
          <button onClick={() => setRealistic(true)} className={`rounded-md px-3 py-1 ${realistic ? "bg-white font-semibold shadow-sm" : "text-ink/60"}`}>Realistic</button>
          <button onClick={() => setRealistic(false)} className={`rounded-md px-3 py-1 ${!realistic ? "bg-white font-semibold shadow-sm" : "text-ink/60"}`}>Plain</button>
        </div>
        <div className="ml-auto flex items-center gap-1 text-sm md:ml-0">
          {busy && (
            <span className="mr-2 flex items-center gap-2 text-ink/60">
              <Spinner /> Digitizing…
            </span>
          )}
          <IconButton title="Zoom out (-)" onClick={() => zoomBy(0.8)}>−</IconButton>
          <button onClick={() => fitTo(design)} className="w-14 rounded-md py-1 tabular-nums hover:bg-ink/5" title="Zoom to fit (⌘0)">
            {Math.round((view.scale / BASE_SCALE) * 100)}%
          </button>
          <IconButton title="Zoom in (+)" onClick={() => zoomBy(1.25)}>+</IconButton>
          <div className="relative ml-2">
            <button disabled={!hasStitches} onClick={() => setExportOpen((o) => !o)} className="rounded-lg bg-coral px-4 py-2 font-semibold text-white hover:brightness-95 disabled:opacity-40">
              Export ▾
            </button>
            {exportOpen && (
              <>
                <div className="fixed inset-0 z-30" onClick={() => setExportOpen(false)} />
                <div className="absolute right-0 z-40 mt-2 w-64 overflow-hidden rounded-xl bg-white py-1 shadow-xl ring-1 ring-ink/10">
                  {exports.map(([f, hint, fn]) => (
                    <button
                      key={f}
                      onClick={() => {
                        fn();
                        setExportOpen(false);
                      }}
                      className="flex w-full items-baseline justify-between gap-3 px-4 py-2 text-left hover:bg-ink/5"
                    >
                      <span className="font-semibold">{f}</span>
                      <span className="truncate text-xs text-ink/50">{hint}</span>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* Tool strip */}
        <nav className="flex w-14 shrink-0 flex-col items-center gap-0.5 overflow-y-auto border-r border-ink/10 bg-white py-2">
          <IconButton title="Select (V)" active={tool === "select"} onClick={() => setTool("select")}>
            <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden>
              <path d="M3 2l9 6-4 1 2 5-2 1-2-5-3 3z" fill="currentColor" />
            </svg>
          </IconButton>
          <IconButton title="Edit points (R)" active={tool === "reshape"} onClick={() => setTool("reshape")}>
            <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden>
              <path d="M3 12 L8 3 L13 12" fill="none" stroke="currentColor" strokeWidth="1.3" />
              <rect x="1.5" y="10.5" width="3" height="3" fill="currentColor" />
              <rect x="6.5" y="1.5" width="3" height="3" fill="currentColor" />
              <rect x="11.5" y="10.5" width="3" height="3" fill="currentColor" />
            </svg>
          </IconButton>
          <IconButton title="Pan (H, or hold Space)" active={tool === "pan"} onClick={() => setTool("pan")}>✋</IconButton>
          <div className="my-1.5 h-px w-8 bg-ink/10" />
          {TOOLS.map(([t, label, icon]) => (
            <IconButton key={t} title={label} active={tool === t} onClick={() => setTool(t)}>
              {icon}
            </IconButton>
          ))}
          <label title="Colour for new shapes" className="relative mt-1 flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg hover:bg-ink/5">
            <span className="h-5 w-5 rounded-full border-2 border-white shadow ring-1 ring-ink/20" style={{ background: drawColor }} />
            <input type="color" value={drawColor} onChange={(e) => setDrawColor(e.target.value)} className="absolute inset-0 cursor-pointer opacity-0" />
          </label>
          <div className="my-1.5 h-px w-8 bg-ink/10" />
          <IconButton title="Auto digitize an image (A)" onClick={() => setDialogOpen(true)} className="text-coral">
            <svg viewBox="0 0 16 16" className="h-5 w-5" aria-hidden>
              <rect x="1.5" y="2.5" width="13" height="11" rx="2" fill="none" stroke="currentColor" strokeWidth="1.4" />
              <path d="M3.5 11l3-3.5 2 2 1.5-1.5 2.5 3" fill="none" stroke="currentColor" strokeWidth="1.4" />
              <circle cx="11" cy="5.5" r="1.2" fill="currentColor" />
            </svg>
          </IconButton>
          <div className="my-2 h-px w-8 bg-ink/10" />
          <IconButton title="Show outlines (⇧V)" active={showOutlines} onClick={() => setShowOutlines((v) => !v)}>◇</IconButton>
          <IconButton title="Show jumps" active={showJumps} onClick={() => setShowJumps((v) => !v)}>⋯</IconButton>
          <IconButton title={playing ? "Stop sew-out" : "Simulate sew-out"} active={playing} disabled={!hasStitches} onClick={() => setPlayPos(playing ? null : 0)}>
            {playing ? "■" : "▶"}
          </IconButton>
          <div className="mt-auto" />
          <IconButton title="New design" onClick={newDesign}>＋</IconButton>
        </nav>

        {/* Sequence */}
        <aside className="hidden w-64 shrink-0 border-r border-ink/10 bg-white lg:block">
          <LayersPanel store={store} />
        </aside>

        {/* Canvas */}
        <main className="relative min-w-0 flex-1">
          <Canvas
            store={store}
            plan={plan}
            view={view}
            setView={setView}
            onSize={onSize}
            tool={tool}
            spacePan={spacePan}
            showOutlines={showOutlines}
            showJumps={showJumps}
            realistic={realistic}
            playPos={playPos}
            setTool={setTool}
            drawColor={drawColor}
            tolerance={tolerance}
            holeTarget={holeTarget}
            keyRef={canvasKeys}
            onCreate={onCreate}
            onText={onText}
            toast={toast}
            marks={marks}
          />
          {(DRAW_TOOLS.includes(tool) || tool === "reshape" || tool === "angle") && (
            <div className="pointer-events-auto absolute inset-x-0 top-3 mx-auto flex w-fit max-w-[90%] items-center gap-3 rounded-full bg-ink px-4 py-2 text-xs text-white shadow-lg">
              <span>{TOOL_HINTS[tool]}</span>
              {tool === "magic" && (
                <label className="flex items-center gap-2 whitespace-nowrap text-white/80">
                  Tolerance
                  <input type="range" min={5} max={120} value={tolerance} onChange={(e) => setTolerance(Number(e.target.value))} className="w-24 accent-coral" />
                </label>
              )}
              <button onClick={() => setTool("select")} className="rounded-full bg-white/15 px-2 py-0.5 hover:bg-white/25">Done</button>
            </div>
          )}
          {toastMsg && (
            <div className="pointer-events-none absolute inset-x-0 bottom-6 mx-auto w-fit max-w-[90%] rounded-lg bg-white px-4 py-2 text-sm shadow-lg ring-1 ring-ink/10">{toastMsg}</div>
          )}
          {design.shapes.length === 0 && !busy && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
              <div className="pointer-events-auto max-w-sm rounded-2xl bg-white/90 p-8 text-center shadow-lg backdrop-blur">
                <h1 className="font-display text-2xl font-bold">Start a design</h1>
                <p className="mt-2 text-sm text-ink/60">Turn an image into editable embroidery shapes, then move, resize and restyle each one.</p>
                <button onClick={() => setDialogOpen(true)} className="mt-5 rounded-xl bg-coral px-5 py-2.5 font-semibold text-white hover:brightness-95">
                  Auto digitize an image
                </button>
              </div>
            </div>
          )}
          {error && !dialogOpen && <div className="absolute inset-x-4 top-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 shadow">{error}</div>}
        </main>

        {/* Properties */}
        <aside className="hidden w-72 shrink-0 overflow-y-auto border-l border-ink/10 bg-white md:block">
          <PropertiesPanel
            store={store}
            plan={plan}
            onEditPoints={() => setTool("reshape")}
            onCutHole={(id) => {
              setHoleTarget(id);
              setTool("hole");
            }}
            onAddBackdrop={() => backdropInput.current?.click()}
            onNotice={toast}
            issues={issues}
            showIssues={showIssues}
            onShowIssues={setShowIssues}
          />
        </aside>
      </div>

      <input ref={backdropInput} type="file" accept="image/*" className="hidden" onChange={(e) => { addBackdropFile(e.target.files?.[0]); e.target.value = ""; }} />
      {dialogOpen && (
        <AutoDigitizeDialog
          settings={digitizeSettings}
          onSettings={setDigitizeSettings}
          hasShapes={design.shapes.length > 0}
          busy={busy}
          error={error}
          onRun={runAutoDigitize}
          onPreview={previewColours}
          onClose={() => {
            setDialogOpen(false);
            setError(null);
          }}
        />
      )}
    </div>
  );
}
