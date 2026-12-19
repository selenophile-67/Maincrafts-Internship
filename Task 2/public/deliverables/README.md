# California Housing Lab

**Subtitle:** Feature Engineering, Model Optimization & Performance Comparison  
**Tagline:** Transforming Housing Data into Intelligent Predictions.  
**Internship:** Maincrafts Technology — Artificial Intelligence & Machine Learning (Task 1 & Task 2)

## What's New in Task 2?

- **Leakage-free Feature Standardization (`StandardScaler`)**: Fitted strictly on `X_train` (16,512 rows) with formula `z = (x - μ) / σ` and applied to `X_test` (4,128 rows).
- **Multiple Regression Models**: Side-by-side training and evaluation of **Linear Regression**, **Ridge Regression (`alpha=1.0`)**, and **Decision Tree Regressor (`max_depth=5`, `random_state=42`)**.
- **Hyperparameter Optimization (5-Fold CV)**: Ridge alpha sweep (`0.001`–`1000`) and Decision Tree grid search (`max_depth`, `min_samples_split`, `min_samples_leaf`) executed strictly on training folds.
- **Overfitting & Underfitting Diagnostics**: Compares Train vs Test RMSE/R² gaps and 5-fold CV RMSE across all models.
- **Automated Best Model Selection**: Dynamically picks the lowest-RMSE baseline model and lowest-CV-RMSE optimized model with data-backed reasoning.
- **Interactive Decision Tree Visualizer**: Inspect exact split thresholds, MSE reduction, and sample counts.
- **Multi-Model Prediction Studio & What-If Analysis**: Compare predictions from all models simultaneously with input validation, training-range warnings, and sensitivity deltas.
- **EDA Enhancements**: IQR box plots / outlier audit, `MedInc vs HousePrice` and `HouseAge vs HousePrice` scatter plots, duplicate check, and searchable dataset table.
- **Deliverables**: `AI_ML_Task2_Model_Comparison.ipynb`, `AI_ML_Task2_Report.pdf`, `model_comparison.csv`, `optimized_comparison.csv`, `task2_model_metadata.json`, and `requirements.txt`.

## Dataset

Official California Housing Dataset (`fetch_california_housing(as_frame=True)`):
- **20,640** census block observations, **8** numeric features (`MedInc`, `HouseAge`, `AveRooms`, `AveBedrms`, `Population`, `AveOccup`, `Latitude`, `Longitude`).
- Target variable renamed to **`HousePrice`** (in units of `$100,000 USD`).
- Reproducible **80% Train (16,512) / 20% Test (4,128)** split (`random_state=42`).

## Model Performance Summary (Test Set)

| Model | Parameters | Train RMSE | Test RMSE | Test R² | 5-Fold CV RMSE |
|---|---|---:|---:|---:|---:|
| Linear Regression | OLS (StandardScaler) | 0.7270 | 0.7469 | 0.5914 | 0.7358 |
| Ridge Regression | `alpha=1.0` | 0.7270 | 0.7469 | 0.5914 | 0.7358 |
| Decision Tree Regressor | `max_depth=5, leaves=32` | 0.7031 | 0.7405 | 0.5984 | 0.7202 |
| Ridge Regression (Optimized) | `alpha=100` | 0.7275 | 0.7471 | 0.5912 | 0.7355 |
| Decision Tree (Optimized) | `max_depth=12, split=10, leaf=10` | 0.4726 | 0.6190 | 0.7194 | 0.6140 |

## How to Run Locally

```bash
npm install
npm run dev
```

To re-run the Python notebook:

```bash
pip install -r public/deliverables/requirements.txt
jupyter notebook public/deliverables/AI_ML_Task2_Model_Comparison.ipynb
```

## Acknowledgements

Developed as part of the **Maincrafts Technology** Artificial Intelligence & Machine Learning internship program.
