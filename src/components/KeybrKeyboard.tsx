import { useState } from "react";
import type { CharStats, KeyboardMode } from "../typing/types";
import type { Theme } from "../typing/themes";
import { getKeyAccuracy, getKeySpeed } from "../typing/engine";
import {
  KEYBOARD_ROWS,
  FINGER_COLORS,
  FINGER_LABELS,
  needsShiftFor,
  type KeyDef,
} from "./keyboardLayout";

interface KeybrKeyboardProps {
  charStats: Record<string, CharStats>;
  activeChars: string[];
  theme: Theme;
  nextKey: string;
  pressedKey: string;
  lastKeyError?: boolean;
  showFingerZones?: boolean;
  mode?: KeyboardMode;
  onModeChange?: (mode: KeyboardMode) => void;
  onToggleFingerZones?: () => void;
}

const getConfidenceColor = (stats: CharStats | undefined): string | null => {
  if (!stats || stats.attempts === 0) return null;
  const acc = getKeyAccuracy(stats);
  const cpm = getKeySpeed(stats);
  if (acc < 0.85 || (stats.attempts >= 5 && cpm > 0 && cpm < 120)) return "#EF4444";
  if (acc < 0.95 || (stats.attempts >= 5 && cpm > 0 && cpm < 200)) return "#FF7A1A";
  return "#00CEA8";
};

