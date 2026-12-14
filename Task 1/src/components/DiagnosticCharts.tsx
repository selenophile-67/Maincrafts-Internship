import React, { useState } from 'react';
import { COLUMN_LABELS, HOUSING_DATA } from '../data/housingMeta';
import type { ColumnKey, ScatterPoint } from '../types/housing';

interface ActualVsPredictedProps {
  currentPredicted100k?: number;
}

export const ActualVsPredictedChart: React.FC<ActualVsPredictedProps> = ({
  currentPredicted100k,
}) => {
  const [hovered, setHovered] = useState<ScatterPoint | null>(null);
  const points = HOUSING_DATA.testScatterSample;

  const width = 560;
  const height = 340;
  const pad = { top: 20, right: 24, bottom: 44, left: 52 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const minV = 0;
  const maxV = 5.4;
  const xScale = (v: number) =>
    pad.left + ((Math.max(minV, Math.min(maxV, v)) - minV) / (maxV - minV)) * plotW;
  const yScale = (v: number) =>
    pad.top + plotH - ((Math.max(minV, Math.min(maxV, v)) - minV) / (maxV - minV)) * plotH;

  const ticks = [0, 1, 2, 3, 4, 5];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>450 sampled test blocks · Ideal reference y = x in red</span>
        <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
          {hovered
            ? `Actual ${hovered.actual.toFixed(2)} · Pred ${hovered.pred.toFixed(2)} · Err ${(hovered.actual - hovered.pred >= 0 ? '+' : '') + (hovered.actual - hovered.pred).toFixed(2)}`
            : 'Hover any point to inspect block prediction'}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800"
        role="img"
        aria-label="Actual vs Predicted house values scatter plot"
      >
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={xScale(t)}
              y1={pad.top}
              x2={xScale(t)}
              y2={pad.top + plotH}
              className="stroke-slate-100 dark:stroke-slate-800"
              strokeWidth={1}
            />
            <line
              x1={pad.left}
              y1={yScale(t)}
              x2={pad.left + plotW}
              y2={yScale(t)}
              className="stroke-slate-100 dark:stroke-slate-800"
              strokeWidth={1}
            />
            <text
              x={xScale(t)}
              y={pad.top + plotH + 18}
              textAnchor="middle"
              className="fill-slate-500 dark:fill-slate-400 text-[11px] font-mono"
            >
              ${t * 100}k
            </text>
            <text
              x={pad.left - 8}
              y={yScale(t) + 4}
              textAnchor="end"
              className="fill-slate-500 dark:fill-slate-400 text-[11px] font-mono"
            >
              ${t * 100}k
            </text>
          </g>
        ))}

        {/* Capped target line at 5.0 */}
        <line
          x1={xScale(5.0)}
          y1={pad.top}
          x2={xScale(5.0)}
          y2={pad.top + plotH}
          stroke="#d97706"
          strokeWidth={1}
          strokeDasharray="3 3"
        />
        <text
          x={xScale(5.0) - 4}
          y={pad.top + 12}
          textAnchor="end"
          className="fill-amber-700 dark:fill-amber-400 text-[10px] font-medium"
        >
          $500k cap
        </text>

        {/* Diagonal y = x line */}
        <line
          x1={xScale(0)}
          y1={yScale(0)}
          x2={xScale(5.2)}
          y2={yScale(5.2)}
          stroke="#dc2626"
          strokeWidth={1.75}
          strokeDasharray="5 4"
        />

        {/* Scatter points */}
        {points.map((pt, idx) => {
          const isActive = hovered === pt;
          return (
            <circle
              key={idx}
              cx={xScale(pt.actual)}
              cy={yScale(pt.pred)}
              r={isActive ? 5.5 : 3.2}
              className={
                isActive
                  ? 'fill-slate-900 dark:fill-white cursor-pointer'
                  : 'fill-blue-700 dark:fill-blue-400 cursor-pointer'
              }
              fillOpacity={isActive ? 1 : 0.45}
              onMouseEnter={() => setHovered(pt)}
              onMouseLeave={() => setHovered(null)}
            />
          );
        })}

        {/* Current live prediction horizontal reference */}
        {typeof currentPredicted100k === 'number' &&
          currentPredicted100k >= 0 &&
          currentPredicted100k <= 5.4 && (
            <g>
              <line
                x1={pad.left}
                y1={yScale(currentPredicted100k)}
                x2={pad.left + plotW}
                y2={yScale(currentPredicted100k)}
                stroke="#059669"
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />
              <text
                x={pad.left + 8}
                y={yScale(currentPredicted100k) - 6}
                className="fill-emerald-700 dark:fill-emerald-400 text-[10px] font-mono font-medium"
              >
                Live Predictor: ${(currentPredicted100k * 100000).toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </text>
            </g>
          )}

        {/* Axis labels */}
        <text
          x={pad.left + plotW / 2}
          y={height - 6}
          textAnchor="middle"
          className="fill-slate-600 dark:fill-slate-400 text-[11px] font-medium"
        >
          Actual MedHouseVal
        </text>
        <text
          x={14}
          y={pad.top + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 14 ${pad.top + plotH / 2})`}
          className="fill-slate-600 dark:fill-slate-400 text-[11px] font-medium"
        >
          Predicted MedHouseVal
        </text>
      </svg>
    </div>
  );
};

export const ResidualPlotChart: React.FC = () => {
  const [hovered, setHovered] = useState<ScatterPoint | null>(null);
  const points = HOUSING_DATA.testScatterSample;

  const width = 560;
  const height = 340;
  const pad = { top: 20, right: 24, bottom: 44, left: 52 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const xMin = 0;
  const xMax = 5.2;
  const yMin = -3.0;
  const yMax = 3.5;

  const xScale = (v: number) =>
    pad.left + ((Math.max(xMin, Math.min(xMax, v)) - xMin) / (xMax - xMin)) * plotW;
  const yScale = (v: number) =>
    pad.top + plotH - ((Math.max(yMin, Math.min(yMax, v)) - yMin) / (yMax - yMin)) * plotH;

  const xTicks = [0, 1, 2, 3, 4, 5];
  const yTicks = [-2, -1, 0, 1, 2, 3];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>Residual = Actual − Predicted · Zero-error baseline in red</span>
        <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
          {hovered
            ? `Pred ${hovered.pred.toFixed(2)} · Residual ${(hovered.res >= 0 ? '+' : '') + hovered.res.toFixed(2)} ($100k)`
            : 'Hover any point to inspect residual error'}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800"
        role="img"
        aria-label="Residuals vs Predicted scatter plot"
      >
        {xTicks.map((t) => (
          <g key={`x-${t}`}>
            <line
              x1={xScale(t)}
              y1={pad.top}
              x2={xScale(t)}
              y2={pad.top + plotH}
              className="stroke-slate-100 dark:stroke-slate-800"
            />
            <text
              x={xScale(t)}
              y={pad.top + plotH + 18}
              textAnchor="middle"
              className="fill-slate-500 dark:fill-slate-400 text-[11px] font-mono"
            >
              ${t * 100}k
            </text>
          </g>
        ))}

        {yTicks.map((t) => (
          <g key={`y-${t}`}>
            <line
              x1={pad.left}
              y1={yScale(t)}
              x2={pad.left + plotW}
              y2={yScale(t)}
              className="stroke-slate-100 dark:stroke-slate-800"
            />
            <text
              x={pad.left - 8}
              y={yScale(t) + 4}
              textAnchor="end"
              className="fill-slate-500 dark:fill-slate-400 text-[11px] font-mono"
            >
              {t >= 0 ? `+${t}` : t}
            </text>
          </g>
        ))}

        {/* Zero residual line */}
        <line
          x1={pad.left}
          y1={yScale(0)}
          x2={pad.left + plotW}
          y2={yScale(0)}
          stroke="#dc2626"
          strokeWidth={1.75}
          strokeDasharray="5 4"
        />

        {points.map((pt, idx) => {
          const isActive = hovered === pt;
          return (
            <circle
              key={idx}
              cx={xScale(pt.pred)}
              cy={yScale(pt.res)}
              r={isActive ? 5.5 : 3.2}
              className={
                isActive
                  ? 'fill-slate-900 dark:fill-white cursor-pointer'
                  : pt.res > 1.5 || pt.res < -1.5
                  ? 'fill-amber-600 dark:fill-amber-400 cursor-pointer'
                  : 'fill-emerald-600 dark:fill-emerald-400 cursor-pointer'
              }
              fillOpacity={isActive ? 1 : 0.48}
              onMouseEnter={() => setHovered(pt)}
              onMouseLeave={() => setHovered(null)}
            />
          );
        })}

        <text
          x={pad.left + plotW / 2}
          y={height - 6}
          textAnchor="middle"
          className="fill-slate-600 dark:fill-slate-400 text-[11px] font-medium"
        >
          Predicted MedHouseVal
        </text>
        <text
          x={14}
          y={pad.top + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 14 ${pad.top + plotH / 2})`}
          className="fill-slate-600 dark:fill-slate-400 text-[11px] font-medium"
        >
          Residual ($100k)
        </text>
      </svg>
    </div>
  );
};

