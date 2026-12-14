import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { HOUSING_DATA } from '../data/housingMeta';

function useIsDarkMode(): boolean {
  const [isDark, setIsDark] = useState<boolean>(() =>
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('dark')
      : false
  );

  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => {
      setIsDark(root.classList.contains('dark'));
    });
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return isDark;
}

interface ResidualBinDatum {
  binLabel: string;
  midpoint: number;
  x0: number;
  x1: number;
  count: number;
  normalExpected: number;
  pctOfTest: number;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ResidualBinDatum }>;
}

const ResidualHistTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;
  const diff = d.count - d.normalExpected;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg p-3 text-xs space-y-1.5 min-w-[215px]">
      <div className="border-b border-slate-100 dark:border-slate-800 pb-1 font-mono font-semibold text-slate-900 dark:text-slate-100">
        Residual [{d.x0 >= 0 ? `+${d.x0.toFixed(2)}` : d.x0.toFixed(2)},{' '}
        {d.x1 >= 0 ? `+${d.x1.toFixed(2)}` : d.x1.toFixed(2)}] ($100k)
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono tabular-nums">
        <span className="font-sans text-slate-500 dark:text-slate-400">
          Observed Blocks:
        </span>
        <span className="text-right font-semibold text-blue-700 dark:text-blue-400">
          {d.count.toLocaleString()} ({d.pctOfTest.toFixed(1)}%)
        </span>
        <span className="font-sans text-slate-500 dark:text-slate-400">
          Gaussian Expected:
        </span>
        <span className="text-right text-slate-700 dark:text-slate-300">
          {Math.round(d.normalExpected).toLocaleString()}
        </span>
        <span className="font-sans text-slate-500 dark:text-slate-400">
          Deviation:
        </span>
        <span
          className={`text-right ${
            diff >= 0
              ? 'text-emerald-700 dark:text-emerald-400'
              : 'text-amber-700 dark:text-amber-400'
          }`}
        >
          {diff >= 0 ? '+' : ''}
          {Math.round(diff)}
        </span>
      </div>
    </div>
  );
};

