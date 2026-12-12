import { useState, useId } from "react";
import type { WpmSample } from "../typing/types";
import type { Theme } from "../typing/themes";

interface WpmChartProps {
  samples: WpmSample[];
  theme: Theme;
  height?: number;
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

const WpmChart: React.FC<WpmChartProps> = ({ samples, theme, height = 160 }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const gradId = useId().replace(/:/g, "");

  if (samples.length === 0) {
    return (
      <div
        className="w-full flex items-center justify-center text-xs font-mono"
        style={{ height, color: theme.sub }}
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

  const maxVal = Math.max(
    40,
    ...samples.map((s) => Math.max(s.wpm, s.raw))
  );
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
    const relX = ((e.clientX - rect.left) / rect.width) * width;
    if (samples.length === 1) {
      setHoverIdx(0);
      return;
    }
    const clamped = Math.max(padL, Math.min(padL + innerW, relX));
    const idx = Math.round(((clamped - padL) / innerW) * (samples.length - 1));
    setHoverIdx(Math.max(0, Math.min(samples.length - 1, idx)));
  };

  const hovered = hoverIdx !== null ? samples[hoverIdx] : null;
  const hoverX = hoverIdx !== null ? xFor(hoverIdx) : 0;

  return (
    <div className="relative w-full select-none">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        style={{ height }}
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIdx(null)}
      >
        <defs>
          <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.accent} stopOpacity="0.28" />
            <stop offset="100%" stopColor={theme.accent} stopOpacity="0.0" />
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
                stroke={theme.sub}
                strokeOpacity={0.18}
                strokeDasharray="3 3"
              />
              <text
                x={padL - 6}
                y={y + 3}
                textAnchor="end"
                fontSize="10"
                fontFamily="JetBrains Mono, monospace"
                fill={theme.sub}
                opacity={0.75}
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
          stroke={theme.sub}
          strokeWidth={1.6}
          strokeDasharray="4 4"
          opacity={0.7}
        />

        <path
          d={netPath}
          fill="none"
          stroke={theme.accent}
          strokeWidth={2.4}
          strokeLinecap="round"
        />

        {samples.map((s, i) => {
          if (s.errors <= 0) return null;
          const cx = xFor(i);
          const cy = yFor(s.wpm);
          const r = 3.5;
          return (
            <g key={`err-${i}`} stroke={theme.error} strokeWidth={1.8} strokeLinecap="round">
              <line x1={cx - r} y1={cy - r} x2={cx + r} y2={cy + r} />
              <line x1={cx + r} y1={cy - r} x2={cx - r} y2={cy + r} />
            </g>
          );
        })}

        {hoverIdx !== null && hovered && (
          <g>
            <line
              x1={hoverX}
              y1={padT}
              x2={hoverX}
              y2={padT + innerH}
              stroke={theme.text}
              strokeOpacity={0.3}
              strokeDasharray="2 2"
            />
            <circle
              cx={hoverX}
              cy={yFor(hovered.raw)}
              r={3.2}
              fill={theme.sub}
            />
            <circle
              cx={hoverX}
              cy={yFor(hovered.wpm)}
              r={4.2}
              fill={theme.accent}
              stroke={theme.bg}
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
              fontFamily="JetBrains Mono, monospace"
              fill={theme.sub}
              opacity={0.7}
            >
              {samples[0].time}s
            </text>
            <text
              x={width - padR}
              y={height - 4}
              textAnchor="end"
              fontSize="10"
              fontFamily="JetBrains Mono, monospace"
              fill={theme.sub}
              opacity={0.7}
            >
              {samples[samples.length - 1].time}s
            </text>
          </>
        )}
      </svg>

      {hoverIdx !== null && hovered && (
        <div
          className="pointer-events-none absolute top-2 z-30 px-2.5 py-1.5 rounded-lg text-[11px] font-mono shadow-xl"
          style={{
            left: `${Math.min(76, Math.max(6, (hoverX / width) * 100))}%`,
            background: theme.bg,
            border: `1px solid ${theme.accent}55`,
            color: theme.text,
          }}
        >
          <div style={{ color: theme.sub }}>Second: {hovered.time}s</div>
          <div>
            Net WPM: <span style={{ color: theme.accent }}>{hovered.wpm}</span>
          </div>
          <div>
            Raw WPM: <span style={{ color: theme.sub }}>{hovered.raw}</span>
          </div>
          <div>
            Errors: <span style={{ color: hovered.errors > 0 ? theme.error : theme.correct }}>{hovered.errors}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default WpmChart;
