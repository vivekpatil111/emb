"use client";

// Colour check: the step between the image and the shapes. Shows the colour
// regions auto digitize found and lets the user fix them before tracing:
// merge colours, drop a colour to the background, change a thread colour,
// add a missed colour, and repaint areas with a fill or a brush.

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { ColourMap } from "@/lib/embroidery/autodigitize";
import { rgbToLab } from "@/lib/embroidery/segment";
import { Slider } from "./ui";

type Tool = "fill" | "brush" | "erase" | "pick";
type RGB = [number, number, number];

const BG = -1;
const hex = (c: RGB) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const fromHex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];

/** Remove palette entry i; its pixels go to `into` (another entry, or background). */
function dropColour(map: ColourMap, i: number, into: number): ColourMap {
  const labels = new Int32Array(map.labels.length);
  for (let p = 0; p < labels.length; p++) {
    let l = map.labels[p];
    if (l === i) l = into;
    labels[p] = l > i ? l - 1 : l;
  }
  return { ...map, labels, palette: map.palette.filter((_, j) => j !== i) };
}

const TOOLS: { id: Tool; label: string; key: string; hint: string }[] = [
  { id: "fill", label: "Fill", key: "F", hint: "Click an area to give it the chosen colour. Only similar-looking pixels change." },
  { id: "brush", label: "Brush", key: "B", hint: "Paint the chosen colour over the image." },
  { id: "erase", label: "Erase", key: "E", hint: "Paint background: those pixels will not be sewn." },
  { id: "pick", label: "Pick", key: "I", hint: "Click the image to set the chosen thread to that colour." },
];

interface Props {
  image: ImageData;
  map: ColourMap;
  onChange: (m: ColourMap) => void;
  /** Extra settings shown under the thread list. */
  children?: ReactNode;
}

