/// <reference lib="webworker" />
import { autoDigitize, colourMapAndImage, shapesFromColours } from "./autodigitize";
import { DEFAULT_SETTINGS, type WorkerRequest, type WorkerResponse } from "./types";

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  const req = e.data;
  const settings = { ...DEFAULT_SETTINGS, ...req.settings };
  let msg: WorkerResponse;
  try {
    if (req.type === "colours") msg = { id: req.id, ok: true, ...colourMapAndImage(req.image, settings, req.fine) };
    else if (req.type === "shapes") msg = { id: req.id, ok: true, shapes: shapesFromColours(req.map, settings) };
    else msg = { id: req.id, ok: true, shapes: autoDigitize(req.image, settings, req.fine) };
  } catch (err) {
    msg = { id: req.id, ok: false, error: err instanceof Error ? err.message : String(err) };
  }
  (self as unknown as Worker).postMessage(msg);
};
