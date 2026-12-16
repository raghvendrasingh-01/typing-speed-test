import { useMemo } from "react";
import type { TestConfig } from "../typing/types";
import SplitFlapText from "./reactbits/SplitFlapText";
import BlurText from "./reactbits/BlurText";
import Magnet from "./reactbits/Magnet";
import { PressSeal } from "./editorial";

interface HeroProps {
  config: TestConfig;
  activeKeyCount: number;
  onBegin: () => void;
  chromeClass: string;
}

const Hero: React.FC<HeroProps> = ({ config, activeKeyCount, onBegin, chromeClass }) => {
  const boardPhrases = useMemo(() => {
    switch (config.mode) {
      case "words":
        return [`${config.wordCount} WORD DRILL`, config.punctuation || config.numbers ? "WITH EXTRAS ON" : "PLAIN TEXT RUN", "STAY IN FLOW"];
      case "time":
        return [`${config.timeSec} SECOND RUN`, "RACE THE CLOCK", "STAY IN FLOW"];
      case "quote":
        return ["QUOTE OF THE DAY", "LETTER BY LETTER", "STAY IN FLOW"];
      case "code":
        return ["CODE SNIPPET", "MIND THE SYMBOLS", "STAY IN FLOW"];
      case "adaptive":
      default:
        return ["ADAPTIVE ENGINE", `${activeKeyCount} KEYS IN PLAY`, "PRESS ANY KEY"];
    }
  }, [config.mode, config.timeSec, config.wordCount, config.punctuation, config.numbers, activeKeyCount]);

  const configSummary = useMemo(() => {
    switch (config.mode) {
      case "words": {
        const extras = [
          config.punctuation ? "punctuation" : null,
          config.numbers ? "numbers" : null,
        ].filter(Boolean);
        return `${config.wordCount} words${extras.length ? ` · ${extras.join(" + ")}` : " · plain"}`;
      }
      case "time": {
        const extras = [
          config.punctuation ? "punctuation" : null,
          config.numbers ? "numbers" : null,
        ].filter(Boolean);
        return `${config.timeSec}s clock${extras.length ? ` · ${extras.join(" + ")}` : " · plain"}`;
      }
      case "quote":
        return "A line worth retyping";
      case "code":
        return "Brackets, semicolons, syntax";
      case "adaptive":
      default:
        return `${activeKeyCount} keys in rotation`;
    }
  }, [config.mode, config.timeSec, config.wordCount, config.punctuation, config.numbers, activeKeyCount]);

  return (
    <section
      aria-label="Introduction"
      className={`relative mt-6 transition-opacity duration-300 sm:mt-8 lg:mt-9 ${chromeClass}`}
    >
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-8">
        <div className="relative lg:col-span-7">
          <div className="flex items-center gap-3 font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-ink-mute">
            <span className="inline-block h-2 w-2 bg-vermilion" aria-hidden="true" />
            <span>The Daily Drill</span>
            <span className="h-px w-8 bg-ink/25 sm:w-12" aria-hidden="true" />
            <span>Issue 001</span>
          </div>

          <h2 className="mt-3 select-none font-display text-[clamp(62px,11vw,122px)] uppercase leading-[0.84] tracking-[-0.01em] text-ink sm:mt-4">
            <span className="kp-rise block" style={{ animationDelay: "30ms" }}>
              Type
            </span>
            <span className="kp-rise block" style={{ animationDelay: "110ms" }}>
              <span>in</span>{" "}
              <span className="relative inline-block pr-2 font-serif font-normal normal-case italic tracking-[-0.025em] text-vermilion">
                flow
                <span className="font-display not-italic tracking-normal text-ink">.</span>
                <svg
                  className="absolute -bottom-1 left-0 h-2.5 w-full text-vermilion sm:h-3"
                  viewBox="0 0 220 12"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3 8.5 C 45 2, 92 11, 132 5 S 195 4, 217 7"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </span>
          </h2>

          <div className="mt-5 max-w-xl sm:mt-6">
            <BlurText
              text="A studio for your fingers. Adaptive drills, seven press inks and a switch-tested soundtrack — built for the simple pleasure of typing well."
              className="gap-x-0 font-sans text-[14.5px] leading-relaxed text-ink-mute sm:text-[16px]"
              delay={26}
              animateBy="words"
              direction="top"
              trigger="load"
              effect="blur"
              stepDuration={0.4}
              blur={7}
              distance={16}
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 sm:mt-6">
            <Magnet padding={50} magnetStrength={5} maxOffset={9} wrapperClassName="inline-block">
              <button
                type="button"
                onClick={onBegin}
                className="group inline-flex items-center gap-2.5 border-2 border-ink bg-vermilion-deep px-4 py-3 font-mono text-[11px] font-bold uppercase leading-none tracking-[0.16em] text-paper-light shadow-[4px_4px_0_0_var(--ink)] transition-all duration-100 hover:-translate-x-0.5 hover:-translate-y-0.5 hover:shadow-[5px_5px_0_0_var(--ink)] active:translate-x-1 active:translate-y-1 active:shadow-none sm:px-5 sm:text-xs"
              >
                Start typing
                <span aria-hidden="true" className="text-sm leading-none">
                  ↓
                </span>
              </button>
            </Magnet>
            <p className="font-mono text-[10px] uppercase leading-relaxed tracking-[0.13em] text-ink-mute">
              or just press any key
              <span className="mx-1.5 text-vermilion">/</span>
              no sign-up
            </p>
          </div>
        </div>

        <div className="relative lg:col-span-5">
          <div className="relative border-2 border-ink bg-ink-panel p-2.5 shadow-[7px_7px_0_0_var(--ink)] sm:p-3.5 sm:shadow-[9px_9px_0_0_var(--ink)]">
            <div className="mb-2.5 flex items-center justify-between gap-3 px-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-paper/55">
              <span className="inline-flex items-center gap-2">
                <span className="kp-dot inline-block h-1.5 w-1.5 rounded-full bg-vermilion" aria-hidden="true" />
                Departures · Live Setup
              </span>
            </div>

            <div className="kp-board-size overflow-hidden border border-paper/10 bg-[#100f0d] px-2 py-2.5 sm:px-3">
              <SplitFlapText
                words={boardPhrases}
                padTo={16}
                align="left"
                flipDuration={0.11}
                stagger={0.045}
                cycleDelay={2800}
                flipsPerChar={7}
                tileColor="#1e1b17"
                textColor="#f1ece1"
                tileRadius={2}
                gap={3}
                fontSize="var(--kp-board-font)"
                loop
                intro
                glare={0.35}
                depth={0.6}
                order="left"
              />
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-3 px-0.5 font-mono text-[9px] uppercase tracking-[0.14em] text-paper/60">
              <span className="min-w-0 truncate">
                Now boarding <span className="text-paper/30">·</span>{" "}
                <span className="text-paper/90">{configSummary}</span>
              </span>
              <span className="hidden shrink-0 text-paper/40 sm:inline">Gate 01 · KP / 001</span>
            </div>
          </div>

          <div className="pointer-events-none absolute -top-7 right-2 h-[78px] w-[78px] text-vermilion drop-shadow-[2px_2px_0_rgba(20,19,17,0.85)] sm:-right-6 sm:-top-9 sm:h-[104px] sm:w-[104px]">
            <PressSeal className="kp-spin-slow h-full w-full" />
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
