import { predictHouseValue } from '../data/housingMeta';
import type { FeatureInputs } from '../types/housing';

export interface BatchInputRow {
  rowIndex: number;
  location: string;
  features: FeatureInputs;
  actual100k: number | null;
}

export interface BatchEvaluatedRow extends BatchInputRow {
  predicted100k: number;
  rawPredicted100k: number;
  predictedUsd: number;
  actualUsd: number | null;
  residual100k: number | null;
  absError100k: number | null;
  absErrorUsd: number | null;
}

export interface BatchEvaluationSummary {
  totalRows: number;
  evaluatedCount: number;
  hasGroundTruth: boolean;
  mae100k: number | null;
  rmse100k: number | null;
  r2: number | null;
  meanPred100k: number;
  medianPred100k: number;
  minPred100k: number;
  maxPred100k: number;
}

export interface BatchParseResult {
  rows: BatchInputRow[];
  skippedCount: number;
  formatDetected: 'standard' | 'raw_kaggle';
  warnings: string[];
  error: string | null;
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

function normalizeHeader(h: string): string {
  return h.toLowerCase().replace(/[^a-z0-9]/g, '');
}

const MEDIAN_TOTAL_BEDROOMS_RAW = 435;

export function parseBatchCsv(csvText: string): BatchParseResult {
  const lines = csvText
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) {
    return {
      rows: [],
      skippedCount: 0,
      formatDetected: 'standard',
      warnings: [],
      error: 'CSV must contain a header row and at least one data row.',
    };
  }

  const rawHeaders = splitCsvLine(lines[0]);
  const headerMap = new Map<string, number>();
  rawHeaders.forEach((h, idx) => {
    headerMap.set(normalizeHeader(h), idx);
  });

  const findCol = (...aliases: string[]): number => {
    for (const a of aliases) {
      const idx = headerMap.get(normalizeHeader(a));
      if (idx !== undefined) return idx;
    }
    return -1;
  };

  // Check if standard derived features exist
  const stdIdx = {
    MedInc: findCol('MedInc', 'median_income', 'med_inc'),
    HouseAge: findCol('HouseAge', 'housing_median_age', 'house_age'),
    AveRooms: findCol('AveRooms', 'ave_rooms', 'avg_rooms'),
    AveBedrms: findCol('AveBedrms', 'ave_bedrms', 'avg_bedrooms', 'ave_bedrooms'),
    Population: findCol('Population', 'population'),
    AveOccup: findCol('AveOccup', 'ave_occup', 'avg_occupancy'),
    Latitude: findCol('Latitude', 'latitude', 'lat'),
    Longitude: findCol('Longitude', 'longitude', 'lon', 'lng'),
  };

  // Check if raw Kaggle housing.csv columns exist
  const rawIdx = {
    totalRooms: findCol('total_rooms'),
    totalBedrooms: findCol('total_bedrooms'),
    households: findCol('households'),
    oceanProximity: findCol('ocean_proximity'),
  };

  const hasAllStandard = Object.values(stdIdx).every((i) => i !== -1);
  const canDeriveRaw =
    stdIdx.MedInc !== -1 &&
    stdIdx.HouseAge !== -1 &&
    stdIdx.Population !== -1 &&
    stdIdx.Latitude !== -1 &&
    stdIdx.Longitude !== -1 &&
    rawIdx.totalRooms !== -1 &&
    rawIdx.households !== -1;

  if (!hasAllStandard && !canDeriveRaw) {
    const missing = Object.entries(stdIdx)
      .filter(([, idx]) => idx === -1)
      .map(([name]) => name);
    return {
      rows: [],
      skippedCount: 0,
      formatDetected: 'standard',
      warnings: [],
      error: `Missing required feature columns: ${missing.join(', ')}. Include either standard features (MedInc, HouseAge, AveRooms, AveBedrms, Population, AveOccup, Latitude, Longitude) or raw Kaggle columns (total_rooms, total_bedrooms, households).`,
    };
  }

  const formatDetected: 'standard' | 'raw_kaggle' = hasAllStandard ? 'standard' : 'raw_kaggle';
  const locationIdx = findCol('Location', 'Name', 'Neighborhood', 'Block', 'City', 'ID');
  const actual100kIdx = findCol('MedHouseVal', 'Actual', 'Actual_100k', 'Target', 'y');
  const actualUsdIdx = findCol('median_house_value', 'Actual_USD', 'Price_USD');

  const rows: BatchInputRow[] = [];
  let skippedCount = 0;
  let imputedBedroomsCount = 0;

