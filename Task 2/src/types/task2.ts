export interface ModelMetrics {
  mae: number;
  mse: number;
  rmse: number;
  r2: number;
}

export interface GeneralizationDiag {
  status: string;
  r2Gap: number;
  rmseGap: number;
  note: string;
}

export interface BaselineModelSummary {
  key: 'linear' | 'ridge' | 'decision_tree';
  name: string;
  params: string;
  trainMetrics: ModelMetrics;
  testMetrics: ModelMetrics;
  cvRmse: number;
  cvR2: number;
  trainMs: number;
  predMs: number;
  intercept?: number;
  coefficients?: Record<string, number>;
  leaves?: number;
  depth?: number;
  featureImportances?: Record<string, number>;
  generalization: GeneralizationDiag;
}

export interface ScalingComparisonRow {
  feature: string;
  rawMin: number;
  rawMax: number;
  rawMean: number;
  rawStd: number;
  scaledMin: number;
  scaledMax: number;
  scaledMean: number;
  scaledStd: number;
}

export interface RidgeSweepRow {
  alpha: number;
  cvRmse: number;
  cvR2: number;
  trainRmse: number;
  testRmse: number;
  testR2: number;
}

export interface DtSweepRow {
  maxDepth: number;
  minSamplesSplit: number;
  minSamplesLeaf: number;
  leaves: number;
  cvRmse: number;
  cvR2: number;
  trainRmse: number;
  trainR2: number;
  testRmse: number;
  testR2: number;
}

export interface OptimizedComparisonRow {
  model: string;
  params: string;
  cvRmse: number;
  trainRmse: number;
  testRmse: number;
  testR2: number;
  testMae: number;
  improvementPct: number;
}

export interface TreeNode {
  leaf: boolean;
  f?: number;
  t?: number;
  val: number;
  n: number;
  mse: number;
  l?: TreeNode;
  r?: TreeNode;
  truncated?: boolean;
}

export interface BoxplotStat {
  feature: string;
  min: number;
  whiskerLow: number;
  q1: number;
  median: number;
  q3: number;
  whiskerHigh: number;
  max: number;
  iqr: number;
  lowerFence: number;
  upperFence: number;
  outlierCount: number;
  outlierPct: number;
}

export interface Task2Data {
  generatedAt: string;
  datasetAudit: {
    totalRows: number;
    totalFeatures: number;
    targetColumn: string;
    targetUnit: string;
    rawMissingBedrooms: number;
    medianBedrooms: number;
    duplicateCount: number;
    trainCount: number;
    testCount: number;
    trainPct: number;
    testPct: number;
    randomState: number;
    featCols: string[];
  };
  scaler: {
    formula: string;
    fitScope: string;
    means: number[];
    stds: number[];
    trainMins: number[];
    trainMaxs: number[];
    comparison: ScalingComparisonRow[];
    sampleRows: Array<{
      id: number;
      raw: Record<string, number>;
      scaled: Record<string, number>;
    }>;
  };
  baselineModels: BaselineModelSummary[];
  bestBaselineKey: 'linear' | 'ridge' | 'decision_tree';
  bestBaselineName: string;
  bestBaselineReason: string;
  optimization: {
    cvFolds: number;
    ridgeAlphaSweep: RidgeSweepRow[];
    bestRidgeAlpha: number;
    ridgeOptModel: {
      intercept: number;
      coefficients: Record<string, number>;
      trainMetrics: ModelMetrics;
      testMetrics: ModelMetrics;
      cvRmse: number;
    };
    dtGridSearch: DtSweepRow[];
    bestDtParams: {
      maxDepth: number;
      minSamplesSplit: number;
      minSamplesLeaf: number;
      leaves: number;
    };
    dtOptModel: {
      trainMetrics: ModelMetrics;
      testMetrics: ModelMetrics;
      cvRmse: number;
      trainMs: number;
      predMs: number;
      featureImportances: Record<string, number>;
    };
    optimizedComparison: OptimizedComparisonRow[];
    bestOptimizedOverall: OptimizedComparisonRow;
  };
  executableModels: {
    linear: { intercept: number; coefs: number[] };
    ridge: { intercept: number; coefs: number[] };
    ridgeOpt: { intercept: number; coefs: number[] };
    decisionTreeBase: TreeNode;
    decisionTreeOpt: TreeNode;
  };
  decisionTreeDisplay: TreeNode;
  scatterSample: Array<{
    actual: number;
    lrPred: number;
    ridgePred: number;
    dtPred: number;
    dtOptPred: number;
  }>;
  edaScatter: Array<{
    medInc: number;
    houseAge: number;
    pop: number;
    price: number;
  }>;
  boxplots: BoxplotStat[];
}

export type ModelChoiceKey =
  | 'auto'
  | 'linear'
  | 'ridge'
  | 'decision_tree'
  | 'decision_tree_opt';
