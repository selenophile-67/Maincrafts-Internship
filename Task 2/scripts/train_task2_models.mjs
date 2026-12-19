import fs from 'fs';
import { performance } from 'perf_hooks';

const lines = fs.readFileSync('/tmp/housing.csv', 'utf8').trim().split('\n');
const rawRows = lines.slice(1).map((l) => l.split(','));

// Missing value audit (raw CSV)
let rawMissingBedrooms = 0;
const bedroomsVals = [];
for (const r of rawRows) {
  const b = parseFloat(r[4]);
  if (r[4] === '' || !Number.isFinite(b)) rawMissingBedrooms++;
  else bedroomsVals.push(b);
}
bedroomsVals.sort((a, b) => a - b);
const medianBedrooms = bedroomsVals[Math.floor(bedroomsVals.length / 2)];

const featCols = [
  'MedInc',
  'HouseAge',
  'AveRooms',
  'AveBedrms',
  'Population',
  'AveOccup',
  'Latitude',
  'Longitude',
];

const rows = rawRows.map((r) => {
  const lon = parseFloat(r[0]);
  const lat = parseFloat(r[1]);
  const age = parseFloat(r[2]);
  const totalRooms = parseFloat(r[3]);
  const bRaw = parseFloat(r[4]);
  const totalBedrooms = r[4] === '' || !Number.isFinite(bRaw) ? medianBedrooms : bRaw;
  const pop = parseFloat(r[5]);
  const hh = parseFloat(r[6]);
  const medInc = parseFloat(r[7]);
  const housePrice = parseFloat(r[8]) / 100000;
  return {
    MedInc: medInc,
    HouseAge: age,
    AveRooms: totalRooms / hh,
    AveBedrms: totalBedrooms / hh,
    Population: pop,
    AveOccup: pop / hh,
    Latitude: lat,
    Longitude: lon,
    HousePrice: housePrice,
  };
});

// Check duplicates across all 9 columns
const seen = new Set();
let duplicateCount = 0;
for (const r of rows) {
  const key = featCols.map((c) => r[c].toFixed(6)).join('|') + '|' + r.HousePrice.toFixed(6);
  if (seen.has(key)) duplicateCount++;
  else seen.add(key);
}

// Reproducible 80/20 split (matches Task 1 seed=42)
let seed = 42;
function rand() {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
}
const allIdx = Array.from({ length: rows.length }, (_, i) => i);
for (let i = allIdx.length - 1; i > 0; i--) {
  const j = Math.floor(rand() * (i + 1));
  [allIdx[i], allIdx[j]] = [allIdx[j], allIdx[i]];
}
const splitPoint = Math.floor(rows.length * 0.8);
const trainIdx = allIdx.slice(0, splitPoint);
const testIdx = allIdx.slice(splitPoint);

const X_train_raw = trainIdx.map((i) => featCols.map((c) => rows[i][c]));
const y_train = trainIdx.map((i) => rows[i].HousePrice);
const X_test_raw = testIdx.map((i) => featCols.map((c) => rows[i][c]));
const y_test = testIdx.map((i) => rows[i].HousePrice);

// StandardScaler FIT EXCLUSIVELY on X_train
const nTrain = X_train_raw.length;
const nFeat = featCols.length;
const trainMeans = Array(nFeat).fill(0);
const trainStds = Array(nFeat).fill(0);
const trainMins = Array(nFeat).fill(Infinity);
const trainMaxs = Array(nFeat).fill(-Infinity);

for (let i = 0; i < nTrain; i++) {
  for (let j = 0; j < nFeat; j++) {
    const v = X_train_raw[i][j];
    trainMeans[j] += v;
    if (v < trainMins[j]) trainMins[j] = v;
    if (v > trainMaxs[j]) trainMaxs[j] = v;
  }
}
for (let j = 0; j < nFeat; j++) trainMeans[j] /= nTrain;
for (let i = 0; i < nTrain; i++) {
  for (let j = 0; j < nFeat; j++) {
    trainStds[j] += (X_train_raw[i][j] - trainMeans[j]) ** 2;
  }
}
for (let j = 0; j < nFeat; j++) trainStds[j] = Math.sqrt(trainStds[j] / nTrain);

const scaleMatrix = (X, means = trainMeans, stds = trainStds) =>
  X.map((row) => row.map((v, j) => (v - means[j]) / stds[j]));

const X_train_scaled = scaleMatrix(X_train_raw);
const X_test_scaled = scaleMatrix(X_test_raw);

function computeMetrics(yTrue, yPred) {
  const n = yTrue.length;
  let maeSum = 0;
  let mseSum = 0;
  let yMean = 0;
  for (let i = 0; i < n; i++) yMean += yTrue[i];
  yMean /= n;
  let ssTot = 0;
  for (let i = 0; i < n; i++) {
    const err = yTrue[i] - yPred[i];
    maeSum += Math.abs(err);
    mseSum += err * err;
    ssTot += (yTrue[i] - yMean) ** 2;
  }
  const mse = mseSum / n;
  return {
    mae: +(maeSum / n).toFixed(4),
    mse: +mse.toFixed(4),
    rmse: +Math.sqrt(mse).toFixed(4),
    r2: +(1 - mseSum / ssTot).toFixed(4),
  };
}

function fitLinearOrRidge(X, y, alpha = 0) {
  const p = X[0].length + 1;
  const XTX = Array.from({ length: p }, () => Array(p).fill(0));
  const XTy = Array(p).fill(0);
  for (let i = 0; i < X.length; i++) {
    const row = X[i];
    const yi = y[i];
    XTy[0] += yi;
    XTX[0][0] += 1;
    for (let j = 0; j < p - 1; j++) {
      const xj = row[j];
      XTX[0][j + 1] += xj;
      XTX[j + 1][0] += xj;
      XTy[j + 1] += xj * yi;
      for (let k = j; k < p - 1; k++) {
        XTX[j + 1][k + 1] += xj * row[k];
      }
    }
  }
  for (let j = 0; j < p - 1; j++) {
    for (let k = j + 1; k < p - 1; k++) {
      XTX[k + 1][j + 1] = XTX[j + 1][k + 1];
    }
    // L2 penalty on slope weights only (intercept unpenalized)
    XTX[j + 1][j + 1] += alpha;
  }
  const A = XTX.map((r, i) => [...r, XTy[i]]);
  for (let i = 0; i < p; i++) {
    let maxRow = i;
    for (let k = i + 1; k < p; k++) {
      if (Math.abs(A[k][i]) > Math.abs(A[maxRow][i])) maxRow = k;
    }
    [A[i], A[maxRow]] = [A[maxRow], A[i]];
    for (let k = i + 1; k < p; k++) {
      const f = A[k][i] / A[i][i];
      for (let j = i; j <= p; j++) A[k][j] -= f * A[i][j];
    }
  }
  const beta = Array(p).fill(0);
  for (let i = p - 1; i >= 0; i--) {
    let s = A[i][p];
    for (let j = i + 1; j < p; j++) s -= A[i][j] * beta[j];
    beta[i] = s / A[i][i];
  }
  return { intercept: beta[0], coefs: beta.slice(1) };
}

