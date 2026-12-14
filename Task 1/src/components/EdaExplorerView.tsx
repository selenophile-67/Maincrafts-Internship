import React, { useState } from 'react';
import { HOUSING_DATA } from '../data/housingMeta';
import type { ColumnKey } from '../types/housing';
import { CaliforniaMapExplorer } from './CaliforniaMapExplorer';
import {
  CorrelationHeatmap,
  FeatureHistogramChart,
} from './DiagnosticCharts';
import { FeatureImportanceWidget } from './FeatureImportanceChart';
import { ResidualDistributionWidget } from './ResidualDistributionWidget';

export const EdaExplorerView: React.FC = () => {
  const [selectedCol, setSelectedCol] = useState<ColumnKey>('MedInc');
  const { cols, stats, corr, datasetInfo, sampleRows, model } = HOUSING_DATA;

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="space-y-2 border-b border-slate-200 dark:border-slate-800 pb-6">
        <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
          Exploratory Data Analysis · {datasetInfo.totalRows.toLocaleString()} Census Blocks
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Distributions, Correlations & Data Quality
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-3xl">
          Inspect feature histograms, quartile statistics, missing-value auditing (
          {datasetInfo.rawMissingTotalBedrooms} missing entries in raw Kaggle total_bedrooms
          resolved via median imputation; 0 missing in scikit-learn), and Pearson correlations
          across all 9 variables.
        </p>
      </section>

      {/* California Geospatial Map */}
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

          {/* Segmented column selector */}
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

      {/* Residual Error Distribution (Normality & Homoscedasticity) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            04. Residual Error Distribution (Normality & Homoscedasticity)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Inspect the OLS test-set residual histogram against an ideal Gaussian fit and compare residual spread across predicted price quartiles.
          </p>
        </div>

        <ResidualDistributionWidget />
      </section>

      {/* Correlation Heatmap */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            05. Correlation Matrix Heatmap
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            MedInc exhibits the strongest positive correlation with house value (r = +0.6881); Latitude & Longitude show strong collinearity (r = -0.9247) along California's NW–SE coastline.
          </p>
        </div>

        <CorrelationHeatmap />
      </section>

      {/* Summary Statistics Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            06. Descriptive Statistics & Missing Value Audit
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {datasetInfo.imputationStrategy}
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

      {/* First 8 Rows Sample */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            07. Dataset Preview (df.head(8))
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            First 8 census block records after feature derivation
          </p>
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
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {sampleRows.map((row, i) => (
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
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
