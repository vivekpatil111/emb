import type { Shape } from "./design";
import type { ColourMap } from "./autodigitize";

// Shared types for the LoomIQ digitizer. All stitch coordinates are in
// 0.1 mm units (the native unit of DST/EXP), with y pointing down like images.

export type StitchCmd = "stitch" | "jump" | "trim" | "color" | "end";

export interface Stitch {
  x: number;
  y: number;
  cmd: StitchCmd;
}

export interface Thread {
  r: number;
  g: number;
  b: number;
  hex: string;
}

export interface DigitizeSettings {
  /** Longest side of the finished design, in mm. */
  sizeMm: number;
  /** Number of thread colours to reduce the image to. */
  colors: number;
  /** Fill row spacing in mm (smaller = denser). */
  density: number;
  /** Max stitch length of fill stitches, mm. */
  stitchLength: number;
  /** Fill angle in degrees (used for round areas when smartStitch is on). */
  angle: number;
  /**
   * Choose stitches from each area's shape: narrow areas become turning
   * satin columns, and fill rows follow each area's length.
   */
  smartStitch: boolean;
  /** Pull compensation for fills and satin, mm. */
  pullComp: number;
  /** Sew a light perpendicular underlay before each fill. */
  underlay: boolean;
  /** Drop the colour that covers most of the image border. */
  removeBackground: boolean;
  /** Smooth away specks smaller than this many mm². */
  minAreaMm2: number;
  /** Insert a trim before jumps longer than this, mm. */
  trimDistance: number;
  /**
   * Satin border: "none"; "match" = every colour area gets an edge in its own
   * colour; "outline" = one border round the whole design in borderColor.
   */
  border: "none" | "match" | "outline";
  /** Satin column width, mm. */
  borderWidth: number;
  /** Thread colour of the "outline" border. */
  borderColor: string;
}

export const DEFAULT_SETTINGS: DigitizeSettings = {
  sizeMm: 90,
  /** 0 = automatic. */
  colors: 0,
  density: 0.45,
  stitchLength: 3.5,
  angle: 45,
  smartStitch: true,
  pullComp: 0.2,
  underlay: true,
  removeBackground: true,
  minAreaMm2: 1.5,
  trimDistance: 6,
  border: "none",
  borderWidth: 2,
  borderColor: "#17151f",
};

export interface DigitizeResult {
  stitches: Stitch[];
  threads: Thread[];
  /** Design bounds in 0.1 mm. */
  bounds: { minX: number; minY: number; maxX: number; maxY: number };
  stats: {
    stitchCount: number;
    colorChanges: number;
    trims: number;
    widthMm: number;
    heightMm: number;
  };
}

export type WorkerRequest =
  /** Image straight to shapes. */
  | { id: number; type: "digitize"; image: ImageData; fine?: ImageData; settings: DigitizeSettings }
  /** Image to colour regions, for the colour check step. */
  | { id: number; type: "colours"; image: ImageData; fine?: ImageData; settings: DigitizeSettings }
  /** Checked (and maybe edited) colour regions to shapes. */
  | { id: number; type: "shapes"; map: ColourMap; settings: DigitizeSettings };

export type WorkerResponse =
  | { id: number; ok: true; shapes?: Shape[]; map?: ColourMap; image?: ImageData }
  | { id: number; ok: false; error: string };
