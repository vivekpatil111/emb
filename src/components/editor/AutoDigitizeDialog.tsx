"use client";

import { useRef, useState } from "react";
import type { ColourMap } from "@/lib/embroidery/autodigitize";
import type { DigitizeSettings } from "@/lib/embroidery/types";
import ColourCheck from "./ColourCheck";
import { SAMPLE_IMAGE } from "./sample";
import { Segmented, Slider, Spinner, Toggle } from "./ui";

export interface AutoDigitizeRequest {
  src: string;
  name: string;
  settings: DigitizeSettings;
  mode: "replace" | "add";
  keepBackdrop: boolean;
  /** Colour regions checked by the user; without it the image is read afresh. */
  map?: ColourMap;
}

interface Props {
  settings: DigitizeSettings;
  onSettings: (s: DigitizeSettings) => void;
  hasShapes: boolean;
  busy: boolean;
  error: string | null;
  onRun: (r: AutoDigitizeRequest) => void;
  onPreview: (src: string, settings: DigitizeSettings) => Promise<{ map: ColourMap; image: ImageData }>;
  onClose: () => void;
}

/** Settings that change the colour regions (the rest only change stitches). */
const colourKey = (src: string, s: DigitizeSettings) => JSON.stringify([src.length, src.slice(-64), s.sizeMm, s.colors, s.removeBackground, s.minAreaMm2]);

