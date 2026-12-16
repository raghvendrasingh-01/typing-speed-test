import { useEffect, useRef } from "react";
import { motion } from "motion/react";
import type { SessionStats } from "../typing/types";
import type { Theme } from "../typing/themes";
import Counter from "./reactbits/Counter";
import WpmChart from "./WpmChart";
import GlareHover from "./reactbits/GlareHover";

interface ResultCardProps {
  stats: SessionStats;
  theme: Theme;
  unlocked: string | null;
  copied: boolean;
  sessionNo: number;
  onDrillWeakKeys: () => void;
  onCopy: () => void;
  onViewProgress: () => void;
  onNext: () => void;
}

const BAND_BORDERS = [
  "border-r border-b sm:border-b-0",
  "border-b sm:border-b-0 sm:border-r",
  "border-r",
  "",
];

const ResultCard: React.FC<ResultCardProps> = ({
  stats,
  theme,
  unlocked,
  copied,
  sessionNo,
  onDrillWeakKeys,
  onCopy,
  onViewProgress,
  onNext,
}) => {
  const nextBtnRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const t = window.setTimeout(() => nextBtnRef.current?.focus({ preventScroll: true }), 80);

    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== "Tab") return;
      const root = dialogRef.current;
      if (!root) return;
      const focusable = Array.from(
        root.querySelectorAll<HTMLElement>('button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])')
      ).filter((el) => el.offsetParent !== null);
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement as HTMLElement | null;
      const outside = !active || !root.contains(active);
      if (event.shiftKey && (outside || active === first)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (outside || active === last)) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener("keydown", trapFocus);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("keydown", trapFocus);
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const band = [
    { label: "Raw WPM", value: stats.rawWpm, suffix: "", color: "#141311" },
    { label: "Consistency", value: stats.consistency, suffix: "%", color: "#141311" },
    { label: "Chars typed", value: stats.charsTyped, suffix: "", color: "#141311" },
    {
      label: "Errors",
      value: stats.errors,
      suffix: "",
      color: stats.errors > 0 ? "#B91C1C" : "#0F766E",
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.18 }}
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-ink/80 px-3 py-5 backdrop-blur-[2px] sm:items-center sm:px-6 sm:py-10"
      role="dialog"
      aria-modal="true"
      aria-labelledby="result-title"
      ref={dialogRef}
    >
      <motion.div
        initial={{ y: 18, scale: 0.975, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        exit={{ y: 12, scale: 0.98, opacity: 0 }}
        transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
        className="my-auto w-full max-w-[860px]"
      >
        <GlareHover
          width="100%"
          height="auto"
          background="var(--paper-light)"
          borderRadius="0px"
          borderColor="#141311"
          glareColor="#eb4419"
          glareOpacity={0.26}
          glareAngle={-35}
          glareSize={36}
          softness={0.62}
          variant="sheen"
          blendMode="multiply"
          rimGlint={false}
          mode="hover"
          transitionDuration={800}
          style={{
            display: "block",
            borderWidth: 2,
            borderStyle: "solid",
            borderColor: "#141311",
            boxShadow: "8px 8px 0 0 #141311",
          }}
        >
          <div className="relative w-full bg-paper-light text-ink">
            <div className="h-2 w-full bg-vermilion" aria-hidden="true" />

            <div className="p-4 sm:p-6 md:p-7">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="kp-kicker flex flex-wrap items-center gap-x-2 gap-y-1 text-ink-mute">
                    <span>KeyPulse Press · Official Score Card</span>
                    <span className="text-ink/30">/</span>
                    <span>No. {String(sessionNo).padStart(3, "0")}</span>
                  </div>
                  <h2
                    id="result-title"
                    className="mt-2 select-none font-display text-[clamp(36px,6vw,64px)] uppercase leading-[0.86] tracking-[-0.01em] text-ink"
                  >
                    Session{" "}
                    <span className="font-serif font-normal normal-case italic tracking-[-0.025em] text-vermilion">
                      complete
                    </span>
                  </h2>
                </div>

                <div
                  className="hidden shrink-0 -rotate-6 select-none flex-col items-center justify-center border-[3px] border-vermilion-deep px-3 py-2 text-center leading-none text-vermilion-deep shadow-[2px_2px_0_0_rgba(235,68,25,0.2)] sm:flex"
                  aria-hidden="true"
                >
                  <span className="font-display text-[26px] tracking-[0.04em]">KP</span>
                  <span className="mt-1 font-mono text-[7px] font-bold uppercase tracking-[0.16em]">
                    Session Verified
                  </span>
                  <span className="mt-0.5 font-mono text-[7px] font-bold uppercase tracking-[0.14em]">
                    {theme.name}
                  </span>
                </div>
              </div>

              {unlocked && (
                <motion.div
                  initial={{ scale: 0.94, rotate: -0.6, opacity: 0 }}
                  animate={{ scale: 1, rotate: 0, opacity: 1 }}
                  transition={{ type: "spring", stiffness: 320, damping: 18, delay: 0.12 }}
                  className="mt-4 flex flex-wrap items-center justify-between gap-3 border-2 border-ink bg-acid px-3.5 py-3 shadow-[4px_4px_0_0_var(--ink)]"
                >
                  <div className="flex items-center gap-3">
                    <span className="font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-ink">
                      New key unlocked
                    </span>
                    <span className="grid h-9 w-9 place-items-center border-2 border-ink bg-ink font-display text-xl leading-none text-acid">
                      {unlocked.toUpperCase()}
                    </span>
                  </div>
                  <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.13em] text-ink/70">
                    Added to your adaptive set
                  </span>
                </motion.div>
              )}

              <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12 lg:gap-6">
                <div className="flex flex-col justify-between lg:col-span-4">
                  <div>
                    <div className="kp-kicker text-ink-mute">Words per minute</div>
                    <div className="mt-1 flex items-baseline leading-none">
                      <Counter
                        value={stats.wpm}
                        fontSize="clamp(4.6rem, 10vw, 7.25rem)"
                        fontWeight={400}
                        textColor="#EB4419"
                        className="font-display leading-[0.82]"
                        duration={0.8}
                        bounce={0.25}
                        stagger={0.035}
                        intro
                        tabular
                        padding={2}
                        fade={0.03}
                      />
                    </div>
                  </div>

                  <div className="mt-4 border-t-2 border-ink pt-3">
                    <div className="kp-kicker text-ink-mute">Accuracy</div>
                    <div className="mt-1.5 flex items-baseline font-display text-4xl leading-none text-ink sm:text-[42px]">
                      <Counter
                        value={stats.accuracy}
                        suffix="%"
                        fontSize="1em"
                        fontWeight={400}
                        textColor="#141311"
                        className="font-display"
                        duration={0.7}
                        bounce={0.22}
                        stagger={0.03}
                        tabular
                        padding={0}
                        fade={0.03}
                      />
                    </div>
                    <p className="mt-2 font-mono text-[9px] uppercase leading-relaxed tracking-[0.12em] text-ink-mute">
                      Net score after penalties · {stats.durationSec}s on the clock
                    </p>
                  </div>
                </div>

                <div className="border-t border-ink/15 pt-4 lg:col-span-8 lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
                    <span className="kp-kicker text-ink-mute">Pace chart</span>
                    <div className="flex items-center gap-3 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-ink-mute">
                      <span className="inline-flex items-center gap-1.5">
                        <svg width="18" height="6" viewBox="0 0 18 6" aria-hidden="true">
                          <line x1="0" y1="3" x2="18" y2="3" stroke="#EB4419" strokeWidth="2.5" />
                        </svg>
                        Net
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <svg width="18" height="6" viewBox="0 0 18 6" aria-hidden="true">
                          <line
                            x1="0"
                            y1="3"
                            x2="18"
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
                  <WpmChart samples={stats.samples} theme={theme} height={190} variant="paper" />
                </div>
              </div>

              <div className="mt-4 grid grid-cols-2 border-y-2 border-ink sm:grid-cols-4">
                {band.map((item, idx) => (
                  <div
                    key={item.label}
                    className={`flex flex-col gap-1 border-ink/15 px-3 py-2.5 sm:px-4 ${BAND_BORDERS[idx]}`}
                  >
                    <span className="kp-kicker text-ink-mute">{item.label}</span>
                    <span
                      className="font-mono text-xl font-bold leading-none sm:text-[22px]"
                      style={{ color: item.color }}
                    >
                      {item.value}
                      {item.suffix}
                    </span>
                  </div>
                ))}
              </div>

              {stats.weakChars.length > 0 ? (
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border border-ink/20 bg-paper/60 px-3.5 py-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="kp-kicker mr-1 text-ink-mute">Weak keys</span>
                    {stats.weakChars.map((ch) => (
                      <span
                        key={ch}
                        className="border border-vermilion/50 bg-vermilion/10 px-2 py-1 font-mono text-[11px] font-bold leading-none text-[#B91C1C]"
                      >
                        {ch.toUpperCase()}
                      </span>
                    ))}
                  </div>
                  <span className="font-mono text-[9px] uppercase tracking-[0.12em] text-ink-mute">
                    Flagged in this run
                  </span>
                </div>
              ) : (
                <div className="mt-4 border border-ink/20 bg-paper/60 px-3.5 py-2.5 font-mono text-[9.5px] uppercase tracking-[0.12em] text-ink-mute">
                  Clean run — no weak keys flagged in this session.
                </div>
              )}

              <div className="mt-5 grid grid-cols-2 gap-2.5 lg:grid-cols-4">
                <button
                  type="button"
                  onClick={onDrillWeakKeys}
                  className="border-2 border-ink bg-paper-light px-3 py-3 font-mono text-[10.5px] font-bold uppercase leading-none tracking-[0.12em] text-ink shadow-[3px_3px_0_0_var(--ink)] transition-all duration-100 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_var(--ink)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  Drill Weak Keys
                </button>
                <button
                  type="button"
                  onClick={onCopy}
                  aria-live="polite"
                  className={`border-2 px-3 py-3 font-mono text-[10.5px] font-bold uppercase leading-none tracking-[0.12em] shadow-[3px_3px_0_0_var(--ink)] transition-all duration-100 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_var(--ink)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none ${
                    copied
                      ? "border-[#0F766E] bg-[#0F766E] text-paper-light"
                      : "border-ink bg-paper-light text-ink"
                  }`}
                >
                  {copied ? "Copied!" : "Copy Result"}
                </button>
                <button
                  type="button"
                  onClick={onViewProgress}
                  className="border-2 border-ink bg-paper-light px-3 py-3 font-mono text-[10.5px] font-bold uppercase leading-none tracking-[0.12em] text-ink shadow-[3px_3px_0_0_var(--ink)] transition-all duration-100 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_var(--ink)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  View Progress
                </button>
                <button
                  ref={nextBtnRef}
                  type="button"
                  onClick={onNext}
                  className="border-2 border-ink bg-vermilion-deep px-3 py-3 font-mono text-[10.5px] font-bold uppercase leading-none tracking-[0.12em] text-paper-light shadow-[3px_3px_0_0_var(--ink)] transition-all duration-100 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[4px_4px_0_0_var(--ink)] active:translate-x-0.5 active:translate-y-0.5 active:shadow-none"
                >
                  Next Test (Esc)
                </button>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-ink/15 pt-3 font-mono text-[8.5px] font-semibold uppercase tracking-[0.14em] text-ink-mute">
                <span>KeyPulse Press · Session {String(sessionNo).padStart(3, "0")}</span>
                <span>Saved on this device only · Ink: {theme.name}</span>
              </div>
            </div>
          </div>
        </GlareHover>
      </motion.div>
    </motion.div>
  );
};

export default ResultCard;
