import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { FEATURE_META, HOUSING_DATA } from '../data/housingMeta';
import type { FeatureKey } from '../types/housing';

type MetricMode = 'signed' | 'magnitude';
type SortMode = 'magnitude' | 'signed' | 'default';

interface ChartDatum {
  feature: FeatureKey;
  label: string;
  unit: string;
  standardizedBeta: number;
  absBeta: number;
  rawCoef: number;
  stdDev: number;
  corrWithPrice: number;
  plotValue: number;
}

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

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{ payload: ChartDatum }>;
}

const ImportanceTooltip: React.FC<CustomTooltipProps> = ({ active, payload }) => {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;
  const isPos = d.standardizedBeta >= 0;
  const dollarShift = Math.round(
    d.standardizedBeta * HOUSING_DATA.stats.MedHouseVal.std * 100000
  );

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg shadow-lg p-3 text-xs space-y-1.5 min-w-[220px]">
      <div className="flex items-baseline justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-1.5">
        <span className="font-semibold text-slate-900 dark:text-slate-100">
          {d.label}
        </span>
        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
          {d.feature}
        </span>
      </div>
      <div className="grid grid-cols-2 gap-x-4 gap-y-1 font-mono tabular-nums">
        <span className="font-sans text-slate-500 dark:text-slate-400">
          Standardized β:
        </span>
        <span
          className={`text-right font-semibold ${
            isPos
              ? 'text-blue-700 dark:text-blue-400'
              : 'text-red-600 dark:text-red-400'
          }`}
        >
          {isPos ? '+' : ''}
          {d.standardizedBeta.toFixed(4)}
        </span>

        <span className="font-sans text-slate-500 dark:text-slate-400">
          Raw OLS Weight:
        </span>
        <span className="text-right text-slate-800 dark:text-slate-200">
          {d.rawCoef >= 0 ? '+' : ''}
          {d.rawCoef.toFixed(5)}
        </span>

        <span className="font-sans text-slate-500 dark:text-slate-400">
          1-SD Price Impact:
        </span>
        <span className="text-right text-slate-800 dark:text-slate-200">
          {dollarShift >= 0 ? '+' : '-'}$
          {Math.abs(dollarShift).toLocaleString()}
        </span>

        <span className="font-sans text-slate-500 dark:text-slate-400">
          Pearson r (Price):
        </span>
        <span className="text-right text-slate-700 dark:text-slate-300">
          {d.corrWithPrice >= 0 ? '+' : ''}
          {d.corrWithPrice.toFixed(4)}
        </span>
      </div>
    </div>
  );
};

interface FeatureImportanceWidgetProps {
  compact?: boolean;
}

