import task2Json from '../data/task2ModelsData.json';
import type { FeatureInputs, FeatureKey } from '../types/housing';
import type { ModelChoiceKey, Task2Data, TreeNode } from '../types/task2';

export const TASK2_DATA = task2Json as Task2Data;

const FEAT_ORDER: FeatureKey[] = [
  'MedInc',
  'HouseAge',
  'AveRooms',
  'AveBedrms',
  'Population',
  'AveOccup',
  'Latitude',
  'Longitude',
];

function scaleVector(rawVec: number[]): number[] {
  const { means, stds } = TASK2_DATA.scaler;
  return rawVec.map((v, j) => (v - means[j]) / stds[j]);
}

function predictTreeNode(node: TreeNode, rawVec: number[]): number {
  let cur = node;
  while (!cur.leaf && cur.f !== undefined && cur.t !== undefined) {
    const next = rawVec[cur.f] <= cur.t ? cur.l : cur.r;
    if (!next) break;
    cur = next;
  }
  return cur.val;
}

export function predictLinearScaled(
  rawVec: number[],
  model: { intercept: number; coefs: number[] }
): number {
  const z = scaleVector(rawVec);
  let sum = model.intercept;
  for (let j = 0; j < z.length; j++) sum += model.coefs[j] * z[j];
  return sum;
}

export interface SingleModelPrediction {
  key: 'linear' | 'ridge' | 'decision_tree' | 'decision_tree_opt';
  name: string;
  raw100k: number;
  clamped100k: number;
  usd: number;
  rmse: number;
  r2: number;
  params: string;
  description: string;
}

export function predictAllModels(inputs: FeatureInputs): SingleModelPrediction[] {
  const rawVec = FEAT_ORDER.map((k) => inputs[k]);
  const { executableModels, baselineModels, optimization } = TASK2_DATA;

  const lrRaw = predictLinearScaled(rawVec, executableModels.linear);
  const ridgeRaw = predictLinearScaled(rawVec, executableModels.ridge);
  const dtRaw = predictTreeNode(executableModels.decisionTreeBase, rawVec);
  const dtOptRaw = predictTreeNode(executableModels.decisionTreeOpt, rawVec);

  const lrMeta = baselineModels.find((m) => m.key === 'linear')!;
  const ridgeMeta = baselineModels.find((m) => m.key === 'ridge')!;
  const dtMeta = baselineModels.find((m) => m.key === 'decision_tree')!;

  const clamp = (v: number) => Math.max(0.15, v);

  return [
    {
      key: 'linear',
      name: 'Linear Regression',
      raw100k: lrRaw,
      clamped100k: clamp(lrRaw),
      usd: clamp(lrRaw) * 100000,
      rmse: lrMeta.testMetrics.rmse,
      r2: lrMeta.testMetrics.r2,
      params: lrMeta.params,
      description: 'Baseline OLS plane using StandardScaler-transformed predictors.',
    },
    {
      key: 'ridge',
      name: 'Ridge Regression',
      raw100k: ridgeRaw,
      clamped100k: clamp(ridgeRaw),
      usd: clamp(ridgeRaw) * 100000,
      rmse: ridgeMeta.testMetrics.rmse,
      r2: ridgeMeta.testMetrics.r2,
      params: ridgeMeta.params,
      description: 'L2-regularized linear regression controlling large correlated weights.',
    },
    {
      key: 'decision_tree',
      name: 'Decision Tree Regressor',
      raw100k: dtRaw,
      clamped100k: clamp(dtRaw),
      usd: clamp(dtRaw) * 100000,
      rmse: dtMeta.testMetrics.rmse,
      r2: dtMeta.testMetrics.r2,
      params: dtMeta.params,
      description: 'Non-linear CART tree (max_depth=5) requiring no feature scaling.',
    },
    {
      key: 'decision_tree_opt',
      name: 'Decision Tree (Optimized)',
      raw100k: dtOptRaw,
      clamped100k: clamp(dtOptRaw),
      usd: clamp(dtOptRaw) * 100000,
      rmse: optimization.dtOptModel.testMetrics.rmse,
      r2: optimization.dtOptModel.testMetrics.r2,
      params: `depth=${optimization.bestDtParams.maxDepth}, split=${optimization.bestDtParams.minSamplesSplit}, leaf=${optimization.bestDtParams.minSamplesLeaf}`,
      description: '5-fold CV tuned tree capturing fine-grained California micro-markets.',
    },
  ];
}

export function resolveSelectedModel(
  allPreds: SingleModelPrediction[],
  choice: ModelChoiceKey
): SingleModelPrediction {
  if (choice === 'auto') {
    return allPreds.find((p) => p.key === 'decision_tree_opt') ?? allPreds[0];
  }
  return allPreds.find((p) => p.key === choice) ?? allPreds[0];
}

export interface RangeWarning {
  feature: FeatureKey;
  value: number;
  min: number;
  max: number;
  message: string;
}

export function validateInputsAgainstTraining(inputs: FeatureInputs): RangeWarning[] {
  const warnings: RangeWarning[] = [];
  const { trainMins, trainMaxs } = TASK2_DATA.scaler;

  FEAT_ORDER.forEach((feat, j) => {
    const val = inputs[feat];
    if (!Number.isFinite(val)) {
      warnings.push({
        feature: feat,
        value: val,
        min: trainMins[j],
        max: trainMaxs[j],
        message: `${feat} must be a valid finite number.`,
      });
      return;
    }
    if (
      (feat === 'MedInc' ||
        feat === 'HouseAge' ||
        feat === 'AveRooms' ||
        feat === 'AveBedrms' ||
        feat === 'Population' ||
        feat === 'AveOccup') &&
      val < 0
    ) {
      warnings.push({
        feature: feat,
        value: val,
        min: trainMins[j],
        max: trainMaxs[j],
        message: `${feat} cannot be negative.`,
      });
      return;
    }
    if (val < trainMins[j] || val > trainMaxs[j]) {
      warnings.push({
        feature: feat,
        value: val,
        min: trainMins[j],
        max: trainMaxs[j],
        message: `${feat} (${val}) is outside the training range [${trainMins[j].toFixed(2)}, ${trainMaxs[j].toFixed(2)}].`,
      });
    }
  });

  return warnings;
}

export function getScaledPreview(inputs: FeatureInputs): Array<{
  feature: FeatureKey;
  raw: number;
  mean: number;
  std: number;
  z: number;
}> {
  const { means, stds } = TASK2_DATA.scaler;
  return FEAT_ORDER.map((feat, j) => ({
    feature: feat,
    raw: inputs[feat],
    mean: means[j],
    std: stds[j],
    z: (inputs[feat] - means[j]) / stds[j],
  }));
}
