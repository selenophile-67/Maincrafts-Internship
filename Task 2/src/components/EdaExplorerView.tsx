import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import {
  CartesianGrid,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { HOUSING_DATA } from '../data/housingMeta';
import type { ColumnKey } from '../types/housing';
import { TASK2_DATA } from '../utils/task2Predictor';
import { CaliforniaMapExplorer } from './CaliforniaMapExplorer';
import {
  CorrelationHeatmap,
  FeatureHistogramChart,
} from './DiagnosticCharts';
import { FeatureImportanceWidget } from './FeatureImportanceChart';
import { ResidualDistributionWidget } from './ResidualDistributionWidget';

export const EdaExplorerView: React.FC = () => {
  const [selectedCol, setSelectedCol] = useState<ColumnKey>('MedInc');
  const [rowSearch, setRowSearch] = useState('');
  const { cols, stats, corr, datasetInfo, sampleRows, model } = HOUSING_DATA;
  const { datasetAudit, boxplots, edaScatter } = TASK2_DATA;

  const filteredSampleRows = useMemo(() => {
    const q = rowSearch.trim().toLowerCase();
    if (!q) return sampleRows;
    return sampleRows.filter((row, idx) => {
      if (String(idx + 1).includes(q)) return true;
      return cols.some((col) => row[col].toFixed(2).includes(q) || col.toLowerCase().includes(q));
    });
  }, [rowSearch, sampleRows, cols]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="space-y-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="space-y-2">
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
            Exploratory Data Analysis · {datasetInfo.totalRows.toLocaleString()} Census Blocks · Target: HousePrice (MedHouseVal)
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Distributions, Outliers, Correlations & Data Quality
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-3xl">
            Inspect feature histograms, IQR box plots & outlier audits, relationship scatter plots,
            residual normality, missing values ({datasetInfo.rawMissingTotalBedrooms} missing raw{' '}
            <code className="font-mono">total_bedrooms</code> imputed via median {datasetAudit.medianBedrooms}; 0 missing in scikit-learn),
            and duplicate records ({datasetAudit.duplicateCount} exact duplicates found).
          </p>
        </div>

        {/* Visual Train / Test Split Bar */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-800 dark:text-slate-200">
              Reproducible Train / Test Split (random_state={datasetAudit.randomState})
            </span>
            <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
              {datasetAudit.trainCount.toLocaleString()} train ({datasetAudit.trainPct}%) ·{' '}
              {datasetAudit.testCount.toLocaleString()} test ({datasetAudit.testPct}%)
            </span>
          </div>
          <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-100 dark:bg-slate-800">
            <div
              style={{ width: `${datasetAudit.trainPct}%` }}
              className="bg-blue-700 dark:bg-blue-500 h-full"
              title={`Train set: ${datasetAudit.trainCount.toLocaleString()} rows`}
            />
            <div
              style={{ width: `${datasetAudit.testPct}%` }}
              className="bg-emerald-600 dark:bg-emerald-500 h-full"
              title={`Test set: ${datasetAudit.testCount.toLocaleString()} rows`}
            />
          </div>
        </div>
      </section>

      {/* California Geospatial Map (Task 1 Preserved) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            01. California Geospatial Distribution (House Price & Median Income)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Interactive spatial scatter across 1,200 sampled census block groups — switch color encoding between MedHouseVal and MedInc or filter by income and price thresholds.
          </p>
        </div>

        <CaliforniaMapExplorer />
      </section>

      {/* Distribution + Standardized Beta Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                02. Feature Distribution Histogram
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Select any variable to inspect its 18-bin frequency distribution
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {cols.map((col) => (
              <button
                key={col}
                type="button"
                onClick={() => setSelectedCol(col)}
                className={`px-2.5 py-1.5 text-xs font-mono rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  selectedCol === col
                    ? 'bg-blue-700 border-blue-700 text-white font-medium'
                    : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                }`}
              >
                {col}
              </button>
            ))}
          </div>

          <FeatureHistogramChart column={selectedCol} />
        </div>

        <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              03. Standardized Feature Influence
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Relative effect size when all 8 predictors are standardized to unit variance
            </p>
          </div>

          <FeatureImportanceWidget compact />

          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Feature Ablation Comparison (Test Set)
            </h3>
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-1.5 text-left font-medium">Model Variant</th>
                  <th className="py-1.5 text-right font-medium">MAE</th>
                  <th className="py-1.5 text-right font-medium">RMSE</th>
                  <th className="py-1.5 text-right font-medium">R²</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono tabular-nums">
                {model.ablations.map((row) => (
                  <tr key={row.name}>
                    <td className="py-2 font-sans text-slate-800 dark:text-slate-200">
                      {row.name}
                    </td>
                    <td className="py-2 text-right text-slate-700 dark:text-slate-300">
                      {row.mae.toFixed(3)}
                    </td>
                    <td className="py-2 text-right text-slate-700 dark:text-slate-300">
                      {row.rmse.toFixed(3)}
                    </td>
                    <td className="py-2 text-right font-semibold text-blue-700 dark:text-blue-400">
                      {row.r2.toFixed(4)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Task 2 Addition: MedInc vs HousePrice & HouseAge vs HousePrice Scatter Plots */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              04a. MedInc vs HousePrice
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Strongest linear predictor (r = +{corr.MedHouseVal.MedInc.toFixed(4)}) across 400 sampled census blocks. Notice the horizontal cap at $500k (5.0).
            </p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 16, left: 0, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} />
                <XAxis
                  type="number"
                  dataKey="medInc"
                  name="MedInc"
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  label={{ value: 'MedInc ($10k)', position: 'insideBottom', offset: -8, fontSize: 11, fill: '#64748b' }}
                />
                <YAxis
                  type="number"
                  dataKey="price"
                  name="HousePrice"
                  domain={[0, 5.2]}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  label={{ value: 'HousePrice ($100k)', angle: -90, position: 'insideLeft', offset: 14, fontSize: 11, fill: '#64748b' }}
                />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  formatter={(v: unknown, name: unknown) => [
                    name === 'HousePrice' ? `$${Math.round(Number(v) * 100000).toLocaleString()}` : Number(v).toFixed(2),
                    String(name),
                  ]}
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.94)',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Scatter data={edaScatter} fill="#1d4ed8" fillOpacity={0.55} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              04b. HouseAge vs HousePrice
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Weak linear correlation (r = +{corr.MedHouseVal.HouseAge.toFixed(4)}) with vertical censoring at 52 years — illustrates why linear models gain little from age alone.
            </p>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 16, left: 0, bottom: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} />
                <XAxis
                  type="number"
                  dataKey="houseAge"
                  name="HouseAge"
                  domain={[0, 55]}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  label={{ value: 'HouseAge (years)', position: 'insideBottom', offset: -8, fontSize: 11, fill: '#64748b' }}
                />
                <YAxis
                  type="number"
                  dataKey="price"
                  name="HousePrice"
                  domain={[0, 5.2]}
                  tick={{ fontSize: 11, fill: '#64748b' }}
                  label={{ value: 'HousePrice ($100k)', angle: -90, position: 'insideLeft', offset: 14, fontSize: 11, fill: '#64748b' }}
                />
                <Tooltip
                  cursor={{ strokeDasharray: '3 3' }}
                  formatter={(v: unknown, name: unknown) => [
                    name === 'HousePrice' ? `$${Math.round(Number(v) * 100000).toLocaleString()}` : `${Number(v).toFixed(0)} yrs`,
                    String(name),
                  ]}
                  contentStyle={{
                    backgroundColor: 'rgba(15, 23, 42, 0.94)',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '12px',
                    color: '#f8fafc',
                  }}
                />
                <Scatter data={edaScatter} fill="#059669" fillOpacity={0.55} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Task 2 Addition: IQR Box Plots & Outlier Detection */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            05. IQR Box Plots & Outlier Detection
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Tukey 1.5×IQR fence audit across all 9 variables. Outliers are analyzed and documented — never blindly dropped — so genuine high-value blocks and dense ratios remain represented.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2.5 text-left font-medium">Feature</th>
                <th className="py-2.5 text-left font-medium w-44">Box Plot (Whiskers & IQR)</th>
                <th className="py-2.5 text-right font-medium">Q1</th>
                <th className="py-2.5 text-right font-medium">Median</th>
                <th className="py-2.5 text-right font-medium">Q3</th>
                <th className="py-2.5 text-right font-medium">IQR Fence</th>
                <th className="py-2.5 text-right font-medium">Outliers</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono tabular-nums">
              {boxplots.map((bp) => {
                const span = bp.whiskerHigh - bp.whiskerLow || 1;
                const q1Pct = ((bp.q1 - bp.whiskerLow) / span) * 100;
                const medPct = ((bp.median - bp.whiskerLow) / span) * 100;
                const q3Pct = ((bp.q3 - bp.whiskerLow) / span) * 100;
                return (
                  <tr key={bp.feature} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 font-sans font-semibold text-slate-900 dark:text-slate-100">
                      {bp.feature}
                    </td>
                    <td className="py-2.5 pr-4">
                      <div className="relative h-5 w-40 flex items-center" title={`Whiskers [${bp.whiskerLow.toFixed(2)}, ${bp.whiskerHigh.toFixed(2)}], Max ${bp.max.toFixed(2)}`}>
                        <div className="absolute left-0 right-0 h-px bg-slate-400 dark:bg-slate-500" />
                        <div className="absolute left-0 w-px h-2.5 bg-slate-500 dark:bg-slate-400" />
                        <div className="absolute right-0 w-px h-2.5 bg-slate-500 dark:bg-slate-400" />
                        <div
                          style={{
                            left: `${Math.max(0, Math.min(100, q1Pct))}%`,
                            width: `${Math.max(2, Math.min(100, q3Pct - q1Pct))}%`,
                          }}
                          className="absolute h-3.5 bg-blue-200 dark:bg-blue-900/70 border border-blue-600 dark:border-blue-400 rounded-xs"
                        />
                        <div
                          style={{ left: `${Math.max(0, Math.min(100, medPct))}%` }}
                          className="absolute w-0.5 h-4 bg-blue-900 dark:bg-blue-200"
                        />
                      </div>
                    </td>
                    <td className="py-2.5 text-right text-slate-600 dark:text-slate-400">
                      {bp.q1.toFixed(2)}
                    </td>
                    <td className="py-2.5 text-right font-medium text-slate-900 dark:text-slate-100">
                      {bp.median.toFixed(2)}
                    </td>
                    <td className="py-2.5 text-right text-slate-600 dark:text-slate-400">
                      {bp.q3.toFixed(2)}
                    </td>
                    <td className="py-2.5 text-right text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      [{bp.lowerFence.toFixed(1)}, {bp.upperFence.toFixed(1)}]
                    </td>
                    <td
                      className={`py-2.5 text-right font-medium whitespace-nowrap ${
                        bp.outlierPct > 5
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {bp.outlierCount.toLocaleString()} ({bp.outlierPct.toFixed(1)}%)
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Residual Error Distribution (Task 1 Preserved) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            06. Residual Error Distribution (Normality & Homoscedasticity)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Inspect the OLS test-set residual histogram against an ideal Gaussian fit and compare residual spread across predicted price quartiles.
          </p>
        </div>

        <ResidualDistributionWidget />
      </section>

      {/* Correlation Heatmap (Task 1 Preserved) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            07. Correlation Matrix Heatmap
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            MedInc exhibits the strongest positive correlation with house value (r = +0.6881); Latitude & Longitude show strong collinearity (r = -0.9247) along California's NW–SE coastline.
          </p>
        </div>

        <CorrelationHeatmap />
      </section>

      {/* Summary Statistics Table (Task 1 Preserved) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            08. Descriptive Statistics & Missing Value Audit
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {datasetInfo.imputationStrategy} · Exact duplicate rows: {datasetAudit.duplicateCount}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2.5 text-left font-medium">Column</th>
                <th className="py-2.5 text-right font-medium">Min</th>
                <th className="py-2.5 text-right font-medium">25% (Q1)</th>
                <th className="py-2.5 text-right font-medium">Median</th>
                <th className="py-2.5 text-right font-medium">75% (Q3)</th>
                <th className="py-2.5 text-right font-medium">Max</th>
                <th className="py-2.5 text-right font-medium">Mean</th>
                <th className="py-2.5 text-right font-medium">Std Dev</th>
                <th className="py-2.5 text-right font-medium">r (Price)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono tabular-nums">
              {cols.map((col) => {
                const s = stats[col];
                const r = corr.MedHouseVal[col];
                return (
                  <tr key={col} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 font-sans font-semibold text-slate-900 dark:text-slate-100">
                      {col}
                    </td>
                    <td className="py-2.5 text-right text-slate-600 dark:text-slate-400">
                      {s.min.toFixed(2)}
                    </td>
                    <td className="py-2.5 text-right text-slate-600 dark:text-slate-400">
                      {s.q25.toFixed(2)}
                    </td>
                    <td className="py-2.5 text-right text-slate-800 dark:text-slate-200 font-medium">
                      {s.median.toFixed(2)}
                    </td>
                    <td className="py-2.5 text-right text-slate-600 dark:text-slate-400">
                      {s.q75.toFixed(2)}
                    </td>
                    <td className="py-2.5 text-right text-slate-600 dark:text-slate-400">
                      {s.max.toFixed(2)}
                    </td>
                    <td className="py-2.5 text-right text-slate-800 dark:text-slate-200">
                      {s.mean.toFixed(2)}
                    </td>
                    <td className="py-2.5 text-right text-slate-600 dark:text-slate-400">
                      {s.std.toFixed(2)}
                    </td>
                    <td
                      className={`py-2.5 text-right font-medium ${
                        r > 0.2
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : r < -0.1
                          ? 'text-red-600 dark:text-red-400'
                          : 'text-slate-600 dark:text-slate-400'
                      }`}
                    >
                      {r >= 0 ? '+' : ''}
                      {r.toFixed(4)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Searchable Dataset Preview Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              09. Dataset Preview (df.head(8))
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              First 8 census block records after feature derivation · Filter by value or row index
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={rowSearch}
              onChange={(e) => setRowSearch(e.target.value)}
              placeholder="Filter rows (e.g. 37.8, 4.5)..."
              aria-label="Filter sample dataset rows"
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse font-mono tabular-nums">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-sans">
                {cols.map((col) => (
                  <th
                    key={col}
                    className="py-2 px-2 text-right first:text-left font-medium"
                  >
                    {col === 'MedHouseVal' ? 'HousePrice (MedHouseVal)' : col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredSampleRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={cols.length}
                    className="py-6 text-center text-slate-500 dark:text-slate-400 font-sans"
                  >
                    No sample rows match "{rowSearch}".
                  </td>
                </tr>
              ) : (
                filteredSampleRows.map((row, i) => (
                  <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                    {cols.map((col) => (
                      <td
                        key={col}
                        className={`py-2 px-2 text-right first:text-left ${
                          col === 'MedHouseVal'
                            ? 'font-semibold text-blue-700 dark:text-blue-400'
                            : 'text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {row[col].toFixed(
                          col === 'Population' || col === 'HouseAge' ? 0 : 2
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
