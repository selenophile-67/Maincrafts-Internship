import { jsPDF } from 'jspdf';
import { TASK2_DATA } from '../utils/task2Predictor';

export function exportTask2PdfReport(): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const W = doc.internal.pageSize.getWidth(); // 595.28 pt
  const H = doc.internal.pageSize.getHeight(); // 841.89 pt
  const margin = 40;
  const contentW = W - margin * 2;

  const { datasetAudit, baselineModels, bestBaselineName, optimization, scaler } = TASK2_DATA;

  const drawFooter = (page: number) => {
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, H - 36, W - margin, H - 36);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      'California Housing Lab · Maincrafts Technology AI/ML Task 2 Report · 80/20 Split (random_state=42)',
      margin,
      H - 22
    );
    doc.text(`Page ${page} of 2`, W - margin, H - 22, { align: 'right' });
  };

  // ==================== PAGE 1: METHODOLOGY & BASELINE COMPARISON ====================
  doc.setFillColor(29, 78, 216);
  doc.rect(margin, 34, 4, 42, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(29, 78, 216);
  doc.text('MAINCRAFTS TECHNOLOGY · AI & ML INTERNSHIP · TASK 2 REPORT', margin + 12, 46);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.setTextColor(15, 23, 42);
  doc.text('California Housing Lab — Model Optimization & Comparison', margin + 12, 68);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(71, 85, 105);
  doc.text('Transforming Housing Data into Intelligent Predictions · Official California Housing Dataset (20,640 Blocks)', margin, 96);

  doc.setDrawColor(226, 232, 240);
  doc.line(margin, 106, W - margin, 106);

  // Section 1: Objective & Improvements Over Task 1
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('1. Project Objective & Improvements Over Task 1', margin, 128);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  const introText = doc.splitTextToSize(
    'Task 1 established a single Linear Regression baseline on the California Housing dataset. Task 2 upgrades the workflow into a reproducible, leakage-free multi-model platform featuring StandardScaler standardization fitted exclusively on training data, L2-regularized Ridge Regression, a non-linear Decision Tree Regressor, 5-fold cross-validation hyperparameter tuning, overfitting diagnostics, and automated best-model selection.',
    contentW
  );
  doc.text(introText, margin, 144);

  // Section 2: Dataset & Preprocessing Methodology
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('2. Dataset, Preprocessing & Feature Scaling Methodology', margin, 198);

  const prepBoxY = 208;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, prepBoxY, contentW, 88, 5, 5, 'FD');

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(51, 65, 85);
  const prepLines = [
    `• Dataset: 20,640 census block groups, 8 numeric features, target renamed to HousePrice ($100k USD units).`,
    `• Data Quality: 0 nulls in sklearn dataset (207 missing total_bedrooms in raw CSV median-imputed = ${datasetAudit.medianBedrooms}); ${datasetAudit.duplicateCount} duplicate rows.`,
    `• Split Protocol: 80% Training (${datasetAudit.trainCount.toLocaleString()} rows) / 20% Testing (${datasetAudit.testCount.toLocaleString()} rows), random_state = 42.`,
    `• Feature Scaling: StandardScaler z = (x - μ) / σ fitted strictly on X_train to eliminate data leakage for Linear & Ridge.`,
    `• Scale Invariance: Decision Tree splits depend on feature ordering rather than scale, so trees train on raw units.`,
  ];
  prepLines.forEach((l, i) => doc.text(l, margin + 12, prepBoxY + 18 + i * 15));

  // Section 3: Mandatory Baseline Model Comparison Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('3. Mandatory Baseline Model Performance Comparison (Test Set)', margin, 320);

  const colsX = [margin + 8, margin + 170, margin + 275, margin + 332, margin + 388, margin + 444, margin + 485];
  const tblY = 332;
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, tblY, contentW, 20, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  ['Model', 'Parameters', 'Train RMSE', 'Test RMSE', 'Test MAE', 'Test R²', 'CV'].forEach((h, i) => {
    doc.text(h, colsX[i], tblY + 13);
  });

  baselineModels.forEach((m, idx) => {
    const ry = tblY + 34 + idx * 24;
    const isBest = m.name === bestBaselineName;
    if (isBest) {
      doc.setFillColor(239, 246, 255);
      doc.rect(margin, ry - 12, contentW, 22, 'F');
    }
    doc.setFont('helvetica', isBest ? 'bold' : 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(15, 23, 42);
    doc.text(isBest ? `${m.name} *` : m.name, colsX[0], ry + 2);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(71, 85, 105);
    doc.text(m.params.slice(0, 26), colsX[1], ry + 2);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(m.trainMetrics.rmse.toFixed(4), colsX[2], ry + 2);
    doc.setTextColor(isBest ? 29 : 15, isBest ? 78 : 23, isBest ? 216 : 42);
    doc.setFont('helvetica', isBest ? 'bold' : 'normal');
    doc.text(m.testMetrics.rmse.toFixed(4), colsX[3], ry + 2);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(m.testMetrics.mae.toFixed(4), colsX[4], ry + 2);
    doc.text(m.testMetrics.r2.toFixed(4), colsX[5], ry + 2);
    doc.text(m.cvRmse.toFixed(3), colsX[6], ry + 2);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, ry + 10, W - margin, ry + 10);
  });

  doc.setFont('helvetica', 'italic');
  doc.setFontSize(7.8);
  doc.setTextColor(100, 116, 139);
  doc.text(`* Best mandatory baseline model by lowest Test RMSE (${bestBaselineName}). R² denotes explained variance, not classification accuracy.`, margin, tblY + 114);

  // Section 4: Vector Bar Charts (RMSE & R2 Comparison)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('4. Test RMSE & R² Visual Comparison (All Models Including Tuned)', margin, 476);

  const chartBoxW = (contentW - 18) / 2;
  const chartBoxY = 488;
  const chartBoxH = 178;

  const optRows = optimization.optimizedComparison;
  const shortLabels = ['LR Base', 'Ridge Base', 'Ridge Opt', 'Tree Base', 'Tree Opt'];

  // Left: RMSE Bar Chart
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(margin, chartBoxY, chartBoxW, chartBoxH, 5, 5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(15, 23, 42);
  doc.text('Test RMSE ($100k) — Lower is Better', margin + 12, chartBoxY + 18);

  const maxRmse = Math.max(...optRows.map((r) => r.testRmse)) * 1.15;
  const minRmseVal = Math.min(...optRows.map((r) => r.testRmse));
  optRows.forEach((row, i) => {
    const by = chartBoxY + 34 + i * 27;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(71, 85, 105);
    doc.text(shortLabels[i], margin + 12, by + 11);
    const barX = margin + 62;
    const maxBW = chartBoxW - 118;
    const bw = (row.testRmse / maxRmse) * maxBW;
    const isBest = row.testRmse === minRmseVal;
    doc.setFillColor(isBest ? 5 : 29, isBest ? 150 : 78, isBest ? 105 : 216);
    doc.rect(barX, by + 2, bw, 13, 'F');
    doc.setFont('helvetica', isBest ? 'bold' : 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(row.testRmse.toFixed(4), barX + bw + 5, by + 11);
  });

  // Right: R² Bar Chart
  const rChartX = margin + chartBoxW + 18;
  doc.setFillColor(255, 255, 255);
  doc.roundedRect(rChartX, chartBoxY, chartBoxW, chartBoxH, 5, 5, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(15, 23, 42);
  doc.text('Test R² Score — Higher is Better', rChartX + 12, chartBoxY + 18);

  const maxR2 = Math.max(...optRows.map((r) => r.testR2));
  optRows.forEach((row, i) => {
    const by = chartBoxY + 34 + i * 27;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.8);
    doc.setTextColor(71, 85, 105);
    doc.text(shortLabels[i], rChartX + 12, by + 11);
    const barX = rChartX + 62;
    const maxBW = chartBoxW - 118;
    const bw = (row.testR2 / 0.85) * maxBW;
    const isBest = row.testR2 === maxR2;
    doc.setFillColor(isBest ? 5 : 59, isBest ? 150 : 130, isBest ? 105 : 246);
    doc.rect(barX, by + 2, bw, 13, 'F');
    doc.setFont('helvetica', isBest ? 'bold' : 'normal');
    doc.setTextColor(15, 23, 42);
    doc.text(row.testR2.toFixed(4), barX + bw + 5, by + 11);
  });

  // Section 5: StandardScaler Summary (Compact)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('5. Training-Set Feature Scaling Summary (StandardScaler)', margin, 694);

  const scText = scaler.comparison
    .map((s) => `${s.feature}: μ=${s.rawMean.toFixed(2)}, σ=${s.rawStd.toFixed(2)}`)
    .join('   |   ');
  const wrappedSc = doc.splitTextToSize(scText, contentW);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.8);
  doc.setTextColor(71, 85, 105);
  doc.text(wrappedSc, margin, 712);

  drawFooter(1);

  // ==================== PAGE 2: OPTIMIZATION, GENERALIZATION & CONCLUSION ====================
  doc.addPage();

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(15, 23, 42);
  doc.text('Hyperparameter Optimization, Best Model & Conclusions', margin, 50);
  doc.setDrawColor(226, 232, 240);
  doc.line(margin, 60, W - margin, 60);

  // Section 6: Baseline vs Optimized Table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('6. Baseline vs. 5-Fold CV Optimized Results (Training-Only Tuning)', margin, 82);

  const optTblY = 94;
  const oCols = [margin + 8, margin + 178, margin + 300, margin + 354, margin + 408, margin + 462];
  doc.setFillColor(241, 245, 249);
  doc.rect(margin, optTblY, contentW, 20, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.8);
  doc.setTextColor(71, 85, 105);
  ['Model Variant', 'Best Config', 'CV RMSE', 'Test RMSE', 'Test R²', 'Improv %'].forEach((h, i) => {
    doc.text(h, oCols[i], optTblY + 13);
  });

  optRows.forEach((row, idx) => {
    const ry = optTblY + 34 + idx * 22;
    const isWin = row.model === optimization.bestOptimizedOverall.model;
    if (isWin) {
      doc.setFillColor(236, 253, 245);
      doc.rect(margin, ry - 12, contentW, 21, 'F');
    }
    doc.setFont('helvetica', isWin ? 'bold' : 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(15, 23, 42);
    doc.text(row.model, oCols[0], ry + 2);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.4);
    doc.setTextColor(71, 85, 105);
    doc.text(row.params.slice(0, 29), oCols[1], ry + 2);
    doc.setFontSize(8.2);
    doc.text(row.cvRmse.toFixed(4), oCols[2], ry + 2);
    doc.setTextColor(isWin ? 5 : 15, isWin ? 150 : 23, isWin ? 105 : 42);
    doc.setFont('helvetica', isWin ? 'bold' : 'normal');
    doc.text(row.testRmse.toFixed(4), oCols[3], ry + 2);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(row.testR2.toFixed(4), oCols[4], ry + 2);
    doc.text(`${row.improvementPct >= 0 ? '+' : ''}${row.improvementPct.toFixed(2)}%`, oCols[5], ry + 2);
    doc.setDrawColor(226, 232, 240);
    doc.line(margin, ry + 9, W - margin, ry + 9);
  });

  // Section 7: Actual vs Predicted Scatter (Best Optimized Model)
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('7. Actual vs Predicted House Prices — Best Model (Optimized Decision Tree)', margin, 242);

  const sx = margin;
  const sy = 254;
  const sw = contentW;
  const sh = 205;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(sx, sy, sw, sh, 5, 5, 'FD');

  const px0 = sx + 48;
  const py0 = sy + 18;
  const pw = sw - 74;
  const ph = sh - 52;

  doc.setDrawColor(241, 245, 249);
  for (let t = 0; t <= 5; t++) {
    const gx = px0 + (t / 5) * pw;
    const gy = py0 + ph - (t / 5) * ph;
    doc.line(gx, py0, gx, py0 + ph);
    doc.line(px0, gy, px0 + pw, gy);
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(`$${t * 100}k`, gx, py0 + ph + 12, { align: 'center' });
    doc.text(`$${t * 100}k`, px0 - 6, gy + 3, { align: 'right' });
  }

  doc.setFillColor(5, 150, 105);
  TASK2_DATA.scatterSample.forEach((pt) => {
    const cx = px0 + (Math.max(0, Math.min(5.2, pt.actual)) / 5.2) * pw;
    const cy = py0 + ph - (Math.max(0, Math.min(5.2, pt.dtOptPred)) / 5.2) * ph;
    doc.circle(cx, cy, 1.4, 'F');
  });

  doc.setDrawColor(220, 38, 38);
  doc.setLineWidth(1.4);
  doc.line(px0, py0 + ph, px0 + pw, py0);
  doc.setLineWidth(1);
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('Actual HousePrice ($100k)', px0 + pw / 2, py0 + ph + 26, { align: 'center' });

  // Section 8: Best Model Selection & Justification
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('8. Intelligent Best Model Selection & Overfitting Analysis', margin, 488);

  const justBoxY = 500;
  doc.setFillColor(239, 246, 255);
  doc.setDrawColor(191, 219, 254);
  doc.roundedRect(margin, justBoxY, contentW, 106, 5, 5, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(30, 64, 175);
  doc.text(
    `Selected Best Model (Optimized): ${optimization.bestOptimizedOverall.model}  (Test RMSE ${optimization.bestOptimizedOverall.testRmse.toFixed(4)} | R² ${optimization.bestOptimizedOverall.testR2.toFixed(4)})`,
    margin + 12,
    justBoxY + 19
  );
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.6);
  doc.setTextColor(30, 41, 59);
  const justLines = doc.splitTextToSize(
    `• Baseline Winner: ${bestBaselineName} (RMSE ${baselineModels.find((m) => m.name === bestBaselineName)?.testMetrics.rmse.toFixed(4)}, R² ${baselineModels.find((m) => m.name === bestBaselineName)?.testMetrics.r2.toFixed(4)}) slightly outperformed Linear & Ridge (0.7469) by capturing non-linear income thresholds.\n` +
      `• Regularization Finding: Ridge alpha sweep selected alpha=${optimization.bestRidgeAlpha} via 5-fold CV (0.7355 vs 0.7358), showing linear bias dominates variance on 16,512 rows.\n` +
      `• Variance Trade-off: Tuned Decision Tree (depth=${optimization.bestDtParams.maxDepth}, split=${optimization.bestDtParams.minSamplesSplit}, leaf=${optimization.bestDtParams.minSamplesLeaf}) cut Test RMSE by 16.41% (0.7405 -> 0.6190), though Train RMSE (${optimization.dtOptModel.trainMetrics.rmse.toFixed(4)}) vs Test RMSE (${optimization.dtOptModel.testMetrics.rmse.toFixed(4)}) indicates higher variance — motivating ensemble methods (Random Forest / Gradient Boosting) next.`,
    contentW - 24
  );
  doc.text(justLines, margin + 12, justBoxY + 36);

  // Section 9: Key Learning Outcomes & Conclusion
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text('9. Key Learning Outcomes & Final Conclusion', margin, 636);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(51, 65, 85);
  const concLines = [
    '1. Fitting StandardScaler inside CV folds and strictly on X_train guarantees realistic, leakage-free evaluation metrics.',
    '2. Model complexity matters more than L2 shrinkage when a linear model underfits non-linear geographic house price patterns.',
    '3. Single Decision Trees capture sharp micro-market thresholds (MedInc, Latitude, Longitude) effectively but require depth/leaf pruning to manage variance.',
    '4. Disclaimer: Predictions reflect historical 1990 California Census data and should not be used as current real estate appraisals.',
  ];
  concLines.forEach((l, i) => {
    const wrapped = doc.splitTextToSize(l, contentW);
    doc.text(wrapped, margin, 654 + i * 26);
  });

  drawFooter(2);

  doc.save('AI_ML_Task2_Report.pdf');
}
