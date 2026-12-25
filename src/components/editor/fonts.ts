// Lettering fonts. Loaded lazily (no preload) so the editor opens fast;
// each one is fetched the first time a text shape uses it.
import { Anton, Bebas_Neue, Lobster, Oswald, Pacifico, Playfair_Display, Poppins, Satisfy } from "next/font/google";

const poppins = Poppins({ subsets: ["latin"], preload: false, display: "swap", weight: ["500", "800"] });
const oswald = Oswald({ subsets: ["latin"], preload: false, display: "swap" });
const bebas = Bebas_Neue({ subsets: ["latin"], preload: false, display: "swap", weight: "400" });
const anton = Anton({ subsets: ["latin"], preload: false, display: "swap", weight: "400" });
const playfair = Playfair_Display({ subsets: ["latin"], preload: false, display: "swap" });
const lobster = Lobster({ subsets: ["latin"], preload: false, display: "swap", weight: "400" });
const pacifico = Pacifico({ subsets: ["latin"], preload: false, display: "swap", weight: "400" });
const satisfy = Satisfy({ subsets: ["latin"], preload: false, display: "swap", weight: "400" });

export interface FontChoice {
  label: string;
  family: string;
  kind: "Sans" | "Block" | "Serif" | "Script";
}

export const FONTS: FontChoice[] = [
  { label: "Poppins", family: poppins.style.fontFamily, kind: "Sans" },
  { label: "Oswald", family: oswald.style.fontFamily, kind: "Block" },
  { label: "Bebas Neue", family: bebas.style.fontFamily, kind: "Block" },
  { label: "Anton", family: anton.style.fontFamily, kind: "Block" },
  { label: "Playfair", family: playfair.style.fontFamily, kind: "Serif" },
  { label: "Georgia", family: "Georgia, serif", kind: "Serif" },
  { label: "Lobster", family: lobster.style.fontFamily, kind: "Script" },
  { label: "Pacifico", family: pacifico.style.fontFamily, kind: "Script" },
  { label: "Satisfy", family: satisfy.style.fontFamily, kind: "Script" },
];