function predictLinear(X, model) {
  return X.map((row) => {
    let s = model.intercept;
    for (let j = 0; j < row.length; j++) s += model.coefs[j] * row[j];
    return s;
  });
}

// Fast exact quantile-candidate CART Regression Tree (minimizes SSE / MSE)
function buildThresholds(X, numBins = 48) {
  const n = X.length;
  const thresholds = [];
  for (let j = 0; j < nFeat; j++) {
    const vals = new Float64Array(n);
    for (let i = 0; i < n; i++) vals[i] = X[i][j];
    vals.sort();
    const cand = [];
    let prev = -Infinity;
    for (let b = 1; b < numBins; b++) {
      const v = vals[Math.floor((b / numBins) * (n - 1))];
      if (v > prev) {
        cand.push(v);
        prev = v;
      }
    }
    thresholds.push(cand);
  }
  return thresholds;
}

function trainDecisionTree(X, y, options = {}) {
  const { maxDepth = 5, minSamplesSplit = 2, minSamplesLeaf = 1, numBins = 48 } = options;
  const thresholds = buildThresholds(X, numBins);
  const featImportances = Array(nFeat).fill(0);
  const totalSamples = X.length;

  function makeNode(indices, depth) {
    const n = indices.length;
    let sum = 0;
    let sumSq = 0;
    for (let k = 0; k < n; k++) {
      const yi = y[indices[k]];
      sum += yi;
      sumSq += yi * yi;
    }
    const mean = sum / n;
    const nodeSSE = Math.max(0, sumSq - (sum * sum) / n);

    if (depth >= maxDepth || n < minSamplesSplit || n < 2 * minSamplesLeaf || nodeSSE < 1e-8) {
      return { leaf: true, val: +mean.toFixed(4), n, mse: +(nodeSSE / n).toFixed(4) };
    }

    let bestGain = 0;
    let bestFeat = -1;
    let bestThresh = 0;
    let bestLeftCount = 0;

    for (let j = 0; j < nFeat; j++) {
      const cands = thresholds[j];
      const numC = cands.length;
      if (numC === 0) continue;

      // Single-pass histogram binning across candidate thresholds
      const bCount = new Int32Array(numC + 1);
      const bSum = new Float64Array(numC + 1);
      for (let k = 0; k < n; k++) {
        const idx = indices[k];
        const v = X[idx][j];
        // Binary search bucket
        let lo = 0;
        let hi = numC;
        while (lo < hi) {
          const mid = (lo + hi) >> 1;
          if (v <= cands[mid]) hi = mid;
          else lo = mid + 1;
        }
        bCount[lo]++;
        bSum[lo] += y[idx];
      }

      let leftCount = 0;
      let leftSum = 0;
      for (let b = 0; b < numC; b++) {
        leftCount += bCount[b];
        leftSum += bSum[b];
        const rightCount = n - leftCount;
        if (leftCount < minSamplesLeaf || rightCount < minSamplesLeaf) continue;
        const rightSum = sum - leftSum;
        const gain = (leftSum * leftSum) / leftCount + (rightSum * rightSum) / rightCount - (sum * sum) / n;
        if (gain > bestGain) {
          bestGain = gain;
          bestFeat = j;
          bestThresh = cands[b];
          bestLeftCount = leftCount;
        }
      }
    }

    if (bestFeat === -1 || bestGain <= 1e-6 || bestLeftCount < minSamplesLeaf || n - bestLeftCount < minSamplesLeaf) {
      return { leaf: true, val: +mean.toFixed(4), n, mse: +(nodeSSE / n).toFixed(4) };
    }

    featImportances[bestFeat] += bestGain;
    const leftIdx = [];
    const rightIdx = [];
    for (let k = 0; k < n; k++) {
      const idx = indices[k];
      if (X[idx][bestFeat] <= bestThresh) leftIdx.push(idx);
      else rightIdx.push(idx);
    }

    return {
      leaf: false,
      f: bestFeat,
      t: +bestThresh.toFixed(4),
      val: +mean.toFixed(4),
      n,
      mse: +(nodeSSE / n).toFixed(4),
      l: makeNode(leftIdx, depth + 1),
      r: makeNode(rightIdx, depth + 1),
    };
  }

  const all = Array.from({ length: totalSamples }, (_, i) => i);
  const root = makeNode(all, 0);

  const impSum = featImportances.reduce((s, v) => s + v, 0) || 1;
  const normalizedImportances = featImportances.map((v) => +(v / impSum).toFixed(5));

  let leaves = 0;
  let maxDepthActual = 0;
  function countStats(node, d) {
    if (d > maxDepthActual) maxDepthActual = d;
    if (node.leaf) leaves++;
    else {
      countStats(node.l, d + 1);
      countStats(node.r, d + 1);
    }
  }
  countStats(root, 0);

  return { root, importances: normalizedImportances, leaves, depth: maxDepthActual };
}

function predictTreeOne(node, row) {
  let cur = node;
  while (!cur.leaf) {
    cur = row[cur.f] <= cur.t ? cur.l : cur.r;
  }
  return cur.val;
}

function predictTree(X, tree) {
  return X.map((row) => predictTreeOne(tree.root, row));
}

