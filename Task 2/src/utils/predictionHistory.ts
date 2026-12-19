import type { FeatureInputs } from '../types/housing';

export interface SavedPredictionEntry {
  id: string;
  label: string;
  createdAt: string;
  inputs: FeatureInputs;
  predictedUsd: number;
  clampedPred100k: number;
  ci95LowUsd: number;
  ci95HighUsd: number;
  pi95LowUsd: number;
  pi95HighUsd: number;
}

const STORAGE_KEY = 'chl-prediction-history-v1';
const MAX_HISTORY_ENTRIES = 50;

export function loadPredictionHistory(): SavedPredictionEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedPredictionEntry =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.predictedUsd === 'number' &&
        typeof item.inputs === 'object' &&
        item.inputs !== null
    );
  } catch {
    return [];
  }
}

export function persistPredictionHistory(entries: SavedPredictionEntry[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(entries.slice(0, MAX_HISTORY_ENTRIES))
    );
  } catch {
    // Ignore storage quota or private-mode restrictions
  }
}

export function buildHistoryCsv(entries: SavedPredictionEntry[]): string {
  const headers = [
    'Saved_At',
    'Label',
    'MedInc',
    'HouseAge',
    'AveRooms',
    'AveBedrms',
    'Population',
    'AveOccup',
    'Latitude',
    'Longitude',
    'Predicted_USD',
    'Predicted_100k',
    'CI95_Low_USD',
    'CI95_High_USD',
    'PI95_Low_USD',
    'PI95_High_USD',
  ];

  const rows = entries.map((e) => {
    const safeLabel = `"${e.label.replace(/"/g, '""')}"`;
    return [
      e.createdAt,
      safeLabel,
      e.inputs.MedInc.toFixed(2),
      e.inputs.HouseAge.toFixed(0),
      e.inputs.AveRooms.toFixed(2),
      e.inputs.AveBedrms.toFixed(2),
      e.inputs.Population.toFixed(0),
      e.inputs.AveOccup.toFixed(2),
      e.inputs.Latitude.toFixed(2),
      e.inputs.Longitude.toFixed(2),
      Math.round(e.predictedUsd).toString(),
      e.clampedPred100k.toFixed(4),
      Math.round(e.ci95LowUsd).toString(),
      Math.round(e.ci95HighUsd).toString(),
      Math.round(e.pi95LowUsd).toString(),
      Math.round(e.pi95HighUsd).toString(),
    ].join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}
