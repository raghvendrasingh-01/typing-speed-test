import { useId } from "react";

export const Pill: React.FC<{
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  title?: string;
  className?: string;
  "aria-label"?: string;
}> = ({ active, onClick, children, title, className = "", ...rest }) => (
  <button
    type="button"
    onClick={onClick}
    title={title}
    aria-pressed={active}
    aria-label={rest["aria-label"]}
    className={`inline-flex select-none items-center justify-center gap-1 border px-1.5 py-1.5 font-mono text-[10px] font-semibold uppercase leading-none tracking-[0.08em] transition-colors duration-150 sm:px-2.5 sm:text-[10.5px] sm:tracking-[0.1em] ${
      active
        ? "border-ink bg-ink text-paper-light"
        : "border-ink/20 bg-transparent text-ink-mute hover:border-ink hover:text-ink"
    } ${className}`}
  >
    {children}
  </button>
);

export const Kbd: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = "",
}) => (
  <kbd
    className={`inline-block border border-ink/35 bg-paper-light px-1.5 py-0.5 font-mono text-[10px] font-semibold leading-none text-ink shadow-[1.5px_1.5px_0_0_rgba(20,19,17,0.25)] ${className}`}
  >
    {children}
  </kbd>
);

export const PressSeal: React.FC<{ className?: string; label?: string }> = ({
  className = "",
  label = "KEYPULSE PRESS · ADAPTIVE TYPE STUDIO · EST. 2026 ·",
}) => {
  const rawId = useId();
  const pathId = `seal-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  return (
    <div className={className} aria-hidden="true">
      <svg viewBox="0 0 120 120" className="h-full w-full overflow-visible">
        <defs>
          <path
            id={pathId}
            d="M 60,60 m -43,0 a 43,43 0 1,1 86,0 a 43,43 0 1,1 -86,0"
          />
        </defs>
        <circle cx="60" cy="60" r="57" fill="none" stroke="currentColor" strokeWidth="2.2" />
        <circle
          cx="60"
          cy="60"
          r="54.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="0.8"
          strokeDasharray="1.5 3.2"
        />
        <circle
          cx="60"
          cy="60"
          r="34"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeDasharray="2 2.5"
        />
        <text
          fontSize="7.4"
          fontFamily="'JetBrains Mono', ui-monospace, monospace"
          fontWeight="700"
          letterSpacing="1.55"
          fill="currentColor"
        >
          <textPath href={`#${pathId}`} startOffset="0">
            {label}
          </textPath>
        </text>
        <text
          x="60"
          y="56.5"
          textAnchor="middle"
          fontFamily="Anton, Impact, sans-serif"
          fontSize="22"
          fill="currentColor"
        >
          KP
        </text>
        <text
          x="60"
          y="69.5"
          textAnchor="middle"
          fontFamily="'JetBrains Mono', ui-monospace, monospace"
          fontSize="5.6"
          fontWeight="700"
          letterSpacing="1.6"
          fill="currentColor"
        >
          PRESS
        </text>
      </svg>
    </div>
  );
};

export const Kicker: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = "",
}) => <span className={`kp-kicker ${className}`}>{children}</span>;
