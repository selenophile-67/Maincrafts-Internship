import React, { useState } from 'react';
import { Check, FileDown, Printer } from 'lucide-react';
import { HOUSING_DATA } from '../data/housingMeta';
import { exportTask1PdfReport } from '../utils/pdfReportGenerator';
import { ActualVsPredictedChart } from './DiagnosticCharts';
import { FeatureImportanceWidget } from './FeatureImportanceChart';

export const ReportSlidesView: React.FC = () => {
  const { datasetInfo, model, cols, stats, corr } = HOUSING_DATA;
  const [pdfExported, setPdfExported] = useState(false);

  const handleDirectPdfExport = () => {
    exportTask1PdfReport();
    setPdfExported(true);
    setTimeout(() => setPdfExported(false), 2200);
  };

  return (
    <div className="space-y-8">
      {/* Header Controls */}
      <section className="no-print flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
            Deliverable 2 · 3-Page Executive Report Slide Deck
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            EDA, Model Metrics & Improvement Roadmap
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Preview all three presentation slides below and export directly as a clean 3-page landscape PDF report.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            Print Slides
          </button>
          <button
            type="button"
            onClick={handleDirectPdfExport}
            aria-label="Direct export 3-page PDF report"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {pdfExported ? (
              <>
                <Check className="w-3.5 h-3.5" />
                PDF Downloaded
              </>
            ) : (
              <>
                <FileDown className="w-3.5 h-3.5" />
                Export 3-Page PDF
              </>
            )}
          </button>
        </div>
      </section>

      {/* Slide 1: Objective & EDA */}
      <section className="print-slide bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
              Slide 1 of 3 · Objective & Exploratory Data Analysis
            </p>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
              California Housing Dataset & Key Signals
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            {datasetInfo.totalRows.toLocaleString()} Blocks · 8 Features · 80/20 Split
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-5">
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Dataset & Preprocessing Summary
              </h3>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed list-disc pl-4">
                <li>
                  <strong className="text-slate-800 dark:text-slate-200">Source:</strong> 1990 California Census ({datasetInfo.totalRows.toLocaleString()} block groups, 8 numeric predictors).
                </li>
                <li>
                  <strong className="text-slate-800 dark:text-slate-200">Target:</strong> MedHouseVal in $100,000 USD (median $179.7k, mean $206.9k, capped at $500k).
                </li>
                <li>
                  <strong className="text-slate-800 dark:text-slate-200">Missing Values:</strong> 0 nulls in sklearn; {datasetInfo.rawMissingTotalBedrooms} missing total_bedrooms in raw Kaggle CSV handled via median imputation (median = 435).
                </li>
                <li>
                  <strong className="text-slate-800 dark:text-slate-200">Split:</strong> {datasetInfo.trainCount.toLocaleString()} train / {datasetInfo.testCount.toLocaleString()} test (<code className="font-mono">random_state=42</code>).
                </li>
              </ul>
            </div>

            <div className="space-y-2 pt-4 border-t border-slate-100 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Primary EDA Observations
              </h3>
              <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed list-disc pl-4">
                <li>
                  <strong className="text-slate-800 dark:text-slate-200">Dominant Predictor:</strong> Median income (MedInc) correlates strongly with house price (r = +0.6881).
                </li>
                <li>
                  <strong className="text-slate-800 dark:text-slate-200">Right-Skewed Ratios:</strong> AveRooms, AveBedrms, Population, and AveOccup contain extreme upper outliers.
                </li>
                <li>
                  <strong className="text-slate-800 dark:text-slate-200">Spatial Dynamics:</strong> Latitude & Longitude jointly capture Bay Area and Los Angeles coastal premiums.
                </li>
              </ul>
            </div>
          </div>

          <div className="lg:col-span-7 overflow-x-auto">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 mb-3">
              Feature Summary & Target Correlation
            </h3>
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-2 text-left font-medium">Column</th>
                  <th className="py-2 text-right font-medium">Mean</th>
                  <th className="py-2 text-right font-medium">Median</th>
                  <th className="py-2 text-right font-medium">Std Dev</th>
                  <th className="py-2 text-right font-medium">r (Price)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono tabular-nums">
                {cols.map((col) => {
                  const s = stats[col];
                  const r = corr.MedHouseVal[col];
                  return (
                    <tr key={col}>
                      <td className="py-2 font-sans font-medium text-slate-900 dark:text-slate-100">
                        {col}
                      </td>
                      <td className="py-2 text-right text-slate-700 dark:text-slate-300">
                        {s.mean.toFixed(2)}
                      </td>
                      <td className="py-2 text-right text-slate-700 dark:text-slate-300">
                        {s.median.toFixed(2)}
                      </td>
                      <td className="py-2 text-right text-slate-500 dark:text-slate-400">
                        {s.std.toFixed(2)}
                      </td>
                      <td
                        className={`py-2 text-right font-semibold ${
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
        </div>
      </section>

      {/* Slide 2: Model & Evaluation */}
      <section className="print-slide bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
              Slide 2 of 3 · Model Training & Evaluation
            </p>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
              Linear Regression Metrics & Prediction Fit
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            MAE {model.testMetrics.mae.toFixed(4)} · RMSE {model.testMetrics.rmse.toFixed(4)} · R² {model.testMetrics.r2.toFixed(4)}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">Test MAE</p>
            <p className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums mt-1">
              {model.testMetrics.mae.toFixed(4)}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono">
              ~${Math.round(model.testMetrics.mae * 100000).toLocaleString()}
            </p>
          </div>
          <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">Test RMSE</p>
            <p className="text-xl font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums mt-1">
              {model.testMetrics.rmse.toFixed(4)}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 font-mono">
              ~${Math.round(model.testMetrics.rmse * 100000).toLocaleString()}
            </p>
          </div>
          <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">Test R² Score</p>
            <p className="text-xl font-bold font-mono text-blue-700 dark:text-blue-400 tabular-nums mt-1">
              {model.testMetrics.r2.toFixed(4)}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">59.14% variance explained</p>
          </div>
          <div className="p-4 bg-slate-50 dark:bg-slate-950 rounded-lg border border-slate-200 dark:border-slate-800">
            <p className="text-xs text-slate-500 dark:text-slate-400">Train vs Test Gap</p>
            <p className="text-xl font-bold font-mono text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
              {(model.trainMetrics.r2 - model.testMetrics.r2).toFixed(4)}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400">Low variance · Underfit</p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 space-y-2">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Actual vs Predicted Scatter (Test Sample)
            </h3>
            <ActualVsPredictedChart />
          </div>

          <div className="lg:col-span-6 space-y-5">
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Standardized Feature Effect Sizes
              </h3>
              <FeatureImportanceWidget compact />
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Ablation Study (Value of Spatial Coordinates)
              </h3>
              <table className="w-full text-xs border-collapse font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-sans">
                    <th className="py-1.5 text-left font-medium">Model</th>
                    <th className="py-1.5 text-right font-medium">MAE</th>
                    <th className="py-1.5 text-right font-medium">RMSE</th>
                    <th className="py-1.5 text-right font-medium">R²</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {model.ablations.map((ab) => (
                    <tr key={ab.name}>
                      <td className="py-1.5 font-sans text-slate-800 dark:text-slate-200">
                        {ab.name}
                      </td>
                      <td className="py-1.5 text-right text-slate-700 dark:text-slate-300">
                        {ab.mae.toFixed(3)}
                      </td>
                      <td className="py-1.5 text-right text-slate-700 dark:text-slate-300">
                        {ab.rmse.toFixed(3)}
                      </td>
                      <td className="py-1.5 text-right font-semibold text-blue-700 dark:text-blue-400">
                        {ab.r2.toFixed(4)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Slide 3: Residual Analysis & Improvement Ideas */}
      <section className="print-slide bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div>
            <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
              Slide 3 of 3 · Diagnostics & Improvement Ideas
            </p>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
              Residual Findings & Next-Iteration Roadmap
            </h2>
          </div>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Target R² Upgrade Path: 0.59 → 0.81+
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Why Linear Regression Leaves ~41% Variance Unexplained
            </h3>
            <div className="space-y-4 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                <p className="font-semibold text-amber-800 dark:text-amber-400">
                  1. Artificial $500k Target Capping
                </p>
                <p>
                  Census blocks with median house values above $500,000 are clipped to 5.00, causing systematic residual errors on affluent coastal neighborhoods.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                <p className="font-semibold text-amber-800 dark:text-amber-400">
                  2. Non-Linear Coastal Micro-Markets
                </p>
                <p>
                  Linear Latitude and Longitude terms assume a flat geographic plane across California, missing sharp price gradients near San Francisco Bay, Silicon Valley, and Santa Monica.
                </p>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1">
                <p className="font-semibold text-amber-800 dark:text-amber-400">
                  3. Extreme Ratio Outliers & Skew
                </p>
                <p>
                  Blocks with atypical occupancy (AveOccup up to 1,243) or room counts (AveRooms up to 141.9) pull OLS slopes and produce negative predictions on edge cases.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Recommended Improvement Roadmap
            </h3>
            <div className="space-y-4 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1">
                <p className="font-semibold text-blue-700 dark:text-blue-400">
                  01. Feature Engineering & Spatial Proximity
                </p>
                <p>
                  Engineer <code className="font-mono">RoomsPerBedroom = AveRooms / AveBedrms</code> and compute Haversine distance to SF, LA, and San Diego coastlines.
                </p>
              </div>
              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1">
                <p className="font-semibold text-blue-700 dark:text-blue-400">
                  02. Log Transforms & Outlier Winsorization
                </p>
                <p>
                  Apply <code className="font-mono">np.log1p()</code> to skewed counts (Population, AveOccup, AveRooms) and clip extreme 99th-percentile ratios.
                </p>
              </div>
              <div className="p-4 rounded-lg border border-slate-200 dark:border-slate-800 space-y-1">
                <p className="font-semibold text-blue-700 dark:text-blue-400">
                  03. Ridge / Polynomial Pipeline & Tree Ensembles
                </p>
                <p>
                  Test <code className="font-mono">StandardScaler + PolynomialFeatures(degree=2) + Ridge</code> for smooth non-linearity, then benchmark <code className="font-mono">HistGradientBoostingRegressor</code> or <code className="font-mono">XGBoost</code> (typically R² &gt; 0.81).
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
