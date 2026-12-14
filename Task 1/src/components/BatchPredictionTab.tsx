import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowUpDown,
  Download,
  FileSpreadsheet,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import batchSampleJson from '../data/batchSampleRows.json';
import { HOUSING_DATA } from '../data/housingMeta';
import {
  type BatchEvaluatedRow,
  type BatchInputRow,
  buildBatchResultsCsv,
  buildBatchTemplateCsv,
  evaluateBatch,
  parseBatchCsv,
} from '../utils/batchCsv';

interface SampleJsonRow {
  Location: string;
  MedInc: number;
  HouseAge: number;
  AveRooms: number;
  AveBedrms: number;
  Population: number;
  AveOccup: number;
  Latitude: number;
  Longitude: number;
  MedHouseVal: number;
}

type SortField = 'rowIndex' | 'location' | 'predicted100k' | 'actual100k' | 'absError100k' | 'medInc';

function downloadTextFile(filename: string, content: string, mime = 'text/csv;charset=utf-8;') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

const BatchActualVsPredPlot: React.FC<{ rows: BatchEvaluatedRow[] }> = ({ rows }) => {
  const [hovered, setHovered] = useState<BatchEvaluatedRow | null>(null);
  const evalRows = rows.filter((r) => r.actual100k !== null);

  const width = 560;
  const height = 300;
  const pad = { top: 20, right: 24, bottom: 42, left: 52 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxData = Math.max(
    5.2,
    ...evalRows.map((r) => Math.max(r.actual100k ?? 0, r.predicted100k))
  );
  const maxV = Math.ceil(maxData);
  const xScale = (v: number) =>
    pad.left + (Math.max(0, Math.min(maxV, v)) / maxV) * plotW;
  const yScale = (v: number) =>
    pad.top + plotH - (Math.max(0, Math.min(maxV, v)) / maxV) * plotH;

  const ticks = Array.from({ length: maxV + 1 }, (_, i) => i);

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>Uploaded blocks with ground truth ({evalRows.length} rows)</span>
        <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
          {hovered
            ? `${hovered.location} · Actual ${hovered.actual100k?.toFixed(2)} · Pred ${hovered.predicted100k.toFixed(2)}`
            : 'Hover any point to inspect location'}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800"
        role="img"
        aria-label="Batch Actual vs Predicted scatter plot"
      >
        {ticks.map((t) => (
          <g key={t}>
            <line
              x1={xScale(t)}
              y1={pad.top}
              x2={xScale(t)}
              y2={pad.top + plotH}
              className="stroke-slate-100 dark:stroke-slate-800"
            />
            <line
              x1={pad.left}
              y1={yScale(t)}
              x2={pad.left + plotW}
              y2={yScale(t)}
              className="stroke-slate-100 dark:stroke-slate-800"
            />
            <text
              x={xScale(t)}
              y={pad.top + plotH + 17}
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

        {/* Ideal y = x line */}
        <line
          x1={xScale(0)}
          y1={yScale(0)}
          x2={xScale(maxV)}
          y2={yScale(maxV)}
          stroke="#dc2626"
          strokeWidth={1.75}
          strokeDasharray="5 4"
        />

        {evalRows.map((row) => {
          const active = hovered === row;
          return (
            <circle
              key={row.rowIndex}
              cx={xScale(row.actual100k!)}
              cy={yScale(row.predicted100k)}
              r={active ? 6 : 4.2}
              className={
                active
                  ? 'fill-slate-900 dark:fill-white cursor-pointer'
                  : 'fill-blue-700 dark:fill-blue-400 cursor-pointer'
              }
              fillOpacity={active ? 1 : 0.72}
              onMouseEnter={() => setHovered(row)}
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

const BatchPredictionBarPlot: React.FC<{ rows: BatchEvaluatedRow[]; meanPred100k: number }> = ({
  rows,
  meanPred100k,
}) => {
  const [hovered, setHovered] = useState<BatchEvaluatedRow | null>(null);
  const displayRows = rows.slice(0, 24);

  const width = 560;
  const height = 280;
  const pad = { top: 20, right: 20, bottom: 44, left: 52 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const maxV = Math.max(5.0, ...displayRows.map((r) => r.predicted100k));
  const barW = plotW / Math.max(displayRows.length, 1);
  const yScale = (v: number) => pad.top + plotH - (Math.max(0, v) / maxV) * plotH;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
        <span>
          Predicted values across uploaded locations
          {rows.length > 24 ? ` (showing first 24 of ${rows.length})` : ''}
        </span>
        <span className="font-mono tabular-nums text-slate-700 dark:text-slate-200">
          {hovered
            ? `${hovered.location}: $${Math.round(hovered.predictedUsd).toLocaleString()}`
            : `Batch Mean: $${Math.round(meanPred100k * 100000).toLocaleString()}`}
        </span>
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800"
        role="img"
        aria-label="Batch predicted house values bar chart"
      >
        {[0, 1, 2, 3, 4, 5].filter((t) => t <= Math.ceil(maxV)).map((t) => (
          <g key={t}>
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
              className="fill-slate-500 dark:fill-slate-400 text-[10px] font-mono"
            >
              ${t * 100}k
            </text>
          </g>
        ))}

        {displayRows.map((row, idx) => {
          const bh = (row.predicted100k / maxV) * plotH;
          const x = pad.left + idx * barW;
          const y = pad.top + plotH - bh;
          const active = hovered === row;
          return (
            <rect
              key={row.rowIndex}
              x={x + 2}
              y={y}
              width={Math.max(4, barW - 4)}
              height={bh}
              rx={2}
              className={
                active
                  ? 'fill-slate-900 dark:fill-white cursor-pointer'
                  : 'fill-blue-700 dark:fill-blue-500 cursor-pointer'
              }
              fillOpacity={active ? 1 : 0.8}
              onMouseEnter={() => setHovered(row)}
              onMouseLeave={() => setHovered(null)}
            />
          );
        })}

        {/* Mean benchmark line */}
        <line
          x1={pad.left}
          y1={yScale(meanPred100k)}
          x2={pad.left + plotW}
          y2={yScale(meanPred100k)}
          stroke="#059669"
          strokeWidth={1.5}
          strokeDasharray="4 3"
        />
        <text
          x={pad.left + 8}
          y={yScale(meanPred100k) - 6}
          className="fill-emerald-700 dark:fill-emerald-400 text-[10px] font-mono font-medium"
        >
          Mean ${Math.round(meanPred100k * 100000).toLocaleString()}
        </text>
      </svg>
    </div>
  );
};

export const BatchPredictionTab: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [sourceName, setSourceName] = useState<string>('');
  const [rawRows, setRawRows] = useState<BatchInputRow[]>(() =>
    (batchSampleJson as SampleJsonRow[]).slice(0, 12).map((r, idx) => ({
      rowIndex: idx + 1,
      location: r.Location,
      features: {
        MedInc: r.MedInc,
        HouseAge: r.HouseAge,
        AveRooms: r.AveRooms,
        AveBedrms: r.AveBedrms,
        Population: r.Population,
        AveOccup: r.AveOccup,
        Latitude: r.Latitude,
        Longitude: r.Longitude,
      },
      actual100k: r.MedHouseVal,
    }))
  );
  const [warnings, setWarnings] = useState<string[]>([
    'Loaded 12 held-out California Census test locations so you can explore batch evaluation immediately or upload your own CSV.',
  ]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortField, setSortField] = useState<SortField>('rowIndex');
  const [sortAsc, setSortAsc] = useState(true);

  const { evaluatedRows, summary } = useMemo(() => evaluateBatch(rawRows), [rawRows]);
  const baselineMae = HOUSING_DATA.model.testMetrics.mae;

  const filteredAndSortedRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? evaluatedRows.filter(
          (r) =>
            r.location.toLowerCase().includes(q) ||
            String(r.rowIndex).includes(q)
        )
      : evaluatedRows;

    return [...filtered].sort((a, b) => {
      let va = 0;
      let vb = 0;
      if (sortField === 'location') {
        return sortAsc
          ? a.location.localeCompare(b.location)
          : b.location.localeCompare(a.location);
      }
      if (sortField === 'rowIndex') {
        va = a.rowIndex;
        vb = b.rowIndex;
      } else if (sortField === 'predicted100k') {
        va = a.predicted100k;
        vb = b.predicted100k;
      } else if (sortField === 'actual100k') {
        va = a.actual100k ?? -Infinity;
        vb = b.actual100k ?? -Infinity;
      } else if (sortField === 'absError100k') {
        va = a.absError100k ?? -Infinity;
        vb = b.absError100k ?? -Infinity;
      } else if (sortField === 'medInc') {
        va = a.features.MedInc;
        vb = b.features.MedInc;
      }
      return sortAsc ? va - vb : vb - va;
    });
  }, [evaluatedRows, searchQuery, sortField, sortAsc]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(field === 'rowIndex' || field === 'location');
    }
  };

  const processCsvFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseBatchCsv(text);
      if (parsed.error) {
        setErrorMsg(parsed.error);
        setWarnings(parsed.warnings);
        return;
      }
      setErrorMsg(null);
      setSourceName(file.name);
      setRawRows(parsed.rows);
      setWarnings(parsed.warnings);
    };
    reader.onerror = () => {
      setErrorMsg('Unable to read the selected file. Please verify it is a valid UTF-8 CSV.');
    };
    reader.readAsText(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processCsvFile(file);
      e.target.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processCsvFile(file);
  };

  const loadSampleTestBlocks = () => {
    setErrorMsg(null);
    setSourceName('california_test_sample_20.csv');
    setRawRows(
      (batchSampleJson as SampleJsonRow[]).map((r, idx) => ({
        rowIndex: idx + 1,
        location: r.Location,
        features: {
          MedInc: r.MedInc,
          HouseAge: r.HouseAge,
          AveRooms: r.AveRooms,
          AveBedrms: r.AveBedrms,
          Population: r.Population,
          AveOccup: r.AveOccup,
          Latitude: r.Latitude,
          Longitude: r.Longitude,
        },
        actual100k: r.MedHouseVal,
      }))
    );
    setWarnings([
      'Loaded 20 held-out California Housing test blocks with ground-truth MedHouseVal for batch evaluation.',
    ]);
  };

  const handleClearBatch = () => {
    setRawRows([]);
    setSourceName('');
    setWarnings([]);
    setErrorMsg(null);
  };

  return (
    <div className="space-y-6">
      {/* Upload & Sample Controls Card */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              01. Batch CSV Upload & Schema Support
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Accepts standard 8-feature CSVs (<code className="font-mono">MedInc, HouseAge, AveRooms, AveBedrms, Population, AveOccup, Latitude, Longitude</code>) or raw Kaggle <code className="font-mono">housing.csv</code>. Include <code className="font-mono">MedHouseVal</code> to run MAE/RMSE/R² evaluation.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() =>
                downloadTextFile('california_housing_batch_template.csv', buildBatchTemplateCsv())
              }
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download Template
            </button>
            <button
              type="button"
              onClick={loadSampleTestBlocks}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Load 20 Test Blocks
            </button>
            {rawRows.length > 0 && (
              <button
                type="button"
                onClick={handleClearBatch}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear
              </button>
            )}
          </div>
        </div>

        {/* Drag and Drop Area */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`border-2 border-dashed rounded-xl p-6 text-center transition-colors ${
            isDragging
              ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30'
              : 'border-slate-300 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-950/50 hover:border-slate-400 dark:hover:border-slate-600'
          }`}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Upload className="w-6 h-6 text-blue-700 dark:text-blue-400 shrink-0" />
            <div className="text-left">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                Drop a CSV file here or select from your computer
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {sourceName
                  ? `Active batch: ${sourceName} (${rawRows.length} rows)`
                  : `Active batch: Default 12-location test preview (${rawRows.length} rows)`}
              </p>
            </div>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Choose CSV File
            </button>
          </div>
        </div>

        {/* Error & Status Notices */}
        {errorMsg && (
          <div
            role="alert"
            className="flex items-start gap-2.5 p-3.5 rounded-lg border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950/40 text-xs text-red-800 dark:text-red-300"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {!errorMsg && warnings.length > 0 && (
          <div className="space-y-1 text-xs text-slate-600 dark:text-slate-400">
            {warnings.map((w, idx) => (
              <p key={idx}>• {w}</p>
            ))}
          </div>
        )}
      </section>

      {/* Empty State */}
      {rawRows.length === 0 ? (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-10 text-center space-y-3">
          <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
            No batch locations loaded
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Upload a California Housing CSV file above, download the template to add your own coordinates, or load the 20 held-out test blocks to run simultaneous predictions and evaluation.
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={loadSampleTestBlocks}
              className="px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
            >
              Load 20 Held-Out Test Blocks
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* 4-Column Batch Evaluation KPIs */}
          <section
            aria-label="Batch Evaluation Summary"
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
          >
            {summary.hasGroundTruth ? (
              <>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Batch MAE ({summary.evaluatedCount} rows)
                  </p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                    {summary.mae100k!.toFixed(4)}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                    ~${Math.round(summary.mae100k! * 100000).toLocaleString()} avg error
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Batch RMSE
                  </p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                    {summary.rmse100k!.toFixed(4)}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                    ~${Math.round(summary.rmse100k! * 100000).toLocaleString()} RMSE
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Batch R² Score
                  </p>
                  <p className="text-2xl font-bold text-blue-700 dark:text-blue-400 font-mono tabular-nums">
                    {summary.r2 !== null ? summary.r2.toFixed(4) : 'N/A'}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                    Full test baseline: {HOUSING_DATA.model.testMetrics.r2.toFixed(4)}
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Mean Predicted Price
                  </p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                    ${Math.round(summary.meanPred100k * 100000).toLocaleString()}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                    Range ${Math.round(summary.minPred100k * 100000).toLocaleString()} – $
                    {Math.round(summary.maxPred100k * 100000).toLocaleString()}
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Locations Scored
                  </p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                    {summary.totalRows}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Add MedHouseVal column to evaluate error
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Mean Predicted Value
                  </p>
                  <p className="text-2xl font-bold text-blue-700 dark:text-blue-400 font-mono tabular-nums">
                    ${Math.round(summary.meanPred100k * 100000).toLocaleString()}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                    {summary.meanPred100k.toFixed(3)} × $100k
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Median Predicted Value
                  </p>
                  <p className="text-2xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                    ${Math.round(summary.medianPred100k * 100000).toLocaleString()}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums">
                    {summary.medianPred100k.toFixed(3)} × $100k
                  </p>
                </div>

                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-1">
                  <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Prediction Range
                  </p>
                  <p className="text-xl font-bold text-slate-900 dark:text-slate-100 font-mono tabular-nums">
                    ${Math.round(summary.minPred100k * 100000).toLocaleString()} – $
                    {Math.round(summary.maxPred100k * 100000).toLocaleString()}
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Min to max predicted value
                  </p>
                </div>
              </>
            )}
          </section>

          {/* Batch Visual Diagnostic */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div>
              <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                02. {summary.hasGroundTruth ? 'Batch Evaluation Scatter (Actual vs Predicted)' : 'Batch Predicted Value Comparison'}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {summary.hasGroundTruth
                  ? 'Points near the dashed red y = x line indicate accurate predictions.'
                  : 'Visualizing predicted median house value across your uploaded locations.'}
              </p>
            </div>

            {summary.hasGroundTruth ? (
              <BatchActualVsPredPlot rows={evaluatedRows} />
            ) : (
              <BatchPredictionBarPlot
                rows={evaluatedRows}
                meanPred100k={summary.meanPred100k}
              />
            )}
          </section>

          {/* Batch Results Data Grid */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                  03. Location Predictions & Error Table
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Showing {filteredAndSortedRows.length} of {evaluatedRows.length} locations
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter locations..."
                    className="pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>

                <button
                  type="button"
                  onClick={() =>
                    downloadTextFile(
                      'batch_house_price_predictions.csv',
                      buildBatchResultsCsv(evaluatedRows, summary.hasGroundTruth)
                    )
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-slate-900 dark:bg-blue-700 rounded-lg hover:bg-slate-800 dark:hover:bg-blue-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export Predictions CSV
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-2 text-left font-medium">
                      <button
                        type="button"
                        onClick={() => handleSort('rowIndex')}
                        className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                      >
                        # <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-left font-medium">
                      <button
                        type="button"
                        onClick={() => handleSort('location')}
                        className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                      >
                        Location <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-right font-medium">
                      <button
                        type="button"
                        onClick={() => handleSort('medInc')}
                        className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                      >
                        MedInc <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    <th className="py-2.5 px-2 text-right font-medium">Lat / Lon</th>
                    <th className="py-2.5 px-2 text-right font-medium">
                      <button
                        type="button"
                        onClick={() => handleSort('predicted100k')}
                        className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                      >
                        Predicted <ArrowUpDown className="w-3 h-3" />
                      </button>
                    </th>
                    {summary.hasGroundTruth && (
                      <>
                        <th className="py-2.5 px-2 text-right font-medium">
                          <button
                            type="button"
                            onClick={() => handleSort('actual100k')}
                            className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                          >
                            Actual <ArrowUpDown className="w-3 h-3" />
                          </button>
                        </th>
                        <th className="py-2.5 px-2 text-right font-medium">
                          <button
                            type="button"
                            onClick={() => handleSort('absError100k')}
                            className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100 cursor-pointer"
                          >
                            Error (Act − Pred) <ArrowUpDown className="w-3 h-3" />
                          </button>
                        </th>
                        <th className="py-2.5 px-2 text-right font-medium">Assessment</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono tabular-nums">
                  {filteredAndSortedRows.map((row) => {
                    const hasEval = row.actual100k !== null && row.residual100k !== null;
                    const withinMae =
                      hasEval && Math.abs(row.residual100k!) <= baselineMae;
                    const statusLabel = !hasEval
                      ? 'Predicted'
                      : withinMae
                      ? 'Within MAE'
                      : row.residual100k! > 0
                      ? 'Under-predicted'
                      : 'Over-predicted';
                    const statusColor = !hasEval
                      ? 'text-slate-500 dark:text-slate-400'
                      : withinMae
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-amber-700 dark:text-amber-400';

                    return (
                      <tr
                        key={row.rowIndex}
                        className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                      >
                        <td className="py-2.5 px-2 text-slate-500 dark:text-slate-400">
                          {row.rowIndex}
                        </td>
                        <td className="py-2.5 px-2 font-sans font-medium text-slate-900 dark:text-slate-100 max-w-[220px] truncate">
                          {row.location}
                        </td>
                        <td className="py-2.5 px-2 text-right text-slate-700 dark:text-slate-300">
                          {row.features.MedInc.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-2 text-right text-slate-500 dark:text-slate-400 whitespace-nowrap">
                          {row.features.Latitude.toFixed(2)}, {row.features.Longitude.toFixed(2)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-semibold text-blue-700 dark:text-blue-400 whitespace-nowrap">
                          ${Math.round(row.predictedUsd).toLocaleString()}
                        </td>
                        {summary.hasGroundTruth && (
                          <>
                            <td className="py-2.5 px-2 text-right text-slate-800 dark:text-slate-200 whitespace-nowrap">
                              {row.actualUsd !== null
                                ? `$${Math.round(row.actualUsd).toLocaleString()}`
                                : '—'}
                            </td>
                            <td
                              className={`py-2.5 px-2 text-right whitespace-nowrap ${
                                row.residual100k === null
                                  ? 'text-slate-400'
                                  : Math.abs(row.residual100k) <= baselineMae
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-amber-700 dark:text-amber-400'
                              }`}
                            >
                              {row.residual100k !== null
                                ? `${row.residual100k >= 0 ? '+' : '-'}$${Math.round(
                                    Math.abs(row.residual100k) * 100000
                                  ).toLocaleString()}`
                                : '—'}
                            </td>
                            <td className={`py-2.5 px-2 text-right font-sans font-medium whitespace-nowrap ${statusColor}`}>
                              {statusLabel}
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
};
