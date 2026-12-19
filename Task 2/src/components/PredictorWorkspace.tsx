import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Camera,
  Check,
  Download,
  FileCode2,
  FileSpreadsheet,
  FileText,
  Info,
  RotateCcw,
  SlidersHorizontal,
  Terminal,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  FEATURE_META,
  HOUSING_DATA,
  NEIGHBORHOOD_PRESETS,
  predictHouseValue,
} from '../data/housingMeta';
import type { FeatureInputs, FeatureKey } from '../types/housing';
import type { ModelChoiceKey } from '../types/task2';
import { exportTask1PdfReport } from '../utils/pdfReportGenerator';
import {
  loadPredictionHistory,
  persistPredictionHistory,
  type SavedPredictionEntry,
} from '../utils/predictionHistory';
import { exportTask2PdfReport } from '../utils/task2PdfReport';
import {
  TASK2_DATA,
  predictAllModels,
  resolveSelectedModel,
  validateInputsAgainstTraining,
} from '../utils/task2Predictor';
import { BatchPredictionTab } from './BatchPredictionTab';
import { ActualVsPredictedChart, ResidualPlotChart } from './DiagnosticCharts';
import { FeatureImportanceWidget } from './FeatureImportanceChart';
import { PredictionHistorySection } from './PredictionHistorySection';

interface PredictorWorkspaceProps {
  onNavigateTab: (tab: 'predictor' | 'models' | 'eda' | 'notebook' | 'report') => void;
}

const MODEL_OPTIONS: Array<{ key: ModelChoiceKey; label: string; badge: string }> = [
  { key: 'auto', label: 'Automatic Best Model', badge: 'DT Tuned' },
  { key: 'decision_tree_opt', label: 'Decision Tree (Optimized)', badge: 'R² 0.719' },
  { key: 'decision_tree', label: 'Decision Tree (Baseline)', badge: 'Best Base' },
  { key: 'ridge', label: 'Ridge Regression (α=1.0)', badge: 'L2 Linear' },
  { key: 'linear', label: 'Linear Regression (OLS)', badge: 'Task 1 Base' },
];

