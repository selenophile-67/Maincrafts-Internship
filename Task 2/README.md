# 🏡 California Housing Lab

### Feature Engineering, Model Optimization & Performance Comparison

> Transforming Housing Data into Intelligent Predictions.

![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Machine Learning](https://img.shields.io/badge/Machine%20Learning-FF6F00?style=for-the-badge)
![Scikit Learn](https://img.shields.io/badge/Scikit--Learn-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=white)
![Pandas](https://img.shields.io/badge/Pandas-150458?style=for-the-badge&logo=pandas&logoColor=white)
![NumPy](https://img.shields.io/badge/NumPy-013243?style=for-the-badge&logo=numpy&logoColor=white)
![Jupyter](https://img.shields.io/badge/Jupyter-F37626?style=for-the-badge&logo=jupyter&logoColor=white)
![Matplotlib](https://img.shields.io/badge/Matplotlib-11557C?style=for-the-badge)
![AI ML](https://img.shields.io/badge/AI%2FML-Task%202-success?style=for-the-badge)

---

## 📌 Project Overview

**California Housing Lab** is a Machine Learning-based house price prediction and model experimentation project developed as part of the **Artificial Intelligence & Machine Learning Internship at Maincrafts Technology**.

Initially developed under **Task 1** as a basic house price prediction system, the project has been extended under **Task 2** to incorporate advanced data preprocessing, feature engineering, multiple regression algorithms, model optimization, performance evaluation and intelligent model selection.

The project utilizes the California Housing Dataset to analyse housing-related attributes and predict median house values while comparing the effectiveness of different Machine Learning algorithms.

Rather than relying on a single prediction model, California Housing Lab focuses on building a structured, reproducible and industry-aligned Machine Learning workflow.

---

## 🎯 Project Objectives

- Analyse real-world housing data.
- Understand relationships between housing attributes and property values.
- Implement structured data preprocessing techniques.
- Apply feature scaling and standardization.
- Train and evaluate multiple regression algorithms.
- Understand regularization and model generalization.
- Compare models using standardized evaluation metrics.
- Identify potential overfitting and underfitting.
- Select the best-performing model using measurable results.
- Generate meaningful data visualizations.
- Predict median house values using trained Machine Learning models.

---

## 🚀 What's New in Task 2?

Task 2 represents a major upgrade to the original California Housing Lab project, transforming it from a basic prediction system into a comprehensive Machine Learning experimentation and evaluation platform.

### Task 1 vs Task 2

| Feature | Task 1 | Task 2 |
|---|---|---|
| California Housing Dataset | Basic Integration | Enhanced Analysis |
| Exploratory Data Analysis | Basic | Detailed |
| Data Preprocessing | Basic | Structured Pipeline |
| Feature Scaling | — | StandardScaler |
| Linear Regression | Included | Baseline Model |
| Ridge Regression | — | Added |
| Decision Tree Regression | — | Added |
| Model Training | Single Model | Multiple Models |
| Regularization | — | L2 Regularization |
| Performance Evaluation | Basic | Comparative Evaluation |
| Model Comparison Table | — | Added |
| RMSE Comparison | — | Added |
| R² Score Comparison | — | Added |
| Actual vs Predicted Analysis | Basic | Enhanced |
| Best Model Selection | — | Dynamic Selection |
| Overfitting Analysis | — | Introduced |
| Technical Documentation | Basic | Enhanced |
| Jupyter Notebook | Basic Workflow | Complete ML Pipeline |
| Project Report | — | Detailed Evaluation Report |

---

## ✨ Additional Features Introduced in Task 2

### 1. 🔬 Enhanced Exploratory Data Analysis

A more comprehensive understanding of the dataset through:

- Dataset structure and feature inspection
- Descriptive statistical analysis
- Missing value detection
- Duplicate record analysis
- Feature distribution analysis
- Target variable analysis
- Correlation analysis
- Outlier identification
- Housing price pattern exploration

These analyses help identify important relationships and prepare the dataset for effective model training.

### 2. ⚙️ Structured Data Preprocessing Pipeline

An improved preprocessing workflow designed to prepare raw housing data for Machine Learning.

The pipeline includes:

- Dataset loading and inspection
- Data quality assessment
- Feature and target separation
- Training and testing dataset preparation
- Feature standardization
- Consistent preprocessing across models

The preprocessing workflow is designed to improve reproducibility and prevent data leakage.

### 3. 📏 Feature Scaling and Standardization

Introduced `StandardScaler` from scikit-learn to standardize numerical input features.

Standardization transforms features using:

```
z = (x - μ) / σ
```

Where:

- `x` represents the original feature value.
- `μ` represents the training feature mean.
- `σ` represents the training feature standard deviation.
- `z` represents the standardized feature value.

The scaler is fitted exclusively on training data and subsequently applied to testing data.

Benefits include:

- Consistent numerical feature scales
- Improved numerical stability
- Effective regularization
- Prevention of preprocessing-related data leakage
- Consistent model input preparation

### 4. 🔀 Reproducible Train-Test Splitting

The dataset is divided into:

- **80% Training Data**
- **20% Testing Data**

A fixed random state of `42` ensures reproducibility and consistent evaluation across all regression models.

All models are evaluated using the same testing observations to ensure a fair comparison.

### 5. 🤖 Multiple Regression Algorithms

The original single-model approach has been extended to include three different Machine Learning algorithms.

#### Linear Regression

Serves as the baseline regression model.

- Identifies linear relationships between housing features and prices.
- Provides interpretable predictions.
- Establishes a reference for model comparison.

#### Ridge Regression

Introduces L2 regularization into the prediction workflow.

- Penalizes excessively large model coefficients.
- Helps control overfitting.
- Improves model stability.
- Uses a baseline regularization parameter of `alpha=1.0`.

#### Decision Tree Regressor

Introduces nonlinear, decision-based prediction capabilities.

- Captures complex relationships between housing attributes.
- Learns hierarchical decision rules.
- Supports feature importance analysis.
- Uses a baseline maximum tree depth of `5` to control complexity.

### 6. 📊 Advanced Model Performance Evaluation

Each Machine Learning model is evaluated using standardized regression metrics.

#### Root Mean Squared Error (RMSE)

Measures the magnitude of prediction errors while assigning greater importance to larger errors.

**Lower RMSE indicates better predictive performance.**

#### R² Score

Measures how much of the variation in house prices is explained by the regression model.

**Higher R² generally indicates better explanatory performance.**

These metrics provide an objective basis for comparing different algorithms.

### 7. 🏆 Dynamic Best Model Selection

The project introduces a data-driven model selection mechanism.

Instead of assuming that a particular algorithm performs best, models are compared using their calculated evaluation metrics.

The best-performing model is identified based on:

- Lowest RMSE
- Supporting R² score
- Predictive performance
- Model generalization
- Model strengths and limitations

The selected model is justified using actual evaluation results rather than predefined assumptions.

### 8. 📋 Model Performance Comparison Table

A structured comparison table provides a consolidated overview of all trained regression models.

| Model | Configuration | Evaluation Metrics |
|---|---|---|
| Linear Regression | Default baseline | RMSE, R² |
| Ridge Regression | alpha = 1.0 | RMSE, R² |
| Decision Tree | max_depth = 5 | RMSE, R² |

Actual numerical results are generated dynamically during notebook execution.

This enables transparent and measurable comparison between Machine Learning algorithms.

### 9. 📈 Advanced Performance Visualizations

Task 2 introduces enhanced visual analysis of model behaviour.

The visualization workflow covers:

- Model performance comparison
- RMSE comparison
- R² score comparison
- Actual vs predicted house prices
- Prediction error analysis
- Feature relationships

The Actual vs Predicted scatter plot includes a diagonal reference line representing perfect predictions.

Closer alignment with the reference line indicates better predictive performance.

### 10. 🛡️ Overfitting and Model Generalization

The project introduces concepts related to model complexity and generalization.

Techniques include:

- Ridge regularization
- Decision Tree depth restrictions
- Evaluation using unseen testing data
- Comparative model performance analysis

These techniques help demonstrate how Machine Learning models can balance learning capacity and predictive reliability.

### 11. 📓 Enhanced Jupyter Notebook

A dedicated Task 2 notebook documents the complete Machine Learning workflow.

```
AI_ML_Task2_Model_Comparison.ipynb
```

The notebook covers:

- Dataset loading
- Exploratory data analysis
- Data preprocessing
- Feature scaling
- Train-test splitting
- Multiple model training
- Performance evaluation
- Model comparison
- Visual performance validation
- Best model selection
- Final observations and conclusions

### 12. 📄 Technical Evaluation Report

A concise 1–2 page technical report accompanies the Task 2 implementation.

The report documents:

- Project methodology
- Dataset information
- Preprocessing techniques
- Regression algorithms
- Model evaluation results
- Performance comparison
- Best model justification
- Key findings and conclusions

---

## 🌟 Optional Advanced Enhancements

The project can be further extended through the following enhancements. Include these as implemented features only when supported by the source code.

### Hyperparameter Optimization

- GridSearchCV
- RandomizedSearchCV
- Ridge regularization parameter tuning
- Decision Tree depth optimization
- Minimum sample parameter tuning
- Baseline vs optimized model comparison

### Cross-Validation

- Five-fold cross-validation
- Training-only model optimization
- Generalization assessment
- Reliable performance estimation

### Advanced Evaluation Metrics

- Mean Absolute Error (MAE)
- Mean Squared Error (MSE)
- Training vs testing performance
- Cross-validation RMSE
- Model training time

### Residual Analysis

- Residual distribution histograms
- Residual vs predicted value plots
- Prediction error identification
- Systematic error analysis

### Feature Importance Analysis

- Linear Regression coefficients
- Ridge Regression coefficients
- Decision Tree feature importance
- Identification of influential housing attributes

### Interactive Prediction Studio

- Custom housing attribute inputs
- Multiple model selection
- Automatic best model selection
- Real-time house price predictions
- Side-by-side prediction comparison
- Input validation

### What-If Analysis

- Interactive feature adjustments
- Prediction sensitivity analysis
- Original vs modified price comparison
- Percentage change calculations

### Model Persistence

- Trained model serialization using Joblib
- Reusable preprocessing pipelines
- Saved model configurations
- Prediction without repeated model training

### Reports and Export Functionality

- Downloadable model comparison tables
- Exportable CSV results
- Performance visualization downloads
- Trained model artifacts
- Technical PDF reports

---

## 📂 Dataset Information

The project uses the official **California Housing Dataset**, available through the scikit-learn library.

| Attribute | Details |
|---|---|
| Dataset | California Housing Dataset |
| Total Observations | 20,640 |
| Input Features | 8 |
| Target Variable | Median House Value |
| Problem Type | Regression |
| Learning Type | Supervised Learning |
| Data Source | Scikit-learn |

### Dataset Features

| Feature | Description |
|---|---|
| MedInc | Median household income |
| HouseAge | Median house age |
| AveRooms | Average rooms per household |
| AveBedrms | Average bedrooms per household |
| Population | Population of the geographical block |
| AveOccup | Average household occupancy |
| Latitude | Geographical latitude |
| Longitude | Geographical longitude |
| HousePrice | Target median house value |

The target variable is expressed in units of $100,000.

For example, a predicted value of `2.5` corresponds to an estimated median house value of `$250,000`.

Dataset reference:

https://scikit-learn.org/stable/datasets/real_world.html#california-housing-dataset

---

## 🔄 Machine Learning Workflow

```mermaid
flowchart TD
    A[California Housing Dataset] --> B[Exploratory Data Analysis]
    B --> C[Data Preprocessing]
    C --> D[Feature and Target Separation]
    D --> E[Train-Test Split]
    E --> F[Feature Standardization]
    F --> G[Linear Regression]
    F --> H[Ridge Regression]
    F --> I[Decision Tree Regression]
    G --> J[Model Evaluation]
    H --> J
    I --> J
    J --> K[RMSE and R2 Comparison]
    K --> L[Performance Visualization]
    L --> M[Best Model Selection]
    M --> N[House Price Prediction]
    M --> O[Technical Evaluation Report]
```

---

## 🛠️ Technology Stack

| Technology | Purpose |
|---|---|
| Python | Core programming language |
| pandas | Data manipulation and analysis |
| NumPy | Numerical computations |
| Scikit-learn | Machine Learning and preprocessing |
| Matplotlib | Performance visualizations |
| Seaborn | Statistical visualizations |
| Jupyter Notebook | Interactive ML experimentation |
| Joblib | Optional model persistence |
| GitHub | Version control and documentation |

---

## 📐 Machine Learning Concepts Demonstrated

- Supervised Learning
- Regression Analysis
- Exploratory Data Analysis
- Feature Engineering
- Feature Standardization
- Data Preprocessing
- Train-Test Splitting
- Data Leakage Prevention
- Linear Regression
- L2 Regularization
- Decision Tree Regression
- Model Complexity
- Bias-Variance Trade-off
- Overfitting and Underfitting
- Model Generalization
- Regression Evaluation Metrics
- Comparative Model Analysis
- Data-Driven Model Selection

---

## 📁 Recommended Project Structure

```
California-Housing-Lab/
│
├── AI_ML_Task2_Model_Comparison.ipynb
│
├── src/
│   ├── data_loader.py
│   ├── preprocessing.py
│   ├── train_models.py
│   ├── evaluation.py
│   ├── optimization.py
│   ├── prediction.py
│   └── visualization.py
│
├── models/
│   ├── linear_regression.pkl
│   ├── ridge_regression.pkl
│   ├── decision_tree.pkl
│   └── best_model.pkl
│
├── results/
│   ├── model_comparison.csv
│   ├── rmse_comparison.png
│   ├── r2_comparison.png
│   └── actual_vs_predicted.png
│
├── report/
│   └── AI_ML_Task2_Report.pdf
│
├── requirements.txt
├── README.md
└── .gitignore
```

The actual repository structure may vary depending on the existing Task 1 implementation and optional enhancements.

---

## ⚡ Installation and Setup

### 1. Clone the Repository

```bash
git clone <your-repository-url>
```

### 2. Navigate to the Project Directory

```bash
cd California-Housing-Lab
```

### 3. Create a Virtual Environment

```bash
python -m venv venv
```

### 4. Activate the Virtual Environment

For Windows:

```bash
venv\Scripts\activate
```

For macOS or Linux:

```bash
source venv/bin/activate
```

### 5. Install Dependencies

```bash
pip install -r requirements.txt
```

Alternatively:

```bash
pip install pandas numpy scikit-learn matplotlib seaborn jupyter joblib
```

### 6. Launch Jupyter Notebook

```bash
jupyter notebook
```

Open:

```
AI_ML_Task2_Model_Comparison.ipynb
```

Run all notebook cells sequentially to load the dataset, preprocess features, train models, calculate performance metrics and generate visualizations.

An internet connection may be required during the initial dataset download.

---

## 📊 Model Evaluation Strategy

All three mandatory regression models are evaluated using the same training and testing split.

The evaluation process follows these principles:

- Consistent dataset preparation
- Reproducible random states
- Leakage-free feature standardization
- Identical testing observations
- Objective performance metrics
- Transparent model comparison
- Evidence-based model selection

No model is assumed to be superior before evaluation.

The final model selection is determined by the actual calculated results.

---

## 📦 Task 2 Deliverables

The project addresses the following deliverables specified by Maincrafts Technology:

| Deliverable | Description |
|---|---|
| Jupyter Notebook | Complete Task 2 ML implementation |
| Model Comparison Table | RMSE and R² scores for three regression models |
| Technical PDF Report | Methodology, results and conclusions |
| Performance Visualization | Actual vs predicted house prices |
| Best Model Selection | Justified using evaluation metrics |

Additional enhancements may include trained model artifacts, advanced visualizations, optimized models and interactive prediction functionality.

---

## 🎓 Key Learning Outcomes

Through the development of Task 2, this project demonstrates an understanding of:

- How Machine Learning workflows extend beyond basic model training.
- The importance of proper data preprocessing.
- The role of feature scaling in Machine Learning.
- How regularization helps control model complexity.
- How different regression algorithms learn from data.
- How to evaluate models using standardized metrics.
- How to identify potential overfitting.
- How to compare Machine Learning algorithms objectively.
- How to justify technical decisions using measurable results.
- How to develop reproducible Machine Learning pipelines.

---

## 🌍 Real-World Applications

The concepts demonstrated in California Housing Lab can be applied to:

- Real estate price estimation
- Property market analysis
- Housing affordability studies
- Urban planning
- Geographical housing analysis
- Predictive analytics
- Regression-based forecasting
- Data-driven decision-making
- Machine Learning experimentation

---

## 🔮 Future Scope

Potential future improvements include:

- Random Forest Regression
- Gradient Boosting Regression
- XGBoost and LightGBM integration
- Automated Machine Learning
- Advanced feature engineering
- Ensemble learning
- SHAP-based model explainability
- Prediction uncertainty estimation
- Interactive geographical housing maps
- Real-time property data integration
- REST API for house price prediction
- Cloud-based model deployment
- Automated model retraining
- Model versioning and monitoring
- MLOps pipeline integration

---

## ⚠️ Disclaimer

California Housing Lab is developed for educational, research and Machine Learning experimentation purposes.

The predictions are based on historical California housing data and should not be interpreted as current property valuations or professional real estate advice.

---

## 🙏 Acknowledgements

Special thanks to **Maincrafts Technology** for providing the opportunity to work on real-world Artificial Intelligence and Machine Learning concepts through its internship tasks.

Additional acknowledgements to:

- Scikit-learn
- Python
- pandas
- NumPy
- Matplotlib
- Seaborn
- Jupyter Project
- The open-source Machine Learning community

---

## 👩‍💻 Developer

**Oishee Biswas**

B.Tech Student | AI & ML Enthusiast | Web Developer

Developed as part of the **Artificial Intelligence & Machine Learning Internship – Maincrafts Technology**.

### Project Milestones

- Task 1 — Introduction to Machine Learning and House Price Prediction
- Task 2 — Feature Engineering, Model Optimization & Performance Comparison

---

## ⭐ Support the Project

If you find this project useful or interesting, consider:

- Giving the repository a star
- Forking the repository
- Exploring the Machine Learning implementation
- Suggesting improvements
- Contributing new ideas

---

<div align="center">

### 🏡 California Housing Lab

**From Basic Predictions to Intelligent Model Selection.**

*Explore. Train. Evaluate. Optimize. Predict.*

Made with ❤️, Python & Machine Learning

</div>
