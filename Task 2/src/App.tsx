import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { EdaExplorerView } from './components/EdaExplorerView';
import { ModelsComparisonView } from './components/ModelsComparisonView';
import { NotebookView } from './components/NotebookView';
import { PredictorWorkspace } from './components/PredictorWorkspace';
import { ReportSlidesView } from './components/ReportSlidesView';
import { exportTask2PdfReport } from './utils/task2PdfReport';

type TabKey = 'predictor' | 'models' | 'eda' | 'notebook' | 'report';
type ThemeMode = 'light' | 'dark';

const NAV_ITEMS: Array<{ key: TabKey; label: string }> = [
  { key: 'predictor', label: 'Predictor' },
  { key: 'models', label: 'Models & Tuning' },
  { key: 'eda', label: 'EDA & Map' },
  { key: 'notebook', label: 'Notebooks' },
  { key: 'report', label: 'Reports' },
];

const TAB_TITLES: Record<TabKey, string> = {
  predictor: 'Predictor Workspace',
  models: 'Models, Scaling & CV Tuning',
  eda: 'EDA, Outliers & California Map',
  notebook: 'Jupyter Notebooks & Downloads',
  report: 'Executive PDF Reports',
};

function getInitialTheme(): ThemeMode {
  if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
    return 'dark';
  }
  return 'light';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('predictor');
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    const isDark = theme === 'dark';
    document.documentElement.classList.toggle('dark', isDark);
    try {
      localStorage.setItem('chl-theme', theme);
    } catch {
      // ignore storage failure
    }
  }, [theme]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors duration-150">
      {/* Three-Zone Top Bar */}
      <header className="no-print sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('predictor')}
            className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            California Housing Lab
          </button>

          {/* Zone 2: 5 Single-line Text Navigation Links */}
          <nav
            aria-label="Primary Workspace Views"
            className="hidden md:flex items-center gap-6 text-sm font-medium"
          >
            {NAV_ITEMS.map((item) => {
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    isActive
                      ? 'text-slate-900 dark:text-slate-100 border-blue-700 dark:border-blue-500'
                      : 'text-slate-500 dark:text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-slate-100 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={exportTask2PdfReport}
              className="px-4 py-2 text-xs font-medium text-white bg-slate-900 dark:bg-blue-700 rounded-lg hover:bg-slate-800 dark:hover:bg-blue-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Export PDF Report
            </button>
          </div>
        </div>

        {/* Mobile Tab Strip */}
        <div className="md:hidden border-t border-slate-100 dark:border-slate-800 px-4 py-2 flex items-center gap-4 overflow-x-auto">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`text-xs font-medium py-1 whitespace-nowrap shrink-0 border-b-2 ${
                  isActive
                    ? 'text-slate-900 dark:text-slate-100 border-blue-700 dark:border-blue-500'
                    : 'text-slate-500 dark:text-slate-400 border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-[1280px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Workspace Utility Toolbar: Breadcrumb & Light / Dark Switch */}
        <div className="no-print flex items-center justify-between gap-4 mb-6">
          <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span>Workspace</span>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-slate-800 dark:text-slate-200">
              {TAB_TITLES[activeTab]}
            </span>
          </div>

          <div
            role="group"
            aria-label="Color theme"
            className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shrink-0"
          >
            <button
              type="button"
              onClick={() => setTheme('light')}
              aria-pressed={theme === 'light'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                theme === 'light'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Sun className="w-3.5 h-3.5" />
              Light
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              aria-pressed={theme === 'dark'}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                theme === 'dark'
                  ? 'bg-slate-800 text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <Moon className="w-3.5 h-3.5" />
              Dark
            </button>
          </div>
        </div>

        {activeTab === 'predictor' && (
          <PredictorWorkspace onNavigateTab={setActiveTab} />
        )}
        {activeTab === 'models' && <ModelsComparisonView />}
        {activeTab === 'eda' && <EdaExplorerView />}
        {activeTab === 'notebook' && <NotebookView />}
        {activeTab === 'report' && <ReportSlidesView />}
      </main>

      {/* Quiet Footer */}
      <footer className="no-print border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 mt-12">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <p>
            California Housing Lab · Feature Engineering, Model Optimization & Performance Comparison (Task 1 & Task 2)
          </p>
          <div className="flex flex-wrap items-center gap-4">
            <a
              href="/deliverables/AI_ML_Task2_Model_Comparison.ipynb"
              download="AI_ML_Task2_Model_Comparison.ipynb"
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline whitespace-nowrap"
            >
              Task2_Notebook.ipynb
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/deliverables/model_comparison.csv"
              download="model_comparison.csv"
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline whitespace-nowrap"
            >
              model_comparison.csv
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/deliverables/task1_ml_linear_regression.ipynb"
              download="task1_ml_linear_regression.ipynb"
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline whitespace-nowrap"
            >
              Task1_Notebook.ipynb
            </a>
            <span aria-hidden="true">·</span>
            <a
              href="/deliverables/README.md"
              download="README.md"
              className="hover:text-slate-900 dark:hover:text-slate-100 hover:underline whitespace-nowrap"
            >
              README.md
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