export default function ColourCheck({ image, map, onChange, children }: Props) {
  const { w, h } = map;
  const [tool, setTool] = useState<Tool>("fill");
  const [active, setActive] = useState(0);
  const [checked, setChecked] = useState<number[]>([]);
  const [focus, setFocus] = useState<number | null>(null);
  const [showOriginal, setShowOriginal] = useState(false);
  const [brush, setBrush] = useState(4);
  const [match, setMatch] = useState(20);
  const [cursor, setCursor] = useState<{ x: number; y: number; r: number } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  /** On-screen size of the image: as big as the area allows. */
  const [shown, setShown] = useState<{ w: number; h: number } | null>(null);
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const fit = () => {
      const r = box.getBoundingClientRect();
      const k = Math.min((r.width - 24) / w, (r.height - 24) / h);
      if (k > 0) setShown({ w: Math.floor(w * k), h: Math.floor(h * k) });
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box);
    return () => ro.disconnect();
  }, [w, h]);
  const [history, setHistory] = useState<{ undo: ColourMap[]; redo: ColourMap[] }>({ undo: [], redo: [] });
  /** Labels being painted by the current brush stroke. */
  const stroke = useRef<{ labels: Int32Array; last: [number, number] } | null>(null);

  const lab = useMemo(() => {
    const out = new Float32Array(w * h * 3);
    const cache = new Map<number, [number, number, number]>();
    for (let p = 0; p < w * h; p++) {
      const i = p * 4;
      const key = (image.data[i] << 16) | (image.data[i + 1] << 8) | image.data[i + 2];
      let c = cache.get(key);
      if (!c) cache.set(key, (c = rgbToLab(image.data[i], image.data[i + 1], image.data[i + 2])));
      out[p * 3] = c[0];
      out[p * 3 + 1] = c[1];
      out[p * 3 + 2] = c[2];
    }
    return out;
  }, [image, w, h]);

  const areas = useMemo(() => {
    const a = new Array<number>(map.palette.length).fill(0);
    let ink = 0;
    for (const l of map.labels) if (l >= 0) { a[l]++; ink++; }
    return { a, ink: Math.max(1, ink) };
  }, [map]);

  const commit = useCallback(
    (next: ColourMap) => {
      setHistory((hh) => ({ undo: [...hh.undo.slice(-29), map], redo: [] }));
      onChange(next);
    },
    [map, onChange],
  );
  const undo = useCallback(() => {
    const prev = history.undo[history.undo.length - 1];
    if (!prev) return;
    setHistory((hh) => ({ undo: hh.undo.slice(0, -1), redo: [...hh.redo, map] }));
    onChange(prev);
  }, [history, map, onChange]);
  const redo = useCallback(() => {
    const next = history.redo[history.redo.length - 1];
    if (!next) return;
    setHistory((hh) => ({ undo: [...hh.undo, map], redo: hh.redo.slice(0, -1) }));
    onChange(next);
  }, [history, map, onChange]);

  // Keep the chosen and ticked colours valid when the palette shrinks.
  const activeIdx = active === BG || active < map.palette.length ? active : 0;
  const ticked = checked.filter((i) => i < map.palette.length);

  // ---- Drawing ----
  const draw = useCallback(
    (labels: Int32Array) => {
      const c = canvasRef.current;
      if (!c) return;
      const ctx = c.getContext("2d")!;
      if (showOriginal) {
        ctx.putImageData(image, 0, 0);
        return;
      }
      const out = ctx.createImageData(w, h);
      const pal = map.palette;
      for (let p = 0; p < labels.length; p++) {
        const l = labels[p];
        if (l < 0) continue;
        const i = p * 4;
        out.data[i] = pal[l][0];
        out.data[i + 1] = pal[l][1];
        out.data[i + 2] = pal[l][2];
        out.data[i + 3] = focus === null || focus === l ? 255 : 45;
      }
      ctx.putImageData(out, 0, 0);
    },
    [focus, h, image, map.palette, showOriginal, w],
  );
  useEffect(() => draw(map.labels), [draw, map.labels]);

  // ---- Editing ----
  const pixelAt = (e: React.PointerEvent): [number, number] => {
    const r = canvasRef.current!.getBoundingClientRect();
    return [Math.floor(((e.clientX - r.left) / r.width) * w), Math.floor(((e.clientY - r.top) / r.height) * h)];
  };

  const paint = (labels: Int32Array, x0: number, y0: number, x1: number, y1: number, value: number) => {
    const r = brush / 2;
    const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / Math.max(0.5, r / 2)));
    for (let s = 0; s <= steps; s++) {
      const cx = x0 + ((x1 - x0) * s) / steps;
      const cy = y0 + ((y1 - y0) * s) / steps;
      for (let y = Math.floor(cy - r); y <= Math.ceil(cy + r); y++) {
        if (y < 0 || y >= h) continue;
        for (let x = Math.floor(cx - r); x <= Math.ceil(cx + r); x++) {
          if (x < 0 || x >= w || (x + 0.5 - cx - 0.5) ** 2 + (y + 0.5 - cy - 0.5) ** 2 > r * r + 0.25) continue;
          labels[y * w + x] = value;
        }
      }
    }
  };

  /** Pixels connected to the seed that share its colour region and look like it. */
  const fillFrom = (x: number, y: number, value: number) => {
    const seed = y * w + x;
    const from = map.labels[seed];
    const labels = map.labels.slice();
    const tol2 = match >= 60 ? Infinity : match * match;
    const sl = seed * 3;
    const seen = new Uint8Array(w * h);
    const stack = [seed];
    seen[seed] = 1;
    let changed = 0;
    while (stack.length) {
      const p = stack.pop()!;
      labels[p] = value;
      changed++;
      const px = p % w;
      const nb = [px > 0 ? p - 1 : -1, px < w - 1 ? p + 1 : -1, p - w, p + w];
      for (const q of nb) {
        if (q < 0 || q >= w * h || seen[q] || map.labels[q] !== from) continue;
        const d = (lab[q * 3] - lab[sl]) ** 2 + (lab[q * 3 + 1] - lab[sl + 1]) ** 2 + (lab[q * 3 + 2] - lab[sl + 2]) ** 2;
        if (d > tol2) continue;
        seen[q] = 1;
        stack.push(q);
      }
    }
    if (changed) commit({ ...map, labels });
  };

  const pickAt = (x: number, y: number) => {
    if (activeIdx === BG) return;
    let r = 0, g = 0, b = 0, n = 0;
    for (let yy = y - 1; yy <= y + 1; yy++)
      for (let xx = x - 1; xx <= x + 1; xx++) {
        if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
        const i = (yy * w + xx) * 4;
        if (image.data[i + 3] < 40) continue;
        r += image.data[i];
        g += image.data[i + 1];
        b += image.data[i + 2];
        n++;
      }
    if (!n) return;
    const palette = map.palette.slice();
    palette[activeIdx] = [Math.round(r / n), Math.round(g / n), Math.round(b / n)];
    commit({ ...map, palette });
  };

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return;
    const [x, y] = pixelAt(e);
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    if (tool === "pick") return pickAt(x, y);
    if (tool === "fill") {
      if (map.labels[y * w + x] !== activeIdx) fillFrom(x, y, activeIdx);
      return;
    }
    (e.target as Element).setPointerCapture(e.pointerId);
    const labels = map.labels.slice();
    paint(labels, x, y, x, y, tool === "erase" ? BG : activeIdx);
    stroke.current = { labels, last: [x, y] };
    draw(labels);
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const r = canvasRef.current!.getBoundingClientRect();
    const scale = r.width / w;
    if (tool === "brush" || tool === "erase") setCursor({ x: e.clientX - r.left, y: e.clientY - r.top, r: (brush / 2) * scale });
    const s = stroke.current;
    if (!s) return;
    const [x, y] = pixelAt(e);
    paint(s.labels, s.last[0], s.last[1], x, y, tool === "erase" ? BG : activeIdx);
    s.last = [x, y];
    draw(s.labels);
  };
  const onPointerUp = () => {
    const s = stroke.current;
    stroke.current = null;
    if (s) commit({ ...map, labels: s.labels });
  };

  // ---- Thread list actions ----
  const removeColour = (i: number) => {
    commit(dropColour(map, i, BG));
    setChecked([]);
  };
  const mergeTicked = () => {
    if (ticked.length < 2) return;
    // Keep the biggest area's thread; the others join it.
    const into = ticked.reduce((a, b) => (areas.a[b] > areas.a[a] ? b : a));
    let m = map;
    let target = into;
    for (const i of ticked.filter((i) => i !== into).sort((a, b) => b - a)) {
      m = dropColour(m, i, target);
      if (i < target) target--;
    }
    commit(m);
    setChecked([]);
    setActive(target);
  };
  const addColour = () => {
    const palette = [...map.palette, [233, 30, 99] as RGB];
    commit({ ...map, palette });
    setActive(palette.length - 1);
    setTool("pick");
  };
  const setThread = (i: number, v: string) => {
    const palette = map.palette.slice();
    palette[i] = fromHex(v);
    onChange({ ...map, palette });
  };

  // ---- Keys ----
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select")) return;
      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
        return;
      }
      if (mod) return;
      const hit = TOOLS.find((x) => x.key === e.key.toUpperCase());
      if (hit) setTool(hit.id);
      if (e.key === " ") {
        e.preventDefault();
        setShowOriginal(true);
      }
    };
    const onUp = (e: KeyboardEvent) => e.key === " " && setShowOriginal(false);
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onUp);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onUp);
    };
  }, [redo, undo]);

  const paintColour = tool === "erase" || activeIdx === BG ? null : map.palette[activeIdx];

  return (
    <>
      <div className="flex min-h-0 flex-col gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg bg-ink/5 p-0.5">
            {TOOLS.map((t) => (
              <button
                key={t.id}
                onClick={() => setTool(t.id)}
                title={`${t.label} (${t.key})`}
                className={`rounded-md px-3 py-1.5 text-sm font-medium ${tool === t.id ? "bg-white shadow" : "text-ink/60 hover:text-ink"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <span className="flex items-center gap-1.5 text-sm text-ink/60">
            <span className="h-4 w-4 rounded border border-ink/20" style={paintColour ? { background: hex(paintColour) } : { background: "repeating-conic-gradient(#ddd 0 25%, #fff 0 50%) 0 0/8px 8px" }} />
            {paintColour ? "Chosen colour" : "Background"}
          </span>
          <div className="ml-auto flex gap-1">
            <button onClick={undo} disabled={!history.undo.length} className="rounded-md px-2 py-1 text-sm hover:bg-ink/5 disabled:opacity-30" title="Undo (⌘Z)">↶ Undo</button>
            <button onClick={redo} disabled={!history.redo.length} className="rounded-md px-2 py-1 text-sm hover:bg-ink/5 disabled:opacity-30" title="Redo (⇧⌘Z)">↷</button>
            <button
              onPointerDown={() => setShowOriginal(true)}
              onPointerUp={() => setShowOriginal(false)}
              onPointerLeave={() => setShowOriginal(false)}
              className={`rounded-md px-2 py-1 text-sm ${showOriginal ? "bg-ink text-white" : "hover:bg-ink/5"}`}
              title="Hold to see the original image (or hold Space)"
            >
              Original
            </button>
          </div>
        </div>

        <div ref={boxRef} className="fabric relative flex h-[58dvh] min-h-64 items-center justify-center overflow-hidden rounded-xl">
          <div className="relative">
            <canvas
              ref={canvasRef}
              width={w}
              height={h}
              data-colour-check
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
              onPointerLeave={() => setCursor(null)}
              className={`block touch-none [image-rendering:pixelated] ${tool === "brush" || tool === "erase" ? "cursor-none" : "cursor-crosshair"}`}
              style={shown ? { width: shown.w, height: shown.h } : { visibility: "hidden" }}
            />
            {cursor && (
              <div
                className="pointer-events-none absolute rounded-full border border-ink shadow-[0_0_0_1px_white]"
                style={{ left: cursor.x - cursor.r, top: cursor.y - cursor.r, width: cursor.r * 2, height: cursor.r * 2 }}
              />
            )}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <p className="text-xs text-ink/55">{TOOLS.find((t) => t.id === tool)!.hint} Hold Space to compare with the original.</p>
          {tool === "fill" && <Slider label="Fill similar colours" value={match} min={5} max={60} step={1} hint={match >= 60 ? "Whole connected area" : "Higher fills more of the area"} onChange={setMatch} />}
          {(tool === "brush" || tool === "erase") && <Slider label="Brush size" value={brush} min={1} max={40} step={1} unit=" px" onChange={setBrush} />}
        </div>
      </div>

      <div className="space-y-4 border-t border-ink/10 p-5 md:border-l md:border-t-0">
        <div>
          <div className="mb-2 flex items-baseline justify-between">
            <p className="text-sm font-medium">Threads ({map.palette.length})</p>
            <button onClick={addColour} className="text-sm font-medium text-coral hover:underline">+ Add colour</button>
          </div>
          <ul className="space-y-1" onPointerLeave={() => setFocus(null)}>
            {map.palette.map((c, i) => (
              <li
                key={i}
                onPointerEnter={() => setFocus(i)}
                onClick={() => {
                  setActive(i);
                  if (tool === "erase") setTool("fill");
                }}
                className={`flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm ${activeIdx === i ? "bg-coral/10 ring-1 ring-coral" : "hover:bg-ink/5"}`}
              >
                <input
                  type="checkbox"
                  aria-label={`Tick thread ${i + 1} to merge`}
                  checked={ticked.includes(i)}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setChecked((x) => (e.target.checked ? [...x, i] : x.filter((j) => j !== i)))}
                  className="accent-coral"
                />
                <input
                  type="color"
                  value={hex(c)}
                  aria-label={`Thread ${i + 1} colour`}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) => setThread(i, e.target.value)}
                  className="h-6 w-7 shrink-0 cursor-pointer rounded border border-ink/15 bg-white p-0"
                />
                <span className="min-w-0 flex-1 truncate">Thread {i + 1}</span>
                <span className="tabular-nums text-xs text-ink/50">{areas.a[i] ? `${Math.max(0.1, Math.round((areas.a[i] / areas.ink) * 1000) / 10)}%` : "unused"}</span>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeColour(i);
                  }}
                  title="Don't sew this colour (make it background)"
                  aria-label={`Remove thread ${i + 1}`}
                  className="rounded px-1 text-ink/40 hover:bg-red-50 hover:text-red-600"
                >
                  ✕
                </button>
              </li>
            ))}
            <li
              onClick={() => {
                setActive(BG);
                if (tool === "pick") setTool("fill");
              }}
              className={`flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-ink/60 ${activeIdx === BG ? "bg-coral/10 ring-1 ring-coral" : "hover:bg-ink/5"}`}
            >
              <span className="w-[13px]" />
              <span className="h-6 w-7 shrink-0 rounded border border-ink/15" style={{ background: "repeating-conic-gradient(#ddd 0 25%, #fff 0 50%) 0 0/8px 8px" }} />
              <span className="flex-1">Background (not sewn)</span>
            </li>
          </ul>
          {ticked.length >= 2 ? (
            <button onClick={mergeTicked} className="mt-2 w-full rounded-lg bg-ink px-3 py-2 text-sm font-semibold text-white hover:bg-ink/85">
              Merge {ticked.length} colours into one thread
            </button>
          ) : (
            <p className="mt-2 text-xs text-ink/50">Tick two or more threads to merge them. Hover a thread to see where it is.</p>
          )}
        </div>
        {children}
      </div>
    </>
  );
}
