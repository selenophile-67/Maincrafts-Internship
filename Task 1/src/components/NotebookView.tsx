import React, { useState } from 'react';
import { Check, Copy, Download, Terminal } from 'lucide-react';
import { HOUSING_DATA } from '../data/housingMeta';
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
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const { model, datasetInfo, corr } = HOUSING_DATA;

  const cells: NotebookCellSpec[] = [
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
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-medium text-blue-700 dark:text-blue-400">
            Deliverable 1 & 3 · Reproducible Python Workflow
          </p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            task1_ml_linear_regression.ipynb
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Complete Jupyter Notebook containing data loading, EDA, preprocessing, LinearRegression training, evaluation metrics, residual plots, and model pickle export.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href="/deliverables/predict_house_price.py"
            download="predict_house_price.py"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Terminal className="w-3.5 h-3.5" />
            Download predict_house_price.py
          </a>
          <a
            href="/deliverables/task1_ml_linear_regression.ipynb"
            download="task1_ml_linear_regression.ipynb"
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Download .ipynb
          </a>
        </div>
      </section>

      {/* Notebook Cells */}
      <div className="space-y-6">
        {cells.map((cell) => (
          <article
            key={cell.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden"
          >
            {/* Markdown Cell Header */}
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

            {/* Code Input */}
            <pre className="p-5 bg-slate-900 dark:bg-slate-950 text-slate-100 text-xs font-mono leading-relaxed overflow-x-auto">
              <code>{cell.code}</code>
            </pre>

            {/* Executed Stream Output */}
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

            {/* Rendered Diagnostic Plots for Step 6 */}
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
