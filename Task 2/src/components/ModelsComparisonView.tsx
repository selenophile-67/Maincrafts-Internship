import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  FileDown,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { TASK2_DATA } from '../utils/task2Predictor';
import { exportTask2PdfReport } from '../utils/task2PdfReport';
import { DecisionTreeDiagram } from './DecisionTreeDiagram';

type SubTab = 'arena' | 'lab' | 'scaling' | 'optimization';
type SortMetric = 'testRmse' | 'testR2' | 'testMae' | 'cvRmse' | 'trainMs';

function useIsDark(): boolean {
  const [dark, setDark] = useState(() =>
    typeof document !== 'undefined'
      ? document.documentElement.classList.contains('dark')
      : false
  );
  useEffect(() => {
    const obs = new MutationObserver(() =>
      setDark(document.documentElement.classList.contains('dark'))
    );
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => obs.disconnect();
  }, []);
  return dark;
}

export const ModelsComparisonView: React.FC = () => {
  const isDark = useIsDark();
  const [subTab, setSubTab] = useState<SubTab>('arena');
  const [sortBy, setSortBy] = useState<SortMetric>('testRmse');
  const [sortAsc, setSortAsc] = useState(true);
  const [scatterModel, setScatterModel] = useState<'dtOptPred' | 'dtPred' | 'lrPred' | 'ridgePred'>('dtOptPred');
  const [showScaledRows, setShowScaledRows] = useState(false);

  const {
    datasetAudit,
    baselineModels,
    bestBaselineName,
    bestBaselineReason,
    optimization,
    scaler,
    scatterSample,
  } = TASK2_DATA;

  const gridStroke = isDark ? '#1e293b' : '#f1f5f9';
  const tickColor = isDark ? '#94a3b8' : '#475569';

  const sortedBaseline = useMemo(() => {
    return [...baselineModels].sort((a, b) => {
      const getV = (m: typeof a) => {
        if (sortBy === 'testRmse') return m.testMetrics.rmse;
        if (sortBy === 'testR2') return m.testMetrics.r2;
        if (sortBy === 'testMae') return m.testMetrics.mae;
        if (sortBy === 'cvRmse') return m.cvRmse;
        return m.trainMs;
      };
      return sortAsc ? getV(a) - getV(b) : getV(b) - getV(a);
    });
  }, [baselineModels, sortBy, sortAsc]);

  const handleSort = (col: SortMetric) => {
    if (sortBy === col) setSortAsc((p) => !p);
    else {
      setSortBy(col);
      setSortAsc(col !== 'testR2');
    }
  };

  const minBaseRmse = Math.min(...baselineModels.map((m) => m.testMetrics.rmse));
  const maxBaseR2 = Math.max(...baselineModels.map((m) => m.testMetrics.r2));

  const barCompareData = optimization.optimizedComparison.map((row) => ({
    name: row.model
      .replace('Regression ', '')
      .replace('(Baseline)', 'Base')
      .replace('(Optimized)', 'Opt')
      .replace('Decision Tree', 'Tree'),
    fullName: row.model,
    testRmse: row.testRmse,
    trainRmse: row.trainRmse,
    testR2: row.testR2,
    cvRmse: row.cvRmse,
  }));

  const bestRmseAll = Math.min(...barCompareData.map((d) => d.testRmse));
  const bestR2All = Math.max(...barCompareData.map((d) => d.testR2));

  // Feature Importance / Coefficients side-by-side table
  const lrModel = baselineModels.find((m) => m.key === 'linear')!;
  const ridgeModel = baselineModels.find((m) => m.key === 'ridge')!;
  const dtModel = baselineModels.find((m) => m.key === 'decision_tree')!;

  const featureCompareRows = datasetAudit.featCols.map((f) => ({
    feature: f,
    lrCoef: lrModel.coefficients?.[f] ?? 0,
    ridgeCoef: ridgeModel.coefficients?.[f] ?? 0,
    dtImportance: dtModel.featureImportances?.[f] ?? 0,
    dtOptImportance: optimization.dtOptModel.featureImportances[f] ?? 0,
  }));

  const scatterLabelMap = {
    dtOptPred: 'Decision Tree (Optimized, depth=12)',
    dtPred: 'Decision Tree (Baseline, depth=5)',
    lrPred: 'Linear Regression (OLS + StandardScaler)',
    ridgePred: 'Ridge Regression (alpha=1.0)',
  };

  const scatterData = useMemo(
    () =>
      scatterSample.map((pt) => ({
        actual: pt.actual,
        predicted: pt[scatterModel],
      })),
    [scatterSample, scatterModel]
  );

  return (
    <div className="space-y-8">
      {/* Section Header */}
      <section className="space-y-5 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              Task 2 · Feature Engineering, Model Optimization & Performance Comparison
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Model Comparison Arena & Optimization Lab
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
              Transforming Housing Data into Intelligent Predictions — real scikit-learn-equivalent evaluation of Linear Regression, Ridge (`alpha=1.0`), and Decision Tree Regressor with leakage-free `StandardScaler` and 5-fold cross-validation tuning.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href="/deliverables/model_comparison.csv"
              download="model_comparison.csv"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Comparison CSV
            </a>
            <button
              type="button"
              onClick={exportTask2PdfReport}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5" />
              Export Task 2 PDF
            </button>
          </div>
        </div>

        {/* Sub-navigation Tabs */}
        <div
          role="tablist"
          aria-label="Task 2 Workspace Sections"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
        >
          {[
            { key: 'arena' as const, label: 'Comparison Arena' },
            { key: 'lab' as const, label: 'Model Lab & Tree' },
            { key: 'scaling' as const, label: 'Preprocessing & Scaling' },
            { key: 'optimization' as const, label: 'Optimization & Overfitting' },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={subTab === tab.key}
              onClick={() => setSubTab(tab.key)}
              className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                subTab === tab.key
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </section>

      {/* Overview KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Best Mandatory Baseline</p>
          <p className="text-lg font-bold text-slate-900 dark:text-slate-100 truncate">
            {bestBaselineName}
          </p>
          <p className="text-xs font-mono text-blue-700 dark:text-blue-400 tabular-nums">
            RMSE {minBaseRmse.toFixed(4)} · R² {maxBaseR2.toFixed(4)}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Best After 5-Fold CV Tuning</p>
          <p className="text-lg font-bold text-emerald-700 dark:text-emerald-400 truncate">
            Decision Tree (Opt)
          </p>
          <p className="text-xs font-mono text-slate-700 dark:text-slate-300 tabular-nums">
            RMSE {optimization.dtOptModel.testMetrics.rmse.toFixed(4)} · R² {optimization.dtOptModel.testMetrics.r2.toFixed(4)}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Dataset & Train/Test Split</p>
          <p className="text-lg font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">
            {datasetAudit.totalRows.toLocaleString()} rows · 8 feats
          </p>
          <p className="text-xs font-mono text-slate-600 dark:text-slate-400 tabular-nums">
            {datasetAudit.trainCount.toLocaleString()} train / {datasetAudit.testCount.toLocaleString()} test
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
          <p className="text-xs text-slate-500 dark:text-slate-400">Models Trained & Evaluated</p>
          <p className="text-lg font-bold font-mono text-slate-900 dark:text-slate-100 tabular-nums">
            3 Base + 2 Tuned
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Zero-leakage CV pipeline
          </p>
        </div>
      </section>

      {/* ==================== TAB 1: COMPARISON ARENA ==================== */}
      {subTab === 'arena' && (
        <div className="space-y-6">
          {/* Mandatory Baseline Comparison Table */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  01. Mandatory Baseline Model Comparison Table
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  All three mandatory algorithms evaluated on the identical 4,128 test census blocks. R² represents explained variance (not classification accuracy).
                </p>
              </div>
              <a
                href="/deliverables/model_comparison.csv"
                download="model_comparison.csv"
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
              >
                Export CSV →
              </a>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-2 text-left font-medium">Model</th>
                    <th className="py-2.5 px-2 text-left font-medium">Parameters</th>
                    <th className="py-2.5 px-2 text-right font-medium">
                      <button type="button" onClick={() => handleSort('testRmse')} className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer">
                        Test RMSE <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-right font-medium">
                      <button type="button" onClick={() => handleSort('testR2')} className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer">
                        Test R² <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-right font-medium">
                      <button type="button" onClick={() => handleSort('testMae')} className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer">
                        Test MAE <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-right font-medium">Train R²</th>
                    <th className="py-2.5 px-2 text-right font-medium">
                      <button type="button" onClick={() => handleSort('cvRmse')} className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer">
                        5-Fold CV RMSE <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-right font-medium">
                      <button type="button" onClick={() => handleSort('trainMs')} className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer">
                        Fit Time <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono tabular-nums">
                  {sortedBaseline.map((m) => {
                    const isBestRmse = m.testMetrics.rmse === minBaseRmse;
                    const isBestR2 = m.testMetrics.r2 === maxBaseR2;
                    return (
                      <tr
                        key={m.key}
                        className={
                          isBestRmse
                            ? 'bg-blue-50/50 dark:bg-blue-950/30'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        }
                      >
                        <td className="py-3 px-2 font-sans font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {m.name}
                          {isBestRmse && (
                            <span className="ml-2 text-[11px] font-medium text-blue-700 dark:text-blue-400">
                              · Best Baseline
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-2 font-sans text-slate-600 dark:text-slate-400 whitespace-nowrap">
                          {m.params}
                        </td>
                        <td
                          className={`py-3 px-2 text-right font-semibold ${
                            isBestRmse ? 'text-blue-700 dark:text-blue-400' : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {m.testMetrics.rmse.toFixed(4)}
                        </td>
                        <td
                          className={`py-3 px-2 text-right font-semibold ${
                            isBestR2 ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-800 dark:text-slate-200'
                          }`}
                        >
                          {m.testMetrics.r2.toFixed(4)}
                        </td>
                        <td className="py-3 px-2 text-right text-slate-700 dark:text-slate-300">
                          {m.testMetrics.mae.toFixed(4)}
                        </td>
                        <td className="py-3 px-2 text-right text-slate-600 dark:text-slate-400">
                          {m.trainMetrics.r2.toFixed(4)}
                        </td>
                        <td className="py-3 px-2 text-right text-slate-700 dark:text-slate-300">
                          {m.cvRmse.toFixed(4)}
                        </td>
                        <td className="py-3 px-2 text-right text-slate-500 dark:text-slate-400">
                          {m.trainMs.toFixed(1)} ms
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
              <strong className="text-slate-800 dark:text-slate-200">Automatic Selection Rationale:</strong>{' '}
              {bestBaselineReason}
            </p>
          </section>

          {/* RMSE & R2 Bar Charts Side-by-Side */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  02. Test RMSE Comparison (Lower is Better)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Green highlights the lowest error across baseline and tuned models
                </p>
              </div>
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barCompareData} margin={{ top: 10, right: 16, left: 0, bottom: 16 }}>
                    <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: tickColor, fontSize: 10 }} />
                    <YAxis domain={[0, 0.85]} tick={{ fill: tickColor, fontSize: 10, fontFamily: 'IBM Plex Mono' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#0f172a' : '#ffffff',
                        borderColor: isDark ? '#334155' : '#e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="testRmse" name="Test RMSE ($100k)" radius={[4, 4, 0, 0]}>
                      {barCompareData.map((d) => (
                        <Cell
                          key={d.name}
                          fill={d.testRmse === bestRmseAll ? '#059669' : isDark ? '#3b82f6' : '#1d4ed8'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  03. Test R² Score Comparison (Higher is Better)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Fraction of HousePrice variance explained on held-out blocks
                </p>
              </div>
              <div className="h-[260px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barCompareData} margin={{ top: 10, right: 16, left: 0, bottom: 16 }}>
                    <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: tickColor, fontSize: 10 }} />
                    <YAxis domain={[0, 0.85]} tick={{ fill: tickColor, fontSize: 10, fontFamily: 'IBM Plex Mono' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#0f172a' : '#ffffff',
                        borderColor: isDark ? '#334155' : '#e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="testR2" name="Test R²" radius={[4, 4, 0, 0]}>
                      {barCompareData.map((d) => (
                        <Cell
                          key={d.name}
                          fill={d.testR2 === bestR2All ? '#059669' : isDark ? '#60a5fa' : '#2563eb'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Actual vs Predicted Scatter with Model Switcher */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  04. Actual vs Predicted House Prices — {scatterLabelMap[scatterModel]}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  350 sampled held-out test blocks with red diagonal y = x reference line
                </p>
              </div>

              <div className="flex flex-wrap gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                {[
                  { key: 'dtOptPred' as const, label: 'Tree Opt' },
                  { key: 'dtPred' as const, label: 'Tree Base' },
                  { key: 'ridgePred' as const, label: 'Ridge' },
                  { key: 'lrPred' as const, label: 'Linear' },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setScatterModel(opt.key)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      scatterModel === opt.key
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="h-[320px]">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={{ top: 10, right: 20, bottom: 24, left: 0 }}>
                  <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" />
                  <XAxis
                    type="number"
                    dataKey="actual"
                    name="Actual"
                    domain={[0, 5.3]}
                    tick={{ fill: tickColor, fontSize: 10, fontFamily: 'IBM Plex Mono' }}
                    label={{ value: 'Actual HousePrice ($100k)', position: 'insideBottom', offset: -12, fill: tickColor, fontSize: 11 }}
                  />
                  <YAxis
                    type="number"
                    dataKey="predicted"
                    name="Predicted"
                    domain={[0, 5.3]}
                    tick={{ fill: tickColor, fontSize: 10, fontFamily: 'IBM Plex Mono' }}
                    label={{ value: 'Predicted ($100k)', angle: -90, position: 'insideLeft', fill: tickColor, fontSize: 11 }}
                  />
                  <Tooltip
                    cursor={{ strokeDasharray: '3 3' }}
                    formatter={(v) => [`$${Math.round(Number(v) * 100000).toLocaleString()} (${Number(v).toFixed(3)})`]}
                    contentStyle={{
                      backgroundColor: isDark ? '#0f172a' : '#ffffff',
                      borderColor: isDark ? '#334155' : '#e2e8f0',
                      fontSize: '12px',
                    }}
                  />
                  <ReferenceLine
                    segment={[{ x: 0, y: 0 }, { x: 5.2, y: 5.2 }]}
                    stroke="#dc2626"
                    strokeWidth={1.75}
                    strokeDasharray="5 4"
                  />
                  <Scatter
                    data={scatterData}
                    fill={scatterModel === 'dtOptPred' ? '#059669' : '#1d4ed8'}
                    fillOpacity={0.5}
                  />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Coefficients vs Tree Feature Importance */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                05. Standardized Coefficients vs. Tree Feature Importance
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Linear and Ridge coefficients measure signed change per +1 SD of a feature (in $100k units), whereas Decision Tree importances measure normalized MSE variance reduction summing to 1.0 — they represent distinct concepts and should not be compared as identical units.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-sans">
                    <th className="py-2 text-left font-medium">Feature</th>
                    <th className="py-2 text-right font-medium">Linear Coef (Scaled)</th>
                    <th className="py-2 text-right font-medium">Ridge α=1 Coef (Scaled)</th>
                    <th className="py-2 text-right font-medium">Tree Base Imp. (MSE)</th>
                    <th className="py-2 text-right font-medium">Tree Opt Imp. (MSE)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {featureCompareRows.map((row) => (
                    <tr key={row.feature} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2 font-sans font-semibold text-slate-900 dark:text-slate-100">
                        {row.feature}
                      </td>
                      <td className={`py-2 text-right ${row.lrCoef >= 0 ? 'text-blue-700 dark:text-blue-400' : 'text-red-600 dark:text-red-400'}`}>
                        {row.lrCoef >= 0 ? '+' : ''}{row.lrCoef.toFixed(4)}
                      </td>
                      <td className={`py-2 text-right ${row.ridgeCoef >= 0 ? 'text-blue-700 dark:text-blue-400' : 'text-red-600 dark:text-red-400'}`}>
                        {row.ridgeCoef >= 0 ? '+' : ''}{row.ridgeCoef.toFixed(4)}
                      </td>
                      <td className="py-2 text-right text-emerald-700 dark:text-emerald-400">
                        {(row.dtImportance * 100).toFixed(1)}%
                      </td>
                      <td className="py-2 text-right text-emerald-700 dark:text-emerald-400 font-semibold">
                        {(row.dtOptImportance * 100).toFixed(1)}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 2: MODEL LABORATORY & TREE ==================== */}
      {subTab === 'lab' && (
        <div className="space-y-6">
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {baselineModels.map((m) => {
              const info =
                m.key === 'linear'
                  ? {
                      role: 'Interpretable Baseline',
                      pros: 'Fastest training, closed-form solution, directly interpretable coefficients.',
                      cons: 'Assumes flat linear plane across geography; sensitive to collinearity.',
                    }
                  : m.key === 'ridge'
                  ? {
                      role: 'L2 Regularized Linear',
                      pros: 'Shrinks correlated slope weights (Latitude/Longitude) for stability.',
                      cons: 'Requires StandardScaler; shares the same linear functional bias.',
                    }
                  : {
                      role: 'Non-Linear Tree Regressor',
                      pros: 'Learns sharp regional & income rules; no feature scaling required.',
                      cons: 'Axis-aligned step predictions; deeper trees risk higher variance.',
                    };
              return (
                <article
                  key={m.key}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4"
                >
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
                      {info.role} · Trained ({m.trainMs.toFixed(1)} ms)
                    </p>
                    <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
                      {m.name}
                    </h2>
                    <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
                      {m.params}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 py-3 border-y border-slate-100 dark:border-slate-800 text-xs font-mono tabular-nums">
                    <div>
                      <p className="font-sans text-slate-500 dark:text-slate-400">Test RMSE</p>
                      <p className="text-base font-bold text-slate-900 dark:text-slate-100">
                        {m.testMetrics.rmse.toFixed(4)}
                      </p>
                    </div>
                    <div>
                      <p className="font-sans text-slate-500 dark:text-slate-400">Test R²</p>
                      <p className="text-base font-bold text-blue-700 dark:text-blue-400">
                        {m.testMetrics.r2.toFixed(4)}
                      </p>
                    </div>
                    <div>
                      <p className="font-sans text-slate-500 dark:text-slate-400">Train RMSE</p>
                      <p className="text-slate-700 dark:text-slate-300">{m.trainMetrics.rmse.toFixed(4)}</p>
                    </div>
                    <div>
                      <p className="font-sans text-slate-500 dark:text-slate-400">5-Fold CV RMSE</p>
                      <p className="text-slate-700 dark:text-slate-300">{m.cvRmse.toFixed(4)}</p>
                    </div>
                  </div>

                  <div className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                    <p>
                      <strong className="text-slate-800 dark:text-slate-200">Strengths:</strong> {info.pros}
                    </p>
                    <p>
                      <strong className="text-slate-800 dark:text-slate-200">Limitations:</strong> {info.cons}
                    </p>
                  </div>
                </article>
              );
            })}
          </section>

          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Interactive Decision Tree Visualization (Baseline max_depth=5)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Explore the actual learned threshold rules partitioning California housing blocks to minimize mean squared error.
              </p>
            </div>
            <DecisionTreeDiagram />
          </section>
        </div>
      )}

      {/* ==================== TAB 3: PREPROCESSING & SCALING ==================== */}
      {subTab === 'scaling' && (
        <div className="space-y-6">
          {/* Train-Test Split Visual Bar + Audit */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                01. Structured Preprocessing & 80/20 Train-Test Split
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Reproducible split (<code className="font-mono">random_state=42</code>) — zero data leakage across scaling and cross-validation
              </p>
            </div>

            <div className="space-y-2">
              <div className="h-7 w-full rounded-lg overflow-hidden flex border border-slate-200 dark:border-slate-800 font-mono text-xs font-medium">
                <div className="w-[80%] bg-blue-700 text-white flex items-center justify-center">
                  Training Set · 80% ({datasetAudit.trainCount.toLocaleString()} rows)
                </div>
                <div className="w-[20%] bg-emerald-600 text-white flex items-center justify-center whitespace-nowrap">
                  Test · 20% ({datasetAudit.testCount.toLocaleString()})
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 text-xs">
                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <p className="text-slate-500 dark:text-slate-400">Missing Values Audit</p>
                  <p className="font-mono font-semibold text-slate-900 dark:text-slate-100 mt-1">
                    0 in sklearn · {datasetAudit.rawMissingBedrooms} raw CSV imputed
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <p className="text-slate-500 dark:text-slate-400">Duplicate Records</p>
                  <p className="font-mono font-semibold text-slate-900 dark:text-slate-100 mt-1">
                    {datasetAudit.duplicateCount} duplicates detected
                  </p>
                </div>
                <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
                  <p className="text-slate-500 dark:text-slate-400">Scaler Fit Scope</p>
                  <p className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 mt-1">
                    X_train only · z = (x − μ) / σ
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Before vs After StandardScaler Table */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                02. StandardScaler Before vs. After (Training Distribution)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Standardization prevents large-magnitude columns (Population up to 35,682) from distorting Ridge L2 penalties, while Decision Trees remain invariant to scaling.
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-sans">
                    <th className="py-2 text-left font-medium">Feature</th>
                    <th className="py-2 text-right font-medium">Raw Mean (μ)</th>
                    <th className="py-2 text-right font-medium">Raw Std (σ)</th>
                    <th className="py-2 text-right font-medium">Raw Range</th>
                    <th className="py-2 text-right font-medium">Scaled Mean</th>
                    <th className="py-2 text-right font-medium">Scaled Std</th>
                    <th className="py-2 text-right font-medium">Scaled Range (z)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {scaler.comparison.map((row) => (
                    <tr key={row.feature} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2 font-sans font-semibold text-slate-900 dark:text-slate-100">
                        {row.feature}
                      </td>
                      <td className="py-2 text-right text-slate-700 dark:text-slate-300">{row.rawMean.toFixed(3)}</td>
                      <td className="py-2 text-right text-slate-700 dark:text-slate-300">{row.rawStd.toFixed(3)}</td>
                      <td className="py-2 text-right text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        [{row.rawMin.toFixed(1)}, {row.rawMax.toFixed(1)}]
                      </td>
                      <td className="py-2 text-right text-blue-700 dark:text-blue-400">{row.scaledMean.toFixed(4)}</td>
                      <td className="py-2 text-right text-blue-700 dark:text-blue-400">{row.scaledStd.toFixed(4)}</td>
                      <td className="py-2 text-right text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        [{row.scaledMin.toFixed(2)}, {row.scaledMax.toFixed(2)}]
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Original vs Standardized Sample Rows Toggle */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  03. Sample Training Records ({showScaledRows ? 'Standardized z-Scores' : 'Original Raw Units'})
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Toggle to inspect exact row transformation after StandardScaler.fit_transform(X_train)
                </p>
              </div>
              <div className="inline-flex p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
                <button
                  type="button"
                  onClick={() => setShowScaledRows(false)}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    !showScaledRows
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Original Units
                </button>
                <button
                  type="button"
                  onClick={() => setShowScaledRows(true)}
                  className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
                    showScaledRows
                      ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Standardized (z)
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-sans">
                    <th className="py-2 px-2 text-left font-medium">Row</th>
                    {datasetAudit.featCols.map((c) => (
                      <th key={c} className="py-2 px-2 text-right font-medium">
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {scaler.sampleRows.map((sr) => (
                    <tr key={sr.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-2 px-2 text-slate-500">#{sr.id}</td>
                      {datasetAudit.featCols.map((c) => {
                        const val = showScaledRows ? sr.scaled[c] : sr.raw[c];
                        return (
                          <td
                            key={c}
                            className={`py-2 px-2 text-right ${
                              showScaledRows ? 'text-blue-700 dark:text-blue-400' : 'text-slate-700 dark:text-slate-300'
                            }`}
                          >
                            {showScaledRows && val >= 0 ? '+' : ''}
                            {val.toFixed(showScaledRows ? 3 : 2)}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 4: OPTIMIZATION & OVERFITTING ==================== */}
      {subTab === 'optimization' && (
        <div className="space-y-6">
          {/* Baseline vs Optimized Table */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  01. Baseline vs. 5-Fold CV Optimized Results
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Hyperparameter tuning performed strictly on the 16,512 training rows; test set evaluated once at the end.
                </p>
              </div>
              <a
                href="/deliverables/optimized_comparison.csv"
                download="optimized_comparison.csv"
                className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap shrink-0"
              >
                Export Optimized CSV →
              </a>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-sans">
                    <th className="py-2 px-2 text-left font-medium">Model Variant</th>
                    <th className="py-2 px-2 text-left font-medium">Parameters</th>
                    <th className="py-2 px-2 text-right font-medium">5-Fold CV RMSE</th>
                    <th className="py-2 px-2 text-right font-medium">Train RMSE</th>
                    <th className="py-2 px-2 text-right font-medium">Test RMSE</th>
                    <th className="py-2 px-2 text-right font-medium">Test R²</th>
                    <th className="py-2 px-2 text-right font-medium">RMSE Change</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {optimization.optimizedComparison.map((row) => {
                    const isBest = row.model === optimization.bestOptimizedOverall.model;
                    return (
                      <tr
                        key={row.model}
                        className={isBest ? 'bg-emerald-50/60 dark:bg-emerald-950/30' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'}
                      >
                        <td className="py-2.5 px-2 font-sans font-semibold text-slate-900 dark:text-slate-100">
                          {row.model}
                        </td>
                        <td className="py-2.5 px-2 font-sans text-slate-600 dark:text-slate-400">
                          {row.params}
                        </td>
                        <td className="py-2.5 px-2 text-right text-slate-700 dark:text-slate-300">
                          {row.cvRmse.toFixed(4)}
                        </td>
                        <td className="py-2.5 px-2 text-right text-slate-600 dark:text-slate-400">
                          {row.trainRmse.toFixed(4)}
                        </td>
                        <td className={`py-2.5 px-2 text-right font-bold ${isBest ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-900 dark:text-slate-100'}`}>
                          {row.testRmse.toFixed(4)}
                        </td>
                        <td className="py-2.5 px-2 text-right text-blue-700 dark:text-blue-400 font-semibold">
                          {row.testR2.toFixed(4)}
                        </td>
                        <td
                          className={`py-2.5 px-2 text-right font-semibold ${
                            row.improvementPct > 0
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : row.improvementPct < 0
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-slate-500'
                          }`}
                        >
                          {row.improvementPct > 0 ? '+' : ''}
                          {row.improvementPct.toFixed(2)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Ridge Alpha Sweep + Generalization Chart */}
          <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  02. Ridge Alpha Regularization Sweep (5-Fold CV)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Best alpha = {optimization.bestRidgeAlpha} (CV RMSE {optimization.ridgeOptModel.cvRmse.toFixed(4)}). Note how strong linear bias keeps CV error flat until alpha ≥ 1,000.
                </p>
              </div>
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={optimization.ridgeAlphaSweep.map((r) => ({ ...r, alphaLabel: String(r.alpha) }))}
                    margin={{ top: 10, right: 20, left: 0, bottom: 12 }}
                  >
                    <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" />
                    <XAxis dataKey="alphaLabel" tick={{ fill: tickColor, fontSize: 10, fontFamily: 'IBM Plex Mono' }} />
                    <YAxis domain={[0.72, 0.77]} tick={{ fill: tickColor, fontSize: 10, fontFamily: 'IBM Plex Mono' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#0f172a' : '#ffffff',
                        borderColor: isDark ? '#334155' : '#e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Line type="monotone" dataKey="cvRmse" name="5-Fold CV RMSE" stroke="#1d4ed8" strokeWidth={2} />
                    <Line type="monotone" dataKey="testRmse" name="Test RMSE" stroke="#059669" strokeWidth={2} strokeDasharray="4 3" />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-3">
              <div>
                <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  03. Train vs. Test RMSE (Overfitting Diagnostic)
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Notice how the depth-12 Decision Tree widens the Train/Test gap (0.4726 vs 0.6190) — a classic variance signal motivating ensembles next.
                </p>
              </div>
              <div className="h-[250px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={barCompareData} margin={{ top: 10, right: 16, left: 0, bottom: 12 }}>
                    <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" tick={{ fill: tickColor, fontSize: 10 }} />
                    <YAxis domain={[0, 0.85]} tick={{ fill: tickColor, fontSize: 10, fontFamily: 'IBM Plex Mono' }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: isDark ? '#0f172a' : '#ffffff',
                        borderColor: isDark ? '#334155' : '#e2e8f0',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="trainRmse" name="Train RMSE" fill={isDark ? '#60a5fa' : '#93c5fd'} radius={[3, 3, 0, 0]} />
                    <Bar dataKey="testRmse" name="Test RMSE" fill={isDark ? '#2563eb' : '#1d4ed8'} radius={[3, 3, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Decision Tree Grid Search Table */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                04. Decision Tree 5-Fold Cross-Validation Grid Search
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Comparing tree complexity (max_depth, min_samples_split, min_samples_leaf) against validation error
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse font-mono tabular-nums">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 font-sans">
                    <th className="py-2 text-left font-medium">max_depth</th>
                    <th className="py-2 text-right font-medium">min_split</th>
                    <th className="py-2 text-right font-medium">min_leaf</th>
                    <th className="py-2 text-right font-medium">Leaves</th>
                    <th className="py-2 text-right font-medium">Train RMSE</th>
                    <th className="py-2 text-right font-medium">CV RMSE</th>
                    <th className="py-2 text-right font-medium">Test RMSE</th>
                    <th className="py-2 text-right font-medium">Test R²</th>
                    <th className="py-2 text-right font-medium">Gap (R² Tr−Te)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {optimization.dtGridSearch.map((row, idx) => {
                    const isBest =
                      row.maxDepth === optimization.bestDtParams.maxDepth &&
                      row.minSamplesSplit === optimization.bestDtParams.minSamplesSplit &&
                      row.minSamplesLeaf === optimization.bestDtParams.minSamplesLeaf;
                    const gap = row.trainR2 - row.testR2;
                    return (
                      <tr
                        key={idx}
                        className={isBest ? 'bg-emerald-50/60 dark:bg-emerald-950/30 font-semibold' : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'}
                      >
                        <td className="py-2 text-left text-slate-900 dark:text-slate-100">
                          {row.maxDepth}
                          {isBest && <span className="ml-2 font-sans text-emerald-700 dark:text-emerald-400">· Best CV</span>}
                        </td>
                        <td className="py-2 text-right text-slate-700 dark:text-slate-300">{row.minSamplesSplit}</td>
                        <td className="py-2 text-right text-slate-700 dark:text-slate-300">{row.minSamplesLeaf}</td>
                        <td className="py-2 text-right text-slate-600 dark:text-slate-400">{row.leaves}</td>
                        <td className="py-2 text-right text-slate-600 dark:text-slate-400">{row.trainRmse.toFixed(4)}</td>
                        <td className="py-2 text-right text-blue-700 dark:text-blue-400">{row.cvRmse.toFixed(4)}</td>
                        <td className="py-2 text-right text-slate-900 dark:text-slate-100">{row.testRmse.toFixed(4)}</td>
                        <td className="py-2 text-right text-slate-800 dark:text-slate-200">{row.testR2.toFixed(4)}</td>
                        <td className={`py-2 text-right ${gap > 0.12 ? 'text-amber-700 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'}`}>
                          +{(gap * 100).toFixed(1)}%
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