  for (let i = 1; i < lines.length; i++) {
    const cells = splitCsvLine(lines[i]);
    if (cells.length === 0) continue;

    const getNum = (idx: number): number => {
      if (idx === -1 || idx >= cells.length) return NaN;
      const v = parseFloat(cells[idx]);
      return Number.isFinite(v) ? v : NaN;
    };

    const medInc = getNum(stdIdx.MedInc);
    const houseAge = getNum(stdIdx.HouseAge);
    const population = getNum(stdIdx.Population);
    const latitude = getNum(stdIdx.Latitude);
    const longitude = getNum(stdIdx.Longitude);

    let aveRooms: number;
    let aveBedrms: number;
    let aveOccup: number;

    if (hasAllStandard) {
      aveRooms = getNum(stdIdx.AveRooms);
      aveBedrms = getNum(stdIdx.AveBedrms);
      aveOccup = getNum(stdIdx.AveOccup);
    } else {
      const hh = getNum(rawIdx.households);
      const totRooms = getNum(rawIdx.totalRooms);
      let totBeds = getNum(rawIdx.totalBedrooms);
      if (!Number.isFinite(totBeds)) {
        totBeds = MEDIAN_TOTAL_BEDROOMS_RAW;
        imputedBedroomsCount++;
      }
      if (!Number.isFinite(hh) || hh <= 0) {
        skippedCount++;
        continue;
      }
      aveRooms = totRooms / hh;
      aveBedrms = totBeds / hh;
      aveOccup = population / hh;
    }

    if (
      !Number.isFinite(medInc) ||
      !Number.isFinite(houseAge) ||
      !Number.isFinite(aveRooms) ||
      !Number.isFinite(aveBedrms) ||
      !Number.isFinite(population) ||
      !Number.isFinite(aveOccup) ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude)
    ) {
      skippedCount++;
      continue;
    }

    let actual100k: number | null = null;
    if (actual100kIdx !== -1) {
      const val = getNum(actual100kIdx);
      if (Number.isFinite(val)) {
        actual100k = val > 100 ? val / 100000 : val;
      }
    } else if (actualUsdIdx !== -1) {
      const val = getNum(actualUsdIdx);
      if (Number.isFinite(val)) {
        actual100k = val / 100000;
      }
    }

    let location = '';
    if (locationIdx !== -1 && cells[locationIdx]) {
      location = cells[locationIdx];
    } else if (rawIdx.oceanProximity !== -1 && cells[rawIdx.oceanProximity]) {
      location = `${cells[rawIdx.oceanProximity]} (${latitude.toFixed(2)}, ${longitude.toFixed(2)})`;
    } else {
      location = `Block #${i} (${latitude.toFixed(2)}, ${longitude.toFixed(2)})`;
    }

    rows.push({
      rowIndex: i,
      location,
      features: {
        MedInc: medInc,
        HouseAge: houseAge,
        AveRooms: aveRooms,
        AveBedrms: aveBedrms,
        Population: population,
        AveOccup: aveOccup,
        Latitude: latitude,
        Longitude: longitude,
      },
      actual100k,
    });
  }

  const warnings: string[] = [];
  if (formatDetected === 'raw_kaggle') {
    warnings.push(
      'Detected raw Kaggle housing.csv schema; automatically derived AveRooms, AveBedrms, and AveOccup ratios.'
    );
  }
  if (imputedBedroomsCount > 0) {
    warnings.push(
      `Applied median imputation (${MEDIAN_TOTAL_BEDROOMS_RAW}) to ${imputedBedroomsCount} row(s) missing total_bedrooms.`
    );
  }
  if (skippedCount > 0) {
    warnings.push(`Skipped ${skippedCount} row(s) with missing or non-numeric feature values.`);
  }

  if (rows.length === 0) {
    return {
      rows: [],
      skippedCount,
      formatDetected,
      warnings,
      error: 'No valid numeric rows could be parsed from the uploaded CSV.',
    };
  }

  return {
    rows,
    skippedCount,
    formatDetected,
    warnings,
    error: null,
  };
}

