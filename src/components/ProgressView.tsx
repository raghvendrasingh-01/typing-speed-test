import type { LessonState } from "../typing/types";
import type { Theme } from "../typing/themes";
import { getKeyAccuracy, getWeakChars } from "../typing/engine";
import { CHAR_PROGRESSION } from "../typing/storage";
import KeyHeatmap from "./KeyHeatmap";
import WpmChart from "./WpmChart";
import Counter from "./reactbits/Counter";
import BlurText from "./reactbits/BlurText";
import { Pill } from "./editorial";

interface ProgressViewProps {
  lessonState: LessonState;
  theme: Theme;
  heatMetric: "speed" | "accuracy";
  onHeatMetricChange: (metric: "speed" | "accuracy") => void;
  onResetProgress: () => void;
  onDrillWeakKeys: (targets: string[]) => void;
}

const LEDGER_CELL_BORDERS = [
  "border-r border-b lg:border-b-0",
  "border-b lg:border-r lg:border-b-0",
  "border-r",
  "",
];

const ProgressView: React.FC<ProgressViewProps> = ({
  lessonState,
  theme,
  heatMetric,
  onHeatMetricChange,
  onResetProgress,
  onDrillWeakKeys,
}) => {
  const weakChars = getWeakChars(lessonState.charStats, lessonState.activeChars);
  const avgAccuracy =
    lessonState.totalCharsTyped > 0
      ? Math.round((lessonState.totalCorrect / lessonState.totalCharsTyped) * 100)
      : 0;
  const progressPercent = (lessonState.activeChars.length / CHAR_PROGRESSION.length) * 100;
  const historySamples = lessonState.history.slice(-30).map((h, i) => ({
    time: i + 1,
    wpm: h.wpm,
    raw: h.rawWpm,
    errors: 0,
  }));

  const ledger = [
    {
      label: "Sessions",
      sub: "Logged on this device",
      value: lessonState.totalSessions,
      color: "#141311",
      suffix: undefined as string | undefined,
    },
    {
      label: "Best WPM",
      sub: "Personal record",
      value: lessonState.bestWpm,
      color: "#EB4419",
      suffix: undefined as string | undefined,
    },
    {
      label: "Avg accuracy",
      sub: "All-time keystrokes",
      value: avgAccuracy,
      color: "#141311",
      suffix: "%",
    },
    {
      label: "Streak",
      sub: "Consecutive days",
      value: lessonState.currentStreak,
      color: "#141311",
      suffix: undefined as string | undefined,
    },
  ];

  return (
    <div className="mt-5 sm:mt-7">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <div>
            <div className="kp-kicker flex items-center gap-2.5 text-ink-mute">
              <span className="inline-block h-2 w-2 bg-vermilion" aria-hidden="true" />
              02 — Field Report
            </div>
            <h2 className="mt-2 select-none font-display text-[clamp(48px,7.5vw,92px)] uppercase leading-[0.86] tracking-[-0.01em] text-ink">
              The{" "}
              <span className="pr-1 font-serif font-normal normal-case italic tracking-[-0.025em] text-vermilion">
                ledger
              </span>
            </h2>
          </div>
          <div className="max-w-sm pb-1">
            <BlurText
              text="Every keystroke leaves a mark. Read the numbers, find the friction, drill the wobble."
              className="gap-x-0 font-sans text-sm leading-relaxed text-ink-mute sm:text-[15px]"
              delay={18}
              animateBy="words"
              trigger="view"
              effect="blur"
              stepDuration={0.32}
              blur={6}
              distance={14}
            />
          </div>
        </div>

        {/* Ledger summary */}
        <section
          aria-label="Session ledger"
          className="border-2 border-ink bg-paper-light shadow-[6px_6px_0_0_var(--ink)]"
        >
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-ink/15 px-4 py-2.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-ink-mute sm:px-6">
            <span className="text-ink">KeyPulse Press · Field Report</span>
            <span>Report No. {String(Math.max(1, lessonState.totalSessions)).padStart(3, "0")}</span>
            <span className="hidden sm:inline">Kept in this browser only</span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4">
            {ledger.map((item, idx) => (
              <div
                key={item.label}
                className={`flex flex-col gap-1.5 border-ink/15 px-4 py-4 sm:px-6 sm:py-5 ${LEDGER_CELL_BORDERS[idx]}`}
              >
                <span className="kp-kicker text-ink-mute">{item.label}</span>
                <div className="flex items-baseline leading-none">
                  <Counter
                    value={item.value}
                    suffix={item.suffix}
                    fontSize="clamp(2.5rem, 4.6vw, 3.5rem)"
                    fontWeight={400}
                    textColor={item.color}
                    className="font-display uppercase"
                    duration={0.8}
                    bounce={0.22}
                    stagger={0.04}
                    intro
                    tabular
                    padding={0}
                    fade={0.04}
                  />
                </div>
                <span className="font-mono text-[9px] uppercase tracking-[0.13em] text-ink-mute">
                  {item.sub}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-ink/15 px-4 py-3.5 sm:px-6 sm:py-4">
            <div className="mb-2 flex items-center justify-between gap-3 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-ink-mute">
              <span>Adaptive keys unlocked</span>
              <span className="text-ink">
                {lessonState.activeChars.length} / {CHAR_PROGRESSION.length} · {Math.round(progressPercent)}%
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden border border-ink/30 bg-paper p-[1.5px]">
              <div
                className="h-full bg-vermilion transition-[width] duration-700 ease-out"
                style={{ width: `${progressPercent}%` }}
              />
            </div>
          </div>
        </section>

        {/* Heatmap */}
        <section
          aria-label="Keyboard heatmap"
          className="mt-5 border-2 border-ink bg-paper-light p-4 shadow-[5px_5px_0_0_rgba(20,19,17,0.9)] sm:p-6"
        >
          <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
            <div>
              <div className="kp-kicker flex items-center gap-2 text-ink-mute">
                <span className="inline-block h-1.5 w-1.5 bg-vermilion" aria-hidden="true" />
                Pressure Map
              </div>
              <h3 className="mt-1 font-display text-2xl uppercase leading-none text-ink sm:text-3xl">
                Keyboard Heatmap
              </h3>
            </div>
            <div className="flex items-center gap-1.5" role="group" aria-label="Heatmap metric">
              <Pill active={heatMetric === "speed"} onClick={() => onHeatMetricChange("speed")}>
                Speed
              </Pill>
              <Pill active={heatMetric === "accuracy"} onClick={() => onHeatMetricChange("accuracy")}>
                Accuracy
              </Pill>
            </div>
          </div>
          <KeyHeatmap
            charStats={lessonState.charStats}
            activeChars={lessonState.activeChars}
            metric={heatMetric}
          />
        </section>

        {/* History + weak keys */}
        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
          <section
            aria-label="WPM history"
            className="border-2 border-ink bg-paper-light p-4 shadow-[5px_5px_0_0_rgba(20,19,17,0.9)] sm:p-6 lg:col-span-7"
          >
            <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
              <div>
                <div className="kp-kicker flex items-center gap-2 text-ink-mute">
                  <span className="inline-block h-1.5 w-1.5 bg-vermilion" aria-hidden="true" />
                  Form Guide
                </div>
                <h3 className="mt-1 font-display text-2xl uppercase leading-none text-ink sm:text-3xl">
                  WPM History
                </h3>
              </div>
              <div className="flex items-center gap-3 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-mute">
                <span className="inline-flex items-center gap-1.5">
                  <svg width="20" height="6" viewBox="0 0 20 6" aria-hidden="true">
                    <line x1="0" y1="3" x2="20" y2="3" stroke="#EB4419" strokeWidth="2.5" />
                  </svg>
                  Net
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <svg width="20" height="6" viewBox="0 0 20 6" aria-hidden="true">
                    <line
                      x1="0"
                      y1="3"
                      x2="20"
                      y2="3"
                      stroke="#625B50"
                      strokeWidth="1.6"
                      strokeDasharray="4 3"
                    />
                  </svg>
                  Raw
                </span>
              </div>
            </div>

            {historySamples.length > 1 ? (
              <WpmChart
                samples={historySamples}
                theme={theme}
                height={190}
                variant="paper"
                sampleUnit=""
                sampleLabel="RUN"
              />
            ) : (
              <div className="flex h-[190px] flex-col items-center justify-center border border-dashed border-ink/25 bg-paper/60 px-4 text-center">
                <span className="font-display text-4xl uppercase leading-none text-ink/20" aria-hidden="true">
                  ···
                </span>
                <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.14em] text-ink-mute">
                  Finish two sessions to draw your form line.
                </p>
              </div>
            )}
          </section>

          <section
            aria-label="Weak keys"
            className="flex flex-col border-2 border-ink bg-paper-light p-4 shadow-[5px_5px_0_0_rgba(20,19,17,0.9)] sm:p-6 lg:col-span-5"
          >
            <div>
              <div className="kp-kicker flex items-center gap-2 text-ink-mute">
                <span className="inline-block h-1.5 w-1.5 bg-vermilion" aria-hidden="true" />
                Wanted
              </div>
              <h3 className="mt-1 font-display text-2xl uppercase leading-none text-ink sm:text-3xl">
                Weak Keys
              </h3>
            </div>

            {weakChars.length > 0 ? (
              <>
                <div className="mt-4 flex flex-wrap gap-2">
                  {weakChars.map((char) => {
                    const stats = lessonState.charStats[char];
                    const acc =
                      stats && stats.attempts > 0
                        ? Math.round(getKeyAccuracy(stats) * 100)
                        : 0;
                    return (
                      <div
                        key={char}
                        className="flex w-[62px] flex-col items-center border-2 border-vermilion bg-vermilion/10 px-2 pb-1.5 pt-2"
                        title={`${char.toUpperCase()}: ${acc}% accuracy`}
                      >
                        <span className="font-display text-[28px] uppercase leading-none text-ink">
                          {char.toUpperCase()}
                        </span>
                        <span className="mt-1 font-mono text-[10px] font-bold text-[#B91C1C]">
                          {acc}%
                        </span>
                      </div>
                    );
                  })}
                </div>
                <p className="mt-4 text-sm leading-relaxed text-ink-mute">
                  These keys slipped below the 85% line. A short focused drill puts them back
                  to work.
                </p>
                <button
                  type="button"
                  onClick={() => onDrillWeakKeys(weakChars)}
                  className="mt-4 inline-flex items-center justify-center gap-2 self-start border-2 border-ink bg-vermilion-deep px-4 py-3 font-mono text-[11px] font-bold uppercase leading-none tracking-[0.15em] text-paper-light shadow-[4px_4px_0_0_var(--ink)] transition-all duration-100 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_0_var(--ink)] active:translate-x-1 active:translate-y-1 active:shadow-none"
                >
                  Drill these keys
                  <span aria-hidden="true">→</span>
                </button>
              </>
            ) : (
              <div className="mt-4 flex flex-1 flex-col justify-center">
                <div className="flex items-start gap-3 border-2 border-[#0F766E] bg-[#0F766E]/10 px-3.5 py-3.5">
                  <span
                    className="grid h-9 w-9 shrink-0 place-items-center border-2 border-[#0F766E] bg-paper-light font-mono text-lg font-bold text-[#0F766E]"
                    aria-hidden="true"
                  >
                    ✓
                  </span>
                  <div>
                    <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[#0F766E]">
                      Clean sheet
                    </p>
                    <p className="mt-1 text-sm leading-relaxed text-ink-mute">
                      No weak keys on file. Keep the rhythm steady and they stay away.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </section>
        </div>

        <div className="mt-6 flex flex-col-reverse items-stretch justify-between gap-3 border-t-2 border-ink/15 pt-4 sm:flex-row sm:items-center">
          <p className="font-mono text-[9.5px] uppercase leading-relaxed tracking-[0.13em] text-ink-mute">
            Resetting wipes every session, key stat and unlock on this device.
          </p>
          <button
            type="button"
            onClick={onResetProgress}
            title="Erase all sessions, key stats and unlocks on this device"
            className="shrink-0 border-2 border-[#B91C1C] px-4 py-2.5 font-mono text-[10.5px] font-bold uppercase leading-none tracking-[0.14em] text-[#B91C1C] transition-colors hover:bg-[#B91C1C] hover:text-paper-light"
          >
            Reset All Progress
          </button>
        </div>
    </div>
  );
};

export default ProgressView;
