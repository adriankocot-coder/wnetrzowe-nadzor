import { cn } from "@/lib/cn";

// Maskotka na ekranie głównym — kot w stylu pixel art (idle: bujanie,
// merdający ogon, mruganie). Rysowany z siatki komórek jako <rect>-y.
const COLORS: Record<string, string> = {
  O: "#f4a23c", // pomarańczowy
  D: "#c9701f", // ciemniejszy (paski/ogon)
  P: "#f7b2c0", // różowy (uszy/nos)
  W: "#fff1e0", // kremowy brzuszek
  E: "#34271b", // oczy
};

// 16 kolumn × 14 wierszy
const ROWS = [
  "................",
  "..OOO......OOO..",
  "..OPO......OPO..",
  "..OOOOOOOOOOOO..",
  "..OOOEOOOOEOOO..",
  "..OOOOOOOOOOOO..",
  "..OOOOOPPOOOOO..",
  "..OOOOOOOOOOOO..",
  "..OOOOWWWWOOOO..",
  "..OOOWWWWWWOOO..",
  "..OOWWWWWWWWOO..",
  "..OOWWWWWWWWOO..",
  "..OOOWWWWWWOOO..",
  "..OOOOOOOOOOOO..",
];

const CELL = 4;

// Ogon (rysowany za korpusem) — pozycje [kolumna, wiersz, kolor]
const TAIL: [number, number, string][] = [
  [14, 12, "O"],
  [15, 11, "D"],
  [15, 10, "O"],
  [15, 9, "D"],
  [14, 8, "O"],
];

// Oczy do animacji mrugnięcia (nakładka w kolorze sierści)
const EYES: [number, number][] = [
  [5, 4],
  [10, 4],
];

function px(col: number, row: number, fill: string, key: string, cls?: string) {
  return (
    <rect
      key={key}
      x={col * CELL}
      y={row * CELL}
      width={CELL}
      height={CELL}
      fill={fill}
      className={cls}
    />
  );
}

export function AnimalMascot({ className }: { className?: string }) {
  const body = ROWS.flatMap((row, y) =>
    [...row].flatMap((ch, x) =>
      COLORS[ch] ? [px(x, y, COLORS[ch], `${x}-${y}`)] : []
    )
  );

  return (
    <div className={cn("pc-root", className)} aria-hidden="true">
      <style>{CSS}</style>
      <svg viewBox="0 0 64 64" className="pc-svg" shapeRendering="crispEdges">
        <g className="pc-bob">
          <g className="pc-tail">
            {TAIL.map(([c, r, col], i) => px(c, r, COLORS[col], `t${i}`))}
          </g>
          {body}
          {EYES.map(([c, r], i) => px(c, r, COLORS.O, `blink${i}`, "pc-blink"))}
        </g>
      </svg>
    </div>
  );
}

const CSS = `
.pc-root{display:inline-block;line-height:0}
.pc-svg{width:100%;height:100%;overflow:visible;image-rendering:pixelated}
.pc-bob{animation:pc-bob 1.6s steps(2) infinite}
@keyframes pc-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}
.pc-tail{transform-box:fill-box;transform-origin:50% 100%;animation:pc-tailwag 1.4s ease-in-out infinite}
@keyframes pc-tailwag{0%,100%{transform:rotate(-7deg)}50%{transform:rotate(10deg)}}
.pc-blink{opacity:0;animation:pc-blink 4.2s infinite}
@keyframes pc-blink{0%,93%,100%{opacity:0}95%,98%{opacity:1}}
@media (prefers-reduced-motion:reduce){.pc-bob,.pc-tail,.pc-blink{animation:none}}
`;