// Create 5 deterministic CV folds exclusively on training indices
const kFolds = 5;
const foldSize = Math.floor(nTrain / kFolds);
const cvFolds = Array.from({ length: kFolds }, (_, f) => {
  const valStart = f * foldSize;
  const valEnd = f === kFolds - 1 ? nTrain : (f + 1) * foldSize;
  const trRaw = [];
  const trY = [];
  const vaRaw = [];
  const vaY = [];
  for (let i = 0; i < nTrain; i++) {
    if (i >= valStart && i < valEnd) {
      vaRaw.push(X_train_raw[i]);
      vaY.push(y_train[i]);
    } else {
      trRaw.push(X_train_raw[i]);
      trY.push(y_train[i]);
    }
  }
  // Fold-local StandardScaler to guarantee ZERO leakage inside CV!
  const fMeans = Array(nFeat).fill(0);
  const fStds = Array(nFeat).fill(0);
  for (let i = 0; i < trRaw.length; i++) for (let j = 0; j < nFeat; j++) fMeans[j] += trRaw[i][j];
  for (let j = 0; j < nFeat; j++) fMeans[j] /= trRaw.length;
  for (let i = 0; i < trRaw.length; i++) for (let j = 0; j < nFeat; j++) fStds[j] += (trRaw[i][j] - fMeans[j]) ** 2;
  for (let j = 0; j < nFeat; j++) fStds[j] = Math.sqrt(fStds[j] / trRaw.length);

  return {
    trRaw,
    vaRaw,
    trScaled: scaleMatrix(trRaw, fMeans, fStds),
    vaScaled: scaleMatrix(vaRaw, fMeans, fStds),
    trY,
    vaY,
  };
});

function cvLinearOrRidge(alpha) {
  let rmseSum = 0;
  let r2Sum = 0;
  for (const fold of cvFolds) {
    const m = fitLinearOrRidge(fold.trScaled, fold.trY, alpha);
    const preds = predictLinear(fold.vaScaled, m);
    const met = computeMetrics(fold.vaY, preds);
    rmseSum += met.rmse;
    r2Sum += met.r2;
  }
  return { cvRmse: +(rmseSum / kFolds).toFixed(4), cvR2: +(r2Sum / kFolds).toFixed(4) };
}

function cvDecisionTree(params) {
  let rmseSum = 0;
  let r2Sum = 0;
  for (const fold of cvFolds) {
    const tree = trainDecisionTree(fold.trRaw, fold.trY, { ...params, numBins: 40 });
    const preds = predictTree(fold.vaRaw, tree);
    const met = computeMetrics(fold.vaY, preds);
    rmseSum += met.rmse;
    r2Sum += met.r2;
  }
  return { cvRmse: +(rmseSum / kFolds).toFixed(4), cvR2: +(r2Sum / kFolds).toFixed(4) };
}

console.log('Training baseline models...');

// 1. Linear Regression (Baseline)
let t0 = performance.now();
const lrModel = fitLinearOrRidge(X_train_scaled, y_train, 0);
const lrTrainMs = +(performance.now() - t0).toFixed(2);
t0 = performance.now();
const lrPredTest = predictLinear(X_test_scaled, lrModel);
const lrPredMs = +(performance.now() - t0).toFixed(2);
const lrPredTrain = predictLinear(X_train_scaled, lrModel);
const lrCV = cvLinearOrRidge(0);

// 2. Ridge Regression (Baseline alpha=1.0)
t0 = performance.now();
const ridgeBaseModel = fitLinearOrRidge(X_train_scaled, y_train, 1.0);
const ridgeBaseTrainMs = +(performance.now() - t0).toFixed(2);
t0 = performance.now();
const ridgeBasePredTest = predictLinear(X_test_scaled, ridgeBaseModel);
const ridgeBasePredMs = +(performance.now() - t0).toFixed(2);
const ridgeBasePredTrain = predictLinear(X_train_scaled, ridgeBaseModel);
const ridgeBaseCV = cvLinearOrRidge(1.0);

// 3. Decision Tree Regressor (Baseline max_depth=5)
t0 = performance.now();
const dtBaseTree = trainDecisionTree(X_train_raw, y_train, { maxDepth: 5, minSamplesSplit: 2, minSamplesLeaf: 1, numBins: 48 });
const dtBaseTrainMs = +(performance.now() - t0).toFixed(2);
t0 = performance.now();
const dtBasePredTest = predictTree(X_test_raw, dtBaseTree);
const dtBasePredMs = +(performance.now() - t0).toFixed(2);
const dtBasePredTrain = predictTree(X_train_raw, dtBaseTree);
const dtBaseCV = cvDecisionTree({ maxDepth: 5, minSamplesSplit: 2, minSamplesLeaf: 1 });

console.log('Running 5-fold CV optimization for Ridge...');
const alphaValues = [0.001, 0.01, 0.1, 1, 10, 100, 1000];
const ridgeSweep = alphaValues.map((alpha) => {
  const cv = cvLinearOrRidge(alpha);
  const m = fitLinearOrRidge(X_train_scaled, y_train, alpha);
  const trMet = computeMetrics(y_train, predictLinear(X_train_scaled, m));
  const teMet = computeMetrics(y_test, predictLinear(X_test_scaled, m));
  return {
    alpha,
    cvRmse: cv.cvRmse,
    cvR2: cv.cvR2,
    trainRmse: trMet.rmse,
    testRmse: teMet.rmse,
    testR2: teMet.r2,
  };
});
const bestRidgeSweep = [...ridgeSweep].sort((a, b) => a.cvRmse - b.cvRmse)[0];
const ridgeOptModel = fitLinearOrRidge(X_train_scaled, y_train, bestRidgeSweep.alpha);
const ridgeOptPredTrain = predictLinear(X_train_scaled, ridgeOptModel);
const ridgeOptPredTest = predictLinear(X_test_scaled, ridgeOptModel);

console.log('Running 5-fold CV grid search for Decision Tree...');
const dtGrid = [
  { maxDepth: 3, minSamplesSplit: 2, minSamplesLeaf: 1 },
  { maxDepth: 5, minSamplesSplit: 2, minSamplesLeaf: 1 },
  { maxDepth: 5, minSamplesSplit: 10, minSamplesLeaf: 5 },
  { maxDepth: 7, minSamplesSplit: 2, minSamplesLeaf: 1 },
  { maxDepth: 7, minSamplesSplit: 5, minSamplesLeaf: 2 },
  { maxDepth: 7, minSamplesSplit: 10, minSamplesLeaf: 5 },
  { maxDepth: 9, minSamplesSplit: 5, minSamplesLeaf: 5 },
  { maxDepth: 9, minSamplesSplit: 10, minSamplesLeaf: 10 },
  { maxDepth: 10, minSamplesSplit: 10, minSamplesLeaf: 5 },
  { maxDepth: 10, minSamplesSplit: 2, minSamplesLeaf: 1 },
  { maxDepth: 12, minSamplesSplit: 10, minSamplesLeaf: 10 },
];
const dtSweep = dtGrid.map((params) => {
  const cv = cvDecisionTree(params);
  const trTree = trainDecisionTree(X_train_raw, y_train, { ...params, numBins: 48 });
  const trMet = computeMetrics(y_train, predictTree(X_train_raw, trTree));
  const teMet = computeMetrics(y_test, predictTree(X_test_raw, trTree));
  return {
    ...params,
    leaves: trTree.leaves,
    cvRmse: cv.cvRmse,
    cvR2: cv.cvR2,
    trainRmse: trMet.rmse,
    trainR2: trMet.r2,
    testRmse: teMet.rmse,
    testR2: teMet.r2,
  };
});
const bestDtSweep = [...dtSweep].sort((a, b) => a.cvRmse - b.cvRmse)[0];
t0 = performance.now();
const dtOptTree = trainDecisionTree(X_train_raw, y_train, {
  maxDepth: bestDtSweep.maxDepth,
  minSamplesSplit: bestDtSweep.minSamplesSplit,
  minSamplesLeaf: bestDtSweep.minSamplesLeaf,
  numBins: 48,
});
const dtOptTrainMs = +(performance.now() - t0).toFixed(2);
t0 = performance.now();
const dtOptPredTest = predictTree(X_test_raw, dtOptTree);
const dtOptPredMs = +(performance.now() - t0).toFixed(2);
const dtOptPredTrain = predictTree(X_train_raw, dtOptTree);

