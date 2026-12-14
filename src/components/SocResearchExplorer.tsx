import React, { useMemo, useState } from 'react';
import { BookOpen, FileText, SlidersHorizontal } from 'lucide-react';
import {
  CLASSIFIER_COMPARISON,
  PAPER_FINDINGS,
  PAPER_METADATA,
  PAPER_OBJECTIVES,
  PAPER_REFERENCES,
  PAPER_SUGGESTIONS,
} from '../data/studyContent';

type PaperTab = 'objectives' | 'findings' | 'suggestions' | 'references';

export const SocResearchExplorer: React.FC = () => {
  // Interactive Confusion Matrix State
  const [tp, setTp] = useState(85);
  const [tn, setTn] = useState(880);
  const [fp, setFp] = useState(20);
  const [fn, setFn] = useState(15);

  const [paperTab, setPaperTab] = useState<PaperTab>('objectives');
  const [showPdfViewer, setShowPdfViewer] = useState(false);

  const metrics = useMemo(() => {
    const total = tp + tn + fp + fn;
    const accuracy = total > 0 ? (tp + tn) / total : 0;
    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
    const fpr = fp + tn > 0 ? fp / (fp + tn) : 0;
    return { total, accuracy, precision, recall, f1, fpr };
  }, [tp, tn, fp, fn]);

  function applyPreset(preset: 'balanced' | 'imbalanced' | 'alert-fatigue' | 'missed-threats') {
    if (preset === 'balanced') {
      setTp(85);
      setTn(880);
      setFp(20);
      setFn(15);
    } else if (preset === 'imbalanced') {
      // High accuracy trap: 98% accuracy yet 0% recall!
      setTp(2);
      setTn(980);
      setFp(0);
      setFn(18);
    } else if (preset === 'alert-fatigue') {
      setTp(90);
      setTn(700);
      setFp(200);
      setFn(10);
    } else {
      setTp(45);
      setTn(895);
      setFp(5);
      setFn(55);
    }
  }

  const pct = (val: number) => `${(val * 100).toFixed(1)}%`;

  return (
    <div className="space-y-0">
      {/* Classifier Comparison Section */}
      <section className="py-16 border-t border-slate-200 dark:border-slate-800">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
              Section 03 · Classifier Analysis (Section 7.2)
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 [text-wrap:balance]">
              Conceptual Comparison of Supervised Detection Algorithms
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
              The attached research paper compares three foundational classifiers used with labelled network-flow datasets such as CICIDS2017. Suitability depends on campus traffic, threat patterns, and interpretability needs—no single algorithm is universally superior.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
            {CLASSIFIER_COMPARISON.map((item) => (
              <div
                key={item.name}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between"
              >
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{item.reference}</p>
                  <h3 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-50">
                    {item.name}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.mechanism}
                  </p>
                </div>

                <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3 text-xs">
                  <div>
                    <span className="font-semibold text-slate-900 dark:text-slate-100">
                      SOC Role:{' '}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300">
                      {item.socInterpretation}
                    </span>
                  </div>
                  <div>
                    <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                      Strength:{' '}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300">{item.strength}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-amber-700 dark:text-amber-400">
                      Limitation:{' '}
                    </span>
                    <span className="text-slate-600 dark:text-slate-300">{item.caution}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Evaluation Measures & Confusion Matrix Lab */}
      <section id="metrics-lab" className="py-16 border-t border-slate-200 dark:border-slate-800">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
                Section 04 · Interactive Evaluation Sandbox (Sections 7.3 &amp; 7.4)
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 [text-wrap:balance]">
                Why Accuracy Alone Fails: Explore Precision, Recall &amp; False Positive Rate
              </h2>
              <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
                Adjust True Positives (TP), True Negatives (TN), False Positives (FP), and False Negatives (FN) or load a preset scenario to observe how class imbalance hides missed attacks and how false positives cause SOC alert fatigue.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => applyPreset('balanced')}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                Balanced Triage
              </button>
              <button
                type="button"
                onClick={() => applyPreset('imbalanced')}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                Class Imbalance Trap
              </button>
              <button
                type="button"
                onClick={() => applyPreset('alert-fatigue')}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                Alert Fatigue (High FP)
              </button>
              <button
                type="button"
                onClick={() => applyPreset('missed-threats')}
                className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                Missed Attacks (High FN)
              </button>
            </div>
          </div>

          {/* 5 Live Metric Columns */}
          <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Accuracy</p>
              <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                {pct(metrics.accuracy)}
              </p>
              <p className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400">
                (TP+TN) / Total
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Precision</p>
              <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-sky-700 dark:text-sky-400">
                {pct(metrics.precision)}
              </p>
              <p className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400">
                TP / (TP+FP)
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">Recall</p>
              <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                {pct(metrics.recall)}
              </p>
              <p className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400">
                TP / (TP+FN)
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">F1-Score</p>
              <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                {pct(metrics.f1)}
              </p>
              <p className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400">
                2PR / (P+R)
              </p>
            </div>
            <div className="col-span-2 sm:col-span-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
              <p className="text-xs text-slate-500 dark:text-slate-400">False Positive Rate</p>
              <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                {pct(metrics.fpr)}
              </p>
              <p className="mt-1 text-xs font-mono text-slate-500 dark:text-slate-400">
                FP / (FP+TN)
              </p>
            </div>
          </div>

          {/* Sliders & Operational Impact Analysis */}
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  <SlidersHorizontal className="h-4 w-4 text-sky-600" aria-hidden="true" />
                  <span>Confusion Matrix Event Counts</span>
                </div>
                <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  Total Events: {metrics.total}
                </span>
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <label htmlFor="slider-tp">True Positives (TP — Malicious Detected)</label>
                  <span className="font-mono tabular-nums">{tp} records</span>
                </div>
                <input
                  id="slider-tp"
                  type="range"
                  min={0}
                  max={250}
                  value={tp}
                  onChange={(e) => setTp(Number(e.target.value))}
                  className="mt-2 w-full accent-sky-700 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <label htmlFor="slider-tn">True Negatives (TN — Benign Cleared)</label>
                  <span className="font-mono tabular-nums">{tn} records</span>
                </div>
                <input
                  id="slider-tn"
                  type="range"
                  min={50}
                  max={1000}
                  value={tn}
                  onChange={(e) => setTn(Number(e.target.value))}
                  className="mt-2 w-full accent-sky-700 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <label htmlFor="slider-fp">False Positives (FP — False Alarms / Alert Fatigue)</label>
                  <span className="font-mono tabular-nums text-amber-700 dark:text-amber-400">
                    {fp} records
                  </span>
                </div>
                <input
                  id="slider-fp"
                  type="range"
                  min={0}
                  max={300}
                  value={fp}
                  onChange={(e) => setFp(Number(e.target.value))}
                  className="mt-2 w-full accent-amber-600 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                  <label htmlFor="slider-fn">False Negatives (FN — Missed Attacks)</label>
                  <span className="font-mono tabular-nums text-red-600 dark:text-red-400">
                    {fn} records
                  </span>
                </div>
                <input
                  id="slider-fn"
                  type="range"
                  min={0}
                  max={150}
                  value={fn}
                  onChange={(e) => setFn(Number(e.target.value))}
                  className="mt-2 w-full accent-red-600 cursor-pointer"
                />
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-4">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                SOC Operational Impact Interpretation
              </h3>
              <div className="rounded-lg border border-amber-200 dark:border-amber-900 bg-amber-50/60 dark:bg-amber-950/25 p-4">
                <p className="text-xs font-semibold text-amber-900 dark:text-amber-300">
                  False Positives ({fp} false alerts · {pct(metrics.fpr)} FPR)
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  Normal campus activities like large software downloads or LMS traffic bursts share statistical patterns with threats. High FP volume drives analyst fatigue and wasted triage hours.
                </p>
              </div>
              <div className="rounded-lg border border-red-200 dark:border-red-900 bg-red-50/60 dark:bg-red-950/25 p-4">
                <p className="text-xs font-semibold text-red-900 dark:text-red-300">
                  False Negatives ({fn} missed threats · {pct(metrics.recall)} Recall)
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  Malicious phishing callbacks or intrusions classified as benign generate zero alerts, leading to delayed detection or undiscovered compromises.
                </p>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Notice how Accuracy ({pct(metrics.accuracy)}) can remain above 95% even when Recall drops sharply under class imbalance.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Complete Research Paper Repository & PDF Viewer */}
      <section id="research-paper" className="py-16 border-t border-slate-200 dark:border-slate-800">
        <div className="mx-auto max-w-[1200px] px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div className="max-w-2xl">
              <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
                Section 05 · Attached Research Study Reference
              </p>
              <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 [text-wrap:balance]">
                {PAPER_METADATA.title}
              </h2>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                {PAPER_METADATA.author} · {PAPER_METADATA.program} · {PAPER_METADATA.institution}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => setShowPdfViewer((prev) => !prev)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-900 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
              >
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                <span>{showPdfViewer ? 'Hide Embedded PDF' : 'Read Original PDF'}</span>
              </button>
              <a
                href={PAPER_METADATA.pdfPath}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 dark:bg-sky-600 hover:bg-slate-800 dark:hover:bg-sky-500 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap"
              >
                <FileText className="h-4 w-4" aria-hidden="true" />
                <span>Open PDF</span>
              </a>
            </div>
          </div>

          {showPdfViewer && (
            <div className="mt-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
              <iframe
                title="AI-Powered Security Operations Center Research Paper PDF"
                src={PAPER_METADATA.pdfPath}
                className="w-full h-[540px] border-0"
              />
            </div>
          )}

          <div className="mt-8 flex flex-wrap gap-2">
            {(
              [
                ['objectives', '7 Objectives'],
                ['findings', '8 Key Findings'],
                ['suggestions', '8 Recommendations'],
                ['references', '11 References'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPaperTab(key)}
                className={`rounded-lg border px-4 py-2 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  paperTab === key
                    ? 'border-sky-600 bg-sky-700 text-white dark:bg-sky-600'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="mt-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            {paperTab === 'objectives' && (
              <ol className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-700 dark:text-slate-300">
                {PAPER_OBJECTIVES.map((obj, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-400 mt-0.5 tabular-nums">
                      0{idx + 1}.
                    </span>
                    <span>{obj}</span>
                  </li>
                ))}
              </ol>
            )}
            {paperTab === 'findings' && (
              <ol className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-700 dark:text-slate-300">
                {PAPER_FINDINGS.map((finding, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-400 mt-0.5 tabular-nums">
                      0{idx + 1}.
                    </span>
                    <span>{finding}</span>
                  </li>
                ))}
              </ol>
            )}
            {paperTab === 'suggestions' && (
              <ol className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-slate-700 dark:text-slate-300">
                {PAPER_SUGGESTIONS.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span className="font-mono text-xs font-semibold text-sky-700 dark:text-sky-400 mt-0.5 tabular-nums">
                      0{idx + 1}.
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ol>
            )}
            {paperTab === 'references' && (
              <ol className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
                {PAPER_REFERENCES.map((ref, idx) => (
                  <li key={idx} className="flex items-start gap-3">
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
                      [{idx + 1}]
                    </span>
                    <span>{ref}</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
