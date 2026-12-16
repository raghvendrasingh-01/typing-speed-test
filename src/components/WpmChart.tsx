import { useState, useId } from "react";
import type { WpmSample } from "../typing/types";
import type { Theme } from "../typing/themes";

interface WpmChartProps {
  samples: WpmSample[];
  theme: Theme;
  height?: number;
  variant?: "stage" | "paper";
  sampleUnit?: string;
  sampleLabel?: string;
}

interface Point {
  x: number;
  y: number;
}

const buildSmoothPath = (points: Point[]): string => {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  let d = `M ${points[0].x.toFixed(2)} ${points[0].y.toFixed(2)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`;
  }
  return d;
};

const WpmChart: React.FC<WpmChartProps> = ({
  samples,
  theme,
  height = 160,
  variant = "stage",
  sampleUnit = "s",
  sampleLabel = "SECOND",
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const gradId = useId().replace(/:/g, "");
  const paper = variant === "paper";

  const palette = {
    grid: paper ? "#141311" : theme.sub,
    gridOpacity: paper ? 0.14 : 0.2,
    axis: paper ? "#625B50" : theme.sub,
    text: paper ? "#141311" : theme.text,
    sub: paper ? "#625B50" : theme.sub,
    net: paper ? "#EB4419" : theme.accent,
    raw: paper ? "#625B50" : theme.sub,
    error: paper ? "#B91C1C" : theme.error,
    surface: paper ? "#F7F3EA" : theme.bg,
    tooltipBg: paper ? "#141311" : theme.bgAccent,
    tooltipText: paper ? "#F1ECE1" : theme.text,
    tooltipSub: paper ? "rgba(241, 236, 225, 0.65)" : theme.sub,
  };

  if (samples.length === 0) {
    return (
      <div
        className="flex w-full items-center justify-center font-mono text-[10.5px] uppercase tracking-[0.14em]"
        style={{ height, color: palette.sub }}
      >
        No samples recorded yet
      </div>
    );
  }

  const width = 640;
  const padL = 36;
  const padR = 14;
  const padT = 14;
  const padB = 22;
  const innerW = width - padL - padR;
  const innerH = height - padT - padB;

  const maxVal = Math.max(40, ...samples.map((s) => Math.max(s.wpm, s.raw)));
  const yMax = Math.ceil(maxVal / 20) * 20;

  const xFor = (idx: number) =>
    samples.length === 1
      ? padL + innerW / 2
      : padL + (idx / (samples.length - 1)) * innerW;

  const yFor = (val: number) =>
    padT + innerH - (Math.max(0, Math.min(yMax, val)) / yMax) * innerH;

  const netPoints: Point[] = samples.map((s, i) => ({ x: xFor(i), y: yFor(s.wpm) }));
  const rawPoints: Point[] = samples.map((s, i) => ({ x: xFor(i), y: yFor(s.raw) }));

  const netPath = buildSmoothPath(netPoints);
  const rawPath = buildSmoothPath(rawPoints);

  const areaPath =
    netPoints.length > 1
      ? `${netPath} L ${netPoints[netPoints.length - 1].x.toFixed(2)} ${(padT + innerH).toFixed(2)} L ${netPoints[0].x.toFixed(2)} ${(padT + innerH).toFixed(2)} Z`
      : "";

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => Math.round(yMax * t));

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    if (samples.length === 1) {
      setHoverIdx(0);
      return;
    }
    const clamped = Math.max(padL, Math.min(padL + innerW, relX));
    const idx = Math.round(((clamped - padL) / innerW) * (samples.length - 1));
    setHoverIdx(Math.max(0, Math.min(samples.length - 1, idx)));
  };

  const hoverSafeIdx =
    hoverIdx !== null && hoverIdx >= 0 && hoverIdx < samples.length ? hoverIdx : null;
  const hovered = hoverSafeIdx !== null ? samples[hoverSafeIdx] : null;
  const hoverX = hoverSafeIdx !== null ? xFor(hoverSafeIdx) : 0;
  const hoverPct = (hoverX / width) * 100;
  const lastSample = samples[samples.length - 1];

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        style={{ height }}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIdx(null)}
        role="img"
        aria-label={`WPM chart with ${samples.length} samples, ending at ${lastSample.wpm} net WPM.`}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={palette.net} stopOpacity={paper ? "0.16" : "0.26"} />
            <stop offset="100%" stopColor={palette.net} stopOpacity="0" />
          </linearGradient>
        </defs>

        {ticks.map((tick) => {
          const y = yFor(tick);
          return (
            <g key={tick}>
              <line
                x1={padL}
                y1={y}
                x2={width - padR}
                y2={y}
                stroke={palette.grid}
                strokeOpacity={palette.gridOpacity}
                strokeDasharray="2 4"
              />
              <text
                x={padL - 7}
                y={y + 3}
                textAnchor="end"
                fontSize="10"
                fontFamily="'JetBrains Mono', ui-monospace, monospace"
                fill={palette.axis}
                opacity={0.9}
              >
                {tick}
              </text>
            </g>
          );
        })}

        {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}

        <path
          d={rawPath}
          fill="none"
          stroke={palette.raw}
          strokeWidth={1.5}
          strokeDasharray="4 4"
          opacity={paper ? 0.6 : 0.7}
        />

        <path
          d={netPath}
          fill="none"
          stroke={palette.net}
          strokeWidth={2.6}
          strokeLinecap="round"
          strokeLinejoin="round"
          pathLength={1}
          className="kp-chart-line"
        />

        {netPoints.length > 0 && (
          <circle
            cx={netPoints[netPoints.length - 1].x}
            cy={netPoints[netPoints.length - 1].y}
            r={3.4}
            fill={palette.net}
            stroke={palette.surface}
            strokeWidth={1.5}
          />
        )}

        {samples.map((s, i) => {
          if (s.errors <= 0) return null;
          const cx = xFor(i);
          const cy = yFor(s.wpm);
          const r = 3.5;
          return (
            <g key={`err-${i}`} stroke={palette.error} strokeWidth={1.9} strokeLinecap="round">
              <line x1={cx - r} y1={cy - r} x2={cx + r} y2={cy + r} />
              <line x1={cx + r} y1={cy - r} x2={cx - r} y2={cy + r} />
            </g>
          );
        })}

        {hoverSafeIdx !== null && hovered && (
          <g>
            <line
              x1={hoverX}
              y1={padT}
              x2={hoverX}
              y2={padT + innerH}
              stroke={palette.text}
              strokeOpacity={0.3}
              strokeDasharray="2 2"
            />
            <circle cx={hoverX} cy={yFor(hovered.raw)} r={3.2} fill={palette.sub} />
            <circle
              cx={hoverX}
              cy={yFor(hovered.wpm)}
              r={4.2}
              fill={palette.net}
              stroke={palette.surface}
              strokeWidth={1.5}
            />
          </g>
        )}

        {samples.length > 1 && (
          <>
            <text
              x={padL}
              y={height - 4}
              fontSize="10"
              fontFamily="'JetBrains Mono', ui-monospace, monospace"
              fill={palette.axis}
              opacity={0.9}
            >
              {samples[0].time}{sampleUnit}
            </text>
            <text
              x={width - padR}
              y={height - 4}
              textAnchor="end"
              fontSize="10"
              fontFamily="'JetBrains Mono', ui-monospace, monospace"
              fill={palette.axis}
              opacity={0.9}
            >
              {samples[samples.length - 1].time}{sampleUnit}
            </text>
          </>
        )}
      </svg>

      {hoverSafeIdx !== null && hovered && (
        <div
          className={`pointer-events-none absolute top-1 z-30 whitespace-nowrap px-2.5 py-2 font-mono text-[10.5px] leading-relaxed ${
            paper ? "border-2 border-ink" : "border"
          }`}
          style={{
            left: `${Math.min(82, Math.max(4, hoverPct))}%`,
            transform: hoverPct > 62 ? "translateX(-100%)" : hoverPct < 22 ? "translateX(0)" : "translateX(-50%)",
            background: palette.tooltipBg,
            borderColor: paper ? "#141311" : `${theme.accent}88`,
            color: palette.tooltipText,
            boxShadow: paper ? "3px 3px 0 0 rgba(20,19,17,0.35)" : "none",
          }}
        >
          <div style={{ color: palette.tooltipSub }}>{sampleLabel} {hovered.time}{sampleUnit}</div>
          <div>
            NET WPM: <span style={{ color: palette.net }}>{hovered.wpm}</span>
          </div>
          <div>
            RAW WPM: <span style={{ color: palette.tooltipSub }}>{hovered.raw}</span>
          </div>
          <div>
            ERRORS:{" "}
            <span style={{ color: hovered.errors > 0 ? (paper ? "#FF8A7A" : theme.error) : paper ? "#7FE3C6" : theme.correct }}>
              {hovered.errors}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

export default WpmChart;
