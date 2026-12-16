import type { CaretStyle } from "../typing/types";
import type { SoundProfile } from "../typing/sound";
import { THEMES, getTheme } from "../typing/themes";
import { Pill } from "./editorial";

const SWITCH_OPTIONS: { id: SoundProfile; label: string }[] = [
  { id: "thock", label: "Thock" },
  { id: "tactile", label: "Tactile" },
  { id: "clicky", label: "Clicky" },
  { id: "off", label: "Off" },
];

const CARET_OPTIONS: { id: CaretStyle; label: string }[] = [
  { id: "line", label: "Line" },
  { id: "block", label: "Block" },
  { id: "underline", label: "Under" },
];

interface ConsoleBarProps {
  themeId: string;
  soundProfile: SoundProfile;
  caretStyle: CaretStyle;
  onThemeChange: (id: string) => void;
  onSoundChange: (id: SoundProfile) => void;
  onCaretChange: (id: CaretStyle) => void;
  chromeClass: string;
}

const ConsoleBar: React.FC<ConsoleBarProps> = ({
  themeId,
  soundProfile,
  caretStyle,
  onThemeChange,
  onSoundChange,
  onCaretChange,
  chromeClass,
}) => {
  const activeTheme = getTheme(themeId);

  return (
    <section
      aria-label="Studio console"
      className={`mx-auto mt-5 w-full max-w-[980px] transition-opacity duration-300 sm:mt-6 ${chromeClass}`}
    >
      <div className="border-2 border-ink bg-paper-light shadow-[4px_4px_0_0_rgba(20,19,17,0.9)]">
        <div className="grid grid-cols-1 divide-y-2 divide-ink/10 md:grid-cols-3 md:divide-x-2 md:divide-y-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-3 sm:px-4 md:flex-col md:items-start md:gap-y-2">
            <span className="kp-kicker text-ink-mute">Ink</span>
            <div className="flex items-center gap-1.5" role="group" aria-label="Stage palette">
              {THEMES.map((t) => {
                const active = themeId === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onThemeChange(t.id)}
                    title={t.name}
                    aria-label={`Palette: ${t.name}`}
                    aria-pressed={active}
                    className={`relative h-7 w-7 overflow-hidden border-2 transition-transform duration-100 sm:h-6 sm:w-6 ${
                      active
                        ? "border-ink shadow-[2px_2px_0_0_var(--vermilion)] -translate-y-0.5"
                        : "border-ink/25 hover:-translate-y-0.5 hover:border-ink"
                    }`}
                    style={{ background: t.bg }}
                  >
                    <span
                      className="absolute inset-x-[2px] bottom-[2px] h-[3px]"
                      style={{ background: t.accent }}
                      aria-hidden="true"
                    />
                    <span
                      className="absolute left-[3px] top-[3px] h-1.5 w-2.5"
                      style={{ background: t.text, opacity: 0.85 }}
                      aria-hidden="true"
                    />
                    {active && (
                      <span
                        className="absolute right-[2px] top-[2px] h-1.5 w-1.5 bg-vermilion"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
            </div>
            <span className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.13em] text-ink-mute md:mt-0.5">
              {activeTheme.name}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-3 sm:px-4 md:flex-col md:items-start md:gap-y-2">
            <span className="kp-kicker text-ink-mute">Switch</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {SWITCH_OPTIONS.map((sw) => (
                <Pill
                  key={sw.id}
                  active={soundProfile === sw.id}
                  onClick={() => onSoundChange(sw.id)}
                  title={`${sw.label} switch sound`}
                >
                  {sw.label}
                </Pill>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-3 sm:px-4 md:flex-col md:items-start md:gap-y-2">
            <span className="kp-kicker text-ink-mute">Caret</span>
            <div className="flex flex-wrap items-center gap-1.5">
              {CARET_OPTIONS.map((c) => (
                <Pill
                  key={c.id}
                  active={caretStyle === c.id}
                  onClick={() => onCaretChange(c.id)}
                  title={`${c.label} caret`}
                >
                  {c.label}
                </Pill>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default ConsoleBar;
