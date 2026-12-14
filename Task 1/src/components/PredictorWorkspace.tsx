import React, { useEffect, useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Check,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  RotateCcw,
  SlidersHorizontal,
  Terminal,
} from 'lucide-react';
import {
  FEATURE_META,
  HOUSING_DATA,
  NEIGHBORHOOD_PRESETS,
  predictHouseValue,
} from '../data/housingMeta';
import type { FeatureInputs, FeatureKey } from '../types/housing';
import { exportTask1PdfReport } from '../utils/pdfReportGenerator';
import {
  loadPredictionHistory,
  persistPredictionHistory,
  type SavedPredictionEntry,
} from '../utils/predictionHistory';
import { BatchPredictionTab } from './BatchPredictionTab';
import { ActualVsPredictedChart, ResidualPlotChart } from './DiagnosticCharts';
import { FeatureImportanceWidget } from './FeatureImportanceChart';
import { PredictionHistorySection } from './PredictionHistorySection';

interface PredictorWorkspaceProps {
  onNavigateTab: (tab: 'predictor' | 'eda' | 'notebook' | 'report') => void;
}

export const PredictorWorkspace: React.FC<PredictorWorkspaceProps> = ({
  onNavigateTab,
}) => {
  const [workspaceMode, setWorkspaceMode] = useState<'single' | 'batch'>('single');
  const [inputs, setInputs] = useState<FeatureInputs>(
    NEIGHBORHOOD_PRESETS[0].values
  );
  const [activePreset, setActivePreset] = useState<string>('median');
  const [chartMode, setChartMode] = useState<'actual' | 'residuals'>('actual');
  const [customLabel, setCustomLabel] = useState('');
  const [justSaved, setJustSaved] = useState(false);
  const [history, setHistory] = useState<SavedPredictionEntry[]>(() =>
    loadPredictionHistory()
  );

  useEffect(() => {
    persistPredictionHistory(history);
  }, [history]);

  const prediction = useMemo(() => predictHouseValue(inputs), [inputs]);

  const handleSliderChange = (key: FeatureKey, value: number) => {
    setActivePreset('custom');
    setInputs((prev) => ({ ...prev, [key]: value }));
  };

  const applyPreset = (presetId: string) => {
    const found = NEIGHBORHOOD_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setActivePreset(found.id);
    setInputs(found.values);
  };

  const handleSaveEstimate = (e: React.FormEvent) => {
    e.preventDefault();
    const presetObj = NEIGHBORHOOD_PRESETS.find((p) => p.id === activePreset);
    const defaultName =
      presetObj && activePreset !== 'custom'
        ? presetObj.label
        : `Custom (${inputs.Latitude.toFixed(2)}, ${inputs.Longitude.toFixed(2)})`;
    const entry: SavedPredictionEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      label: customLabel.trim() || defaultName,
      createdAt: new Date().toISOString(),
      inputs: { ...inputs },
      predictedUsd: prediction.usd,
      clampedPred100k: prediction.clampedPred100k,
      ci95LowUsd: prediction.ci95.lowUsd,
      ci95HighUsd: prediction.ci95.highUsd,
      pi95LowUsd: prediction.pi95.lowUsd,
      pi95HighUsd: prediction.pi95.highUsd,
    };
    setHistory((prev) => [entry, ...prev].slice(0, 50));
    setCustomLabel('');
    setJustSaved(true);
    setTimeout(() => setJustSaved(false), 1800);
  };

  const handleLoadFromHistory = (savedInputs: FeatureInputs) => {
    setActivePreset('custom');
    setInputs({ ...savedInputs });
  };

  const handleDeleteHistoryEntry = (id: string) => {
    setHistory((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearHistory = () => {
    setHistory([]);
  };

  const { testMetrics, trainMetrics } = HOUSING_DATA.model;
  const { datasetInfo } = HOUSING_DATA;

  return (
    <div className="space-y-8">
      {/* Editorial Section Intro + Workspace Mode Tabs */}
      <section className="space-y-5 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              Task 1 · Linear Regression Model · California Housing Dataset
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
              House Price Predictor & Model Workbench
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Ordinary Least Squares trained on {datasetInfo.trainCount.toLocaleString()} California
              census blocks and evaluated on {datasetInfo.testCount.toLocaleString()} held-out
              blocks. Test single locations interactively or upload a CSV to evaluate batches simultaneously.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateTab('notebook')}
              className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Inspect Notebook
            </button>
            <a
              href="/deliverables/task1_ml_linear_regression.ipynb"
              download="task1_ml_linear_regression.ipynb"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Download .ipynb
            </a>
          </div>
        </div>

        {/* Predictor Mode Tabs: Single Location vs Batch CSV Upload & Evaluation */}
        <div
          role="tablist"
          aria-label="Predictor Input Mode"
          className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
        >
          <button
            type="button"
            role="tab"
            aria-selected={workspaceMode === 'single'}
            onClick={() => setWorkspaceMode('single')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              workspaceMode === 'single'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            Single Location
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={workspaceMode === 'batch'}
            onClick={() => setWorkspaceMode('batch')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              workspaceMode === 'batch'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            Batch CSV Upload & Evaluation
          </button>
        </div>
      </section>

      {workspaceMode === 'batch' ? (
        <BatchPredictionTab />
      ) : (
        <>
          {/* 4-Column KPI Strip */}
          <section
            aria-label="Model Evaluation Benchmarks"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Test MAE (Mean Absolute Error)
              </p>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                {testMetrics.mae.toFixed(4)}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                ~${Math.round(testMetrics.mae * 100000).toLocaleString()} avg absolute error
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Test RMSE (Root Mean Squared)
              </p>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                {testMetrics.rmse.toFixed(4)}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                ~${Math.round(testMetrics.rmse * 100000).toLocaleString()} penalty on large misses
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Test R² (Explained Variance)
              </p>
              <p className="text-2xl font-bold text-blue-700 dark:text-blue-400 font-mono tabular-nums">
                {testMetrics.r2.toFixed(4)}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                Train R² {trainMetrics.r2.toFixed(4)} · No overfitting
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Dataset & Train/Test Split
              </p>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                20,640
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                {datasetInfo.trainCount.toLocaleString()} train · {datasetInfo.testCount.toLocaleString()} test
              </p>
            </div>
          </section>

          {/* Two-Zone Interactive Sandbox */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Left Zone: Feature Control Deck */}
            <div className="lg:col-span-5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                    01. Census Block Inputs
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    All 8 California Housing features · Real-time OLS inference
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => applyPreset('median')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              </div>

              {/* Preset Neighborhood Switcher */}
              <div className="space-y-2">
                <span className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Load Neighborhood Archetype
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {NEIGHBORHOOD_PRESETS.map((preset) => {
                    const isSelected = activePreset === preset.id;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => applyPreset(preset.id)}
                        className={`px-3 py-2 text-left rounded-lg border text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-600 dark:border-blue-500 text-blue-900 dark:text-blue-100 font-semibold'
                            : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <span className="block truncate">{preset.label}</span>
                        <span className="block text-[11px] font-normal text-slate-500 dark:text-slate-400 truncate mt-0.5">
                          {preset.regionNote}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 8 Interactive Feature Sliders */}
              <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                {FEATURE_META.map((meta) => {
                  const val = inputs[meta.key];
                  return (
                    <div key={meta.key} className="space-y-1.5">
                      <div className="flex items-baseline justify-between gap-2">
                        <label
                          htmlFor={`slider-${meta.key}`}
                          className="text-xs font-medium text-slate-800 dark:text-slate-200"
                        >
                          {meta.label}{' '}
                          <span className="font-mono text-slate-400 dark:text-slate-500">
                            ({meta.key})
                          </span>
                        </label>
                        <span className="text-xs font-mono font-semibold text-blue-700 dark:text-blue-400 tabular-nums whitespace-nowrap">
                          {meta.format(val)}
                        </span>
                      </div>
                      <input
                        id={`slider-${meta.key}`}
                        type="range"
                        min={meta.min}
                        max={meta.max}
                        step={meta.step}
                        value={val}
                        onChange={(e) =>
                          handleSliderChange(meta.key, parseFloat(e.target.value))
                        }
                        className="w-full housing-slider"
                      />
                      <div className="flex justify-between text-[11px] text-slate-400 dark:text-slate-500 font-mono tabular-nums">
                        <span>{meta.min}</span>
                        <span className="font-sans text-slate-500 dark:text-slate-400 truncate max-w-[200px]">
                          {meta.unit}
                        </span>
                        <span>{meta.max}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right Zone: Prediction Readout + Attribution + Diagnostic Plots */}
            <div className="lg:col-span-7 space-y-6">
              {/* Prediction Output Surface */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Predicted Median House Value (MedHouseVal)
                    </p>
                    <div className="flex items-baseline gap-3">
                      <span className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                        ${Math.round(prediction.usd).toLocaleString()}
                      </span>
                      <span className="text-sm font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        ({prediction.clampedPred100k.toFixed(3)} × $100k)
                      </span>
                    </div>
                  </div>

                  <div className="text-xs space-y-1 sm:text-right">
                    {prediction.isAboveCap ? (
                      <p className="font-medium text-amber-700 dark:text-amber-400">
                        Exceeds $500k dataset cap (raw {prediction.rawPred100k.toFixed(2)})
                      </p>
                    ) : prediction.isClippedLow ? (
                      <p className="font-medium text-amber-700 dark:text-amber-400">
                        Floored at $15k dataset minimum
                      </p>
                    ) : (
                      <p className="font-medium text-emerald-700 dark:text-emerald-400">
                        Within nominal dataset range ($15k – $500k)
                      </p>
                    )}
                    <p className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      SE(mean): ±${Math.round(prediction.seMeanUsd).toLocaleString()} · SE(pred): ±$
                      {Math.round(prediction.sePredUsd).toLocaleString()}
                    </p>
                  </div>
                </div>

                {/* Confidence Intervals & Prediction Error Bounds */}
                <div className="space-y-4 pb-5 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <h3 className="font-semibold text-slate-800 dark:text-slate-200">
                      Confidence Interval & Prediction Error Bounds
                    </h3>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {prediction.leverageFactor > 15
                        ? 'High input leverage (extrapolated region)'
                        : 'Nominal sample leverage'}
                    </span>
                  </div>

                  {/* Visual Range Diagram */}
                  {(() => {
                    const scaleMaxUsd = Math.max(600000, Math.ceil(prediction.pi95.highUsd / 100000) * 100000);
                    const pct = (usdVal: number) =>
                      Math.max(0, Math.min(100, (usdVal / scaleMaxUsd) * 100));
                    const piLeft = pct(prediction.pi95.lowUsd);
                    const piWidth = Math.max(1, pct(prediction.pi95.highUsd) - piLeft);
                    const maeLeft = pct(prediction.maeBand.lowUsd);
                    const maeWidth = Math.max(1, pct(prediction.maeBand.highUsd) - maeLeft);
                    const ciLeft = pct(prediction.ci95.lowUsd);
                    const ciWidth = Math.max(0.8, pct(prediction.ci95.highUsd) - ciLeft);
                    const estPct = pct(prediction.usd);
                    const capPct = pct(500000);

                    return (
                      <div className="space-y-2">
                        <div className="relative h-9 bg-slate-100 dark:bg-slate-800/80 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800">
                          {/* $500k Dataset Cap Marker */}
                          <div
                            style={{ left: `${capPct}%` }}
                            className="absolute top-0 bottom-0 w-px border-l border-dashed border-amber-600/70 dark:border-amber-400/70 z-10"
                            title="$500k dataset cap"
                          />
                          {/* 95% Prediction Interval Band */}
                          <div
                            style={{ left: `${piLeft}%`, width: `${piWidth}%` }}
                            className="absolute top-1.5 bottom-1.5 bg-blue-200/80 dark:bg-blue-900/50 rounded transition-all duration-150"
                            title="95% Prediction Interval"
                          />
                          {/* Empirical MAE Error Bound */}
                          <div
                            style={{ left: `${maeLeft}%`, width: `${maeWidth}%` }}
                            className="absolute top-2 bottom-2 bg-blue-500/45 dark:bg-blue-500/40 rounded transition-all duration-150"
                            title="Test MAE Error Bound"
                          />
                          {/* 95% Mean Confidence Interval */}
                          <div
                            style={{ left: `${ciLeft}%`, width: `${ciWidth}%` }}
                            className="absolute top-2.5 bottom-2.5 bg-blue-700 dark:bg-blue-400 rounded-xs transition-all duration-150"
                            title="95% Confidence Interval (Mean)"
                          />
                          {/* Point Estimate Vertical Line */}
                          <div
                            style={{ left: `${estPct}%` }}
                            className="absolute top-0.5 bottom-0.5 w-0.5 bg-slate-900 dark:bg-white z-20 transition-all duration-150"
                          />
                        </div>

                        <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500">
                          <span>$0</span>
                          <span>${Math.round(scaleMaxUsd * 0.25 / 1000)}k</span>
                          <span>${Math.round(scaleMaxUsd * 0.5 / 1000)}k</span>
                          <span>${Math.round(scaleMaxUsd * 0.75 / 1000)}k</span>
                          <span>${Math.round(scaleMaxUsd / 1000)}k</span>
                        </div>
                      </div>
                    );
                  })()}

                  {/* 3-Column Numeric Interval Summary */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                    <div className="space-y-0.5">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-xs bg-blue-700 dark:bg-blue-400 inline-block" />
                        95% Confidence Interval (Mean)
                      </p>
                      <p className="text-xs font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        ${Math.round(prediction.ci95.lowUsd).toLocaleString()} – $
                        {Math.round(prediction.ci95.highUsd).toLocaleString()}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        ±${Math.round(prediction.ci95.halfWidthUsd).toLocaleString()} parameter SE
                      </p>
                    </div>

                    <div className="space-y-0.5">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-xs bg-blue-500/70 inline-block" />
                        Test MAE Error Bound
                      </p>
                      <p className="text-xs font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        ${Math.round(prediction.maeBand.lowUsd).toLocaleString()} – $
                        {Math.round(prediction.maeBand.highUsd).toLocaleString()}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        ±${Math.round(prediction.maeBand.halfWidthUsd).toLocaleString()} typical miss
                      </p>
                    </div>

                    <div className="space-y-0.5">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-xs bg-blue-200 dark:bg-blue-900 inline-block" />
                        95% Prediction Interval (Block)
                      </p>
                      <p className="text-xs font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        ${Math.round(prediction.pi95.lowUsd).toLocaleString()} – $
                        {Math.round(prediction.pi95.highUsd).toLocaleString()}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        ±${Math.round(prediction.pi95.halfWidthUsd).toLocaleString()} individual block
                      </p>
                    </div>
                  </div>
                </div>

                {/* Save Custom Prediction to Local Storage History */}
                <form
                  onSubmit={handleSaveEstimate}
                  className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pb-5 border-b border-slate-100 dark:border-slate-800"
                >
                  <input
                    type="text"
                    value={customLabel}
                    onChange={(e) => setCustomLabel(e.target.value)}
                    placeholder="Optional label (e.g. Palo Alto Block)"
                    aria-label="Prediction label"
                    className="flex-1 px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {justSaved ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        Saved to History
                      </>
                    ) : (
                      <>
                        <BookmarkPlus className="w-3.5 h-3.5" />
                        Save Estimate
                      </>
                    )}
                  </button>
                </form>

                {/* Linear Equation Attribution Breakdown */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <h3 className="font-semibold text-slate-800 dark:text-slate-200">
                      02. Linear Equation Attribution (y = β₀ + Σ βᵢ · xᵢ)
                    </h3>
                    <span className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      Intercept β₀ = {HOUSING_DATA.model.intercept.toFixed(3)}
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                          <th className="py-2 text-left font-medium">Feature</th>
                          <th className="py-2 text-right font-medium">Input (xᵢ)</th>
                          <th className="py-2 text-right font-medium">Weight (βᵢ)</th>
                          <th className="py-2 text-right font-medium">
                            Contribution ($100k)
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono tabular-nums">
                        {prediction.contributions.map((row) => (
                          <tr
                            key={row.feature}
                            className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                          >
                            <td className="py-2 font-sans font-medium text-slate-800 dark:text-slate-200">
                              {row.label}{' '}
                              <span className="font-mono text-slate-400 dark:text-slate-500 text-[11px]">
                                {row.feature}
                              </span>
                            </td>
                            <td className="py-2 text-right text-slate-700 dark:text-slate-300">
                              {row.value.toFixed(2)}
                            </td>
                            <td className="py-2 text-right text-slate-500 dark:text-slate-400">
                              {row.coefficient >= 0 ? '+' : ''}
                              {row.coefficient.toFixed(4)}
                            </td>
                            <td
                              className={`py-2 text-right font-medium ${
                                row.contribution >= 0
                                  ? 'text-blue-700 dark:text-blue-400'
                                  : 'text-red-600 dark:text-red-400'
                              }`}
                            >
                              {row.contribution >= 0 ? '+' : ''}
                              {row.contribution.toFixed(3)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* Diagnostic Scatter Plot Surface */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                      03. Evaluation & Residual Diagnostics
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Held-out test set ({datasetInfo.testCount.toLocaleString()} blocks)
                    </p>
                  </div>

                  <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0">
                    <button
                      type="button"
                      onClick={() => setChartMode('actual')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        chartMode === 'actual'
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      Actual vs Predicted
                    </button>
                    <button
                      type="button"
                      onClick={() => setChartMode('residuals')}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        chartMode === 'residuals'
                          ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      Residual Scatter
                    </button>
                  </div>
                </div>

                {chartMode === 'actual' ? (
                  <ActualVsPredictedChart
                    currentPredicted100k={prediction.clampedPred100k}
                  />
                ) : (
                  <ResidualPlotChart />
                )}
              </div>
            </div>
          </section>

          {/* Standardized Regression Coefficients (Recharts Widget) */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                04. Feature Importance (Standardized Regression Coefficients)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Interactive comparison of standardized OLS weights (β_std) across all 8 predictors — switch between signed direction and absolute magnitude, sort, or click any bar to inspect.
              </p>
            </div>
            <FeatureImportanceWidget />
          </section>

          {/* Recent Custom Predictions History Table */}
          <PredictionHistorySection
            entries={history}
            onLoadEntry={handleLoadFromHistory}
            onDeleteEntry={handleDeleteHistoryEntry}
            onClearAll={handleClearHistory}
          />
        </>
      )}

      {/* Deliverables Download Bar */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              06. Task 1 Submission Deliverables
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Ready-to-submit notebook, executive PDF slide deck, and standalone Python inference script
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('report')}
            className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:underline whitespace-nowrap shrink-0 text-left md:text-right cursor-pointer"
          >
            Preview 3-Page Slide Report →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-5">
          <a
            href="/deliverables/task1_ml_linear_regression.ipynb"
            download="task1_ml_linear_regression.ipynb"
            className="flex items-start justify-between gap-3 p-4 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-blue-500 hover:bg-blue-50/30 dark:hover:bg-blue-950/30 transition-colors"
          >
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Jupyter Notebook (.ipynb)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                task1_ml_linear_regression.ipynb · 9 cells with EDA, plots & pickle export
              </p>
            </div>
            <FileCode2 className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
          </a>

          <button
            type="button"
            onClick={exportTask1PdfReport}
            className="flex items-start justify-between gap-3 p-4 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-blue-500 hover:bg-blue-50/30 dark:hover:bg-blue-950/30 transition-colors text-left cursor-pointer"
          >
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Short PDF Report (3 Pages)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                task1_california_housing_report.pdf · EDA, metrics, scatter & roadmap
              </p>
            </div>
            <FileText className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
          </button>

          <a
            href="/deliverables/predict_house_price.py"
            download="predict_house_price.py"
            className="flex items-start justify-between gap-3 p-4 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-blue-500 hover:bg-blue-50/30 dark:hover:bg-blue-950/30 transition-colors"
          >
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Python Predictor Script (.py)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                predict_house_price.py · CLI inference script with trained OLS weights
              </p>
            </div>
            <Terminal className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
          </a>
        </div>
      </section>
    </div>
  );
};