export const FeatureHistogramChart: React.FC<{ column: ColumnKey }> = ({ column }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const hist = HOUSING_DATA.histograms[column];
  const stat = HOUSING_DATA.stats[column];

  const width = 560;
  const height = 280;
  const pad = { top: 24, right: 20, bottom: 42, left: 52 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxCount = Math.max(...hist.counts.map((c) => c.count), 1);
  const barW = plotW / hist.counts.length;

  const xPos = (val: number) => {
    const ratio = (val - hist.min) / Math.max(hist.max - hist.min, 1e-6);
    return pad.left + Math.max(0, Math.min(1, ratio)) * plotW;
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>
          {COLUMN_LABELS[column]} distribution
          {hist.clippedAt99 ? ' (axis clipped at 99th percentile for readability)' : ''}
        </span>
        <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
          {hoveredIdx !== null
            ? `[${hist.counts[hoveredIdx].x0} – ${hist.counts[hoveredIdx].x1}]: ${hist.counts[hoveredIdx].count.toLocaleString()} blocks`
            : `Median: ${stat.median} · Mean: ${stat.mean}`}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800"
        role="img"
        aria-label={`${column} histogram`}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = pad.top + plotH * (1 - f);
          const tickVal = Math.round(maxCount * f);
          return (
            <g key={f}>
              <line
                x1={pad.left}
                y1={y}
                x2={pad.left + plotW}
                y2={y}
                className="stroke-slate-100 dark:stroke-slate-800"
              />
              <text
                x={pad.left - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
              >
                {tickVal.toLocaleString()}
              </text>
            </g>
          );
        })}

        {hist.counts.map((bin, i) => {
          const bh = (bin.count / maxCount) * plotH;
          const x = pad.left + i * barW;
          const y = pad.top + plotH - bh;
          const active = hoveredIdx === i;
          return (
            <rect
              key={i}
              x={x + 1}
              y={y}
              width={Math.max(2, barW - 2)}
              height={bh}
              rx={2}
              className={
                active
                  ? 'fill-slate-900 dark:fill-white cursor-pointer'
                  : 'fill-blue-700 dark:fill-blue-500 cursor-pointer'
              }
              fillOpacity={active ? 0.95 : 0.78}
              onMouseEnter={() => setHoveredIdx(i)}
              onMouseLeave={() => setHoveredIdx(null)}
            />
          );
        })}

        {/* Median line */}
        <line
          x1={xPos(stat.median)}
          y1={pad.top}
          x2={xPos(stat.median)}
          y2={pad.top + plotH}
          stroke="#059669"
          strokeWidth={1.75}
          strokeDasharray="4 3"
        />
        <text
          x={Math.min(pad.left + plotW - 44, xPos(stat.median) + 4)}
          y={pad.top + 12}
          className="fill-emerald-700 dark:fill-emerald-400 text-[10px] font-mono font-medium"
        >
          Median {stat.median}
        </text>

        {/* X axis bounds */}
        <text
          x={pad.left}
          y={pad.top + plotH + 18}
          textAnchor="start"
          className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
        >
          {hist.min}
        </text>
        <text
          x={pad.left + plotW / 2}
          y={pad.top + plotH + 18}
          textAnchor="middle"
          className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
        >
          {((hist.min + hist.max) / 2).toFixed(2)}
        </text>
        <text
          x={pad.left + plotW}
          y={pad.top + plotH + 18}
          textAnchor="end"
          className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
        >
          {hist.max}
        </text>
      </svg>
    </div>
  );
};

