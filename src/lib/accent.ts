// Palety kolorystyczne. Każda paleta to jawna skala (light) + kolor wiodący,
// z którego generowany jest wariant dark oraz kontrastowy --brand-ink
// (jasne tła akcentu → ciemny tekst).

export interface Scale {
  50: string;
  100: string;
  500: string;
  600: string;
  700: string;
}

export interface Palette {
  id: string;
  name: string;
  swatches: string[]; // kolory do podglądu palety
  light: Scale;
  primary: string; // kolor wiodący (anchor + baza dla dark)
}

export const DEFAULT_PALETTE_ID = "violet";

export const PALETTES: Palette[] = [
  {
    id: "violet",
    name: "Podstawowa",
    swatches: ["#3a1ca3", "#4923cc", "#6442e0", "#b7a6f3", "#ede8fb"],
    light: { 50: "#f1edfc", 100: "#e2d9f8", 500: "#6442e0", 600: "#4923cc", 700: "#3a1ca3" },
    primary: "#4923cc",
  },
  {
    id: "blue",
    name: "Niebieska",
    swatches: ["#2e3a8c", "#4169e1", "#B7C7F7", "#f0f8ff", "#ff6347"],
    light: { 50: "#f0f8ff", 100: "#B7C7F7", 500: "#4169e1", 600: "#2e3a8c", 700: "#202a66" },
    primary: "#4169e1",
  },
  {
    id: "green",
    name: "Zielona",
    swatches: ["#2E8B57", "#90EE90", "#FFFACD", "#F6FFE8", "#ADFF2F"],
    light: { 50: "#F6FFE8", 100: "#FFFACD", 500: "#90EE90", 600: "#2E8B57", 700: "#1f6b42" },
    primary: "#2E8B57",
  },
  {
    id: "indigo",
    name: "Grafitowa",
    swatches: ["#1a1a40", "#3f3f70", "#7070a3", "#d3d3e6", "#f5f5ff"],
    light: { 50: "#f5f5ff", 100: "#d3d3e6", 500: "#7070a3", 600: "#3f3f70", 700: "#1a1a40" },
    primary: "#3f3f70",
  },
];

type RGB = [number, number, number];

function hexToRgb(hex: string): RGB {
  const h = hex.replace("#", "");
  const v = h.length === 3 ? h.split("").map((c) => c + c).join("") : h;
  const n = parseInt(v, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return [h, s, l];
}

function hslToRgb(h: number, s: number, l: number): RGB {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  let r = 0,
    g = 0,
    b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [
    Math.round((r + m) * 255),
    Math.round((g + m) * 255),
    Math.round((b + m) * 255),
  ];
}

function luminance([r, g, b]: RGB): number {
  const f = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
}

const t = (rgb: RGB) => `${rgb[0]} ${rgb[1]} ${rgb[2]}`;
const tx = (hex: string) => t(hexToRgb(hex));
const ink = (rgb: RGB) => (luminance(rgb) > 0.45 ? "21 21 26" : "255 255 255");

function paletteVars(p: Palette) {
  const light: Record<string, string> = {
    "--brand-50": tx(p.light[50]),
    "--brand-100": tx(p.light[100]),
    "--brand-500": tx(p.light[500]),
    "--brand-600": tx(p.light[600]),
    "--brand-700": tx(p.light[700]),
    "--brand-ink": ink(hexToRgb(p.light[600])),
  };

  const [h, s] = rgbToHsl(...hexToRgb(p.primary));
  const Sl = Math.max(s, 0.45);
  const dark600 = hslToRgb(h, Sl, 0.62);
  const dark: Record<string, string> = {
    "--brand-50": t(hslToRgb(h, Math.min(s, 0.4), 0.2)),
    "--brand-100": t(hslToRgb(h, Math.min(s, 0.45), 0.27)),
    "--brand-500": t(hslToRgb(h, Sl, 0.56)),
    "--brand-600": t(dark600),
    "--brand-700": t(hslToRgb(h, Sl, 0.72)),
    "--brand-ink": ink(dark600),
  };
  return { light, dark };
}

export function getPalette(id: string): Palette {
  return PALETTES.find((p) => p.id === id) ?? PALETTES[0];
}

export function applyPalette(id: string) {
  const { light, dark } = paletteVars(getPalette(id));
  const toCss = (o: Record<string, string>) =>
    Object.entries(o)
      .map(([k, v]) => `${k}:${v}`)
      .join(";");
  const css = `:root{${toCss(light)}}\n.dark{${toCss(dark)}}`;
  let el = document.getElementById("accent-vars") as HTMLStyleElement | null;
  if (!el) {
    el = document.createElement("style");
    el.id = "accent-vars";
    document.head.appendChild(el);
  }
  el.textContent = css;
}