export const FeatureImportanceWidget: React.FC<FeatureImportanceWidgetProps> = ({
  compact = false,
}) => {
  const isDark = useIsDarkMode();
  const [metricMode, setMetricMode] = useState<MetricMode>('signed');
  const [sortMode, setSortMode] = useState<SortMode>('magnitude');
  const [selectedFeature, setSelectedFeature] = useState<FeatureKey>('Longitude');

  const metaMap = useMemo(
    () => Object.fromEntries(FEATURE_META.map((m) => [m.key, m])),
    []
  );

  const chartData = useMemo(() => {
    const base: ChartDatum[] = HOUSING_DATA.model.stdEffects.map((eff) => {
      const meta = metaMap[eff.feature];
      return {
        feature: eff.feature,
        label: meta?.label ?? eff.feature,
        unit: meta?.unit ?? '',
        standardizedBeta: eff.standardizedBeta,
        absBeta: Math.abs(eff.standardizedBeta),
        rawCoef: eff.coefficient,
        stdDev: HOUSING_DATA.stats[eff.feature].std,
        corrWithPrice: HOUSING_DATA.corr.MedHouseVal[eff.feature],
        plotValue:
          metricMode === 'signed'
            ? eff.standardizedBeta
            : Math.abs(eff.standardizedBeta),
      };
    });

    if (sortMode === 'magnitude') {
      base.sort((a, b) => b.absBeta - a.absBeta);
    } else if (sortMode === 'signed') {
      base.sort((a, b) => b.standardizedBeta - a.standardizedBeta);
    }
    return base;
  }, [metricMode, sortMode, metaMap]);

  const activeDatum =
    chartData.find((d) => d.feature === selectedFeature) ?? chartData[0];

  const activeDollarImpact = Math.round(
    activeDatum.standardizedBeta * HOUSING_DATA.stats.MedHouseVal.std * 100000
  );

  const gridStroke = isDark ? '#1e293b' : '#f1f5f9';
  const axisTickColor = isDark ? '#94a3b8' : '#475569';
  const refLineStroke = isDark ? '#64748b' : '#94a3b8';

  return (
    <div className="space-y-4">
      {/* Interactive Controls Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          role="group"
          aria-label="Coefficient display mode"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg"
        >
          <button
            type="button"
            onClick={() => setMetricMode('signed')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              metricMode === 'signed'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Signed (β)
          </button>
          <button
            type="button"
            onClick={() => setMetricMode('magnitude')}
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              metricMode === 'magnitude'
                ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Magnitude (|β|)
          </button>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <span className="text-slate-500 dark:text-slate-400">Sort:</span>
          <select
            aria-label="Sort features"
            value={sortMode}
            onChange={(e) => setSortMode(e.target.value as SortMode)}
            className="px-2.5 py-1 text-xs font-medium bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
          >
            <option value="magnitude">By |β| Importance</option>
            <option value="signed">By Signed Effect</option>
            <option value="default">Dataset Schema Order</option>
          </select>
        </div>
      </div>

      {/* Recharts Horizontal Bar Chart */}
      <div
        className={`w-full ${
          compact ? 'h-[260px]' : 'h-[310px]'
        } bg-white dark:bg-slate-900/50 rounded-lg border border-slate-200 dark:border-slate-800 p-2`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 8, right: 24, left: 10, bottom: 8 }}
          >
            <CartesianGrid
              stroke={gridStroke}
              strokeDasharray="3 3"
              horizontal={false}
            />
            <XAxis
              type="number"
              domain={metricMode === 'signed' ? [-0.95, 0.8] : [0, 0.95]}
              tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'IBM Plex Mono' }}
              tickFormatter={(v: number) =>
                metricMode === 'signed' && v > 0 ? `+${v.toFixed(1)}` : v.toFixed(1)
              }
              axisLine={{ stroke: gridStroke }}
              tickLine={{ stroke: gridStroke }}
            />
            <YAxis
              type="category"
              dataKey="feature"
              width={90}
              tick={{ fill: axisTickColor, fontSize: 11, fontFamily: 'IBM Plex Mono' }}
              axisLine={{ stroke: gridStroke }}
              tickLine={false}
            />
            <ReferenceLine x={0} stroke={refLineStroke} strokeWidth={1.5} />
            <Tooltip
              cursor={{ fill: isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.04)' }}
              content={<ImportanceTooltip />}
            />
            <Bar
              dataKey="plotValue"
              radius={[3, 3, 3, 3]}
              barSize={compact ? 18 : 22}
              onClick={(entry) => {
                const feat = (entry as unknown as ChartDatum)?.feature;
                if (feat) setSelectedFeature(feat);
              }}
              className="cursor-pointer"
            >
              {chartData.map((entry) => {
                const isSelected = entry.feature === selectedFeature;
                const isPositive = entry.standardizedBeta >= 0;
                const fill =
                  metricMode === 'magnitude'
                    ? isPositive
                      ? isDark
                        ? '#3b82f6'
                        : '#1d4ed8'
                      : isDark
                      ? '#f87171'
                      : '#dc2626'
                    : isPositive
                    ? isDark
                      ? '#3b82f6'
                      : '#1d4ed8'
                    : isDark
                    ? '#f87171'
                    : '#dc2626';

                return (
                  <Cell
                    key={entry.feature}
                    fill={fill}
                    fillOpacity={isSelected ? 1 : 0.78}
                    stroke={isSelected ? (isDark ? '#f8fafc' : '#0f172a') : 'none'}
                    strokeWidth={isSelected ? 1.5 : 0}
                  />
                );
              })}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Legend + Selected Feature Interpretation Readout */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-blue-700 dark:bg-blue-500 inline-block" />
            Positive price driver
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-red-600 dark:bg-red-400 inline-block" />
            Negative price driver
          </span>
        </div>
        <span>Click any bar to inspect feature impact</span>
      </div>

      <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="font-semibold text-slate-900 dark:text-slate-100">
            {activeDatum.label} ({activeDatum.feature})
          </span>
          <span className="font-mono tabular-nums text-blue-700 dark:text-blue-400 font-medium">
            β_std = {activeDatum.standardizedBeta >= 0 ? '+' : ''}
            {activeDatum.standardizedBeta.toFixed(4)} · Raw β ={' '}
            {activeDatum.rawCoef >= 0 ? '+' : ''}
            {activeDatum.rawCoef.toFixed(5)}
          </span>
        </div>
        <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
          A +1 standard deviation increase in {activeDatum.feature} (+
          {activeDatum.stdDev.toFixed(2)} {activeDatum.unit}) shifts predicted house value by{' '}
          <span className="font-mono font-medium text-slate-800 dark:text-slate-200">
            {activeDollarImpact >= 0 ? '+' : '-'}$
            {Math.abs(activeDollarImpact).toLocaleString()}
          </span>
          , holding the other 7 features constant.
        </p>
      </div>
    </div>
  );
};
