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
import { Pill } from "./editorial";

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
  if (acc < 0.85 || (stats.attempts >= 5 && cpm > 0 && cpm < 120)) return "#B91C1C";
  if (acc < 0.95 || (stats.attempts >= 5 && cpm > 0 && cpm < 200)) return "#9A4A06";
  return "#0F766E";
};

const KEY_FACE = "#F7F3EA";
const KEY_INK = "#141311";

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
  const compact = mode === "minimal";
  const rows =
    mode === "minimal"
      ? [KEYBOARD_ROWS[1], KEYBOARD_ROWS[2], KEYBOARD_ROWS[3], [KEYBOARD_ROWS[4][3]]]
      : KEYBOARD_ROWS;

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
    <section aria-label="On-screen keyboard" className="mx-auto mt-5 w-full max-w-[980px] select-none sm:mt-6">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="kp-kicker mr-1 text-ink-mute">Keyboard</span>
          <div className="flex items-center gap-1" role="group" aria-label="Keyboard display mode">
            {(
              [
                { id: "full", label: "Full" },
                { id: "minimal", label: "Minimal" },
                { id: "hidden", label: "Off" },
              ] as const
            ).map((item) => (
              <Pill key={item.id} active={mode === item.id} onClick={() => setMode(item.id)}>
                {item.label}
              </Pill>
            ))}
          </div>
          {mode !== "hidden" && (
            <Pill
              active={showFingerZones}
              onClick={toggleFingerZones}
              title="Show which finger owns each key"
              className="ml-1"
            >
              Finger Guide
            </Pill>
          )}
        </div>

        <div className="flex items-center gap-3">
          {showFingerZones && mode !== "hidden" && (
            <div className="hidden flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[9.5px] uppercase tracking-[0.1em] text-ink-mute md:flex">
              {FINGER_LABELS.map((f) => (
                <span key={f.label} className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2 w-2" style={{ background: f.color }} aria-hidden="true" />
                  {f.label}
                </span>
              ))}
            </div>
          )}
          {mode === "full" && (
            <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-mute sm:hidden">
              Swipe ↔
            </span>
          )}
        </div>
      </div>

      {mode !== "hidden" && (
        <div className="kp-scroll-light -mx-1 overflow-x-auto px-1 pb-1.5 sm:mx-0 sm:overflow-visible sm:px-0">
          <div
            className={`relative border-2 border-ink bg-[#E4DBC9] p-1.5 shadow-[5px_5px_0_0_rgba(20,19,17,0.9)] sm:p-3 ${
              compact ? "min-w-0" : "min-w-[560px] sm:min-w-0"
            }`}
          >
            <div className="flex flex-col gap-1 sm:gap-1.5" aria-hidden="true">
              {rows.map((row, rowIdx) => (
                <div key={rowIdx} className="flex w-full items-stretch gap-1 sm:gap-1.5">
                  {row.map((k, colIdx) => {
                    const pressed = isKeyPressed(k);
                    const target = isKeyTarget(k);
                    const statChar = k.char?.toLowerCase();
                    const stats = statChar ? charStats[statChar] : undefined;
                    const isUnlocked =
                      k.isModifier || k.char === " " || (statChar ? activeSet.has(statChar) : false);
                    const confidenceColor =
                      !k.isModifier && isUnlocked ? getConfidenceColor(stats) : null;
                    const isHovered = hoveredKeyId === k.id;
                    const isErrorFlash = pressed && lastKeyError;

                    let background = KEY_FACE;
                    let color = k.isModifier ? "#4A443B" : KEY_INK;
                    let borderColor = "rgba(20,19,17,0.55)";
                    let boxShadow = "0 3px 0 0 rgba(20,19,17,0.82)";
                    let transform = "translateY(0)";

                    if (target) {
                      background = theme.accent;
                      color = KEY_INK;
                      borderColor = KEY_INK;
                      boxShadow = `0 3px 0 0 ${KEY_INK}, 0 0 0 3px ${theme.accent}3d`;
                      transform = "translateY(-1px)";
                    }

                    if (pressed) {
                      transform = "translateY(2px)";
                      borderColor = KEY_INK;
                      if (isErrorFlash) {
                        background = "#B91C1C";
                        color = KEY_FACE;
                        boxShadow = "0 1px 0 0 rgba(20,19,17,0.85)";
                      } else if (target) {
                        background = theme.accent;
                        color = KEY_INK;
                        boxShadow = `0 1px 0 0 ${KEY_INK}, 0 0 0 3px ${theme.accent}3d`;
                      } else {
                        background = KEY_INK;
                        color = KEY_FACE;
                        boxShadow = "0 1px 0 0 rgba(20,19,17,0.95)";
                      }
                    }

                    const acc =
                      stats && stats.attempts > 0 ? Math.round(getKeyAccuracy(stats) * 100) : null;
                    const wpm = stats ? Math.round(getKeySpeed(stats) / 5) : 0;
                    const attempts = stats?.attempts ?? 0;
                    const isTargetDarkText = target || background === KEY_FACE || background === "#E4DBC9";
                    const confidenceBarColor =
                      target || pressed
                        ? isTargetDarkText
                          ? KEY_INK
                          : KEY_FACE
                        : confidenceColor;

                    const tooltipAlign =
                      colIdx <= 1
                        ? "left-0 translate-x-0"
                        : colIdx >= row.length - 2
                          ? "right-0 left-auto translate-x-0"
                          : "left-1/2 -translate-x-1/2";

                    return (
                      <div
                        key={k.id}
                        onMouseEnter={() => setHoveredKeyId(k.id)}
                        onMouseLeave={() => setHoveredKeyId(null)}
                        className={`relative flex flex-col items-center justify-center rounded-[3px] border font-mono transition-[transform,background-color,box-shadow,border-color] duration-75 ${
                          isUnlocked ? "opacity-100" : "opacity-40"
                        } ${isErrorFlash ? "animate-shake" : ""}`}
                        style={{
                          flex: k.width,
                          height: mode === "minimal" ? 32 : 40,
                          background,
                          borderColor,
                          boxShadow,
                          transform,
                          color,
                        }}
                      >
                        {showFingerZones && (
                          <span
                            className="absolute left-1.5 right-1.5 top-0 h-[3px] opacity-90"
                            style={{ background: FINGER_COLORS[k.finger] }}
                          />
                        )}

                        {k.shiftLabel && (
                          <span className="mb-0.5 text-[7px] leading-none text-ink-mute sm:text-[8px]">
                            {k.shiftLabel}
                          </span>
                        )}

                        <span
                          className={`leading-none ${
                            k.isModifier || k.id === " "
                              ? "text-[7.5px] font-semibold uppercase tracking-[0.08em] sm:text-[8.5px] sm:tracking-[0.1em]"
                              : "text-[10px] font-semibold sm:text-xs"
                          }`}
                        >
                          {k.label}
                        </span>

                        {k.homing && (
                          <span
                            className="mt-1 h-[2px] w-3"
                            style={{
                              background: target || pressed ? color : "#625B50",
                              opacity: 0.75,
                            }}
                          />
                        )}

                        {confidenceColor && (
                          <span
                            className="absolute bottom-[3px] left-1.5 right-1.5 h-[2.5px] opacity-90"
                            style={{ background: confidenceBarColor || confidenceColor }}
                          />
                        )}

                        {isHovered && !k.isModifier && (
                          <div
                            className={`pointer-events-none absolute -top-[58px] z-40 whitespace-nowrap border-2 border-ink bg-ink px-2.5 py-1.5 font-mono text-[10px] uppercase tracking-[0.06em] text-paper-light shadow-[3px_3px_0_0_var(--vermilion)] ${tooltipAlign}`}
                          >
                            <div className="flex items-center gap-2">
                              <span className="font-bold" style={{ color: theme.accent }}>
                                {k.id === " " ? "SPACE" : k.label}
                              </span>
                              <span>{acc !== null ? `${acc}%` : "—"}</span>
                              <span className="text-paper/60">{wpm > 0 ? `${wpm} wpm` : "—"}</span>
                              <span className="text-paper/60">{attempts}x</span>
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
      )}
    </section>
  );
};

export default KeybrKeyboard;
