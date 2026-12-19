import React, { useMemo, useState } from 'react';
import { Download, RotateCcw, Search, Trash2 } from 'lucide-react';
import type { FeatureInputs } from '../types/housing';
import {
  buildHistoryCsv,
  type SavedPredictionEntry,
} from '../utils/predictionHistory';

interface PredictionHistorySectionProps {
  entries: SavedPredictionEntry[];
  onLoadEntry: (inputs: FeatureInputs) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
}

function formatSavedTime(iso: string): string {
  try {
    const d = new Date(iso);
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso;
  }
}

export const PredictionHistorySection: React.FC<PredictionHistorySectionProps> = ({
  entries,
  onLoadEntry,
  onDeleteEntry,
  onClearAll,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter(
      (e) =>
        e.label.toLowerCase().includes(q) ||
        e.inputs.Latitude.toFixed(2).includes(q) ||
        e.inputs.Longitude.toFixed(2).includes(q)
    );
  }, [entries, searchQuery]);

  const handleExportCsv = () => {
    const csv = buildHistoryCsv(entries);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'california_housing_prediction_history.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
            05. Recent Custom Predictions History
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Saved estimates persist locally in your browser ({entries.length} stored)
          </p>
        </div>

        {entries.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter history..."
                className="pl-8 pr-3 py-1.5 text-xs bg-white dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-400 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 rounded-lg hover:bg-red-100 dark:hover:bg-red-950/70 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear All
            </button>
          </div>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="py-8 text-center space-y-1.5">
          <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
            No saved predictions yet
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            Adjust the census block sliders above and click <strong>Save Estimate</strong> in the prediction output card to store custom locations here for side-by-side comparison.
          </p>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">
          No saved predictions match &ldquo;{searchQuery}&rdquo;.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-2 text-left font-medium">Saved</th>
                <th className="py-2.5 px-2 text-left font-medium">Label</th>
                <th className="py-2.5 px-2 text-right font-medium">MedInc</th>
                <th className="py-2.5 px-2 text-right font-medium">Age / Rooms</th>
                <th className="py-2.5 px-2 text-right font-medium">Lat / Lon</th>
                <th className="py-2.5 px-2 text-right font-medium">Estimated Value</th>
                <th className="py-2.5 px-2 text-right font-medium">95% Prediction Interval</th>
                <th className="py-2.5 px-2 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 font-mono tabular-nums">
              {filteredEntries.map((entry) => (
                <tr
                  key={entry.id}
                  className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                >
                  <td className="py-2.5 px-2 font-sans text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {formatSavedTime(entry.createdAt)}
                  </td>
                  <td className="py-2.5 px-2 font-sans font-medium text-slate-900 dark:text-slate-100 max-w-[180px] truncate">
                    {entry.label}
                  </td>
                  <td className="py-2.5 px-2 text-right text-slate-700 dark:text-slate-300">
                    {entry.inputs.MedInc.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-2 text-right text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    {entry.inputs.HouseAge.toFixed(0)}y · {entry.inputs.AveRooms.toFixed(1)}r
                  </td>
                  <td className="py-2.5 px-2 text-right text-slate-500 dark:text-slate-400 whitespace-nowrap">
                    {entry.inputs.Latitude.toFixed(2)}, {entry.inputs.Longitude.toFixed(2)}
                  </td>
                  <td className="py-2.5 px-2 text-right font-semibold text-blue-700 dark:text-blue-400 whitespace-nowrap">
                    ${Math.round(entry.predictedUsd).toLocaleString()}
                  </td>
                  <td className="py-2.5 px-2 text-right text-slate-600 dark:text-slate-400 whitespace-nowrap">
                    ${Math.round(entry.pi95LowUsd / 1000)}k – $
                    {Math.round(entry.pi95HighUsd / 1000)}k
                  </td>
                  <td className="py-2.5 px-2 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onLoadEntry(entry.inputs)}
                        title="Restore these feature values in the predictor"
                        className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-sans font-medium text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 rounded hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                        Load
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteEntry(entry.id)}
                        aria-label={`Delete ${entry.label}`}
                        className="p-1 text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
