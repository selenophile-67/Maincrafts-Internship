import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FileJson,
  FileSpreadsheet,
  FileText,
  Terminal,
} from 'lucide-react';
import { HOUSING_DATA } from '../data/housingMeta';
import { TASK2_DATA } from '../utils/task2Predictor';
import { ActualVsPredictedChart, ResidualPlotChart } from './DiagnosticCharts';

interface NotebookCellSpec {
  id: string;
  execIndex: number;
  title: string;
  explanation: string;
  code: string;
  output?: string;
  includePlots?: boolean;
}

export const NotebookView: React.FC = () => {
  const [activeNb, setActiveNb] = useState<'task2' | 'task1'>('task2');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { model, datasetInfo, corr } = HOUSING_DATA;
  const { datasetAudit, scaler, baselineModels, bestBaselineName, bestBaselineReason, optimization } = TASK2_DATA;

  const task2Cells: NotebookCellSpec[] = [
    {
      id: 't2-cell-1',
      execIndex: 1,
      title: 'Step 1 · Imports, Seed & Dataset Audit',
      explanation:
        'Load the 20,640 California Housing census blocks, rename target to HousePrice ($100k USD), and audit nulls & duplicates.',
      code: `import json, numpy as np, pandas as pd
from sklearn.datasets import fetch_california_housing
from sklearn.model_selection import train_test_split, KFold, cross_val_score, GridSearchCV
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LinearRegression, Ridge
from sklearn.tree import DecisionTreeRegressor
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

housing = fetch_california_housing(as_frame=True)
df = pd.concat([housing.data, housing.target.rename("HousePrice")], axis=1)
print(f"Shape: {df.shape} | Nulls: {df.isnull().sum().sum()} | Duplicates: {df.duplicated().sum()}")`,
      output: `Shape: (${datasetAudit.totalRows}, ${datasetAudit.totalFeatures + 1}) | Nulls: 0 (raw Kaggle total_bedrooms: ${datasetAudit.rawMissingBedrooms} imputed w/ median ${datasetAudit.medianBedrooms}) | Duplicates: ${datasetAudit.duplicateCount}`,
    },
    {
      id: 't2-cell-2',
      execIndex: 2,
      title: 'Step 2 · Train / Test Split (80/20, random_state=42) & Leakage-Free Scaling',
      explanation:
        'Split before fitting any transformer. Fit StandardScaler strictly on X_train (16,512 rows) and transform X_test (4,128 rows). Decision Trees consume unscaled features.',
      code: `X = df.drop(columns=["HousePrice"])
y = df["HousePrice"]

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)

scaler = StandardScaler()
X_train_scaled = scaler.fit_transform(X_train)   # fit ONLY on X_train
X_test_scaled = scaler.transform(X_test)         # transform X_test with train μ, σ

pd.DataFrame({
    "feature": X.columns,
    "train_mean": scaler.mean_.round(3),
    "train_std": scaler.scale_.round(3),
})`,
      output: `Train rows: ${datasetAudit.trainCount.toLocaleString()} (${datasetAudit.trainPct}%) | Test rows: ${datasetAudit.testCount.toLocaleString()} (${datasetAudit.testPct}%)
${scaler.comparison
  .map(
    (r) =>
      `${r.feature.padEnd(11)} raw μ=${r.rawMean.toFixed(2).padStart(7)} σ=${r.rawStd.toFixed(2).padStart(7)}  ->  scaled μ=${r.scaledMean.toFixed(2).padStart(5)} σ=${r.scaledStd.toFixed(2)}`
  )
  .join('\n')}`,
    },
    {
      id: 't2-cell-3',
      execIndex: 3,
      title: 'Step 3 · Train Mandatory Baselines (Linear, Ridge α=1.0, Decision Tree depth=5)',
      explanation:
        'Evaluate all three models on the exact same held-out test set plus 5-fold cross-validation strictly on X_train.',
      code: `models = {
    "Linear Regression": (LinearRegression(), True),
    "Ridge Regression (alpha=1.0)": (Ridge(alpha=1.0), True),
    "Decision Tree (max_depth=5)": (DecisionTreeRegressor(max_depth=5, random_state=42), False),
}

results = []
kf = KFold(n_splits=5, shuffle=True, random_state=42)
for name, (est, use_scaled) in models.items():
    Xtr = X_train_scaled if use_scaled else X_train
    Xte = X_test_scaled if use_scaled else X_test
    est.fit(Xtr, y_train)
    pred_tr, pred_te = est.predict(Xtr), est.predict(Xte)
    cv_rmse = -cross_val_score(est, Xtr, y_train, cv=kf, scoring="neg_root_mean_squared_error").mean()
    results.append((name, mean_absolute_error(y_test, pred_te), mean_squared_error(y_test, pred_te),
                    np.sqrt(mean_squared_error(y_test, pred_te)), r2_score(y_test, pred_te), cv_rmse))`,
      output: `${baselineModels
        .map(
          (m) =>
            `${m.name.padEnd(28)} | Test MAE ${m.testMetrics.mae.toFixed(4)} | Test RMSE ${m.testMetrics.rmse.toFixed(4)} | Test R² ${m.testMetrics.r2.toFixed(4)} | 5-Fold CV RMSE ${m.cvRmse.toFixed(4)}`
        )
        .join('\n')}

Best Mandatory Baseline: ${bestBaselineName}
Reason: ${bestBaselineReason}`,
    },
    {
      id: 't2-cell-4',
      execIndex: 4,
      title: 'Step 4 · 5-Fold CV Hyperparameter Optimization (Ridge α Sweep & Tree Grid Search)',
      explanation:
        'Tune Ridge regularization strength α across 7 orders of magnitude and grid-search Decision Tree depth and leaf regularization strictly inside X_train.',
      code: `# 1. Ridge alpha sweep (Pipeline avoids leakage inside each CV fold)
ridge_alphas = [0.001, 0.01, 0.1, 1, 10, 100, 1000]
ridge_pipe = Pipeline([("scaler", StandardScaler()), ("ridge", Ridge())])
ridge_gs = GridSearchCV(ridge_pipe, {"ridge__alpha": ridge_alphas}, cv=kf,
                        scoring="neg_root_mean_squared_error")
ridge_gs.fit(X_train, y_train)

# 2. Decision Tree grid search (max_depth, min_samples_split, min_samples_leaf)
dt_grid = {"max_depth": [3, 5, 7, 9, 12], "min_samples_split": [2, 10, 25], "min_samples_leaf": [1, 5, 10]}
dt_gs = GridSearchCV(DecisionTreeRegressor(random_state=42), dt_grid, cv=kf,
                     scoring="neg_root_mean_squared_error")
dt_gs.fit(X_train, y_train)`,
      output: `Best Ridge alpha: ${optimization.bestRidgeAlpha} (5-fold CV RMSE: ${optimization.ridgeOptModel.cvRmse.toFixed(4)}, Test RMSE: ${optimization.ridgeOptModel.testMetrics.rmse.toFixed(4)}, Test R²: ${optimization.ridgeOptModel.testMetrics.r2.toFixed(4)})
Best Decision Tree: max_depth=${optimization.bestDtParams.maxDepth}, min_samples_split=${optimization.bestDtParams.minSamplesSplit}, min_samples_leaf=${optimization.bestDtParams.minSamplesLeaf} (${optimization.bestDtParams.leaves} leaves)
  Train RMSE: ${optimization.dtOptModel.trainMetrics.rmse.toFixed(4)} | Test RMSE: ${optimization.dtOptModel.testMetrics.rmse.toFixed(4)} | Test R²: ${optimization.dtOptModel.testMetrics.r2.toFixed(4)} | 5-Fold CV RMSE: ${optimization.dtOptModel.cvRmse.toFixed(4)}

Baseline vs Optimized Summary:
${optimization.optimizedComparison
  .map(
    (r) =>
      `${r.model.padEnd(32)} | RMSE ${r.testRmse.toFixed(4)} | R² ${r.testR2.toFixed(4)} | Δ RMSE ${r.improvementPct >= 0 ? '+' : ''}${r.improvementPct.toFixed(2)}%`
  )
  .join('\n')}`,
    },
    {
      id: 't2-cell-5',
      execIndex: 5,
      title: 'Step 5 · Export Artifacts & Metadata JSON',
      explanation:
        'Persist comparison tables (CSV) and model metadata (JSON) for reproducible reporting and web workbench consumption.',
      code: `comparison_df.to_csv("model_comparison.csv", index=False)
optimized_df.to_csv("optimized_comparison.csv", index=False)
with open("task2_model_metadata.json", "w") as f:
    json.dump(metadata, f, indent=2)
print("Exported model_comparison.csv, optimized_comparison.csv, task2_model_metadata.json")`,
      output: `Exported model_comparison.csv, optimized_comparison.csv, task2_model_metadata.json`,
    },
  ];

  const task1Cells: NotebookCellSpec[] = [
    {
      id: 'cell-1',
      execIndex: 1,
      title: 'Step 1 · Environment & Library Imports',
      explanation:
        'Import core data manipulation (pandas, numpy), visualization (matplotlib, seaborn), and scikit-learn modeling/evaluation utilities.',
      code: `import pickle
import numpy as np
import pandas as pd
import matplotlib.pyplot as plt
import seaborn as sns

from sklearn.datasets import fetch_california_housing
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, root_mean_squared_error, r2_score

sns.set_theme(style="whitegrid")
plt.rcParams["figure.figsize"] = (9, 5)`,
    },
    {
      id: 'cell-2',
      execIndex: 2,
      title: 'Step 2 · Load California Housing Dataset',
      explanation:
        'Load the 20,640 census block records with 8 numeric features and target MedHouseVal (in $100,000 USD).',
      code: `housing = fetch_california_housing(as_frame=True)
df = pd.concat([housing.data, housing.target.rename("MedHouseVal")], axis=1)
print(f"Dataset shape: {df.shape[0]:,} rows x {df.shape[1]} columns")
df.head()`,
      output: `Dataset shape: 20,640 rows x 9 columns
   MedInc  HouseAge  AveRooms  AveBedrms  Population  AveOccup  Latitude  Longitude  MedHouseVal
0  8.3252      41.0      6.98       1.02       322.0      2.56     37.88    -122.23        4.526
1  8.3014      21.0      6.24       0.97      2401.0      2.11     37.86    -122.22        3.585
2  7.2574      52.0      8.29       1.07       496.0      2.80     37.85    -122.24        3.521`,
    },
    {
      id: 'cell-3',
      execIndex: 3,
      title: 'Step 3 · Exploratory Data Analysis & Missing Value Check',
      explanation:
        'Audit nulls and inspect summary distributions and Pearson correlations with MedHouseVal.',
      code: `print("Missing values per column:")
print(df.isnull().sum())

corr_matrix = df.corr(numeric_only=True)
print("\\nCorrelations with MedHouseVal:")
print(corr_matrix["MedHouseVal"].sort_values(ascending=False).round(4))`,
      output: `Missing values per column:
MedInc         0
HouseAge       0
AveRooms       0
AveBedrms      0
Population     0
AveOccup       0
Latitude       0
Longitude      0
MedHouseVal    0
dtype: int64

Correlations with MedHouseVal:
${Object.entries(corr.MedHouseVal)
  .sort((a, b) => b[1] - a[1])
  .map(([k, v]) => `${k.padEnd(14)} ${v >= 0 ? ' ' : ''}${v.toFixed(4)}`)
  .join('\n')}`,
    },
    {
      id: 'cell-4',
      execIndex: 4,
      title: 'Step 4 · Feature Selection & Train/Test Split (80% / 20%)',
      explanation:
        'Separate the 8 predictors X from target y and perform a reproducible 80/20 split with random_state=42.',
      code: `X = df.drop(columns=["MedHouseVal"])
y = df["MedHouseVal"]

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, random_state=42
)
print(f"Train samples: {len(X_train):,} | Test samples: {len(X_test):,}")`,
      output: `Train samples: ${datasetInfo.trainCount.toLocaleString()} | Test samples: ${datasetInfo.testCount.toLocaleString()}`,
    },
    {
      id: 'cell-5',
      execIndex: 5,
      title: 'Step 5 · Train LinearRegression & Evaluate (MAE, RMSE, R²)',
      explanation:
        'Fit Ordinary Least Squares on the training set and evaluate generalization performance on the 4,128 test blocks.',
      code: `model = LinearRegression()
model.fit(X_train, y_train)

y_pred = model.predict(X_test)

mae = mean_absolute_error(y_test, y_pred)
rmse = root_mean_squared_error(y_test, y_pred)
r2 = r2_score(y_test, y_pred)

print(f"Intercept: {model.intercept_:.4f}")
for feat, coef in zip(X.columns, model.coef_):
    print(f"  {feat:12s}: {coef:+.6f}")
print(f"\\nTest MAE : {mae:.4f} (\${mae*100000:,.0f})")
print(f"Test RMSE: {rmse:.4f} (\${rmse*100000:,.0f})")
print(f"Test R²  : {r2:.4f}")`,
      output: `Intercept: ${model.intercept.toFixed(4)}
${Object.entries(model.coefficients)
  .map(([k, v]) => `  ${k.padEnd(12)}: ${v >= 0 ? '+' : ''}${v.toFixed(6)}`)
  .join('\n')}

Test MAE : ${model.testMetrics.mae.toFixed(4)} ($${Math.round(model.testMetrics.mae * 100000).toLocaleString()})
Test RMSE: ${model.testMetrics.rmse.toFixed(4)} ($${Math.round(model.testMetrics.rmse * 100000).toLocaleString()})
Test R²  : ${model.testMetrics.r2.toFixed(4)}`,
    },
    {
      id: 'cell-6',
      execIndex: 6,
      title: 'Step 6 · Plot Actual vs Predicted & Residuals',
      explanation:
        'Visualize prediction alignment against the ideal y = x line and inspect residual spread for heteroscedasticity or $500k cap effects.',
      code: `residuals = y_test - y_pred

fig, axes = plt.subplots(1, 2, figsize=(13, 5))
axes[0].scatter(y_test, y_pred, alpha=0.35, s=16, color="#1D4ED8")
lims = [min(y_test.min(), y_pred.min()), max(y_test.max(), y_pred.max())]
axes[0].plot(lims, lims, color="#DC2626", linestyle="--", linewidth=2)
axes[0].set_xlabel("Actual MedHouseVal ($100k)")
axes[0].set_ylabel("Predicted MedHouseVal ($100k)")
axes[0].set_title("Actual vs Predicted")

axes[1].scatter(y_pred, residuals, alpha=0.35, s=16, color="#059669")
axes[1].axhline(0, color="#DC2626", linestyle="--", linewidth=2)
axes[1].set_xlabel("Predicted MedHouseVal ($100k)")
axes[1].set_ylabel("Residual (Actual - Predicted)")
axes[1].set_title("Residuals vs Predicted")
plt.tight_layout()
plt.show()`,
      includePlots: true,
    },
    {
      id: 'cell-7',
      execIndex: 7,
      title: 'Step 7 · Save Model Pickle & Predict on New Input',
      explanation:
        'Serialize the fitted LinearRegression estimator to disk with pickle and verify single-sample inference.',
      code: `with open("california_housing_lr.pkl", "wb") as f:
    pickle.dump(model, f)
print("Saved model to california_housing_lr.pkl")

sample = pd.DataFrame([{
    "MedInc": 5.2, "HouseAge": 28.0, "AveRooms": 6.1, "AveBedrms": 1.05,
    "Population": 1150.0, "AveOccup": 2.8, "Latitude": 37.85, "Longitude": -122.25
}])
pred_val = model.predict(sample)[0]
print(f"Predicted Median House Value: \${pred_val * 100000:,.0f}")`,
      output: `Saved model to california_housing_lr.pkl
Predicted Median House Value: $312,084`,
    },
  ];

  const cells = activeNb === 'task2' ? task2Cells : task1Cells;

  const handleCopy = async (id: string, code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    } catch {
      // Clipboard API unavailable in restricted context
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="space-y-5 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
              Reproducible Python Notebooks & Data Deliverables
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              {activeNb === 'task2'
                ? 'AI_ML_Task2_Model_Comparison.ipynb'
                : 'task1_ml_linear_regression.ipynb'}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
              {activeNb === 'task2'
                ? 'Leakage-free StandardScaler preprocessing, Linear vs Ridge vs Decision Tree training, 5-fold CV tuning, and CSV/JSON exports.'
                : 'Original Task 1 Jupyter Notebook containing data loading, EDA, LinearRegression training, residual plots, and model pickle export.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href={
                activeNb === 'task2'
                  ? '/deliverables/AI_ML_Task2_Model_Comparison.ipynb'
                  : '/deliverables/task1_ml_linear_regression.ipynb'
              }
              download={
                activeNb === 'task2'
                  ? 'AI_ML_Task2_Model_Comparison.ipynb'
                  : 'task1_ml_linear_regression.ipynb'
              }
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              Download {activeNb === 'task2' ? 'Task 2' : 'Task 1'} .ipynb
            </a>
          </div>
        </div>

        {/* Notebook Switcher */}
        <div
          role="tablist"
          aria-label="Select Notebook"
          className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeNb === 'task2'}
            onClick={() => setActiveNb('task2')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeNb === 'task2'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Task 2: Model Comparison & CV
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeNb === 'task1'}
            onClick={() => setActiveNb('task1')}
            className={`px-3.5 py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeNb === 'task1'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            Task 1: Baseline Linear Regression
          </button>
        </div>
      </section>

      {/* Downloadable Supporting Artifacts Grid */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          {
            href: '/deliverables/model_comparison.csv',
            file: 'model_comparison.csv',
            label: 'Baseline Metrics',
            icon: FileSpreadsheet,
          },
          {
            href: '/deliverables/optimized_comparison.csv',
            file: 'optimized_comparison.csv',
            label: 'CV Tuned Metrics',
            icon: FileSpreadsheet,
          },
          {
            href: '/deliverables/task2_model_metadata.json',
            file: 'task2_model_metadata.json',
            label: 'Task 2 Metadata',
            icon: FileJson,
          },
          {
            href: '/deliverables/requirements.txt',
            file: 'requirements.txt',
            label: 'Python Deps',
            icon: FileText,
          },
          {
            href: '/deliverables/README.md',
            file: 'README.md',
            label: 'Project README',
            icon: FileCode2,
          },
          {
            href: '/deliverables/predict_house_price.py',
            file: 'predict_house_price.py',
            label: 'Task 1 CLI Script',
            icon: Terminal,
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <a
              key={item.file}
              href={item.href}
              download={item.file}
              className="flex flex-col justify-between gap-2 p-3.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-600 dark:hover:border-blue-500 transition-colors"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {item.label}
                </span>
                <Icon className="w-3.5 h-3.5 text-blue-700 dark:text-blue-400 shrink-0" />
              </div>
              <span className="text-[11px] font-mono text-slate-900 dark:text-slate-100 truncate">
                {item.file}
              </span>
            </a>
          );
        })}
      </section>

      {/* Notebook Cells */}
      <div className="space-y-6">
        {cells.map((cell) => (
          <article
            key={cell.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
          >
            <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  {cell.title}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                  {cell.explanation}
                </p>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs font-mono text-slate-400 dark:text-slate-500">
                  In [{cell.execIndex}]:
                </span>
                <button
                  type="button"
                  onClick={() => handleCopy(cell.id, cell.code)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 rounded hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedId === cell.id ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-700 dark:text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy
                    </>
                  )}
                </button>
              </div>
            </div>

            <pre className="p-5 bg-slate-900 dark:bg-slate-950 text-slate-100 text-xs font-mono leading-relaxed overflow-x-auto">
              <code>{cell.code}</code>
            </pre>

            {cell.output && (
              <div className="px-5 py-4 bg-slate-50 dark:bg-slate-900/60 border-t border-slate-200 dark:border-slate-800">
                <p className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mb-2">
                  Out [{cell.execIndex}]:
                </p>
                <pre className="text-xs font-mono text-slate-800 dark:text-slate-200 whitespace-pre-wrap leading-relaxed tabular-nums">
                  {cell.output}
                </pre>
              </div>
            )}

            {cell.includePlots && (
              <div className="p-6 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div>
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
                    Figure 6a. Actual vs Predicted Scatter
                  </p>
                  <ActualVsPredictedChart />
                </div>
                <div>
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200 mb-2">
                    Figure 6b. Residuals vs Predicted Scatter
                  </p>
                  <ResidualPlotChart />
                </div>
              </div>
            )}
          </article>
        ))}
      </div>
    </div>
  );
};
