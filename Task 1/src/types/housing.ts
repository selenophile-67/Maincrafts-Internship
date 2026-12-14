export type FeatureKey =
  | 'MedInc'
  | 'HouseAge'
  | 'AveRooms'
  | 'AveBedrms'
  | 'Population'
  | 'AveOccup'
  | 'Latitude'
  | 'Longitude';

export type ColumnKey = FeatureKey | 'MedHouseVal';

export type FeatureInputs = Record<FeatureKey, number>;

export interface ColumnStats {
  min: number;
  q25: number;
  median: number;
  q75: number;
  max: number;
  mean: number;
  std: number;
  missingRaw: number;
}

export interface HistogramBin {
  x0: number;
  x1: number;
  count: number;
}

export interface FeatureHistogram {
  min: number;
  max: number;
  clippedAt99: boolean;
  counts: HistogramBin[];
}

export interface ScatterPoint {
  actual: number;
  pred: number;
  res: number;
  medInc: number;
  houseAge: number;
  aveRooms: number;
  lat: number;
  lon: number;
}

export interface StdEffect {
  feature: FeatureKey;
  coefficient: number;
  standardizedBeta: number;
}

export interface AblationRow {
  name: string;
  features: number;
  mae: number;
  rmse: number;
  r2: number;
}

export interface HousingDatasetData {
  datasetInfo: {
    name: string;
    source: string;
    totalRows: number;
    totalFeatures: number;
    target: string;
    targetUnit: string;
    trainCount: number;
    testCount: number;
    splitRatio: string;
    rawMissingTotalBedrooms: number;
    imputationStrategy: string;
  };
  cols: ColumnKey[];
  featCols: FeatureKey[];
  stats: Record<ColumnKey, ColumnStats>;
  histograms: Record<ColumnKey, FeatureHistogram>;
  corr: Record<ColumnKey, Record<ColumnKey, number>>;
  model: {
    algorithm: string;
    intercept: number;
    coefficients: Record<FeatureKey, number>;
    stdEffects: StdEffect[];
    sigmaHat: number;
    invXTX: number[][];
    trainMetrics: { mae: number; rmse: number; r2: number };
    testMetrics: { mae: number; rmse: number; r2: number };
    ablations: AblationRow[];
  };
  residualHistogram: HistogramBin[];
  residualDiagnostics: {
    n: number;
    mean: number;
    std: number;
    skewness: number;
    excessKurtosis: number;
    within1SdPct: number;
    within2SdPct: number;
    varianceRatioQ4toQ1: number;
    predQuartiles: Array<{
      label: string;
      predRange: string;
      meanRes: number;
      stdRes: number;
    }>;
  };
  testScatterSample: ScatterPoint[];
  sampleRows: Record<ColumnKey, number>[];
}