export default function AutoDigitizeDialog({ settings, onSettings, hasShapes, busy, error, onRun, onPreview, onClose }: Props) {
  const [src, setSrc] = useState<string | null>(null);
  const [name, setName] = useState("design");
  const [mode, setMode] = useState<"replace" | "add">(hasShapes ? "add" : "replace");
  const [dragging, setDragging] = useState(false);
  const [keepBackdrop, setKeepBackdrop] = useState(true);
  const [fileError, setFileError] = useState<string | null>(null);
  const [step, setStep] = useState<"image" | "colours">("image");
  const [checking, setChecking] = useState(false);
  const [preview, setPreview] = useState<{ key: string; map: ColourMap; image: ImageData } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const set = <K extends keyof DigitizeSettings>(k: K, v: DigitizeSettings[K]) => onSettings({ ...settings, [k]: v });

  const [previewError, setPreviewError] = useState<string | null>(null);
  const checkColours = async () => {
    if (!src) return;
    const key = colourKey(src, settings);
    // Same image and colour settings: keep the user's edits.
    if (preview?.key === key) {
      setStep("colours");
      return;
    }
    setChecking(true);
    setPreviewError(null);
    try {
      const r = await onPreview(src, settings);
      setPreview({ key, ...r });
      setStep("colours");
    } catch (e) {
      setPreviewError(e instanceof Error ? e.message : String(e));
    } finally {
      setChecking(false);
    }
  };

  const onFile = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setFileError("Please choose an image file (PNG, JPG, WEBP or SVG).");
      return;
    }
    setFileError(null);
    const reader = new FileReader();
    reader.onload = () => {
      setSrc(String(reader.result));
      setName(file.name.replace(/\.[^.]+$/, "") || "design");
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm" onPointerDown={(e) => e.target === e.currentTarget && !busy && onClose()}>
      <div className={`flex max-h-[92dvh] w-full ${step === "colours" ? "max-w-6xl" : "max-w-3xl"} flex-col overflow-hidden rounded-2xl bg-white shadow-2xl`}>
        <div className="flex items-center justify-between border-b border-ink/10 px-5 py-3">
          <h2 className="font-display text-lg font-bold">Auto digitize <span className="ml-2 text-sm font-medium text-ink/45">{step === "colours" ? "Step 2 of 2 · Check colours" : "Step 1 of 2 · Image"}</span></h2>
          <button onClick={onClose} disabled={busy} className="rounded-lg px-2 py-1 text-ink/50 hover:bg-ink/5" aria-label="Close">✕</button>
        </div>

        {step === "colours" && preview ? (
          <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[1fr_320px]">
            <ColourCheck image={preview.image} map={preview.map} onChange={(map) => setPreview((p) => (p ? { ...p, map } : p))}>
              <details className="group rounded-lg border border-ink/10" open>
                <summary className="cursor-pointer select-none px-3 py-2 text-sm font-medium">Stitch settings</summary>
                <div className="space-y-4 px-3 pb-3 pt-1">
                  <Toggle label="Smart stitch direction" checked={settings.smartStitch} onChange={(v) => set("smartStitch", v)} />
                  <p className="-mt-2 text-xs text-ink/50">{settings.smartStitch ? "Narrow parts become turning satin; fills follow each shape's length." : "Every fill uses the same angle."}</p>
                  <Slider label={settings.smartStitch ? "Angle for round areas" : "Fill angle"} value={settings.angle} min={0} max={179} step={1} unit="°" onChange={(v) => set("angle", v)} />
                  <Slider label="Row spacing" value={settings.density} min={0.3} max={1.5} step={0.05} unit=" mm" onChange={(v) => set("density", v)} />
                  <Slider label="Pull compensation" value={settings.pullComp} min={0} max={0.6} step={0.05} unit=" mm" hint="Stretches stitches a little so the fabric pulling in leaves no gaps" onChange={(v) => set("pullComp", v)} />
                  <div className="space-y-1.5">
                    <p className="text-sm font-medium">Satin edges</p>
                    <Segmented
                      value={settings.border}
                      options={[
                        ["none", "None"],
                        ["match", "Each area"],
                        ["outline", "Outline"],
                      ]}
                      onChange={(v) => set("border", v)}
                    />
                  </div>
                  {settings.border !== "none" && (
                    <Slider label="Edge width" value={settings.borderWidth} min={1} max={5} step={0.25} unit=" mm" onChange={(v) => set("borderWidth", v)} />
                  )}
                  {settings.border === "outline" && (
                    <label className="flex items-center justify-between text-sm">
                      <span className="font-medium">Outline colour</span>
                      <input type="color" value={settings.borderColor} onChange={(e) => set("borderColor", e.target.value)} className="h-8 w-10 cursor-pointer rounded border border-ink/15 bg-white p-0.5" />
                    </label>
                  )}
                  <Toggle label="Keep image for tracing" checked={keepBackdrop} onChange={setKeepBackdrop} />
                  {hasShapes && (
                    <div className="space-y-1.5">
                      <p className="text-sm font-medium">Your current shapes</p>
                      <Segmented
                        value={mode}
                        options={[
                          ["add", "Keep & add"],
                          ["replace", "Replace"],
                        ]}
                        onChange={setMode}
                      />
                    </div>
                  )}
                </div>
              </details>
            </ColourCheck>
          </div>
        ) : (
        <div className="grid min-h-0 flex-1 overflow-y-auto md:grid-cols-[1fr_300px]">
          <div
            className={`fabric relative m-4 flex min-h-64 items-center justify-center rounded-xl border-2 border-dashed ${dragging ? "border-coral" : "border-ink/15"}`}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              onFile(e.dataTransfer.files[0]);
            }}
          >
            {src ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={src} alt="Image to digitize" className="max-h-80 max-w-[90%] object-contain" />
                <button onClick={() => fileRef.current?.click()} className="absolute bottom-3 right-3 rounded-lg bg-white/90 px-3 py-1.5 text-sm font-medium shadow hover:bg-white">
                  Change image
                </button>
              </>
            ) : (
              <div className="p-6 text-center">
                <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-coral/10 text-xl text-coral">⇪</div>
                <p className="font-semibold">Drop an image here</p>
                <p className="mt-1 text-sm text-ink/55">Logos and flat artwork with few colours work best.</p>
                <div className="mt-4 flex justify-center gap-2">
                  <button onClick={() => fileRef.current?.click()} className="rounded-lg bg-coral px-4 py-2 text-sm font-semibold text-white hover:brightness-95">Choose image</button>
                  <button
                    onClick={() => {
                      setSrc(SAMPLE_IMAGE);
                      setName("loomiq-sample");
                    }}
                    className="rounded-lg border border-ink/15 bg-white px-4 py-2 text-sm font-semibold hover:bg-ink/5"
                  >
                    Use sample
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="space-y-4 border-t border-ink/10 p-5 md:border-l md:border-t-0">
            <Slider label="Design size" value={settings.sizeMm} min={20} max={300} step={5} unit=" mm" hint="Longest side of the finished embroidery" onChange={(v) => set("sizeMm", v)} />
            <Toggle
              label="Pick thread colours automatically"
              checked={!(settings.colors > 0)}
              onChange={(v) => set("colors", v ? 0 : 6)}
            />
            {settings.colors > 0 && (
              <Slider label="Thread colours" value={settings.colors} min={1} max={12} step={1} hint="Fewer colours merge similar areas" onChange={(v) => set("colors", v)} />
            )}
            <Toggle label="Remove background" checked={settings.removeBackground} onChange={(v) => set("removeBackground", v)} />
            <Slider label="Clean up specks" value={settings.minAreaMm2} min={0} max={30} step={0.5} unit=" mm²" hint="Isolated dots smaller than this are dropped; small details join the colour next to them" onChange={(v) => set("minAreaMm2", v)} />
            <p className="rounded-lg bg-ink/5 px-3 py-2 text-xs text-ink/60">Next you can check the colours: merge threads, repaint missed areas, then create the shapes.</p>
          </div>
        </div>
        )}
        <div className="flex items-center justify-between gap-3 border-t border-ink/10 px-5 py-3">
          <p className="min-w-0 truncate text-sm text-red-700">{fileError ?? previewError ?? error}</p>
          <div className="flex shrink-0 gap-2">
            {step === "colours" ? (
              <>
                <button onClick={() => setStep("image")} disabled={busy} className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-ink/5">← Back</button>
                <button
                  disabled={!src || busy || !preview}
                  onClick={() => src && preview && onRun({ src, name, settings, mode, keepBackdrop, map: preview.map })}
                  className="flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink/85 disabled:opacity-40"
                >
                  {busy && <Spinner />} Create shapes
                </button>
              </>
            ) : (
              <>
                <button onClick={onClose} disabled={busy || checking} className="rounded-lg px-4 py-2 text-sm font-medium hover:bg-ink/5">Cancel</button>
                <button
                  disabled={!src || busy || checking}
                  onClick={() => src && onRun({ src, name, settings, mode, keepBackdrop })}
                  title="Skip the colour check"
                  className="flex items-center gap-2 rounded-lg border border-ink/15 px-4 py-2 text-sm font-semibold hover:bg-ink/5 disabled:opacity-40"
                >
                  {busy && <Spinner />} Create now
                </button>
                <button disabled={!src || busy || checking} onClick={checkColours} className="flex items-center gap-2 rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-white hover:bg-ink/85 disabled:opacity-40">
                  {checking && <Spinner />} Check colours →
                </button>
              </>
            )}
          </div>
        </div>
      </div>
      <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
    </div>
  );
}
