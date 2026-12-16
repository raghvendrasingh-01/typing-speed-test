import ShinyText from "./reactbits/ShinyText";

const TICKER_ITEMS = [
  "KeyPulse Press",
  "Vol. 01 — The Keyboard Edition",
  "Adaptive Typing Studio",
  "Five Modes · Seven Inks",
  "Set in Anton & Instrument Serif",
  "No Accounts · Local Storage Only",
  "Printed on Bone Stock",
  "Est. 2026",
];

export const DatelineTicker: React.FC = () => (
  <div className="relative overflow-hidden border-b-2 border-ink bg-ink text-paper">
    <span className="sr-only">KeyPulse Press — Adaptive Typing Studio</span>
    <div className="kp-marquee flex w-max will-change-transform" aria-hidden="true">
      {[0, 1].map((copy) => (
        <div
          key={copy}
          className="flex shrink-0 items-center gap-5 whitespace-nowrap px-2.5 py-1.5 font-mono text-[9px] font-medium uppercase tracking-[0.22em] sm:gap-6 sm:px-3 sm:text-[10px]"
        >
          {TICKER_ITEMS.map((item, i) => (
            <span key={i} className="inline-flex items-center gap-5 sm:gap-6">
              <span className={i === 0 ? "text-paper" : "text-paper/70"}>{item}</span>
              <span className="text-vermilion" aria-hidden="true">
                ✦
              </span>
            </span>
          ))}
        </div>
      ))}
    </div>
  </div>
);

interface MastheadProps {
  view: "practice" | "progress";
  onViewChange: (view: "practice" | "progress") => void;
  focusMode: boolean;
  onToggleFocus: () => void;
  chromeClass: string;
}

const Masthead: React.FC<MastheadProps> = ({
  view,
  onViewChange,
  focusMode,
  onToggleFocus,
  chromeClass,
}) => (
  <header className={`relative pt-4 transition-opacity duration-300 sm:pt-5 ${chromeClass}`}>
    <div className="mx-auto w-full max-w-[1180px] px-4 sm:px-6 lg:px-8">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 border-b-2 border-ink pb-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <div className="col-start-1 row-start-1 flex min-w-0 items-center gap-3">
          <div
            className="grid h-10 w-10 shrink-0 select-none place-items-center bg-ink font-display text-[22px] leading-none text-paper-light shadow-[3px_3px_0_0_var(--vermilion)] max-[359px]:h-9 max-[359px]:w-9 max-[359px]:text-lg sm:h-11 sm:w-11 sm:text-2xl"
            aria-hidden="true"
          >
            KP
          </div>
          <div className="min-w-0">
            <div className="flex items-baseline gap-2">
              <h1 className="whitespace-nowrap font-display text-[23px] leading-none tracking-[0.015em] text-ink max-[359px]:text-[20px] sm:text-[28px]">
                KEYPULSE
              </h1>
              <span className="hidden -rotate-3 border border-vermilion-deep px-1 py-0.5 font-mono text-[8.5px] font-bold uppercase leading-none tracking-[0.18em] text-vermilion-deep sm:inline-block">
                Press
              </span>
            </div>
            <p className="mt-1 whitespace-nowrap font-mono text-[9px] uppercase leading-none tracking-[0.17em] text-ink-mute max-[359px]:hidden sm:text-[10px]">
              <ShinyText
                text="Adaptive Typing Studio"
                color="#6e675b"
                shineColor="#be320c"
                speed={2.6}
                shineWidth={46}
                trigger="hover"
              />
            </p>
          </div>
        </div>

        <nav
          aria-label="Primary views"
          className="col-span-2 row-start-2 flex items-center gap-5 sm:col-span-1 sm:col-start-2 sm:row-start-1 sm:justify-self-center"
        >
          {(
            [
              { id: "practice", index: "01", label: "Practice" },
              { id: "progress", index: "02", label: "Progress" },
            ] as const
          ).map((item) => {
            const active = view === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onViewChange(item.id)}
                aria-current={active ? "page" : undefined}
                className={`group inline-flex items-baseline gap-1.5 border-b-2 pb-1 font-mono text-[11px] font-bold uppercase tracking-[0.15em] transition-colors ${
                  active
                    ? "border-vermilion text-ink"
                    : "border-transparent text-ink-mute hover:border-ink/30 hover:text-ink"
                }`}
              >
                <span
                  className={`text-[9px] font-semibold tracking-[0.08em] ${
                    active ? "text-vermilion-deep" : "text-ink-mute/70"
                  }`}
                >
                  {item.index}
                </span>
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="col-start-2 row-start-1 flex items-center justify-self-end gap-2 sm:col-start-3">
          <button
            type="button"
            onClick={onToggleFocus}
            aria-pressed={focusMode}
            title="Toggle zen focus mode"
            className={`inline-flex items-center gap-1.5 border px-2.5 py-2 font-mono text-[10px] font-bold uppercase leading-none tracking-[0.12em] transition-colors ${
              focusMode
                ? "border-ink bg-ink text-paper-light"
                : "border-ink/25 bg-paper-light/60 text-ink-mute hover:border-ink hover:text-ink"
            }`}
          >
            <span
              className={`inline-block h-1.5 w-1.5 rounded-full ${
                focusMode ? "bg-vermilion" : "border border-ink/50"
              }`}
              aria-hidden="true"
            />
            <span className="hidden sm:inline">Zen</span>
            <span className="sm:hidden">Z</span>
          </button>
          <a
            href="https://raghvendrasingh-01.github.io/"
            className="inline-flex items-center gap-1 border border-ink bg-ink px-2.5 py-2 font-mono text-[10px] font-bold uppercase leading-none tracking-[0.12em] text-paper-light transition-colors hover:border-vermilion-deep hover:bg-vermilion-deep"
          >
            Portfolio
            <span aria-hidden="true">↗</span>
          </a>
        </div>
      </div>
    </div>
  </header>
);

export default Masthead;
