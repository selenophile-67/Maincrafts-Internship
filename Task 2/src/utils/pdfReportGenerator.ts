import { jsPDF } from 'jspdf';
import { HOUSING_DATA } from '../data/housingMeta';

export function exportTask1PdfReport(): void {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'pt',
    format: 'a4',
  });

  const W = doc.internal.pageSize.getWidth(); // ~841.89 pt
  const H = doc.internal.pageSize.getHeight(); // ~595.28 pt
  const margin = 44;

  const drawHeader = (slideNum: number, title: string, subtitle: string) => {
    doc.setFillColor(248, 250, 252);
    doc.rect(0, 0, W, H, 'F');

    // Top rule
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(1);
    doc.line(margin, 66, W - margin, 66);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9);
    doc.setTextColor(29, 78, 216);
    doc.text(`TASK 1 REPORT  ·  SLIDE ${slideNum} OF 3`, margin, 32);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(18);
    doc.setTextColor(15, 23, 42);
    doc.text(title, margin, 54);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(subtitle, W - margin, 54, { align: 'right' });

    // Footer
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, H - 36, W - margin, H - 36);
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'California Housing Linear Regression (20,640 Census Blocks  ·  80/20 Train-Test Split  ·  random_state=42)',
      margin,
      H - 20
    );
    doc.text(`Page ${slideNum} / 3`, W - margin, H - 20, { align: 'right' });
  };

  // ==================== SLIDE 1: OBJECTIVE & EDA ====================
  drawHeader(1, 'California Housing: Dataset & Exploratory Analysis', 'Maincrafts AI/ML Task 1');

  // Left block: Overview & Preprocessing
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, 86, 355, 195, 6, 6, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Dataset Overview & Preprocessing', margin + 16, 110);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(51, 65, 85);
  const overviewBullets = [
    'Source: 1990 California Census (20,640 block groups, 8 numeric features).',
    'Target: MedHouseVal in $100,000 USD (range $15k to capped $500k; mean $206.9k).',
    'Missing Values: 0 nulls in sklearn fetch_california_housing(); 207 missing',
    'total_bedrooms in raw Kaggle CSV handled via median imputation (median = 435).',
    'Split Protocol: 80% Train (16,512 rows) / 20% Test (4,128 rows), seed = 42.',
  ];
  overviewBullets.forEach((line, idx) => {
    doc.text(line, margin + 16, 134 + idx * 24);
  });

  // Right block: Feature Summary Table
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(margin + 373, 86, W - margin * 2 - 373, 446, 6, 6, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Summary Statistics & Target Correlation', margin + 389, 110);

  const headers = ['Feature', 'Mean', 'Median', 'Std', 'r (Price)'];
  const colX = [margin + 389, margin + 478, margin + 536, margin + 596, margin + 658];
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  headers.forEach((h, i) => doc.text(h, colX[i], 134));
  doc.line(margin + 389, 141, W - margin - 16, 141);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  HOUSING_DATA.cols.forEach((col, i) => {
    const y = 160 + i * 38;
    const s = HOUSING_DATA.stats[col];
    const r = HOUSING_DATA.corr.MedHouseVal[col];
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.text(col, colX[0], y);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(s.mean.toFixed(2), colX[1], y);
    doc.text(s.median.toFixed(2), colX[2], y);
    doc.text(s.std.toFixed(2), colX[3], y);
    doc.setTextColor(r > 0.2 ? 5 : r < -0.1 ? 220 : 71, r > 0.2 ? 150 : r < -0.1 ? 38 : 85, r > 0.2 ? 105 : r < -0.1 ? 38 : 105);
    doc.text((r >= 0 ? '+' : '') + r.toFixed(4), colX[4], y);
    if (i < HOUSING_DATA.cols.length - 1) {
      doc.setDrawColor(241, 245, 249);
      doc.line(margin + 389, y + 12, W - margin - 16, y + 12);
    }
  });

  // Bottom-left block: Key EDA Takeaways
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, 298, 355, 234, 6, 6, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Key Exploratory Findings', margin + 16, 322);

  const edaFindings = [
    ['1. Strongest Linear Signal', 'MedInc shows r = +0.6881 with MedHouseVal; higher income blocks consistently command higher housing prices.'],
    ['2. Spatial Gradient', 'Latitude (r = -0.1442) and Longitude jointly capture coastal proximity (SF Bay & LA Basin command major premiums).'],
    ['3. Right-Skewed Ratios', 'AveRooms, AveBedrms, Population, and AveOccup exhibit extreme high-value outliers (e.g., max AveOccup = 1,243).'],
    ['4. Target Censoring', 'MedHouseVal is artificially capped at 5.00 ($500,000) for high-end census blocks, creating a ceiling cluster.'],
  ];

  edaFindings.forEach(([head, body], idx) => {
    const y = 348 + idx * 46;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(29, 78, 216);
    doc.text(head, margin + 16, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.8);
    doc.setTextColor(51, 65, 85);
    const wrapped = doc.splitTextToSize(body, 322);
    doc.text(wrapped, margin + 16, y + 13);
  });

  // ==================== SLIDE 2: MODEL & EVALUATION ====================
  doc.addPage();
  drawHeader(2, 'Model Training, Evaluation Metrics & Scatter Diagnostics', 'Ordinary Least Squares');

  // 4 KPI Cards across top
  const kpis = [
    ['Test MAE', `${HOUSING_DATA.model.testMetrics.mae.toFixed(4)} ($100k)`, `Avg error ~$${Math.round(HOUSING_DATA.model.testMetrics.mae * 100000).toLocaleString()}`],
    ['Test RMSE', `${HOUSING_DATA.model.testMetrics.rmse.toFixed(4)} ($100k)`, `Penalizes outliers (~$${Math.round(HOUSING_DATA.model.testMetrics.rmse * 100000).toLocaleString()})`],
    ['Test R² Score', HOUSING_DATA.model.testMetrics.r2.toFixed(4), '59.14% variance explained'],
    ['OLS Intercept', HOUSING_DATA.model.intercept.toFixed(3), 'Baseline spatial offset'],
  ];
  const cardW = (W - margin * 2 - 36) / 4;
  kpis.forEach(([label, val, sub], idx) => {
    const x = margin + idx * (cardW + 12);
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, 86, cardW, 74, 6, 6, 'FD');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(100, 116, 139);
    doc.text(label, x + 14, 106);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(15, 23, 42);
    doc.text(val, x + 14, 128);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text(sub, x + 14, 146);
  });

  // Left Chart: Actual vs Predicted Vector Scatter Plot
  const chartX = margin;
  const chartY = 178;
  const chartW = 365;
  const chartH = 350;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(chartX, chartY, chartW, chartH, 6, 6, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('Actual vs Predicted House Value (Test Sample)', chartX + 16, chartY + 24);

  const px0 = chartX + 46;
  const py0 = chartY + 46;
  const pw = chartW - 72;
  const ph = chartH - 94;

  // Grid
  doc.setDrawColor(241, 245, 249);
  for (let t = 0; t <= 5; t++) {
    const gx = px0 + (t / 5) * pw;
    const gy = py0 + ph - (t / 5) * ph;
    doc.line(gx, py0, gx, py0 + ph);
    doc.line(px0, gy, px0 + pw, gy);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(`${t}`, gx, py0 + ph + 13, { align: 'center' });
    doc.text(`${t}`, px0 - 8, gy + 3, { align: 'right' });
  }

  // Axes labels
  doc.setFontSize(8.5);
  doc.text('Actual MedHouseVal ($100k)', px0 + pw / 2, py0 + ph + 28, { align: 'center' });

  // Plot scatter points
  doc.setFillColor(29, 78, 216);
  HOUSING_DATA.testScatterSample.forEach((pt) => {
    const cx = px0 + (Math.max(0, Math.min(5.2, pt.actual)) / 5.2) * pw;
    const cy = py0 + ph - (Math.max(0, Math.min(5.2, pt.pred)) / 5.2) * ph;
    doc.circle(cx, cy, 1.5, 'F');
  });

  // Diagonal ideal y = x line
  doc.setDrawColor(220, 38, 38);
  doc.setLineWidth(1.5);
  doc.line(px0, py0 + ph, px0 + pw, py0);
  doc.setLineWidth(1);

  // Right Box: Feature Coefficients & Ablation Table
  const rightX = margin + chartW + 18;
  const rightW = W - margin - rightX;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(rightX, chartY, rightW, chartH, 6, 6, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('Standardized Feature Importance & Model Ablation', rightX + 16, chartY + 24);

  // Standardized beta bars
  const maxAbsBeta = Math.max(...HOUSING_DATA.model.stdEffects.map((e) => Math.abs(e.standardizedBeta)));
  HOUSING_DATA.model.stdEffects.forEach((eff, idx) => {
    const y = chartY + 52 + idx * 24;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    doc.text(eff.feature, rightX + 16, y);

    const barMid = rightX + 175;
    const maxBarW = 85;
    const bw = (Math.abs(eff.standardizedBeta) / maxAbsBeta) * maxBarW;
    doc.setFillColor(eff.standardizedBeta >= 0 ? 29 : 220, eff.standardizedBeta >= 0 ? 78 : 38, eff.standardizedBeta >= 0 ? 216 : 38);
    if (eff.standardizedBeta >= 0) {
      doc.rect(barMid, y - 8, bw, 10, 'F');
    } else {
      doc.rect(barMid - bw, y - 8, bw, 10, 'F');
    }
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(71, 85, 105);
    doc.text(
      `coef ${eff.coefficient >= 0 ? '+' : ''}${eff.coefficient.toFixed(4)}  (std ${eff.standardizedBeta >= 0 ? '+' : ''}${eff.standardizedBeta.toFixed(2)})`,
      rightX + rightW - 16,
      y,
      { align: 'right' }
    );
  });

  // Ablation sub-table
  doc.setDrawColor(226, 232, 240);
  doc.line(rightX + 16, chartY + 248, rightX + rightW - 16, chartY + 248);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Feature Ablation Benchmark (Test Set)', rightX + 16, chartY + 266);

  HOUSING_DATA.model.ablations.forEach((ab, idx) => {
    const y = chartY + 288 + idx * 20;
    doc.setFont('helvetica', idx === 2 ? 'bold' : 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    doc.text(ab.name, rightX + 16, y);
    doc.text(`MAE ${ab.mae.toFixed(3)}  ·  RMSE ${ab.rmse.toFixed(3)}  ·  R² ${ab.r2.toFixed(4)}`, rightX + rightW - 16, y, { align: 'right' });
  });

  // ==================== SLIDE 3: RESIDUALS & IMPROVEMENTS ====================
  doc.addPage();
  drawHeader(3, 'Residual Diagnostics & Model Improvement Roadmap', 'Findings & Next Steps');

  // Left: Residual Diagnostics
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, 86, 365, 446, 6, 6, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Diagnostic Residual Findings', margin + 16, 110);

  const residualNotes = [
    ['Capped Target Bias ($500k)', 'Blocks with MedHouseVal capped at 5.00 exhibit large positive residuals when OLS under-predicts coastal luxury homes.'],
    ['Heteroscedasticity', 'Residual variance increases at higher predicted values, showing linear assumptions break down for upper-tier properties.'],
    ['Non-Linear Geography', 'Linear Latitude + Longitude impose a flat plane across California rather than capturing coastal vs inland micro-markets.'],
    ['Extreme Ratio Outliers', 'Unclipped AveRooms (max 141.9) and AveOccup (max 1,243) distort slope estimates on rare commercial/institutional blocks.'],
  ];

  residualNotes.forEach(([title, body], idx) => {
    const y = 140 + idx * 90;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(217, 119, 6);
    doc.text(title, margin + 16, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    const wrapped = doc.splitTextToSize(body, 330);
    doc.text(wrapped, margin + 16, y + 15);
  });

  // Right: Concrete Improvement Roadmap
  const impX = margin + 383;
  const impW = W - margin - impX;
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(impX, 86, impW, 446, 6, 6, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(15, 23, 42);
  doc.text('Recommended Improvement Roadmap', impX + 16, 110);

  const improvements = [
    ['01. Feature Engineering & Log Transforms', 'Apply log1p transforms to skewed features (Population, AveOccup, AveRooms) and engineer RoomsPerBedroom and CoastalDistance (Haversine distance to SF / LA).'],
    ['02. Outlier Trimming & Target Handling', 'Winsorize top 1% of AveOccup / AveRooms, and evaluate training with and without the artificially capped $500k rows.'],
    ['03. Regularization & Polynomial Features', 'Combine StandardScaler + Degree-2 PolynomialFeatures with Ridge / Lasso regression to capture quadratic income & spatial interactions.'],
    ['04. Non-Linear Tree Ensembles (Task 2+)', 'Benchmark Random Forest, Gradient Boosting (XGBoost / HistGradientBoosting) — typically lifts California Housing R² from ~0.59 to >0.81.'],
  ];

  improvements.forEach(([title, body], idx) => {
    const y = 140 + idx * 92;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(29, 78, 216);
    doc.text(title, impX + 16, y);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(51, 65, 85);
    const wrapped = doc.splitTextToSize(body, impW - 32);
    doc.text(wrapped, impX + 16, y + 15);
  });

  doc.save('task1_california_housing_report.pdf');
}
