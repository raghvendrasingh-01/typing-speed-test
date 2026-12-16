import { useState } from "react";
import type { CharStats } from "../typing/types";
import { getKeyAccuracy, getKeySpeed } from "../typing/engine";
import { KEYBOARD_ROWS, type KeyDef } from "./keyboardLayout";

interface KeyHeatmapProps {
  charStats: Record<string, CharStats>;
  activeChars: string[];
  metric: "speed" | "accuracy";
}

const hexToRgb = (hex: string): [number, number, number] => {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
};

const lerpColor = (a: string, b: string, t: number): string => {
  const [ar, ag, ab] = hexToRgb(a);
  const [br, bg, bb] = hexToRgb(b);
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return `rgb(${r}, ${g}, ${bl})`;
};

const heatColor = (t: number): string => {
  const clamped = Math.max(0, Math.min(1, t));
  if (clamped < 0.5) return lerpColor("#EF4444", "#FF7A1A", clamped * 2);
  return lerpColor("#FF7A1A", "#00CEA8", (clamped - 0.5) * 2);
};

const KeyHeatmap: React.FC<KeyHeatmapProps> = ({
  charStats,
  activeChars,
  metric,
}) => {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const activeSet = new Set(activeChars.map((c) => c.toLowerCase()));

  const getScore = (k: KeyDef): number | null => {
    const ch = k.char?.toLowerCase();
    if (!ch || k.isModifier || ch === " ") return null;
    const stats = charStats[ch];
    if (!stats || stats.attempts === 0) return null;
    if (metric === "accuracy") {
      const acc = getKeyAccuracy(stats);
      return (acc - 0.65) / 0.35;
    }
    const cpm = getKeySpeed(stats);
    if (cpm <= 0) return null;
    return (cpm - 80) / 240;
  };

  return (
    <div className="w-full select-none">
      <div className="kp-scroll-light -mx-1 overflow-x-auto px-1 pb-1.5 sm:mx-0 sm:overflow-visible sm:px-0">
        <div
          className="min-w-[300px] border-2 border-ink bg-[#E4DBC9] p-1.5 shadow-[4px_4px_0_0_rgba(20,19,17,0.85)] sm:min-w-0 sm:p-3"
          aria-hidden="true"
        >
          <div className="flex flex-col gap-1 sm:gap-1.5">
            {KEYBOARD_ROWS.map((row, rIdx) => (
              <div key={rIdx} className="flex w-full items-stretch gap-1 sm:gap-1.5">
                {row.map((k, colIdx) => {
                  const ch = k.char?.toLowerCase();
                  const stats = ch ? charStats[ch] : undefined;
                  const score = getScore(k);
                  const practiced = score !== null;
                  const unlocked = k.isModifier || k.char === " " || (ch ? activeSet.has(ch) : false);
                  const color = practiced ? heatColor(score) : null;

                  const correctCount = stats ? Math.max(1, stats.attempts - stats.errors) : 0;
                  const avgMs =
                    stats && stats.totalTime > 0 ? Math.round(stats.totalTime / correctCount) : 0;
                  const acc =
                    stats && stats.attempts > 0 ? Math.round(getKeyAccuracy(stats) * 100) : null;
                  const wpm = stats ? Math.round(getKeySpeed(stats) / 5) : 0;

                  const tooltipAlign =
                    colIdx <= 1
                      ? "left-0 translate-x-0"
                      : colIdx >= row.length - 2
                        ? "right-0 left-auto translate-x-0"
                        : "left-1/2 -translate-x-1/2";

                  return (
                    <div
                      key={k.id}
                      onMouseEnter={() => setHoveredId(k.id)}
                      onMouseLeave={() => setHoveredId(null)}
                      className={`relative flex h-[30px] min-w-0 flex-col items-center justify-center overflow-hidden rounded-[3px] border font-mono transition-colors duration-150 sm:h-[36px] ${
                        unlocked || practiced ? "opacity-100" : "opacity-40"
                      }`}
                      style={{
                        flex: k.width,
                        background: color
                          ? color.replace("rgb(", "rgba(").replace(")", ", 0.3)")
                          : "#F7F3EA",
                        borderColor: color || "rgba(20,19,17,0.24)",
                        color: practiced ? "#141311" : "#625B50",
                        boxShadow: practiced ? "0 2px 0 0 rgba(20,19,17,0.55)" : "none",
                      }}
                    >
                      <span
                        className={`max-w-full truncate px-0.5 ${
                          k.isModifier || k.id === " "
                            ? "text-[7px] font-medium uppercase tracking-[0.06em] sm:text-[8.5px] sm:tracking-[0.08em]"
                            : "text-[9px] font-semibold sm:text-[11px]"
                        }`}
                      >
                        {k.id === "backspace" ? (
                          <>
                            <span className="sm:hidden">⌫</span>
                            <span className="hidden sm:inline">{k.label}</span>
                          </>
                        ) : (
                          k.label
                        )}
                      </span>

                      {hoveredId === k.id && !k.isModifier && k.char !== " " && (
                        <div
                          className={`pointer-events-none absolute -top-[62px] z-40 whitespace-nowrap border-2 border-ink bg-ink px-2.5 py-1.5 text-left font-mono text-[10px] text-paper-light shadow-[3px_3px_0_0_var(--vermilion)] ${tooltipAlign}`}
                        >
                          <div className="font-bold" style={{ color: color || "#FF7A1A" }}>
                            {k.label}
                          </div>
                          <div className="mt-0.5 flex items-center gap-2">
                            <span>{acc !== null ? `${acc}% acc` : "untested"}</span>
                            {avgMs > 0 && <span className="text-paper/60">{avgMs} ms</span>}
                            {wpm > 0 && <span className="text-paper/60">{wpm} wpm</span>}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex items-center gap-2 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-ink-mute">
          <span>{metric === "speed" ? "Slow" : "Low"}</span>
          <div
            className="h-2.5 w-32 border border-ink/30 sm:w-40"
            style={{ background: "linear-gradient(90deg, #EF4444 0%, #FF7A1A 50%, #00CEA8 100%)" }}
            aria-hidden="true"
          />
          <span>{metric === "speed" ? "Fast" : "High"}</span>
        </div>
        <span className="hidden font-mono text-[9px] uppercase tracking-[0.12em] text-ink-mute max-[351px]:inline-flex">
          Swipe map ↔
        </span>
        <span className="hidden items-center gap-1.5 font-mono text-[9px] uppercase tracking-[0.12em] text-ink-mute sm:inline-flex">
          <span className="inline-block h-2 w-2 border border-ink/30 bg-paper-light" aria-hidden="true" />
          Untested
        </span>
      </div>
    </div>
  );
};

export default KeyHeatmap;
