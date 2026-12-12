import { useState } from "react";
import type { CharStats } from "../typing/types";
import type { Theme } from "../typing/themes";
import { getKeyAccuracy, getKeySpeed } from "../typing/engine";
import { KEYBOARD_ROWS, type KeyDef } from "./keyboardLayout";

interface KeyHeatmapProps {
  charStats: Record<string, CharStats>;
  activeChars: string[];
  theme: Theme;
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
  theme,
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
      <div
        className="p-2.5 sm:p-3 rounded-2xl flex flex-col gap-1.5"
        style={{
          background: "rgba(0,0,0,0.22)",
          border: "1px solid rgba(245,240,230,0.06)",
        }}
      >
        {KEYBOARD_ROWS.map((row, rIdx) => (
          <div key={rIdx} className="flex items-stretch gap-1.5 w-full">
            {row.map((k) => {
              const ch = k.char?.toLowerCase();
              const stats = ch ? charStats[ch] : undefined;
              const score = getScore(k);
              const practiced = score !== null;
              const unlocked = k.isModifier || k.char === " " || (ch ? activeSet.has(ch) : false);
              const color = practiced ? heatColor(score) : null;

              const correctCount = stats ? Math.max(1, stats.attempts - stats.errors) : 0;
              const avgMs = stats && stats.totalTime > 0 ? Math.round(stats.totalTime / correctCount) : 0;
              const acc = stats && stats.attempts > 0 ? Math.round(getKeyAccuracy(stats) * 100) : null;
              const wpm = stats ? Math.round(getKeySpeed(stats) / 5) : 0;

              return (
                <div
                  key={k.id}
                  onMouseEnter={() => setHoveredId(k.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className={`relative rounded-lg flex flex-col items-center justify-center font-mono transition-colors ${
                    unlocked || practiced ? "opacity-100" : "opacity-35"
                  }`}
                  style={{
                    flex: k.width,
                    height: 38,
                    background: color ? `${color.replace("rgb(", "rgba(").replace(")", ", 0.24)")}` : theme.bgAccent,
                    border: `1px solid ${color || "rgba(245,240,230,0.08)"}`,
                    color: practiced ? theme.text : theme.sub,
                  }}
                >
                  <span className={k.isModifier || k.id === " " ? "text-[10px]" : "text-xs font-medium"}>
                    {k.label}
                  </span>

                  {hoveredId === k.id && !k.isModifier && k.char !== " " && (
                    <div
                      className="pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 z-40 px-2.5 py-1.5 rounded-lg text-[11px] font-mono whitespace-nowrap shadow-xl"
                      style={{
                        background: theme.bg,
                        border: `1px solid ${color || theme.sub}`,
                        color: theme.text,
                      }}
                    >
                      <div className="font-bold" style={{ color: color || theme.accent }}>
                        {k.label}
                      </div>
                      <div className="flex items-center gap-2">
                        <span>{acc !== null ? `${acc}% acc` : "untested"}</span>
                        {avgMs > 0 && <span style={{ color: theme.sub }}>{avgMs} ms</span>}
                        {wpm > 0 && <span style={{ color: theme.sub }}>{wpm} wpm</span>}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center justify-center gap-2 text-[11px] font-mono" style={{ color: theme.sub }}>
        <span>{metric === "speed" ? "Slow" : "Low"}</span>
        <div
          className="w-36 h-2 rounded-full"
          style={{ background: "linear-gradient(90deg, #EF4444 0%, #FF7A1A 50%, #00CEA8 100%)" }}
        />
        <span>{metric === "speed" ? "Fast" : "High"}</span>
      </div>
    </div>
  );
};

export default KeyHeatmap;
