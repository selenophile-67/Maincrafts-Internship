import React, { useState } from 'react';
import { Award, Check, FileDown, Printer } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { HOUSING_DATA } from '../data/housingMeta';
import { exportTask1PdfReport } from '../utils/pdfReportGenerator';
import { exportTask2PdfReport } from '../utils/task2PdfReport';
import { TASK2_DATA } from '../utils/task2Predictor';
import { ActualVsPredictedChart } from './DiagnosticCharts';
import { FeatureImportanceWidget } from './FeatureImportanceChart';

export const ReportSlidesView: React.FC = () => {
  const [activeReport, setActiveReport] = useState<'task2' | 'task1'>('task2');
  const [pdfExported, setPdfExported] = useState(false);

  const { datasetInfo, model, cols, stats, corr } = HOUSING_DATA;
  const {
    datasetAudit,
    baselineModels,
    bestBaselineName,
    bestBaselineReason,
    optimization,
  } = TASK2_DATA;

  const handleDirectPdfExport = () => {
    if (activeReport === 'task2') {
      exportTask2PdfReport();
    } else {
      exportTask1PdfReport();
    }
    setPdfExported(true);
    setTimeout(() => setPdfExported(false), 2200);
  };

  const chartData = optimization.optimizedComparison.map((row) => ({
    name: row.model
      .replace(' Regression', '')
      .replace(' Regressor', '')
      .replace(' (Baseline)', ' (Base)')
      .replace(' (Optimized)', ' (Opt)'),
    RMSE: Number(row.testRmse.toFixed(4)),
    R2: Number(row.testR2.toFixed(4)),
    isBest: row.model === optimization.bestOptimizedOverall.model,
  }));

  return (
    <div className="space-y-8">
      {/* Header Controls */}
      <section className="no-print space-y-5 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              {activeReport === 'task2'
                ? 'Task 2 Deliverable · 2-Page Executive PDF Report'
                : 'Task 1 Deliverable · 3-Page Slide Deck PDF Report'}
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {activeReport === 'task2'
                ? 'Model Comparison, Scaling & Tuning Report'
                : 'EDA, Linear Model Metrics & Improvement Roadmap'}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
              {activeReport === 'task2'
                ? 'Preview the 2-page Task 2 report comparing Linear, Ridge, and Decision Tree models with 5-fold CV optimization, then export directly to PDF.'
                : 'Preview all three Task 1 presentation slides and export directly as a 3-page landscape PDF report.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              Print View
            </button>
            <button
              type="button"
              onClick={handleDirectPdfExport}
              aria-label={`Export ${activeReport === 'task2' ? 'Task 2' : 'Task 1'} PDF report`}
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
                  {activeReport === 'task2'
                    ? 'Export Task 2 PDF (2p)'
                    : 'Export Task 1 PDF (3p)'}
                </>
              )}
            </button>
          </div>
        </div>

        {/* Report Switcher */}
        <div
          role="tablist"
          aria-label="Select Report Version"
          className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeReport === 'task2'}
            onClick={() => setActiveReport('task2')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeReport === 'task2'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Task 2 Report · AI_ML_Task2_Report.pdf
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeReport === 'task1'}
            onClick={() => setActiveReport('task1')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeReport === 'task1'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Task 1 Slides · task1_california_housing_report.pdf
          </button>
        </div>
      </section>

      {activeReport === 'task2' ? (
        <div className="space-y-8">
          {/* Task 2 Page 1 */}
          <section className="print-slide bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 space-y-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                  Page 1 of 2 · Task 2 Executive Summary & Model Benchmarking
                </p>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                  California Housing Lab — Feature Engineering & Comparison
                </h2>
              </div>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {datasetAudit.totalRows.toLocaleString()} Blocks · 80/20 Split · 5-Fold CV
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  1. Methodology & Leakage Prevention
                </h3>
                <ul className="list-disc pl-4 space-y-1.5">
                  <li>
                    Dataset: {datasetAudit.totalRows.toLocaleString()} census block records, 8 numeric predictors, target <code className="font-mono">HousePrice</code> ($100k USD).
                  </li>
                  <li>
                    Audit: 0 nulls in sklearn ({datasetAudit.rawMissingBedrooms} raw missing bedrooms imputed with median {datasetAudit.medianBedrooms}); {datasetAudit.duplicateCount} duplicate rows.
                  </li>
                  <li>
                    Split: {datasetAudit.trainCount.toLocaleString()} train / {datasetAudit.testCount.toLocaleString()} test (<code className="font-mono">random_state={datasetAudit.randomState}</code>).
                  </li>
                  <li>
                    Scaling: <code className="font-mono">StandardScaler</code> fit exclusively on <code className="font-mono">X_train</code> and applied to <code className="font-mono">X_test</code> for Linear & Ridge. Decision Trees use raw features.
                  </li>
                </ul>
              </div>

              <div className="p-4 rounded-lg bg-blue-50/50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 space-y-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-blue-900 dark:text-blue-200">
                  <Award className="w-4 h-4 shrink-0" />
                  Best Model Selection Justification
                </div>
                <p>
                  <strong className="text-slate-900 dark:text-slate-100">Best Mandatory Baseline:</strong>{' '}
                  {bestBaselineName} — {bestBaselineReason}
                </p>
                <p>
                  <strong className="text-slate-900 dark:text-slate-100">Best Overall (CV-Tuned):</strong>{' '}
                  {optimization.bestOptimizedOverall.model} ({optimization.bestOptimizedOverall.params}) achieving Test RMSE{' '}
                  <span className="font-mono font-semibold">{optimization.bestOptimizedOverall.testRmse.toFixed(4)}</span>{' '}
                  and Test R²{' '}
                  <span className="font-mono font-semibold">{optimization.bestOptimizedOverall.testR2.toFixed(4)}</span>{' '}
                  (+{optimization.bestOptimizedOverall.improvementPct.toFixed(2)}% RMSE improvement over baseline tree).
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                2. Mandatory Baseline Model Comparison Table
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse font-mono tabular-nums">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-sans">
                      <th className="py-2 text-left font-medium">Model</th>
                      <th className="py-2 text-right font-medium">Train RMSE</th>
                      <th className="py-2 text-right font-medium">Test MAE</th>
                      <th className="py-2 text-right font-medium">Test RMSE</th>
                      <th className="py-2 text-right font-medium">Test R²</th>
                      <th className="py-2 text-right font-medium">5-Fold CV RMSE</th>
                      <th className="py-2 text-left pl-4 font-medium">Diagnosis</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                    {baselineModels.map((m) => (
                      <tr key={m.key}>
                        <td className="py-2 font-sans font-medium text-slate-900 dark:text-slate-100">
                          {m.name}
                        </td>
                        <td className="py-2 text-right text-slate-600 dark:text-slate-400">
                          {m.trainMetrics.rmse.toFixed(4)}
                        </td>
                        <td className="py-2 text-right text-slate-700 dark:text-slate-300">
                          {m.testMetrics.mae.toFixed(4)}
                        </td>
                        <td className="py-2 text-right font-semibold text-slate-900 dark:text-slate-100">
                          {m.testMetrics.rmse.toFixed(4)}
                        </td>
                        <td className="py-2 text-right font-semibold text-blue-700 dark:text-blue-400">
                          {m.testMetrics.r2.toFixed(4)}
                        </td>
                        <td className="py-2 text-right text-slate-700 dark:text-slate-300">
                          {m.cvRmse.toFixed(4)}
                        </td>
                        <td className="py-2 pl-4 font-sans text-slate-600 dark:text-slate-400">
                          {m.generalization.status}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Task 2 Page 2 */}
          <section className="print-slide bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-8 space-y-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-4">
              <div>
                <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
                  Page 2 of 2 · Hyperparameter Tuning, Charts & Limitations
                </p>
                <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mt-1">
                  Baseline vs 5-Fold CV Optimized Results
                </h2>
              </div>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                Best Alpha: {optimization.bestRidgeAlpha} · Best Tree: depth={optimization.bestDtParams.maxDepth}
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-6 h-60">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
                  Test RMSE Comparison (Lower is Better)
                </p>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} interval={0} angle={-12} textAnchor="end" />
                    <YAxis domain={[0.5, 0.8]} tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(15, 23, 42, 0.94)',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#f8fafc',
                      }}
                    />
                    <Bar dataKey="RMSE" radius={[4, 4, 0, 0]}>
                      {chartData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.isBest ? '#059669' : '#1d4ed8'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="lg:col-span-6 h-60">
                <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
                  Test R² Score Comparison (Higher is Better)
                </p>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} />
                    <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} interval={0} angle={-12} textAnchor="end" />
                    <YAxis domain={[0.5, 0.78]} tick={{ fontSize: 11, fill: '#64748b' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(15, 23, 42, 0.94)',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#f8fafc',
                      }}
                    />
                    <Bar dataKey="R2" radius={[4, 4, 0, 0]}>
                      {chartData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.isBest ? '#059669' : '#1d4ed8'} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="overflow-x-auto pt-4">
              <table className="w-full text-xs border-collapse font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-sans">
                    <th className="py-2 text-left font-medium">Model Variant</th>
                    <th className="py-2 text-left font-medium">Parameters</th>
                    <th className="py-2 text-right font-medium">CV RMSE</th>
                    <th className="py-2 text-right font-medium">Test RMSE</th>
                    <th className="py-2 text-right font-medium">Test R²</th>
                    <th className="py-2 text-right font-medium">Δ RMSE vs Base</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {optimization.optimizedComparison.map((row) => (
                    <tr key={row.model}>
                      <td className="py-2 font-sans font-medium text-slate-900 dark:text-slate-100">
                        {row.model}
                      </td>
                      <td className="py-2 text-slate-500 dark:text-slate-400">
                        {row.params}
                      </td>
                      <td className="py-2 text-right text-slate-700 dark:text-slate-300">
                        {row.cvRmse.toFixed(4)}
                      </td>
                      <td className="py-2 text-right font-semibold text-slate-900 dark:text-slate-100">
                        {row.testRmse.toFixed(4)}
                      </td>
                      <td className="py-2 text-right font-semibold text-blue-700 dark:text-blue-400">
                        {row.testR2.toFixed(4)}
                      </td>
                      <td
                        className={`py-2 text-right font-medium ${
                          row.improvementPct > 0.1
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : row.improvementPct < 0
                            ? 'text-amber-700 dark:text-amber-400'
                            : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {row.improvementPct >= 0 ? '+' : ''}
                        {row.improvementPct.toFixed(2)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
                  Key Finding: Linear Bias vs Tree Variance
                </h3>
                <p>
                  Ridge tuning shifts CV RMSE minimally (α={optimization.bestRidgeAlpha} vs α=1.0), proving that collinearity is not the primary bottleneck for linear models — non-linear geographic effects dominate. Expanding the Decision Tree to depth {optimization.bestDtParams.maxDepth} drops Test RMSE by {optimization.bestOptimizedOverall.improvementPct.toFixed(2)}%, though the Train/Test gap widens (0.4726 vs 0.6190).
                </p>
              </div>
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-slate-100 mb-1">
                  Limitations & Next Steps
                </h3>
                <p>
                  Data reflects the 1990 California Census with prices capped at $500,000. Future work should benchmark ensemble methods (Random Forest, Gradient Boosting / XGBoost) and engineer coastal proximity distance features.
                </p>
              </div>
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-8">
          {/* Task 1 Slide 1: Objective & EDA (Preserved) */}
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

          {/* Task 1 Slide 2: Model & Evaluation (Preserved) */}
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

          {/* Task 1 Slide 3: Residual Analysis & Improvement Ideas (Preserved) */}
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
      )}
    </div>
  );
};