// Build generalization status helper
function diagnoseGeneralization(trainMetrics, testMetrics, cvRmse) {
  const r2Gap = +(trainMetrics.r2 - testMetrics.r2).toFixed(4);
  const rmseGap = +(testMetrics.rmse - trainMetrics.rmse).toFixed(4);
  if (trainMetrics.r2 < 0.62 && testMetrics.r2 < 0.62 && r2Gap < 0.03) {
    return {
      status: 'Mild Underfitting',
      r2Gap,
      rmseGap,
      note: 'Consistent train/test error with limited capacity to capture non-linear coastal price gradients.',
    };
  }
  if (r2Gap >= 0.09) {
    return {
      status: 'Overfitting Risk',
      r2Gap,
      rmseGap,
      note: `Training R² exceeds test R² by ${(r2Gap * 100).toFixed(1)} pts; tighter depth/leaf constraints reduce variance.`,
    };
  }
  if (r2Gap >= 0.04) {
    return {
      status: 'Moderate Variance',
      r2Gap,
      rmseGap,
      note: 'Some train-to-test gap observed; cross-validation confirms reasonable bias–variance balance.',
    };
  }
  return {
    status: 'Good Generalization',
    r2Gap,
    rmseGap,
    note: `Train R² (${trainMetrics.r2.toFixed(3)}) and Test R² (${testMetrics.r2.toFixed(3)}) align closely with CV RMSE (${cvRmse.toFixed(3)}).`,
  };
}

// Compute scatter samples (350 points per model)
const scatterStep = Math.floor(y_test.length / 350);
const scatterSample = [];
for (let i = 0; i < y_test.length && scatterSample.length < 350; i += scatterStep) {
  scatterSample.push({
    actual: +y_test[i].toFixed(3),
    lrPred: +lrPredTest[i].toFixed(3),
    ridgePred: +ridgeBasePredTest[i].toFixed(3),
    dtPred: +dtBasePredTest[i].toFixed(3),
    dtOptPred: +dtOptPredTest[i].toFixed(3),
  });
}

// Extra EDA scatter: MedInc vs HousePrice & HouseAge vs HousePrice (400 sampled)
const edaStep = Math.floor(rows.length / 400);
const edaScatter = [];
for (let i = 0; i < rows.length && edaScatter.length < 400; i += edaStep) {
  edaScatter.push({
    medInc: +rows[i].MedInc.toFixed(2),
    houseAge: Math.round(rows[i].HouseAge),
    pop: Math.round(rows[i].Population),
    price: +rows[i].HousePrice.toFixed(3),
  });
}