export const PredictorWorkspace: React.FC<PredictorWorkspaceProps> = ({
  onNavigateTab,
}) => {
  const [workspaceMode, setWorkspaceMode] = useState<'single' | 'batch'>('single');
  const [modelChoice, setModelChoice] = useState<ModelChoiceKey>('auto');
  const [inputs, setInputs] = useState<FeatureInputs>(
    NEIGHBORHOOD_PRESETS[0].values
  );
  const [baselineInputs, setBaselineInputs] = useState<FeatureInputs>(
    NEIGHBORHOOD_PRESETS[0].values
  );
  const [activePreset, setActivePreset] = useState<string>('median');
  const [chartMode, setChartMode] = useState<'actual' | 'residuals'>('actual');
  const [customLabel, setCustomLabel] = useState('');
  const [justSaved, setJustSaved] = useState(false);
  const [baselineCaptured, setBaselineCaptured] = useState(false);
  const [history, setHistory] = useState<SavedPredictionEntry[]>(() =>
    loadPredictionHistory()
  );

  useEffect(() => {
    persistPredictionHistory(history);
  }, [history]);

  // Task 1 OLS prediction with exact confidence & prediction intervals
  const olsPrediction = useMemo(() => predictHouseValue(inputs), [inputs]);

  // Task 2 multi-model inference & validation
  const allModelPreds = useMemo(() => predictAllModels(inputs), [inputs]);
  const selectedModelPred = useMemo(
    () => resolveSelectedModel(allModelPreds, modelChoice),
    [allModelPreds, modelChoice]
  );
  const baselineModelPreds = useMemo(
    () => predictAllModels(baselineInputs),
    [baselineInputs]
  );
  const rangeWarnings = useMemo(
    () => validateInputsAgainstTraining(inputs),
    [inputs]
  );

  const isLinearSelected =
    selectedModelPred.key === 'linear' || selectedModelPred.key === 'ridge';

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

  const applyQuickDelta = (deltas: Partial<FeatureInputs>) => {
    setActivePreset('custom');
    setInputs((prev) => {
      const next = { ...prev };
      (Object.keys(deltas) as FeatureKey[]).forEach((k) => {
        const meta = FEATURE_META.find((m) => m.key === k);
        const raw = next[k] + (deltas[k] ?? 0);
        if (meta) {
          next[k] = Number(
            Math.max(meta.min, Math.min(meta.max, raw)).toFixed(meta.step < 0.1 ? 2 : 1)
          );
        } else {
          next[k] = raw;
        }
      });
      return next;
    });
  };

  const handleCaptureBaseline = () => {
    setBaselineInputs({ ...inputs });
    setBaselineCaptured(true);
    setTimeout(() => setBaselineCaptured(false), 1600);
  };

  const handleSaveEstimate = (e: React.FormEvent) => {
    e.preventDefault();
    const presetObj = NEIGHBORHOOD_PRESETS.find((p) => p.id === activePreset);
    const baseLabel =
      presetObj && activePreset !== 'custom'
        ? presetObj.label
        : `Custom (${inputs.Latitude.toFixed(2)}, ${inputs.Longitude.toFixed(2)})`;
    const modelSuffix =
      selectedModelPred.key === 'linear'
        ? ''
        : ` · ${selectedModelPred.name}`;
    const entry: SavedPredictionEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      label: (customLabel.trim() || baseLabel) + modelSuffix,
      createdAt: new Date().toISOString(),
      inputs: { ...inputs },
      predictedUsd: selectedModelPred.usd,
      clampedPred100k: selectedModelPred.clamped100k,
      ci95LowUsd: olsPrediction.ci95.lowUsd,
      ci95HighUsd: olsPrediction.ci95.highUsd,
      pi95LowUsd: olsPrediction.pi95.lowUsd,
      pi95HighUsd: olsPrediction.pi95.highUsd,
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

  const whatIfChartData = useMemo(() => {
    return allModelPreds.map((curr, idx) => {
      const base = baselineModelPreds[idx];
      return {
        model: curr.name
          .replace(' Regression', '')
          .replace(' Regressor', '')
          .replace(' (Optimized)', ' (Opt)'),
        Baseline: Math.round(base.usd),
        Current: Math.round(curr.usd),
        deltaUsd: curr.usd - base.usd,
        deltaPct: base.usd > 0 ? ((curr.usd - base.usd) / base.usd) * 100 : 0,
      };
    });
  }, [allModelPreds, baselineModelPreds]);

  const { datasetInfo } = HOUSING_DATA;
  const bestOverall = TASK2_DATA.optimization.bestOptimizedOverall;

  return (
    <div className="space-y-8">
      {/* Editorial Section Intro + Workspace Mode Tabs */}
      <section className="space-y-5 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              Task 1 & Task 2 · Multi-Model Regression & Diagnostics · California Housing
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-100 text-balance">
              House Price Predictor & Model Workbench
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Transforming Housing Data into Intelligent Predictions. Compare Linear Regression,
              Ridge Regression, and Decision Tree Regressors trained on{' '}
              {datasetInfo.trainCount.toLocaleString()} census blocks and evaluated on{' '}
              {datasetInfo.testCount.toLocaleString()} held-out blocks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateTab('models')}
              className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Compare Models
            </button>
            <a
              href="/deliverables/AI_ML_Task2_Model_Comparison.ipynb"
              download="AI_ML_Task2_Model_Comparison.ipynb"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Download Task 2 .ipynb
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
          {/* 4-Column KPI Strip (Active Selected Model + Dataset Context) */}
          <section
            aria-label="Model Evaluation Benchmarks"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Active Model
              </p>
              <p className="text-base font-bold text-slate-900 dark:text-slate-100 truncate">
                {selectedModelPred.name}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 font-mono truncate">
                {selectedModelPred.params}
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Test RMSE (Primary Metric)
              </p>
              <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                {selectedModelPred.rmse.toFixed(4)}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                ~${Math.round(selectedModelPred.rmse * 100000).toLocaleString()} RMSE error
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Test R² (Explained Variance)
              </p>
              <p className="text-2xl font-bold text-blue-700 dark:text-blue-400 font-mono tabular-nums">
                {selectedModelPred.r2.toFixed(4)}
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                Best overall: {bestOverall.testR2.toFixed(4)} (DT Opt)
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
                    All 8 California Housing features · Real-time multi-model inference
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

              {/* Validation Warnings if outside training range */}
              {rangeWarnings.length > 0 && (
                <div className="p-3.5 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    Input Outside Training Range
                  </div>
                  <ul className="space-y-1 text-[11px] text-amber-700 dark:text-amber-400 font-mono">
                    {rangeWarnings.map((w) => (
                      <li key={w.feature}>{w.message}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Subtle Historical Disclaimer */}
              <div className="flex items-start gap-2 pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                <Info className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400" />
                <p>
                  Historical dataset notice: Values derive from the 1990 California Census
                  (capped at $500,000) and are intended for ML benchmarking, not current real
                  estate appraisals.
                </p>
              </div>
            </div>

            {/* Right Zone: Multi-Model Prediction Readout + Comparison + Error Bounds + Attribution */}
            <div className="lg:col-span-7 space-y-6">
              {/* Prediction Output Surface */}
              <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-6">
                {/* Model Selector */}
                <div className="space-y-2 pb-5 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Inference Model Selection
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigateTab('models')}
                      className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      View CV & Tree Details →
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {MODEL_OPTIONS.map((opt) => {
                      const active = modelChoice === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => setModelChoice(opt.key)}
                          className={`px-3 py-1.5 text-xs rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-blue-700 border-blue-700 text-white font-medium'
                              : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                          }`}
                        >
                          {opt.label}{' '}
                          <span
                            className={`font-mono text-[10px] ml-1 ${
                              active ? 'text-blue-100' : 'text-slate-400 dark:text-slate-500'
                            }`}
                          >
                            {opt.badge}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Primary Selected Model Readout */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100 dark:border-slate-800">
                  <div className="space-y-1">
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      Predicted HousePrice · {selectedModelPred.name}
                    </p>
                    <div className="flex items-baseline gap-3">
                      <span className="text-3xl sm:text-4xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                        ${Math.round(selectedModelPred.usd).toLocaleString()}
                      </span>
                      <span className="text-sm font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        ({selectedModelPred.clamped100k.toFixed(3)} × $100k)
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {selectedModelPred.description}
                    </p>
                  </div>

                  <div className="text-xs space-y-1 sm:text-right shrink-0">
                    {selectedModelPred.raw100k > 5.0 ? (
                      <p className="font-medium text-amber-700 dark:text-amber-400">
                        Exceeds $500k cap (raw {selectedModelPred.raw100k.toFixed(2)})
                      </p>
                    ) : selectedModelPred.raw100k < 0.15 ? (
                      <p className="font-medium text-amber-700 dark:text-amber-400">
                        Floored at $15k minimum
                      </p>
                    ) : (
                      <p className="font-medium text-emerald-700 dark:text-emerald-400">
                        Within nominal range ($15k – $500k)
                      </p>
                    )}
                    <p className="text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      Test RMSE: {selectedModelPred.rmse.toFixed(4)} · R²:{' '}
                      {selectedModelPred.r2.toFixed(4)}
                    </p>
                    <p className="text-slate-400 dark:text-slate-500 font-mono tabular-nums">
                      OLS SE(mean): ±${Math.round(olsPrediction.seMeanUsd).toLocaleString()}
                    </p>
                  </div>
                </div>

                {/* Side-by-Side All-Models Comparison Strip */}
                <div className="space-y-2.5 pb-5 border-b border-slate-100 dark:border-slate-800">
                  <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    Side-by-Side Predictions Across All Trained Models
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                    {allModelPreds.map((m) => {
                      const isActive = m.key === selectedModelPred.key;
                      return (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() => setModelChoice(m.key)}
                          className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                            isActive
                              ? 'bg-blue-50/70 dark:bg-blue-950/50 border-blue-600 dark:border-blue-500'
                              : 'bg-slate-50/60 dark:bg-slate-950 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                          }`}
                        >
                          <p className="text-[11px] font-medium text-slate-600 dark:text-slate-400 truncate">
                            {m.name}
                          </p>
                          <p className="text-sm font-bold font-mono tabular-nums text-slate-900 dark:text-slate-100 mt-0.5">
                            ${Math.round(m.usd).toLocaleString()}
                          </p>
                          <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                            RMSE {m.rmse.toFixed(3)} · R² {m.r2.toFixed(3)}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Confidence Intervals & Prediction Error Bounds (Task 1 Preserved) */}
                <div className="space-y-4 pb-5 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <h3 className="font-semibold text-slate-800 dark:text-slate-200">
                      OLS Confidence Interval & Prediction Error Bounds
                    </h3>
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {!isLinearSelected
                        ? 'Reference OLS linear bounds · Trees lack parametric SE'
                        : olsPrediction.leverageFactor > 15
                        ? 'High input leverage (extrapolated region)'
                        : 'Nominal sample leverage'}
                    </span>
                  </div>

                  {/* Visual Range Diagram */}
                  {(() => {
                    const scaleMaxUsd = Math.max(
                      600000,
                      Math.ceil(olsPrediction.pi95.highUsd / 100000) * 100000
                    );
                    const pct = (usdVal: number) =>
                      Math.max(0, Math.min(100, (usdVal / scaleMaxUsd) * 100));
                    const piLeft = pct(olsPrediction.pi95.lowUsd);
                    const piWidth = Math.max(1, pct(olsPrediction.pi95.highUsd) - piLeft);
                    const maeLeft = pct(olsPrediction.maeBand.lowUsd);
                    const maeWidth = Math.max(
                      1,
                      pct(olsPrediction.maeBand.highUsd) - maeLeft
                    );
                    const ciLeft = pct(olsPrediction.ci95.lowUsd);
                    const ciWidth = Math.max(
                      0.8,
                      pct(olsPrediction.ci95.highUsd) - ciLeft
                    );
                    const estPct = pct(olsPrediction.usd);
                    const capPct = pct(500000);

                    return (
                      <div className="space-y-2">
                        <div className="relative h-9 bg-slate-100 dark:bg-slate-800/80 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800">
                          <div
                            style={{ left: `${capPct}%` }}
                            className="absolute top-0 bottom-0 w-px border-l border-dashed border-amber-600/70 dark:border-amber-400/70 z-10"
                            title="$500k dataset cap"
                          />
                          <div
                            style={{ left: `${piLeft}%`, width: `${piWidth}%` }}
                            className="absolute top-1.5 bottom-1.5 bg-blue-200/80 dark:bg-blue-900/50 rounded transition-all duration-150"
                            title="95% Prediction Interval"
                          />
                          <div
                            style={{ left: `${maeLeft}%`, width: `${maeWidth}%` }}
                            className="absolute top-2 bottom-2 bg-blue-500/45 dark:bg-blue-500/40 rounded transition-all duration-150"
                            title="Test MAE Error Bound"
                          />
                          <div
                            style={{ left: `${ciLeft}%`, width: `${ciWidth}%` }}
                            className="absolute top-2.5 bottom-2.5 bg-blue-700 dark:bg-blue-400 rounded-xs transition-all duration-150"
                            title="95% Confidence Interval (Mean)"
                          />
                          <div
                            style={{ left: `${estPct}%` }}
                            className="absolute top-0.5 bottom-0.5 w-0.5 bg-slate-900 dark:bg-white z-20 transition-all duration-150"
                          />
                        </div>

                        <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500">
                          <span>$0</span>
                          <span>${Math.round((scaleMaxUsd * 0.25) / 1000)}k</span>
                          <span>${Math.round((scaleMaxUsd * 0.5) / 1000)}k</span>
                          <span>${Math.round((scaleMaxUsd * 0.75) / 1000)}k</span>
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
                        ${Math.round(olsPrediction.ci95.lowUsd).toLocaleString()} – $
                        {Math.round(olsPrediction.ci95.highUsd).toLocaleString()}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        ±${Math.round(olsPrediction.ci95.halfWidthUsd).toLocaleString()} parameter SE
                      </p>
                    </div>

                    <div className="space-y-0.5">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-xs bg-blue-500/70 inline-block" />
                        Test MAE Error Bound
                      </p>
                      <p className="text-xs font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        ${Math.round(olsPrediction.maeBand.lowUsd).toLocaleString()} – $
                        {Math.round(olsPrediction.maeBand.highUsd).toLocaleString()}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        ±${Math.round(olsPrediction.maeBand.halfWidthUsd).toLocaleString()} typical miss
                      </p>
                    </div>

                    <div className="space-y-0.5">
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-xs bg-blue-200 dark:bg-blue-900 inline-block" />
                        95% Prediction Interval (Block)
                      </p>
                      <p className="text-xs font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                        ${Math.round(olsPrediction.pi95.lowUsd).toLocaleString()} – $
                        {Math.round(olsPrediction.pi95.highUsd).toLocaleString()}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                        ±${Math.round(olsPrediction.pi95.halfWidthUsd).toLocaleString()} individual block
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
                        {olsPrediction.contributions.map((row) => (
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
                    currentPredicted100k={olsPrediction.clampedPred100k}
                  />
                ) : (
                  <ResidualPlotChart />
                )}
              </div>
            </div>
          </section>

          {/* What-If Sensitivity Analysis (Task 2 New Feature) */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  04. What-If Sensitivity Analysis
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Measure how shifting inputs alters predicted prices across all 4 models relative to your captured baseline snapshot.
                </p>
              </div>
              <button
                type="button"
                onClick={handleCaptureBaseline}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {baselineCaptured ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                    Baseline Captured
                  </>
                ) : (
                  <>
                    <Camera className="w-3.5 h-3.5" />
                    Capture Current as Baseline
                  </>
                )}
              </button>
            </div>

            {/* Quick Perturbation Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400 mr-1">
                Quick deltas:
              </span>
              {[
                { label: '+1.0 MedInc', delta: { MedInc: 1.0 } },
                { label: '-1.0 MedInc', delta: { MedInc: -1.0 } },
                { label: '+1.0 AveRooms', delta: { AveRooms: 1.0 } },
                { label: '-5 yrs HouseAge', delta: { HouseAge: -5 } },
                { label: '-0.5 AveOccup', delta: { AveOccup: -0.5 } },
                { label: 'Shift West (-0.5 Lon)', delta: { Longitude: -0.5 } },
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  onClick={() => applyQuickDelta(btn.delta)}
                  className="px-2.5 py-1.5 text-xs font-mono text-slate-700 dark:text-slate-300 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-md hover:border-blue-600 dark:hover:border-blue-500 hover:text-blue-700 dark:hover:text-blue-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {btn.label}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setInputs({ ...baselineInputs })}
                className="px-2.5 py-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 underline cursor-pointer"
              >
                Revert to baseline
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
              <div className="lg:col-span-6 overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-2 text-left font-medium">Model</th>
                      <th className="py-2 text-right font-medium">Baseline</th>
                      <th className="py-2 text-right font-medium">Current</th>
                      <th className="py-2 text-right font-medium">Δ USD</th>
                      <th className="py-2 text-right font-medium">Δ %</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono tabular-nums">
                    {whatIfChartData.map((row) => (
                      <tr key={row.model}>
                        <td className="py-2.5 font-sans font-medium text-slate-800 dark:text-slate-200">
                          {row.model}
                        </td>
                        <td className="py-2.5 text-right text-slate-500 dark:text-slate-400">
                          ${row.Baseline.toLocaleString()}
                        </td>
                        <td className="py-2.5 text-right font-semibold text-slate-900 dark:text-slate-100">
                          ${row.Current.toLocaleString()}
                        </td>
                        <td
                          className={`py-2.5 text-right font-medium ${
                            row.deltaUsd > 100
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : row.deltaUsd < -100
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {row.deltaUsd >= 0 ? '+' : ''}$
                          {Math.round(row.deltaUsd).toLocaleString()}
                        </td>
                        <td
                          className={`py-2.5 text-right font-medium ${
                            row.deltaPct > 0.05
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : row.deltaPct < -0.05
                              ? 'text-red-600 dark:text-red-400'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {row.deltaPct >= 0 ? '+' : ''}
                          {row.deltaPct.toFixed(1)}%
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-3 leading-relaxed">
                  Note: Sensitivity reflects statistical associations and tree split boundaries in the
                  1990 dataset — not causal real-world price effects.
                </p>
              </div>

              <div className="lg:col-span-6 h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={whatIfChartData}
                    margin={{ top: 8, right: 12, left: 10, bottom: 4 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.25} />
                    <XAxis dataKey="model" tick={{ fontSize: 11, fill: '#64748b' }} />
                    <YAxis
                      tick={{ fontSize: 11, fill: '#64748b' }}
                      tickFormatter={(v: number) => `$${Math.round(v / 1000)}k`}
                    />
                    <Tooltip
                      formatter={(val: unknown) => [
                        `$${Number(val).toLocaleString()}`,
                        '',
                      ]}
                      contentStyle={{
                        backgroundColor: 'rgba(15, 23, 42, 0.94)',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#f8fafc',
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: '11px' }} />
                    <Bar dataKey="Baseline" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="Current" fill="#1d4ed8" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* Standardized Regression Coefficients (Recharts Widget) */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                05. Feature Importance (Standardized Regression Coefficients)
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

      {/* Deliverables Download Bar (Task 2 + Task 1 Preserved) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              06. Project Deliverables (Task 2 & Task 1)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Download notebooks, executive PDF reports, model comparison CSVs, metadata JSON, and standalone scripts
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('report')}
            className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300 hover:underline whitespace-nowrap shrink-0 text-left md:text-right cursor-pointer"
          >
            Preview PDF Reports →
          </button>
        </div>

        {/* Task 2 Deliverables */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <a
            href="/deliverables/AI_ML_Task2_Model_Comparison.ipynb"
            download="AI_ML_Task2_Model_Comparison.ipynb"
            className="flex items-start justify-between gap-3 p-4 rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/30 dark:bg-blue-950/20 hover:border-blue-600 dark:hover:border-blue-500 transition-colors"
          >
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Task 2 Notebook (.ipynb)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                AI_ML_Task2_Model_Comparison.ipynb · Scaling, 3 models, 5-fold CV & tuning
              </p>
            </div>
            <FileCode2 className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
          </a>

          <button
            type="button"
            onClick={exportTask2PdfReport}
            className="flex items-start justify-between gap-3 p-4 rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/30 dark:bg-blue-950/20 hover:border-blue-600 dark:hover:border-blue-500 transition-colors text-left cursor-pointer"
          >
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Task 2 PDF Report (2 Pages)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                AI_ML_Task2_Report.pdf · Model comparison, CV tuning & best model pick
              </p>
            </div>
            <FileText className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
          </button>

          <a
            href="/deliverables/model_comparison.csv"
            download="model_comparison.csv"
            className="flex items-start justify-between gap-3 p-4 rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/30 dark:bg-blue-950/20 hover:border-blue-600 dark:hover:border-blue-500 transition-colors"
          >
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Model Comparison CSV
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                model_comparison.csv · Train/Test MAE, MSE, RMSE, R² & 5-fold CV
              </p>
            </div>
            <FileSpreadsheet className="w-5 h-5 text-blue-700 dark:text-blue-400 shrink-0 mt-0.5" />
          </a>
        </div>

        {/* Task 1 Deliverables Preserved */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <a
            href="/deliverables/task1_ml_linear_regression.ipynb"
            download="task1_ml_linear_regression.ipynb"
            className="flex items-start justify-between gap-3 p-4 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-blue-500 hover:bg-blue-50/30 dark:hover:bg-blue-950/30 transition-colors"
          >
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Task 1 Notebook (.ipynb)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                task1_ml_linear_regression.ipynb · Baseline OLS, EDA & pickle export
              </p>
            </div>
            <FileCode2 className="w-5 h-5 text-slate-600 dark:text-slate-400 shrink-0 mt-0.5" />
          </a>

          <button
            type="button"
            onClick={exportTask1PdfReport}
            className="flex items-start justify-between gap-3 p-4 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-blue-500 hover:bg-blue-50/30 dark:hover:bg-blue-950/30 transition-colors text-left cursor-pointer"
          >
            <div className="space-y-1">
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Task 1 PDF Report (3 Pages)
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                task1_california_housing_report.pdf · Slide deck & improvement roadmap
              </p>
            </div>
            <FileText className="w-5 h-5 text-slate-600 dark:text-slate-400 shrink-0 mt-0.5" />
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
            <Terminal className="w-5 h-5 text-slate-600 dark:text-slate-400 shrink-0 mt-0.5" />
          </a>
        </div>
      </section>
    </div>
  );
};
