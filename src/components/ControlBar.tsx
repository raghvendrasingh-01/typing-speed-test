import type { GhostWpmOption, TestConfig, TestMode } from "../typing/types";
import { Pill } from "./editorial";

const MODE_OPTIONS: { id: TestMode; label: string }[] = [
  { id: "adaptive", label: "Adaptive" },
  { id: "words", label: "Words" },
  { id: "time", label: "Time" },
  { id: "quote", label: "Quote" },
  { id: "code", label: "Code" },
];

const TIME_OPTIONS = [15, 30, 60, 120];
const WORD_OPTIONS = [10, 25, 50, 100];
const GHOST_OPTIONS: { id: GhostWpmOption; label: string }[] = [
  { id: "off", label: "Off" },
  { id: "pb", label: "PB" },
  { id: 60, label: "60" },
  { id: 80, label: "80" },
  { id: 100, label: "100" },
];

interface ControlBarProps {
  config: TestConfig;
  drillChars: string[] | null;
  ghostWpm: GhostWpmOption;
  onUpdateConfig: (patch: Partial<TestConfig>) => void;
  onGhostChange: (value: GhostWpmOption) => void;
  chromeClass: string;
}

const Group: React.FC<{ label: string; title?: string; children: React.ReactNode }> = ({
  label,
  title,
  children,
}) => (
  <div className="flex flex-wrap items-center gap-1.5" title={title}>
    <span className="kp-kicker mr-1 text-ink-mute">{label}</span>
    {children}
  </div>
);

const ControlBar: React.FC<ControlBarProps> = ({
  config,
  drillChars,
  ghostWpm,
  onUpdateConfig,
  onGhostChange,
  chromeClass,
}) => (
  <section
    aria-label="Test setup"
    className={`mt-5 transition-opacity duration-300 sm:mt-6 ${chromeClass}`}
  >
    <div className="border-2 border-ink bg-paper-light px-3 py-2.5 shadow-[4px_4px_0_0_rgba(20,19,17,0.9)] sm:px-4 sm:py-3">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2.5 lg:justify-between">
        <Group label="Mode">
          {MODE_OPTIONS.map((m) => (
            <Pill
              key={m.id}
              active={config.mode === m.id && !drillChars}
              onClick={() => onUpdateConfig({ mode: m.id })}
              title={`Switch to ${m.label.toLowerCase()} mode`}
            >
              {m.label}
            </Pill>
          ))}
        </Group>

        {config.mode === "time" && (
          <Group label="Clock">
            {TIME_OPTIONS.map((t) => (
              <Pill
                key={t}
                active={config.timeSec === t}
                onClick={() => onUpdateConfig({ timeSec: t })}
              >
                {t}s
              </Pill>
            ))}
          </Group>
        )}

        {config.mode === "words" && (
          <Group label="Length">
            {WORD_OPTIONS.map((w) => (
              <Pill
                key={w}
                active={config.wordCount === w}
                onClick={() => onUpdateConfig({ wordCount: w })}
              >
                {w}
              </Pill>
            ))}
          </Group>
        )}

        {(config.mode === "words" || config.mode === "time") && (
          <Group label="Extras">
            <Pill
              active={config.punctuation}
              onClick={() => onUpdateConfig({ punctuation: !config.punctuation })}
              title="Toggle punctuation and symbols"
            >
              @ punct
            </Pill>
            <Pill
              active={config.numbers}
              onClick={() => onUpdateConfig({ numbers: !config.numbers })}
              title="Toggle numbers"
            >
              # num
            </Pill>
          </Group>
        )}

        <span className="hidden h-6 w-px shrink-0 bg-ink/15 sm:block" aria-hidden="true" />

        <Group label="Ghost" title="A second caret paced to a target WPM">
          {GHOST_OPTIONS.map((g) => (
            <Pill
              key={String(g.id)}
              active={ghostWpm === g.id}
              onClick={() => onGhostChange(g.id)}
              title={g.id === "pb" ? "Paced to your personal best WPM" : `Ghost at ${g.label} WPM`}
            >
              {g.label}
            </Pill>
          ))}
        </Group>
      </div>
    </div>
  </section>
);

export default ControlBar;