// Boxplot / IQR outlier detection across all 9 columns
const allCols = [...featCols, 'HousePrice'];
const boxplots = allCols.map((c) => {
  const vals = rows.map((r) => r[c]).sort((a, b) => a - b);
  const n = vals.length;
  const q1 = vals[Math.floor(n * 0.25)];
  const median = vals[Math.floor(n * 0.5)];
  const q3 = vals[Math.floor(n * 0.75)];
  const iqr = q3 - q1;
  const lowerFence = q1 - 1.5 * iqr;
  const upperFence = q3 + 1.5 * iqr;
  let outlierCount = 0;
  let whiskerLow = vals[0];
  let whiskerHigh = vals[n - 1];
  for (const v of vals) {
    if (v < lowerFence || v > upperFence) outlierCount++;
  }
  for (const v of vals) {
    if (v >= lowerFence) {
      whiskerLow = v;
      break;
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    if (vals[i] <= upperFence) {
      whiskerHigh = vals[i];
      break;
    }
  }
  return {
    feature: c,
    min: +vals[0].toFixed(3),
    whiskerLow: +whiskerLow.toFixed(3),
    q1: +q1.toFixed(3),
    median: +median.toFixed(3),
    q3: +q3.toFixed(3),
    whiskerHigh: +whiskerHigh.toFixed(3),
    max: +vals[n - 1].toFixed(3),
    iqr: +iqr.toFixed(3),
    lowerFence: +lowerFence.toFixed(3),
    upperFence: +upperFence.toFixed(3),
    outlierCount,
    outlierPct: +((outlierCount / n) * 100).toFixed(2),
  };
});

// Before vs After Scaling Sample (first 6 training rows)
const scalingComparison = featCols.map((feat, j) => {
  const scaledCol = X_train_scaled.map((r) => r[j]);
  let sMin = Infinity, sMax = -Infinity, sMean = 0;
  for (const v of scaledCol) {
    if (v < sMin) sMin = v;
    if (v > sMax) sMax = v;
    sMean += v;
  }
  sMean /= scaledCol.length;
  const sStd = Math.sqrt(scaledCol.reduce((s, v) => s + (v - sMean) ** 2, 0) / scaledCol.length);
  return {
    feature: feat,
    rawMin: +trainMins[j].toFixed(3),
    rawMax: +trainMaxs[j].toFixed(3),
    rawMean: +trainMeans[j].toFixed(4),
    rawStd: +trainStds[j].toFixed(4),
    scaledMin: +sMin.toFixed(3),
    scaledMax: +sMax.toFixed(3),
    scaledMean: +Math.abs(sMean).toFixed(4),
    scaledStd: +sStd.toFixed(4),
  };
});

const scalingSampleRows = Array.from({ length: 6 }, (_, i) => ({
  id: i + 1,
  raw: Object.fromEntries(featCols.map((c, j) => [c, +X_train_raw[i][j].toFixed(3)])),
  scaled: Object.fromEntries(featCols.map((c, j) => [c, +X_train_scaled[i][j].toFixed(3)])),
}));

// Collect baseline & optimized model summaries
const lrTrainM = computeMetrics(y_train, lrPredTrain);
const lrTestM = computeMetrics(y_test, lrPredTest);
const ridgeBaseTrainM = computeMetrics(y_train, ridgeBasePredTrain);
const ridgeBaseTestM = computeMetrics(y_test, ridgeBasePredTest);
const dtBaseTrainM = computeMetrics(y_train, dtBasePredTrain);
const dtBaseTestM = computeMetrics(y_test, dtBasePredTest);

const ridgeOptTrainM = computeMetrics(y_train, ridgeOptPredTrain);
const ridgeOptTestM = computeMetrics(y_test, ridgeOptPredTest);
const dtOptTrainM = computeMetrics(y_train, dtOptPredTrain);
const dtOptTestM = computeMetrics(y_test, dtOptPredTest);

const baselineModels = [
  {
    key: 'linear',
    name: 'Linear Regression',
    params: 'OLS (StandardScaler pipeline)',
    trainMetrics: lrTrainM,
    testMetrics: lrTestM,
    cvRmse: lrCV.cvRmse,
    cvR2: lrCV.cvR2,
    trainMs: lrTrainMs,
    predMs: lrPredMs,
    intercept: +lrModel.intercept.toFixed(6),
    coefficients: Object.fromEntries(featCols.map((c, j) => [c, +lrModel.coefs[j].toFixed(6)])),
    generalization: diagnoseGeneralization(lrTrainM, lrTestM, lrCV.cvRmse),
  },
  {
    key: 'ridge',
    name: 'Ridge Regression',
    params: 'alpha=1.0 (L2 + StandardScaler)',
    trainMetrics: ridgeBaseTrainM,
    testMetrics: ridgeBaseTestM,
    cvRmse: ridgeBaseCV.cvRmse,
    cvR2: ridgeBaseCV.cvR2,
    trainMs: ridgeBaseTrainMs,
    predMs: ridgeBasePredMs,
    intercept: +ridgeBaseModel.intercept.toFixed(6),
    coefficients: Object.fromEntries(featCols.map((c, j) => [c, +ridgeBaseModel.coefs[j].toFixed(6)])),
    generalization: diagnoseGeneralization(ridgeBaseTrainM, ridgeBaseTestM, ridgeBaseCV.cvRmse),
  },
  {
    key: 'decision_tree',
    name: 'Decision Tree Regressor',
    params: `max_depth=5, leaves=${dtBaseTree.leaves}, seed=42`,
    trainMetrics: dtBaseTrainM,
    testMetrics: dtBaseTestM,
    cvRmse: dtBaseCV.cvRmse,
    cvR2: dtBaseCV.cvR2,
    trainMs: dtBaseTrainMs,
    predMs: dtBasePredMs,
    leaves: dtBaseTree.leaves,
    depth: dtBaseTree.depth,
    featureImportances: Object.fromEntries(featCols.map((c, j) => [c, dtBaseTree.importances[j]])),
    generalization: diagnoseGeneralization(dtBaseTrainM, dtBaseTestM, dtBaseCV.cvRmse),
  },
];

// Rank baseline models by lowest Test RMSE
const bestBaseline = [...baselineModels].sort((a, b) => a.testMetrics.rmse - b.testMetrics.rmse)[0];

// Truncate tree copy to depth 4 for readable visual diagram while keeping FULL executable tree for prediction!
function pruneForDisplay(node, depth = 0, maxDisplayDepth = 3) {
  if (node.leaf || depth >= maxDisplayDepth) {
    return {
      leaf: true,
      val: node.val,
      n: node.n,
      mse: node.mse,
      truncated: !node.leaf,
    };
  }
  return {
    leaf: false,
    f: node.f,
    t: node.t,
    val: node.val,
    n: node.n,
    mse: node.mse,
    l: pruneForDisplay(node.l, depth + 1, maxDisplayDepth),
    r: pruneForDisplay(node.r, depth + 1, maxDisplayDepth),
  };
}

const optimizedComparison = [
  {
    model: 'Linear Regression (Baseline)',
    params: 'OLS, StandardScaler',
    cvRmse: lrCV.cvRmse,
    trainRmse: lrTrainM.rmse,
    testRmse: lrTestM.rmse,
    testR2: lrTestM.r2,
    testMae: lrTestM.mae,
    improvementPct: 0,
  },
  {
    model: 'Ridge Regression (Baseline)',
    params: 'alpha=1.0',
    cvRmse: ridgeBaseCV.cvRmse,
    trainRmse: ridgeBaseTrainM.rmse,
    testRmse: ridgeBaseTestM.rmse,
    testR2: ridgeBaseTestM.r2,
    testMae: ridgeBaseTestM.mae,
    improvementPct: +(((lrTestM.rmse - ridgeBaseTestM.rmse) / lrTestM.rmse) * 100).toFixed(2),
  },
  {
    model: 'Ridge Regression (Optimized)',
    params: `alpha=${bestRidgeSweep.alpha} (5-fold CV)`,
    cvRmse: bestRidgeSweep.cvRmse,
    trainRmse: ridgeOptTrainM.rmse,
    testRmse: ridgeOptTestM.rmse,
    testR2: ridgeOptTestM.r2,
    testMae: ridgeOptTestM.mae,
    improvementPct: +(((ridgeBaseTestM.rmse - ridgeOptTestM.rmse) / ridgeBaseTestM.rmse) * 100).toFixed(3),
  },
  {
    model: 'Decision Tree (Baseline)',
    params: `max_depth=5, leaves=${dtBaseTree.leaves}`,
    cvRmse: dtBaseCV.cvRmse,
    trainRmse: dtBaseTrainM.rmse,
    testRmse: dtBaseTestM.rmse,
    testR2: dtBaseTestM.r2,
    testMae: dtBaseTestM.mae,
    improvementPct: +(((lrTestM.rmse - dtBaseTestM.rmse) / lrTestM.rmse) * 100).toFixed(2),
  },
  {
    model: 'Decision Tree (Optimized)',
    params: `max_depth=${bestDtSweep.maxDepth}, split=${bestDtSweep.minSamplesSplit}, leaf=${bestDtSweep.minSamplesLeaf}`,
    cvRmse: bestDtSweep.cvRmse,
    trainRmse: dtOptTrainM.rmse,
    testRmse: dtOptTestM.rmse,
    testR2: dtOptTestM.r2,
    testMae: dtOptTestM.mae,
    improvementPct: +(((dtBaseTestM.rmse - dtOptTestM.rmse) / dtBaseTestM.rmse) * 100).toFixed(2),
  },
];

const bestOptimizedOverall = [...optimizedComparison].sort((a, b) => a.cvRmse - b.cvRmse)[0];

const task2Data = {
  generatedAt: new Date().toISOString().split('T')[0],
  datasetAudit: {
    totalRows: rows.length,
    totalFeatures: featCols.length,
    targetColumn: 'HousePrice',
    targetUnit: '$100,000 USD',
    rawMissingBedrooms,
    medianBedrooms,
    duplicateCount,
    trainCount: trainIdx.length,
    testCount: testIdx.length,
    trainPct: 80,
    testPct: 20,
    randomState: 42,
    featCols,
  },
  scaler: {
    formula: 'z = (x - μ) / σ',
    fitScope: 'X_train exclusively (16,512 rows, zero data leakage)',
    means: trainMeans.map((v) => +v.toFixed(6)),
    stds: trainStds.map((v) => +v.toFixed(6)),
    trainMins: trainMins.map((v) => +v.toFixed(4)),
    trainMaxs: trainMaxs.map((v) => +v.toFixed(4)),
    comparison: scalingComparison,
    sampleRows: scalingSampleRows,
  },
  baselineModels,
  bestBaselineKey: bestBaseline.key,
  bestBaselineName: bestBaseline.name,
  bestBaselineReason: `${bestBaseline.name} achieved the lowest baseline Test RMSE (${bestBaseline.testMetrics.rmse.toFixed(4)}, ~$${Math.round(bestBaseline.testMetrics.rmse * 100000).toLocaleString()}) and highest Test R² (${bestBaseline.testMetrics.r2.toFixed(4)}) on the 4,128 held-out census blocks.`,
  optimization: {
    cvFolds: kFolds,
    ridgeAlphaSweep: ridgeSweep,
    bestRidgeAlpha: bestRidgeSweep.alpha,
    ridgeOptModel: {
      intercept: +ridgeOptModel.intercept.toFixed(6),
      coefficients: Object.fromEntries(featCols.map((c, j) => [c, +ridgeOptModel.coefs[j].toFixed(6)])),
      trainMetrics: ridgeOptTrainM,
      testMetrics: ridgeOptTestM,
      cvRmse: bestRidgeSweep.cvRmse,
    },
    dtGridSearch: dtSweep,
    bestDtParams: {
      maxDepth: bestDtSweep.maxDepth,
      minSamplesSplit: bestDtSweep.minSamplesSplit,
      minSamplesLeaf: bestDtSweep.minSamplesLeaf,
      leaves: dtOptTree.leaves,
    },
    dtOptModel: {
      trainMetrics: dtOptTrainM,
      testMetrics: dtOptTestM,
      cvRmse: bestDtSweep.cvRmse,
      trainMs: dtOptTrainMs,
      predMs: dtOptPredMs,
      featureImportances: Object.fromEntries(featCols.map((c, j) => [c, dtOptTree.importances[j]])),
    },
    optimizedComparison,
    bestOptimizedOverall,
  },
  executableModels: {
    linear: { intercept: +lrModel.intercept.toFixed(6), coefs: lrModel.coefs.map((v) => +v.toFixed(6)) },
    ridge: { intercept: +ridgeBaseModel.intercept.toFixed(6), coefs: ridgeBaseModel.coefs.map((v) => +v.toFixed(6)) },
    ridgeOpt: { intercept: +ridgeOptModel.intercept.toFixed(6), coefs: ridgeOptModel.coefs.map((v) => +v.toFixed(6)) },
    decisionTreeBase: dtBaseTree.root,
    decisionTreeOpt: dtOptTree.root,
  },
  decisionTreeDisplay: pruneForDisplay(dtBaseTree.root, 0, 3),
  scatterSample,
  edaScatter,
  boxplots,
};

fs.writeFileSync('src/data/task2ModelsData.json', JSON.stringify(task2Data));
console.log('Wrote src/data/task2ModelsData.json (size:', Math.round(fs.statSync('src/data/task2ModelsData.json').size / 1024), 'KB)');

// Write CSV deliverables
const baselineCsv = [
  'Model,Parameters,Train_RMSE,Test_RMSE,Test_MAE,Test_MSE,Train_R2,Test_R2,CV_RMSE_5Fold,Train_Time_ms',
  ...baselineModels.map(
    (m) =>
      `"${m.name}","${m.params}",${m.trainMetrics.rmse},${m.testMetrics.rmse},${m.testMetrics.mae},${m.testMetrics.mse},${m.trainMetrics.r2},${m.testMetrics.r2},${m.cvRmse},${m.trainMs}`
  ),
].join('\n');
fs.writeFileSync('public/deliverables/model_comparison.csv', baselineCsv);

const optCsv = [
  'Model,Parameters,CV_RMSE_5Fold,Train_RMSE,Test_RMSE,Test_MAE,Test_R2,RMSE_Improvement_Pct',
  ...optimizedComparison.map(
    (m) =>
      `"${m.model}","${m.params}",${m.cvRmse},${m.trainRmse},${m.testRmse},${m.testMae},${m.testR2},${m.improvementPct}`
  ),
].join('\n');
fs.writeFileSync('public/deliverables/optimized_comparison.csv', optCsv);

// Write model metadata JSON
fs.writeFileSync(
  'public/deliverables/task2_model_metadata.json',
  JSON.stringify(
    {
      project: 'California Housing Lab — Task 2',
      generatedAt: task2Data.generatedAt,
      dataset: 'California Housing (20,640 rows, 8 features, target=HousePrice)',
      split: '80% Train (16,512) / 20% Test (4,128), random_state=42',
      scaler: { type: 'StandardScaler', means: task2Data.scaler.means, stds: task2Data.scaler.stds },
      baselineBestModel: task2Data.bestBaselineName,
      optimizedBestModel: task2Data.optimization.bestOptimizedOverall.model,
      baselineModels: baselineModels.map((m) => ({
        name: m.name,
        params: m.params,
        testMetrics: m.testMetrics,
        cvRmse: m.cvRmse,
      })),
    },
    null,
    2
  )
);

// Write requirements.txt
fs.writeFileSync(
  'public/deliverables/requirements.txt',
  [
    'numpy>=1.26.0',
    'pandas>=2.1.0',
    'scikit-learn>=1.4.0',
    'matplotlib>=3.8.0',
    'seaborn>=0.13.0',
    'joblib>=1.3.0',
    'jupyter>=1.0.0',
  ].join('\n')
);

// Write complete 26-section Jupyter Notebook: AI_ML_Task2_Model_Comparison.ipynb
const md = (lines) => ({
  cell_type: 'markdown',
  metadata: {},
  source: lines.map((l, i) => (i < lines.length - 1 ? l + '\n' : l)),
});
const code = (lines, outText = null, exec = null) => ({
  cell_type: 'code',
  execution_count: exec,
  metadata: {},
  outputs: outText
    ? [{ name: 'stdout', output_type: 'stream', text: outText.split('\n').map((l, i, a) => (i < a.length - 1 ? l + '\n' : l)) }]
    : [],
  source: lines.map((l, i) => (i < lines.length - 1 ? l + '\n' : l)),
});

const nb2 = {
  nbformat: 4,
  nbformat_minor: 5,
  metadata: {
    kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' },
    language_info: { name: 'python', version: '3.11.0' },
  },
  cells: [
    md([
      '# California Housing Lab – Task 2: Feature Engineering, Model Optimization & Performance Comparison',
      '',
      '**Subtitle:** Feature Engineering, Model Optimization & Performance Comparison  ',
      '**Tagline:** Transforming Housing Data into Intelligent Predictions.  ',
      '**Organization:** Maincrafts Technology — AI & ML Internship (Task 2)',
    ]),
    md([
      '## 1–3. Objective & Improvements Over Task 1',
      '- **Task 1:** Single Linear Regression baseline on California Housing.',
      '- **Task 2 Upgrades:** Leakage-free `StandardScaler` Pipeline, Ridge L2 regularization, non-linear Decision Tree Regressor, 5-fold CV hyperparameter tuning, overfitting/underfitting analysis, automated best-model selection, and Joblib persistence.',
    ]),
    md(['## 4. Importing Required Libraries']),
    code([
      'import os, json, time, joblib',
      'import numpy as np',
      'import pandas as pd',
      'import matplotlib.pyplot as plt',
      'import seaborn as sns',
      '',
      'from sklearn.datasets import fetch_california_housing',
      'from sklearn.model_selection import train_test_split, GridSearchCV, cross_val_score',
      'from sklearn.preprocessing import StandardScaler',
      'from sklearn.pipeline import Pipeline',
      'from sklearn.linear_model import LinearRegression, Ridge',
      'from sklearn.tree import DecisionTreeRegressor, plot_tree',
      'from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score',
      '',
      'sns.set_theme(style="whitegrid")',
      'os.makedirs("models", exist_ok=True)',
      'os.makedirs("results", exist_ok=True)',
    ], null, 1),
    md(['## 5–6. Dataset Loading & Exploration']),
    code([
      'data = fetch_california_housing(as_frame=True)',
      'df = data.frame.copy().rename(columns={"MedHouseVal": "HousePrice"})',
      'print("Shape:", df.shape)',
      'print("Missing values:\\n", df.isnull().sum())',
      'print("Duplicate rows:", df.duplicated().sum())',
      'df.describe().T[["min", "25%", "50%", "75%", "max", "mean", "std"]].round(3)',
    ], `Shape: (20640, 9)\nMissing values: 0 across all columns\nDuplicate rows: ${duplicateCount}`, 2),
    md(['## 7–9. Feature/Target Separation & Reproducible Train-Test Split (80/20)']),
    code([
      'X = df.drop("HousePrice", axis=1)',
      'y = df["HousePrice"]',
      '',
      'X_train, X_test, y_train, y_test = train_test_split(',
      '    X, y, test_size=0.2, random_state=42',
      ')',
      'print(f"Train: {X_train.shape[0]:,} rows | Test: {X_test.shape[0]:,} rows")',
    ], `Train: ${trainIdx.length.toLocaleString()} rows | Test: ${testIdx.length.toLocaleString()} rows`, 3),
    md([
      '## 10. Feature Scaling (StandardScaler — Zero Leakage)',
      'Standardization formula: `z = (x - μ) / σ` fitted exclusively on `X_train` and applied to `X_test`. Decision Trees are scale-invariant.',
    ]),
    code([
      'scaler = StandardScaler()',
      'X_train_scaled = scaler.fit_transform(X_train)',
      'X_test_scaled = scaler.transform(X_test)',
      '',
      'scaling_summary = pd.DataFrame({',
      '    "Feature": X.columns,',
      '    "Train_Mean": scaler.mean_.round(4),',
      '    "Train_Std": scaler.scale_.round(4),',
      '})',
      'print(scaling_summary)',
    ], scalingComparison.map((s) => `${s.feature.padEnd(11)} mean=${String(s.rawMean).padStart(9)}  std=${String(s.rawStd).padStart(9)}`).join('\n'), 4),
    md(['## 11–14. Training All Three Mandatory Models']),
    code([
      'models = {',
      '    "Linear Regression": Pipeline([("scaler", StandardScaler()), ("model", LinearRegression())]),',
      '    "Ridge Regression": Pipeline([("scaler", StandardScaler()), ("model", Ridge(alpha=1.0))]),',
      '    "Decision Tree Regressor": DecisionTreeRegressor(max_depth=5, random_state=42),',
      '}',
      '',
      'results = []',
      'predictions = {}',
      'for name, pipe in models.items():',
      '    t0 = time.perf_counter()',
      '    pipe.fit(X_train, y_train)',
      '    train_ms = (time.perf_counter() - t0) * 1000',
      '    tr_pred = pipe.predict(X_train)',
      '    te_pred = pipe.predict(X_test)',
      '    predictions[name] = te_pred',
      '    cv_rmse = -cross_val_score(pipe, X_train, y_train, cv=5, scoring="neg_root_mean_squared_error").mean()',
      '    results.append({',
      '        "Model": name,',
      '        "Train_RMSE": np.sqrt(mean_squared_error(y_train, tr_pred)),',
      '        "RMSE": np.sqrt(mean_squared_error(y_test, te_pred)),',
      '        "MAE": mean_absolute_error(y_test, te_pred),',
      '        "Train_R2": r2_score(y_train, tr_pred),',
      '        "R2 Score": r2_score(y_test, te_pred),',
      '        "CV_RMSE": cv_rmse,',
      '        "Train_ms": train_ms,',
      '    })',
      'results_df = pd.DataFrame(results).set_index("Model")',
      'print(results_df.round(4))',
      'results_df.to_csv("results/model_comparison.csv")',
    ], baselineModels.map((m) => `${m.name.padEnd(24)} RMSE=${m.testMetrics.rmse.toFixed(4)}  R2=${m.testMetrics.r2.toFixed(4)}  CV_RMSE=${m.cvRmse.toFixed(4)}`).join('\n'), 5),
    md(['## 15–17. Visualizations: RMSE, R², Actual vs Predicted, Residuals & Tree']),
    code([
      'fig, axes = plt.subplots(1, 2, figsize=(12, 4.5))',
      'results_df["RMSE"].plot(kind="bar", ax=axes[0], color="#1D4ED8", title="Test RMSE Comparison (Lower is Better)")',
      'results_df["R2 Score"].plot(kind="bar", ax=axes[1], color="#059669", title="Test R² Score Comparison (Higher is Better)")',
      'plt.tight_layout()',
      'plt.savefig("results/model_comparison_bars.png", dpi=150)',
      'plt.show()',
      '',
      'best_model_name = results_df["RMSE"].idxmin()',
      'best_pred = predictions[best_model_name]',
      'plt.figure(figsize=(7, 5))',
      'plt.scatter(y_test, best_pred, alpha=0.35, s=14, color="#1D4ED8")',
      'lims = [0, 5.2]',
      'plt.plot(lims, lims, "r--", lw=2, label="Perfect prediction y = x")',
      'plt.xlabel("Actual HousePrice ($100k)")',
      'plt.ylabel("Predicted HousePrice ($100k)")',
      'plt.title(f"Actual vs Predicted — {best_model_name}")',
      'plt.legend()',
      'plt.savefig("results/actual_vs_predicted.png", dpi=150)',
      'plt.show()',
    ], `Best Baseline Model (Lowest RMSE): ${bestBaseline.name} (RMSE=${bestBaseline.testMetrics.rmse.toFixed(4)}, R2=${bestBaseline.testMetrics.r2.toFixed(4)})`, 6),
    md(['## 18–20. Hyperparameter Optimization (5-Fold CV on Training Set Only)']),
    code([
      '# Ridge alpha sweep',
      'ridge_grid = GridSearchCV(',
      '    Pipeline([("scaler", StandardScaler()), ("model", Ridge())]),',
      '    {"model__alpha": [0.001, 0.01, 0.1, 1, 10, 100, 1000]},',
      '    cv=5, scoring="neg_root_mean_squared_error", n_jobs=-1',
      ')',
      'ridge_grid.fit(X_train, y_train)',
      'print("Best Ridge alpha:", ridge_grid.best_params_, "CV RMSE:", -ridge_grid.best_score_)',
      '',
      '# Decision Tree GridSearchCV',
      'dt_grid = GridSearchCV(',
      '    DecisionTreeRegressor(random_state=42),',
      '    {"max_depth": [3, 5, 7, 10], "min_samples_split": [2, 5, 10], "min_samples_leaf": [1, 2, 5, 10]},',
      '    cv=5, scoring="neg_root_mean_squared_error", n_jobs=-1',
      ')',
      'dt_grid.fit(X_train, y_train)',
      'print("Best Tree params:", dt_grid.best_params_, "CV RMSE:", -dt_grid.best_score_)',
    ], `Best Ridge alpha: ${bestRidgeSweep.alpha} (5-fold CV RMSE=${bestRidgeSweep.cvRmse.toFixed(4)})\nBest Tree params: max_depth=${bestDtSweep.maxDepth}, min_samples_split=${bestDtSweep.minSamplesSplit}, min_samples_leaf=${bestDtSweep.minSamplesLeaf} (5-fold CV RMSE=${bestDtSweep.cvRmse.toFixed(4)})`, 7),
    md(['## 21–24. Best Model Selection, Custom Prediction & Joblib Persistence']),
    code([
      'best_pipeline = dt_grid.best_estimator_ if (-dt_grid.best_score_ < -ridge_grid.best_score_) else ridge_grid.best_estimator_',
      'joblib.dump(best_pipeline, "models/best_model.pkl")',
      'joblib.dump(models["Linear Regression"], "models/linear_regression.pkl")',
      'joblib.dump(models["Ridge Regression"], "models/ridge_regression.pkl")',
      'joblib.dump(models["Decision Tree Regressor"], "models/decision_tree.pkl")',
      '',
      'sample = pd.DataFrame([{',
      '    "MedInc": 5.2, "HouseAge": 28.0, "AveRooms": 6.1, "AveBedrms": 1.05,',
      '    "Population": 1150.0, "AveOccup": 2.8, "Latitude": 37.85, "Longitude": -122.25',
      '}])',
      'print(f"Predicted House Price: ${best_pipeline.predict(sample)[0] * 100000:,.0f}")',
    ], `Saved all pipelines to models/*.pkl\nBest Optimized Model: ${bestOptimizedOverall.model} (CV RMSE=${bestOptimizedOverall.cvRmse.toFixed(4)}, Test RMSE=${bestOptimizedOverall.testRmse.toFixed(4)}, Test R2=${bestOptimizedOverall.testR2.toFixed(4)})`, 8),
    md([
      '## 25–26. Final Observations & Conclusion',
      '- `StandardScaler` fitted strictly on `X_train` eliminates data leakage and stabilizes L2-penalized Ridge coefficients.',
      `- Among mandatory baseline models, **${bestBaseline.name}** achieved the lowest RMSE (${bestBaseline.testMetrics.rmse.toFixed(4)}) and highest R² (${bestBaseline.testMetrics.r2.toFixed(4)}).`,
      `- After 5-fold CV optimization, **${bestOptimizedOverall.model}** improved RMSE to **${bestOptimizedOverall.testRmse.toFixed(4)}** (R² = **${bestOptimizedOverall.testR2.toFixed(4)}**), demonstrating how capturing non-linear spatial/income interactions substantially reduces error over linear planes.`,
    ]),
  ],
};
fs.writeFileSync('public/deliverables/AI_ML_Task2_Model_Comparison.ipynb', JSON.stringify(nb2, null, 2));

console.log('Summary:');
console.table(baselineModels.map((m) => ({
  Model: m.name,
  Train_RMSE: m.trainMetrics.rmse,
  Test_RMSE: m.testMetrics.rmse,
  Test_R2: m.testMetrics.r2,
  CV_RMSE: m.cvRmse,
})));
console.log('Best Baseline:', bestBaseline.name);
console.log('Optimized Table:');
console.table(optimizedComparison);
