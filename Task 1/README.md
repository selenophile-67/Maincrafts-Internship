# 🏡 California Housing Lab – Machine Learning & House Price Prediction

![React](https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Python](https://img.shields.io/badge/Python-3776AB?style=for-the-badge&logo=python&logoColor=white)
![Scikit Learn](https://img.shields.io/badge/Scikit_Learn-F7931E?style=for-the-badge&logo=scikitlearn&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=for-the-badge&logo=vite&logoColor=white)
![Jupyter](https://img.shields.io/badge/Jupyter-F37626?style=for-the-badge&logo=jupyter&logoColor=white)

> Transforming housing data into meaningful insights through Machine Learning, interactive visualizations and predictive analytics.

## 📌 Project Overview

**California Housing Lab** is an interactive Machine Learning web application designed to predict median house values across California using a Multiple Linear Regression model trained on the California Housing Dataset.

The project combines Machine Learning, Exploratory Data Analysis (EDA), statistical analysis, predictive modelling and modern web development into a unified analytical platform.

Users can explore housing trends, customize input parameters, generate house value predictions, perform batch predictions, visualize model performance and export analytical reports through an intuitive and responsive dashboard.

The project demonstrates the complete Machine Learning workflow, from data exploration and model training to evaluation, interpretation and interactive prediction.

---

## 🎯 Project Objectives

- Develop a Machine Learning model for predicting median house values.
- Understand relationships between housing characteristics and property values.
- Perform comprehensive Exploratory Data Analysis.
- Implement and evaluate Multiple Linear Regression.
- Visualize model performance using statistical charts.
- Provide an interactive interface for generating predictions.
- Support batch predictions through CSV files.
- Explain the influence of individual features on predictions.
- Generate downloadable analytical reports.
- Bridge the gap between theoretical Machine Learning concepts and practical web applications.

---

## ✨ Key Features

### 🏠 1. Interactive House Price Predictor

An interactive prediction workspace that allows users to estimate median house values by adjusting eight housing-related parameters.

- Real-time prediction calculations.
- Interactive sliders and numerical inputs.
- Predefined neighborhood profiles.
- Predicted median house values in US dollars.
- Feature contribution analysis.
- Custom housing scenarios.
- Dataset median-based baseline comparisons.

### 📂 2. Batch Prediction System

Generate predictions for multiple housing records simultaneously.

- CSV file input.
- Sample housing records.
- Input validation and error handling.
- Multiple house value predictions.
- Structured prediction results.
- Downloadable CSV results.
- Efficient processing of multiple housing scenarios.

### 📊 3. Exploratory Data Analysis (EDA)

An interactive analytical workspace for understanding the California Housing Dataset.

- Dataset overview and summary statistics.
- Feature distribution histograms.
- Mean, median, standard deviation and quartiles.
- Missing-value information.
- Correlation analysis.
- Interactive correlation heatmap.
- Sample dataset records.
- Relationships between independent variables and house values.

### 🗺️ 4. California Geographic Explorer

Explore geographical patterns in California housing data.

- Interactive geographical visualization.
- Latitude and longitude-based exploration.
- Sample housing observations across California.
- Regional housing value comparisons.
- Identification of geographical housing trends.
- Visual understanding of location-based price differences.

### 📈 5. Model Performance & Diagnostics

Evaluate the effectiveness of the trained Linear Regression model using statistical metrics and visualizations.

- Mean Absolute Error (MAE).
- Root Mean Squared Error (RMSE).
- R² Score.
- Actual vs. Predicted value scatter plot.
- Residuals vs. Predicted value plot.
- Residual distribution visualization.
- Prediction error analysis.
- Model coefficient inspection.

### 🧠 6. Feature Importance & Explainable Machine Learning

Understand how different housing characteristics influence predicted house values.

- Regression coefficient visualization.
- Positive and negative feature contributions.
- Feature importance analysis.
- Model interpretability.
- Identification of influential housing parameters.
- Transparent prediction methodology.

### 🕒 7. Prediction History

Maintain a record of previous housing predictions.

- Browser-based prediction history.
- Previously entered housing parameters.
- Historical prediction results.
- Convenient access to earlier predictions.
- Local storage-based persistence.

### 📓 8. Integrated Jupyter Notebook

Access the Machine Learning implementation through the dedicated Notebook workspace.

The downloadable Jupyter Notebook includes:

- Library imports.
- Dataset loading.
- Missing-value inspection.
- Descriptive statistical analysis.
- Feature distribution visualization.
- Correlation heatmap generation.
- Training and testing dataset preparation.
- Linear Regression model training.
- Model evaluation.
- Residual analysis.
- Model serialization.
- Sample house value prediction.

### 📑 9. Report Slides & PDF Export

A dedicated reporting workspace for presenting the Machine Learning project and its findings.

- Structured three-page report slides.
- Dataset and methodology overview.
- Model evaluation results.
- Analytical visualizations.
- Downloadable PDF report.
- Presentation-friendly formatting.

### 🖥️ 10. Standalone Python Predictor

The project includes a standalone Python command-line application that allows users to generate predictions independently of the web interface.

- Interactive terminal-based input.
- Default housing feature values.
- Embedded regression coefficients.
- Optional loading of a trained Pickle model.
- Predicted median house value in USD.

### 🌗 11. Modern & Responsive User Interface

- Light and dark mode.
- Responsive desktop and mobile layouts.
- Interactive charts and visualizations.
- Organized navigation.
- Clean analytical dashboard.
- Persistent theme preferences.
- Accessible interface controls.

---

## 📊 Dataset Information

The project uses the **California Housing Dataset**, derived from the 1990 California Census and available through Scikit-learn.

| Attribute | Details |
|---|---|
| Dataset | California Housing Dataset |
| Source | 1990 California Census |
| Total observations | 20,640 |
| Independent features | 8 |
| Target variable | MedHouseVal |
| Training samples | 16,512 |
| Testing samples | 4,128 |
| Training ratio | 80% |
| Testing ratio | 20% |
| Random state | 42 |
| Target unit | $100,000 USD |
| Algorithm | Multiple Linear Regression |

### Dataset Features

| Feature | Description |
|---|---|
| `MedInc` | Median household income in units of $10,000 |
| `HouseAge` | Median house age in years |
| `AveRooms` | Average number of rooms per household |
| `AveBedrms` | Average number of bedrooms per household |
| `Population` | Population of the census block group |
| `AveOccup` | Average number of household members |
| `Latitude` | Geographical latitude |
| `Longitude` | Geographical longitude |
| `MedHouseVal` | Target median house value in units of $100,000 |

---

## ⚙️ Machine Learning Workflow

```text
California Housing Dataset
            │
            ▼
       Data Loading
            │
            ▼
   Data Quality Inspection
            │
            ▼
 Exploratory Data Analysis
            │
            ▼
     Feature Selection
            │
            ▼
      Train-Test Split
       (80% / 20%)
            │
            ▼
  Linear Regression Training
            │
            ▼
      Model Evaluation
     (MAE, RMSE, R²)
            │
            ▼
   Model Weights & Export
            │
            ▼
 Interactive Web Dashboard
            │
            ▼
 Predictions & PDF Reports
```

---

## 🧮 Machine Learning Algorithm

### Multiple Linear Regression

Multiple Linear Regression is a supervised Machine Learning algorithm used to predict a continuous dependent variable based on multiple independent variables.

The general mathematical equation is:

```text
Y = β₀ + β₁X₁ + β₂X₂ + ... + βₙXₙ
```

Where:

- `Y` represents the predicted median house value.
- `β₀` represents the intercept.
- `β₁ ... βₙ` represent regression coefficients.
- `X₁ ... Xₙ` represent independent housing features.

The application uses stored regression coefficients to calculate predictions directly within the web interface.

### Model Evaluation Metrics

| Metric | Purpose |
|---|---|
| MAE | Measures the average absolute prediction error |
| RMSE | Measures prediction error while penalizing larger errors |
| R² Score | Measures the proportion of target variance explained by the model |
| Residual Analysis | Identifies prediction errors and systematic patterns |

---

## 🛠️ Technology Stack

### Frontend Development

| Technology | Purpose |
|---|---|
| React 19 | Component-based user interface |
| TypeScript | Type-safe application development |
| Vite | Development server and build tooling |
| Tailwind CSS | Responsive styling |
| Recharts | Interactive statistical visualizations |
| Lucide React | Interface icons |
| Motion | Animation support |
| jsPDF | Downloadable PDF report generation |
| Local Storage | Theme preferences and prediction history |

### Machine Learning & Data Science

| Technology | Purpose |
|---|---|
| Python | Machine Learning implementation |
| NumPy | Numerical computations |
| Pandas | Data manipulation and analysis |
| Scikit-learn | Dataset loading, training and evaluation |
| Matplotlib | Statistical visualizations |
| Seaborn | Correlation heatmaps and data visualization |
| Jupyter Notebook | Interactive Machine Learning development |
| Pickle | Trained model serialization |
| JSON | Storage of regression weights and analytical data |

---

## 📁 Project Structure

```text
california-housing-lab/
│
├── public/
│   ├── assets/
│   │   └── aistudio/
│   │
│   └── deliverables/
│       ├── task1_ml_linear_regression.ipynb
│       ├── predict_house_price.py
│       └── california_housing_model_weights.json
│
├── src/
│   ├── components/
│   │   ├── PredictorWorkspace.tsx
│   │   ├── BatchPredictionTab.tsx
│   │   ├── EdaExplorerView.tsx
│   │   ├── DiagnosticCharts.tsx
│   │   ├── CaliforniaMapExplorer.tsx
│   │   ├── FeatureImportanceChart.tsx
│   │   ├── ResidualDistributionWidget.tsx
│   │   ├── PredictionHistorySection.tsx
│   │   ├── NotebookView.tsx
│   │   └── ReportSlidesView.tsx
│   │
│   ├── data/
│   │   ├── housingDatasetData.json
│   │   ├── housingMeta.ts
│   │   ├── batchSampleRows.json
│   │   └── californiaMapSample.json
│   │
│   ├── types/
│   │   └── housing.ts
│   │
│   ├── utils/
│   │   ├── batchCsv.ts
│   │   ├── pdfReportGenerator.ts
│   │   └── predictionHistory.ts
│   │
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
│
├── .env.example
├── .gitignore
├── bun.lock
├── index.html
├── metadata.json
├── package.json
├── tsconfig.json
├── vite.config.ts
└── README.md
```

---

## 🚀 Getting Started

### Prerequisites

Ensure that the following software is installed on your system:

- Node.js
- npm
- Git
- Python 3.x (for Machine Learning deliverables)
- Jupyter Notebook (optional)

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/california-housing-lab.git
```

### 2. Navigate to the Project Directory

```bash
cd california-housing-lab
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Start the Development Server

```bash
npm run dev
```

### 5. Open the Application

Open the following URL in your browser:

```text
http://localhost:3000
```

### 6. Build for Production

```bash
npm run build
```

### 7. Preview the Production Build

```bash
npm run preview
```

### 8. Run TypeScript Checks

```bash
npm run lint
```

---

## 🐍 Running the Machine Learning Model

### Install Python Dependencies

```bash
pip install numpy pandas scikit-learn matplotlib seaborn jupyter
```

### Launch the Jupyter Notebook

```bash
cd public/deliverables
jupyter notebook task1_ml_linear_regression.ipynb
```

Run the notebook cells sequentially to:

1. Fetch the California Housing Dataset.
2. Inspect the dataset and missing values.
3. Perform Exploratory Data Analysis.
4. Generate statistical visualizations.
5. Split the dataset into training and testing sets.
6. Train the Linear Regression model.
7. Evaluate the model.
8. Generate the trained model file.
9. Perform sample predictions.

An internet connection may be required when fetching the dataset for the first time.

### Run the Standalone Python Predictor

```bash
cd public/deliverables
python predict_house_price.py
```

Enter the requested housing parameters or press Enter to use the default values.

The program will display the predicted median house value in US dollars.

The predictor can operate using its embedded regression coefficients or load the trained `california_housing_lr.pkl` model when available in the working directory.

---

## 📄 Project Deliverables

| Deliverable | Description |
|---|---|
| Interactive Web Application | Complete housing prediction and analytics dashboard |
| Jupyter Notebook | Machine Learning workflow and implementation |
| Python Prediction Script | Standalone command-line prediction application |
| Model Weights JSON | Stored regression coefficients and intercept |
| PDF Report | Downloadable analytical project report |
| Report Slides | Structured three-page project presentation |
| Batch Prediction Results | Exportable CSV prediction results |
| Statistical Visualizations | EDA charts, correlation analysis, and model diagnostics |

---

## 💡 Applications

California Housing Lab demonstrates concepts relevant to:

- Real estate data analytics.
- Housing market research.
- Predictive modelling.
- Geographic data analysis.
- Statistical analysis.
- Machine Learning education.
- Data Science projects.
- Regression model interpretation.
- Academic assignments and demonstrations.

---

## ⚠️ Limitations

- The dataset is derived from the 1990 California Census and does not represent current housing market prices.
- Predictions represent median house values for census block groups rather than individual property valuations.
- Linear Regression may not capture complex nonlinear relationships.
- Predictions depend on the quality and representativeness of the training data.
- Unusual or extreme input values may produce unreliable predictions.
- The web application uses precomputed analytical data and stored model coefficients rather than retraining the model for every prediction.

This application is intended for educational and analytical purposes, not professional real estate valuation.

---

## 🔮 Future Enhancements

- Integration of Random Forest Regression.
- Gradient Boosting and XGBoost models.
- Comparison between multiple Machine Learning algorithms.
- Hyperparameter optimization.
- Cross-validation and automated model selection.
- Integration of updated housing datasets.
- Advanced geographical heatmaps.
- SHAP-based model explainability.
- Prediction uncertainty estimation.
- Backend API for live model inference.
- Database integration for prediction history.
- User authentication and personalized dashboards.
- Cloud deployment and automated model retraining.

---

## 📚 Learning Outcomes

Through this project, the following concepts are explored:

- Supervised Machine Learning.
- Multiple Linear Regression.
- Data preprocessing and inspection.
- Exploratory Data Analysis.
- Feature engineering and interpretation.
- Training and testing dataset preparation.
- Regression evaluation metrics.
- Residual analysis.
- Model serialization.
- Explainable Machine Learning.
- Interactive data visualization.
- Integration of Machine Learning with web applications.
- Responsive frontend development.
- Automated report generation.

---

## 🤝 Contributing

Contributions, suggestions and improvements are welcome!

1. Fork the repository.
2. Create a new feature branch.

```bash
git checkout -b feature/your-feature
```

3. Commit your changes.

```bash
git commit -m "Add new feature"
```

4. Push your changes.

```bash
git push origin feature/your-feature
```

5. Open a Pull Request.

---

## 🙏 Acknowledgements

- California Housing Dataset – Pace and Barry (1997)
- Scikit-learn
- Python
- Pandas and NumPy
- Matplotlib and Seaborn
- Jupyter Notebook
- React
- Recharts
- Tailwind CSS
- Google AI Studio

---

## 👩‍💻 Developer

**Oishee Biswas**

GitHub: [@selenophile-67](https://github.com/selenophile-67)

---

## ⭐ Support the Project

If you found this project useful, informative, or inspiring, consider giving the repository a ⭐ on GitHub.

---

**California Housing Lab – Explore Data. Understand Patterns. Predict Possibilities.**

*Built with curiosity, innovation and a passion for Machine Learning.*