export const ResidualDistributionWidget: React.FC = () => {
  const isDark = useIsDarkMode();
  const [showNormalCurve, setShowNormalCurve] = useState(true);
  const [highlightMode, setHighlightMode] = useState<'all' | 'within1sd' | 'tails'>('all');

  const diag = HOUSING_DATA.residualDiagnostics;

  const chartData = useMemo<ResidualBinDatum[]>(() => {
    const bins = HOUSING_DATA.residualHistogram;
    const { n, mean, std } = diag;
    return bins.map((b) => {
      const mid = (b.x0 + b.x1) / 2;
      const binWidth = b.x1 - b.x0;
      const pdf =
        (1 / (std * Math.sqrt(2 * Math.PI))) *
        Math.exp(-0.5 * ((mid - mean) / std) ** 2);
      const normalExpected = n * binWidth * pdf;
      return {
        binLabel: mid >= 0 ? `+${mid.toFixed(2)}` : mid.toFixed(2),
        midpoint: +mid.toFixed(3),
        x0: b.x0,
        x1: b.x1,
        count: b.count,
        normalExpected: +normalExpected.toFixed(1),
        pctOfTest: (b.count / n) * 100,
      };
    });
  }, [diag]);

  const maxQuartileStd = Math.max(...diag.predQuartiles.map((q) => q.stdRes), 1);

  const gridStroke = isDark ? '#1e293b' : '#f1f5f9';
  const axisTickColor = isDark ? '#94a3b8' : '#475569';

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Residual Histogram + Gaussian Overlay */}
      <div className="lg:col-span-7 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Residual highlight range"
            className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
          >
            {[
              { key: 'all' as const, label: 'All Residuals' },
              { key: 'within1sd' as const, label: `Within ±1σ (${diag.within1SdPct}%)` },
              { key: 'tails' as const, label: 'Outlier Tails (>1σ)' },
            ].map((btn) => (
              <button
                key={btn.key}
                type="button"
                onClick={() => setHighlightMode(btn.key)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  highlightMode === btn.key
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setShowNormalCurve((prev) => !prev)}
            aria-pressed={showNormalCurve}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showNormalCurve
                ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-600 dark:border-blue-500 text-blue-900 dark:text-blue-200'
                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
            }`}
          >
            {showNormalCurve ? 'Gaussian Fit: On' : 'Gaussian Fit: Off'}
          </button>
        </div>

        <div className="w-full h-[310px] bg-white dark:bg-slate-900/50 rounded-lg border border-slate-200 dark:border-slate-800 p-2">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart
              data={chartData}
              margin={{ top: 12, right: 16, left: 0, bottom: 16 }}
            >
              <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" vertical={false} />
              <XAxis
                dataKey="binLabel"
                tick={{ fill: axisTickColor, fontSize: 10, fontFamily: 'IBM Plex Mono' }}
                interval={2}
                axisLine={{ stroke: gridStroke }}
                tickLine={{ stroke: gridStroke }}
                label={{
                  value: 'Residual Error (Actual − Predicted, in $100k)',
                  position: 'insideBottom',
                  offset: -10,
                  fill: axisTickColor,
                  fontSize: 11,
                }}
              />
              <YAxis
                tick={{ fill: axisTickColor, fontSize: 10, fontFamily: 'IBM Plex Mono' }}
                axisLine={{ stroke: gridStroke }}
                tickLine={false}
              />
              <ReferenceLine
                x="+0.11"
                stroke="#dc2626"
                strokeDasharray="4 4"
                strokeWidth={1.25}
              />
              <Tooltip
                cursor={{
                  fill: isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.04)',
                }}
                content={<ResidualHistTooltip />}
              />
              <Bar dataKey="count" radius={[3, 3, 0, 0]} maxBarSize={26}>
                {chartData.map((entry) => {
                  const isInside1Sd = Math.abs(entry.midpoint - diag.mean) <= diag.std;
                  let opacity = 0.85;
                  if (highlightMode === 'within1sd') {
                    opacity = isInside1Sd ? 0.92 : 0.16;
                  } else if (highlightMode === 'tails') {
                    opacity = !isInside1Sd ? 0.92 : 0.16;
                  }
                  const fill = !isInside1Sd
                    ? isDark
                      ? '#f59e0b'
                      : '#d97706'
                    : isDark
                    ? '#3b82f6'
                    : '#1d4ed8';

                  return (
                    <Cell
                      key={entry.binLabel}
                      fill={fill}
                      fillOpacity={opacity}
                    />
                  );
                })}
              </Bar>
              {showNormalCurve && (
                <Line
                  type="monotone"
                  dataKey="normalExpected"
                  stroke={isDark ? '#f87171' : '#dc2626'}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              )}
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-blue-700 dark:bg-blue-500 inline-block" />
              Core residuals (|e| ≤ 1σ)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-amber-600 dark:bg-amber-500 inline-block" />
              Tail residuals (|e| &gt; 1σ)
            </span>
            {showNormalCurve && (
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-red-600 dark:bg-red-400 inline-block" />
                Ideal Normal N(μ, σ²)
              </span>
            )}
          </div>
          <span className="font-mono tabular-nums">n = {diag.n.toLocaleString()} test blocks</span>
        </div>
      </div>

      {/* Right: Normality & Homoscedasticity Assumption Checks */}
      <div className="lg:col-span-5 space-y-5">
        {/* Normality Summary */}
        <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Normality of Errors Check
            </h3>
            <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
              Right-skewed tail
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <p className="text-slate-500 dark:text-slate-400">Mean / Std Dev</p>
              <p className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                +{diag.mean.toFixed(4)} / {diag.std.toFixed(4)}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">Skewness / Kurtosis</p>
              <p className="font-mono font-semibold text-amber-700 dark:text-amber-400 tabular-nums mt-0.5">
                +{diag.skewness.toFixed(2)} / +{diag.excessKurtosis.toFixed(2)}
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">Within ±1σ (vs 68.3%)</p>
              <p className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                {diag.within1SdPct.toFixed(1)}%
              </p>
            </div>
            <div>
              <p className="text-slate-500 dark:text-slate-400">Within ±2σ (vs 95.4%)</p>
              <p className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums mt-0.5">
                {diag.within2SdPct.toFixed(1)}%
              </p>
            </div>
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pt-1 border-t border-slate-200 dark:border-slate-800">
            Errors are centered near zero (+$670) but exhibit positive skewness (+1.17) and excess kurtosis (+2.88), reflecting under-prediction on high-value coastal blocks.
          </p>
        </div>

        {/* Homoscedasticity by Predicted Price Quartile */}
        <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Homoscedasticity Check (Spread by Quartile)
            </h3>
            <span className="text-xs font-mono font-semibold text-amber-700 dark:text-amber-400 tabular-nums">
              {diag.varianceRatioQ4toQ1}× Var Ratio
            </span>
          </div>

          <div className="space-y-2.5">
            {diag.predQuartiles.map((q) => {
              const barPct = (q.stdRes / maxQuartileStd) * 100;
              return (
                <div key={q.label} className="space-y-1 text-xs">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {q.label}{' '}
                      <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                        ({q.predRange})
                      </span>
                    </span>
                    <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      σ = {q.stdRes.toFixed(3)}
                    </span>
                  </div>
                  <div className="h-2 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      style={{ width: `${barPct}%` }}
                      className="h-full bg-blue-700 dark:bg-blue-500 rounded-full"
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed pt-1 border-t border-slate-200 dark:border-slate-800">
            Error variance rises from σ = 0.548 (Q1) to σ = 0.872 (Q4) — a{' '}
            <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
              {diag.varianceRatioQ4toQ1}×
            </span>{' '}
            variance expansion indicating mild heteroscedasticity at higher predicted prices.
          </p>
        </div>
      </div>
    </div>
  );
};