const KeybrKeyboard: React.FC<KeybrKeyboardProps> = ({
  charStats,
  activeChars,
  theme,
  nextKey,
  pressedKey,
  lastKeyError = false,
  showFingerZones: controlledFingerZones,
  mode: controlledMode,
  onModeChange,
  onToggleFingerZones,
}) => {
  const [localMode, setLocalMode] = useState<KeyboardMode>("full");
  const [localFingerZones, setLocalFingerZones] = useState(false);
  const [hoveredKeyId, setHoveredKeyId] = useState<string | null>(null);

  const mode = controlledMode ?? localMode;
  const showFingerZones = controlledFingerZones ?? localFingerZones;

  const setMode = (next: KeyboardMode) => {
    if (onModeChange) onModeChange(next);
    else setLocalMode(next);
  };

  const toggleFingerZones = () => {
    if (onToggleFingerZones) onToggleFingerZones();
    else setLocalFingerZones((v) => !v);
  };

  const activeSet = new Set(activeChars.map((c) => c.toLowerCase()));
  const shiftTargetId = needsShiftFor(nextKey);
  const rows = mode === "minimal" ? [KEYBOARD_ROWS[1], KEYBOARD_ROWS[2], KEYBOARD_ROWS[3], [KEYBOARD_ROWS[4][3]]] : KEYBOARD_ROWS;

  const isKeyPressed = (k: KeyDef): boolean => {
    if (!pressedKey) return false;
    if (k.matchKeys.includes(pressedKey)) return true;
    const lower = pressedKey.toLowerCase();
    return k.matchKeys.some((m) => m.toLowerCase() === lower);
  };

  const isKeyTarget = (k: KeyDef): boolean => {
    if (!nextKey) return false;
    if (shiftTargetId && k.id === shiftTargetId) return true;
    if (nextKey === "\n" && k.id === "enter") return true;
    if (k.char === nextKey || k.shiftChar === nextKey) return true;
    return false;
  };

  return (
    <div className="w-full max-w-3xl mx-auto select-none">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 px-1">
        <div className="flex items-center gap-1.5">
          <span className="text-[11px] font-mono uppercase tracking-wider mr-1" style={{ color: theme.sub }}>
            Keyboard
          </span>
          {(
            [
              { id: "full", label: "Full" },
              { id: "minimal", label: "Minimal" },
              { id: "hidden", label: "Off" },
            ] as const
          ).map((item) => {
            const active = mode === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setMode(item.id)}
                className="px-2 py-0.5 rounded text-[11px] font-mono transition-colors"
                style={{
                  background: active ? theme.accent : theme.bgAccent,
                  color: active ? "#09090B" : theme.sub,
                  border: `1px solid ${active ? theme.accent : "rgba(245,240,230,0.08)"}`,
                }}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          {showFingerZones && mode !== "hidden" && (
            <div className="hidden sm:flex items-center gap-2 text-[10px] font-mono" style={{ color: theme.sub }}>
              {FINGER_LABELS.map((f) => (
                <span key={f.label} className="inline-flex items-center gap-1">
                  <span className="w-2 h-2 rounded-full" style={{ background: f.color }} />
                  {f.label}
                </span>
              ))}
            </div>
          )}
          {mode !== "hidden" && (
            <button
              type="button"
              onClick={toggleFingerZones}
              className="px-2 py-0.5 rounded text-[11px] font-mono transition-colors"
              style={{
                background: showFingerZones ? theme.accent + "22" : theme.bgAccent,
                color: showFingerZones ? theme.accent : theme.sub,
                border: `1px solid ${showFingerZones ? theme.accent : "rgba(245,240,230,0.08)"}`,
              }}
            >
              Finger Guide
            </button>
          )}
        </div>
      </div>

      {mode !== "hidden" && (
        <div
          className="p-2.5 sm:p-3 rounded-2xl flex flex-col gap-1.5"
          style={{
            background: "rgba(0,0,0,0.22)",
            border: "1px solid rgba(245,240,230,0.06)",
          }}
        >
          {rows.map((row, rowIdx) => (
            <div key={rowIdx} className="flex items-stretch gap-1.5 w-full">
              {row.map((k) => {
                const pressed = isKeyPressed(k);
                const target = isKeyTarget(k);
                const statChar = k.char?.toLowerCase();
                const stats = statChar ? charStats[statChar] : undefined;
                const isUnlocked = k.isModifier || k.char === " " || (statChar ? activeSet.has(statChar) : false);
                const confidenceColor = !k.isModifier && isUnlocked ? getConfidenceColor(stats) : null;
                const isHovered = hoveredKeyId === k.id;
                const isErrorFlash = pressed && lastKeyError;

                const borderColor = isErrorFlash
                  ? theme.error
                  : pressed || target
                    ? theme.accent
                    : "rgba(245,240,230,0.08)";

                const bgSurface = target
                  ? `radial-gradient(circle at center, ${theme.accent}30 0%, ${theme.bgAccent} 78%)`
                  : theme.bgAccent;

                const boxShadow = pressed
                  ? `0 1px 0 rgba(0,0,0,0.55)${target ? `, 0 0 12px ${theme.accent}44` : ""}`
                  : target
                    ? `0 3px 0 rgba(0,0,0,0.55), 0 0 14px ${theme.accent}40`
                    : "0 3px 0 rgba(0,0,0,0.55)";

                const acc = stats && stats.attempts > 0 ? Math.round(getKeyAccuracy(stats) * 100) : null;
                const wpm = stats ? Math.round(getKeySpeed(stats) / 5) : 0;
                const attempts = stats?.attempts ?? 0;

                return (
                  <div
                    key={k.id}
                    onMouseEnter={() => setHoveredKeyId(k.id)}
                    onMouseLeave={() => setHoveredKeyId(null)}
                    className={`relative rounded-lg flex flex-col items-center justify-center font-mono transition-all duration-75 ${
                      isUnlocked ? "opacity-100" : "opacity-35"
                    } ${isErrorFlash ? "animate-shake" : ""}`}
                    style={{
                      flex: k.width,
                      height: mode === "minimal" ? 38 : 42,
                      background: bgSurface,
                      border: `1px solid ${borderColor}`,
                      boxShadow,
                      transform: pressed ? "translateY(2px)" : "translateY(0)",
                      color: target ? theme.accent : k.isModifier ? theme.sub : theme.text,
                    }}
                  >
                    {showFingerZones && (
                      <span
                        className="absolute top-0 left-1.5 right-1.5 h-[2px] rounded-full opacity-80"
                        style={{ background: FINGER_COLORS[k.finger] }}
                      />
                    )}

                    {k.shiftLabel && (
                      <span className="text-[9px] leading-none opacity-45 mb-0.5">{k.shiftLabel}</span>
                    )}

                    <span
                      className={`leading-none font-medium ${
                        k.isModifier || k.id === " " ? "text-[10px] tracking-wide" : "text-xs sm:text-sm"
                      }`}
                    >
                      {k.label}
                    </span>

                    {k.homing && (
                      <span
                        className="w-3 h-[2px] rounded-full mt-1"
                        style={{ background: target ? theme.accent : theme.sub, opacity: 0.7 }}
                      />
                    )}

                    {confidenceColor && (
                      <span
                        className="absolute bottom-[3px] left-1.5 right-1.5 h-[2px] rounded-full"
                        style={{ background: confidenceColor }}
                      />
                    )}

                    {isHovered && !k.isModifier && (
                      <div
                        className="pointer-events-none absolute -top-14 left-1/2 -translate-x-1/2 z-40 px-2.5 py-1.5 rounded-lg text-[11px] font-mono whitespace-nowrap shadow-xl"
                        style={{
                          background: theme.bg,
                          border: `1px solid ${theme.accent}66`,
                          color: theme.text,
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <span className="font-bold" style={{ color: theme.accent }}>
                            {k.id === " " ? "SPACE" : k.label}
                          </span>
                          <span>{acc !== null ? `${acc}%` : "—"}</span>
                          <span style={{ color: theme.sub }}>{wpm > 0 ? `${wpm} wpm` : "—"}</span>
                          <span style={{ color: theme.sub }}>{attempts}x</span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default KeybrKeyboard;