export const CorrelationHeatmap: React.FC = () => {
  const [hoveredPair, setHoveredPair] = useState<{
    r1: ColumnKey;
    r2: ColumnKey;
    val: number;
  } | null>(null);
  const cols = HOUSING_DATA.cols;

  const cellColor = (val: number) => {
    if (val >= 0.999) return 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900';
    if (val >= 0.5) return 'bg-blue-700 dark:bg-blue-600 text-white';
    if (val >= 0.25) return 'bg-blue-200 dark:bg-blue-900/70 text-slate-900 dark:text-blue-100';
    if (val > 0.05) return 'bg-blue-50 dark:bg-blue-950/50 text-slate-800 dark:text-blue-200';
    if (val <= -0.5) return 'bg-red-700 dark:bg-red-600 text-white';
    if (val <= -0.25) return 'bg-red-200 dark:bg-red-900/70 text-slate-900 dark:text-red-100';
    if (val < -0.05) return 'bg-red-50 dark:bg-red-950/50 text-slate-800 dark:text-red-200';
    return 'bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-300';
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>9 × 9 Pearson Correlation Matrix (r ∈ [-1, +1])</span>
        <span className="font-mono tabular-nums text-slate-800 dark:text-slate-200 font-medium">
          {hoveredPair
            ? `${hoveredPair.r1} × ${hoveredPair.r2} : r = ${hoveredPair.val >= 0 ? '+' : ''}${hoveredPair.val.toFixed(4)}`
            : 'Hover any cell to inspect pairwise correlation'}
        </span>
      </div>

      <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-lg bg-white dark:bg-slate-900 p-3">
        <table className="w-full border-collapse text-[11px] font-mono tabular-nums">
          <thead>
            <tr>
              <th className="p-1.5 text-left font-sans text-slate-500 dark:text-slate-400 font-medium">
                Feature
              </th>
              {cols.map((c) => (
                <th
                  key={c}
                  className="p-1.5 text-center font-sans text-slate-600 dark:text-slate-300 font-medium whitespace-nowrap"
                >
                  {c.replace('MedHouseVal', 'Target')}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {cols.map((r1) => (
              <tr key={r1}>
                <td className="p-1.5 font-sans font-medium text-slate-800 dark:text-slate-200 whitespace-nowrap pr-3">
                  {r1}
                </td>
                {cols.map((r2) => {
                  const val = HOUSING_DATA.corr[r1][r2];
                  return (
                    <td
                      key={r2}
                      onMouseEnter={() => setHoveredPair({ r1, r2, val })}
                      onMouseLeave={() => setHoveredPair(null)}
                      className={`p-1.5 text-center border border-white dark:border-slate-900 cursor-default transition-colors duration-100 ${cellColor(val)}`}
                    >
                      {val.toFixed(2)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export const CoefficientImpactChart: React.FC = () => {
  const effects = [...HOUSING_DATA.model.stdEffects].sort(
    (a, b) => Math.abs(b.standardizedBeta) - Math.abs(a.standardizedBeta)
  );
  const maxAbs = Math.max(...effects.map((e) => Math.abs(e.standardizedBeta)));

  return (
    <div className="space-y-2.5">
      {effects.map((item) => {
        const pct = (Math.abs(item.standardizedBeta) / maxAbs) * 100;
        const positive = item.standardizedBeta >= 0;
        return (
          <div
            key={item.feature}
            className="grid grid-cols-[110px_1fr_84px] items-center gap-3 text-xs"
          >
            <span className="font-mono font-medium text-slate-800 dark:text-slate-200 truncate">
              {item.feature}
            </span>
            <div className="h-5 bg-slate-100 dark:bg-slate-800 rounded relative flex items-center overflow-hidden">
              <div
                style={{ width: `${pct}%` }}
                className={`h-full rounded transition-all duration-200 ${
                  positive ? 'bg-blue-700 dark:bg-blue-500' : 'bg-red-600 dark:bg-red-500'
                }`}
              />
            </div>
            <span className="font-mono tabular-nums text-right text-slate-700 dark:text-slate-300">
              {positive ? '+' : ''}
              {item.standardizedBeta.toFixed(3)}
            </span>
          </div>
        );
      })}
      <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
        Standardized β measures change in MedHouseVal (in standard deviations) per 1-SD increase in each feature.
      </p>
    </div>
  );
};