export function evaluateBatch(rows: BatchInputRow[]): {
  evaluatedRows: BatchEvaluatedRow[];
  summary: BatchEvaluationSummary;
} {
  const evaluatedRows: BatchEvaluatedRow[] = rows.map((row) => {
    const pred = predictHouseValue(row.features);
    const predicted100k = pred.clampedPred100k;
    const predictedUsd = pred.usd;
    const actualUsd = row.actual100k !== null ? row.actual100k * 100000 : null;
    const residual100k = row.actual100k !== null ? row.actual100k - predicted100k : null;
    const absError100k = residual100k !== null ? Math.abs(residual100k) : null;
    const absErrorUsd = absError100k !== null ? absError100k * 100000 : null;

    return {
      ...row,
      predicted100k,
      rawPredicted100k: pred.rawPred100k,
      predictedUsd,
      actualUsd,
      residual100k,
      absError100k,
      absErrorUsd,
    };
  });

  const predsSorted = evaluatedRows.map((r) => r.predicted100k).sort((a, b) => a - b);
  const n = evaluatedRows.length;
  const meanPred100k = predsSorted.reduce((s, v) => s + v, 0) / Math.max(n, 1);
  const medianPred100k =
    n === 0
      ? 0
      : n % 2 === 1
      ? predsSorted[Math.floor(n / 2)]
      : (predsSorted[n / 2 - 1] + predsSorted[n / 2]) / 2;
  const minPred100k = predsSorted[0] ?? 0;
  const maxPred100k = predsSorted[n - 1] ?? 0;

  const evalSubset = evaluatedRows.filter((r) => r.actual100k !== null && r.residual100k !== null);
  const evaluatedCount = evalSubset.length;
  const hasGroundTruth = evaluatedCount > 0;

  let mae100k: number | null = null;
  let rmse100k: number | null = null;
  let r2: number | null = null;

  if (hasGroundTruth) {
    const maeSum = evalSubset.reduce((s, r) => s + Math.abs(r.residual100k!), 0);
    const mseSum = evalSubset.reduce((s, r) => s + r.residual100k! ** 2, 0);
    mae100k = maeSum / evaluatedCount;
    rmse100k = Math.sqrt(mseSum / evaluatedCount);

    if (evaluatedCount >= 2) {
      const yMean = evalSubset.reduce((s, r) => s + r.actual100k!, 0) / evaluatedCount;
      const ssTot = evalSubset.reduce((s, r) => s + (r.actual100k! - yMean) ** 2, 0);
      if (ssTot > 1e-9) {
        r2 = 1 - mseSum / ssTot;
      }
    }
  }

  return {
    evaluatedRows,
    summary: {
      totalRows: n,
      evaluatedCount,
      hasGroundTruth,
      mae100k,
      rmse100k,
      r2,
      meanPred100k,
      medianPred100k,
      minPred100k,
      maxPred100k,
    },
  };
}

export function buildBatchTemplateCsv(): string {
  const header =
    'Location,MedInc,HouseAge,AveRooms,AveBedrms,Population,AveOccup,Latitude,Longitude,MedHouseVal';
  const rows = [
    'Berkeley Hills,7.40,38,6.40,1.08,980,2.50,37.85,-122.25,3.585',
    'Los Angeles Westside,4.80,34,5.00,1.04,1650,3.10,34.05,-118.25,2.650',
    'Fresno Central,2.70,18,5.50,1.09,1450,3.30,36.75,-119.77,0.920',
    'San Diego Coastal,5.60,24,5.80,1.05,1120,2.65,32.75,-117.20,2.950',
    'Sacramento Midtown,3.45,42,4.90,1.02,890,2.30,38.57,-121.48,1.520',
  ];
  return [header, ...rows].join('\n');
}

export function buildBatchResultsCsv(rows: BatchEvaluatedRow[], includeGroundTruth: boolean): string {
  const baseHeaders = [
    'Location',
    'MedInc',
    'HouseAge',
    'AveRooms',
    'AveBedrms',
    'Population',
    'AveOccup',
    'Latitude',
    'Longitude',
    'Predicted_MedHouseVal_100k',
    'Predicted_USD',
  ];
  const headers = includeGroundTruth
    ? [...baseHeaders, 'Actual_MedHouseVal_100k', 'Residual_100k', 'Abs_Error_USD']
    : baseHeaders;

  const lines = rows.map((r) => {
    const escapedLoc = `"${r.location.replace(/"/g, '""')}"`;
    const baseCols = [
      escapedLoc,
      r.features.MedInc.toFixed(4),
      r.features.HouseAge.toFixed(1),
      r.features.AveRooms.toFixed(3),
      r.features.AveBedrms.toFixed(3),
      r.features.Population.toFixed(0),
      r.features.AveOccup.toFixed(3),
      r.features.Latitude.toFixed(4),
      r.features.Longitude.toFixed(4),
      r.predicted100k.toFixed(4),
      Math.round(r.predictedUsd).toString(),
    ];
    if (!includeGroundTruth) return baseCols.join(',');
    return [
      ...baseCols,
      r.actual100k !== null ? r.actual100k.toFixed(4) : '',
      r.residual100k !== null ? r.residual100k.toFixed(4) : '',
      r.absErrorUsd !== null ? Math.round(r.absErrorUsd).toString() : '',
    ].join(',');
  });

  return [headers.join(','), ...lines].join('\n');
}
