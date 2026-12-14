import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookmarkCheck,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  MessageSquare,
  ShieldAlert,
} from 'lucide-react';
import type { MlEvaluationReport, UserProfile } from '../types';

interface MlScorecardReportViewProps {
  report: MlEvaluationReport;
  user: UserProfile | null;
  authToken: string | null;
  onBackToBuilder: () => void;
  onPromptLogin: () => void;
  onAskChatbotWithPrompt: (prompt: string) => void;
}

export const MlScorecardReportView: React.FC<MlScorecardReportViewProps> = ({
  report,
  user,
  authToken,
  onBackToBuilder,
  onPromptLogin,
  onAskChatbotWithPrompt,
}) => {
  const [outcomeFilter, setOutcomeFilter] = useState<'ALL' | 'TP' | 'TN' | 'FP' | 'FN'>('ALL');
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const selected = report.selectedResult;
  const cm = selected.confusionMatrix;
  const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

  const scorecardBand = useMemo(() => {
    if (selected.f1Score >= 0.9 && selected.falsePositiveRate <= 0.08) {
      return {
        label: 'High-Reliability Triage',
        note: 'Strong balance between catching malicious flows and keeping false-positive alert fatigue low.',
      };
    }
    if (selected.f1Score >= 0.78) {
      return {
        label: 'Moderate Triage Support',
        note: 'Useful prioritization signal; review threshold and feature selection to reduce false alarms or missed threats.',
      };
    }
    return {
      label: 'Requires Threshold / Feature Tuning',
      note: 'Elevated error rate under current class balance or hyperparameters; human SOC correlation is mandatory.',
    };
  }, [selected.f1Score, selected.falsePositiveRate]);

  const filteredPredictions = useMemo(() => {
    if (outcomeFilter === 'ALL') return report.testPredictions;
    return report.testPredictions.filter((row) => row.outcome === outcomeFilter);
  }, [report.testPredictions, outcomeFilter]);

  function handleExportJson() {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ml-scorecard-${report.runId}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function handleExportCsv() {
    const headers = ['RecordID', 'Profile', 'Category', 'Actual', 'Predicted', 'RiskProbability', 'Outcome'];
    const lines = report.testPredictions.map((row) => [
      row.id,
      `"${row.profileName.replace(/"/g, '""')}"`,
      `"${row.category}"`,
      row.actualLabel === 1 ? 'Malicious' : 'Benign',
      row.predictedLabel === 1 ? 'Malicious' : 'Benign',
      (row.probability * 100).toFixed(1) + '%',
      row.outcome,
    ]);
    const csv = [headers.join(','), ...lines.map((l) => l.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ml-predictions-${report.runId}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  async function handleSaveToDashboard() {
    if (!user || !authToken) {
      onPromptLogin();
      return;
    }
    setSaving(true);
    setSaveStatus(null);
    setSaveError(null);
    try {
      const summary =
        `Model: ${selected.displayName} (${report.datasetMeta.trainSplitPercent}% train / ${100 - report.datasetMeta.trainSplitPercent}% test, ${report.datasetMeta.totalRecords} records). ` +
        `Accuracy ${pct(selected.accuracy)}, Precision ${pct(selected.precision)}, Recall ${pct(selected.recall)}, F1 ${pct(selected.f1Score)}, FPR ${pct(selected.falsePositiveRate)}. ` +
        `Target sample verdict: ${selected.customSamplePrediction.predictedLabel === 1 ? 'Malicious' : 'Benign'} (${pct(selected.customSamplePrediction.probability)} risk · ${selected.customSamplePrediction.triageSignal}).`;

      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          title: `ML Scorecard: ${selected.displayName} (${report.runId})`,
          category: 'SOC Triage',
          content: summary,
        }),
      });
      if (!res.ok) {
        const err = (await res.json()) as { error?: string };
        throw new Error(err.error || 'Could not save scorecard summary.');
      }
      setSaveStatus(`Scorecard summary saved to ${user.privateDomain} workspace.`);
    } catch (err: unknown) {
      setSaveError(err instanceof Error ? err.message : 'Unable to save scorecard.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="py-10">
      <div className="mx-auto max-w-[1200px] px-6 space-y-8">
        {/* Top Redirected Report Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div>
            <p className="text-xs font-mono text-slate-500 dark:text-slate-400">
              ML Lab / Output Screen / Scorecard Report · {report.runId}
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              {selected.displayName} Evaluation Scorecard Report
            </h1>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              Evaluated {report.datasetMeta.testCount} held-out test records ({report.datasetMeta.trainCount} training records · {report.datasetMeta.maliciousPrevalencePercent}% attack prevalence · Threshold {report.hyperparameters.decisionThreshold.toFixed(2)})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onBackToBuilder}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Modify &amp; Re-Run</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onAskChatbotWithPrompt(
                  `Analyze this live ${selected.displayName} evaluation run (${report.runId}): Accuracy ${pct(selected.accuracy)}, Precision ${pct(selected.precision)}, Recall ${pct(selected.recall)}, F1-Score ${pct(selected.f1Score)}, False Positive Rate ${pct(selected.falsePositiveRate)} (TP=${cm.tp}, FP=${cm.fp}, FN=${cm.fn}, TN=${cm.tn}). The target sample was classified as ${selected.customSamplePrediction.predictedLabel === 1 ? 'Malicious' : 'Benign'} at ${pct(selected.customSamplePrediction.probability)} probability (${selected.customSamplePrediction.triageSignal}). What operational adjustments or human investigation steps do you recommend?`,
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-sky-300 dark:border-sky-800 bg-sky-50/70 dark:bg-sky-950/30 px-3.5 py-2 text-xs font-semibold text-sky-800 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-950/60 cursor-pointer whitespace-nowrap"
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Ask AI About Scorecard</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSaveToDashboard()}
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
            >
              <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{user ? (saving ? 'Saving...' : 'Save to Dashboard') : 'Sign In to Save'}</span>
            </button>
          </div>
        </div>

        {saveStatus && (
          <div className="rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/30 px-4 py-3 text-xs font-medium text-emerald-800 dark:text-emerald-300">
            {saveStatus}
          </div>
        )}
        {saveError && (
          <div className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-xs font-medium text-red-800 dark:text-red-300">
            {saveError}
          </div>
        )}

        {/* Executive Scorecard & Target Sample Classification */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Target Sample Prediction Result (7 cols) */}
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-4">
                <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
                  Target Traffic Sample Prediction ({selected.displayName})
                </p>
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                  {selected.customSamplePrediction.triageSignal}
                </span>
              </div>

              <div className="mt-4 flex flex-wrap items-baseline gap-4">
                <div className="flex items-center gap-2.5">
                  {selected.customSamplePrediction.predictedLabel === 1 ? (
                    <ShieldAlert className="h-6 w-6 text-red-600 dark:text-red-400" aria-hidden="true" />
                  ) : (
                    <CheckCircle2 className="h-6 w-6 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                  )}
                  <span className="text-2xl font-semibold text-slate-900 dark:text-slate-50">
                    {selected.customSamplePrediction.predictedLabel === 1
                      ? 'Malicious / Phishing Threat'
                      : 'Benign Campus Traffic'}
                  </span>
                </div>
                <span className="text-lg font-mono font-semibold tabular-nums text-slate-700 dark:text-slate-300">
                  {pct(selected.customSamplePrediction.probability)} risk score
                </span>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                Input Features: Duration {report.customSample.flowDurationMs} ms · Bytes {report.customSample.totalBytes} · Fwd/Bwd {report.customSample.totalFwdPackets}/{report.customSample.totalBwdPackets} pkts · SYN {report.customSample.synFlagCount} · URL Entropy {report.customSample.urlEntropyScore} · Domain Mismatch {report.customSample.senderDomainMismatch === 1 ? 'Yes' : 'No'}
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 grid grid-cols-3 gap-3 text-xs">
              {report.allModels.map((m) => (
                <div key={m.algorithm}>
                  <p className="text-slate-500 dark:text-slate-400">{m.displayName}</p>
                  <p className="mt-0.5 font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                    {m.customSamplePrediction.predictedLabel === 1 ? 'Malicious' : 'Benign'} (
                    {pct(m.customSamplePrediction.probability)})
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Overall Scorecard Summary Card (5 cols) */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Composite F1 Scorecard Assessment
              </p>
              <div className="mt-2 flex items-baseline justify-between gap-4">
                <p className="text-3xl font-mono font-semibold tabular-nums text-sky-700 dark:text-sky-400">
                  {pct(selected.f1Score)}
                </p>
                <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {scorecardBand.label}
                </span>
              </div>
              <p className="mt-3 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {scorecardBand.note}
              </p>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" aria-hidden="true" />
              <span>
                Per Section 7.1 of the paper, treat this scorecard as analyst prioritization support, not autonomous incident proof.
              </span>
            </div>
          </div>
        </div>

        {/* 5-Metric Evaluation Scorecard Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Accuracy</p>
            <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
              {pct(selected.accuracy)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Overall correct rate
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Precision</p>
            <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-sky-700 dark:text-sky-400">
              {pct(selected.precision)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Alert validity rate
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">Recall (Detection Rate)</p>
            <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
              {pct(selected.recall)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Attacks caught
            </p>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">F1-Score</p>
            <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
              {pct(selected.f1Score)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Precision / Recall balance
            </p>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
            <p className="text-xs text-slate-500 dark:text-slate-400">False Positive Rate</p>
            <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-400">
              {pct(selected.falsePositiveRate)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Benign flagged malicious
            </p>
          </div>
        </div>

        {/* Confusion Matrix + 3-Classifier Benchmark Table */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Confusion Matrix (5 cols) */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Test-Set Confusion Matrix
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Exact outcome counts across {report.datasetMeta.testCount} unseen test records.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-emerald-300 dark:border-emerald-800 bg-emerald-50/60 dark:bg-emerald-950/30 p-4">
                <p className="text-xs font-medium text-emerald-900 dark:text-emerald-300">
                  True Positive (TP)
                </p>
                <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                  {cm.tp}
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Malicious correctly flagged
                </p>
              </div>
              <div className="rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50/60 dark:bg-amber-950/30 p-4">
                <p className="text-xs font-medium text-amber-900 dark:text-amber-300">
                  False Positive (FP)
                </p>
                <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                  {cm.fp}
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Benign false alerts
                </p>
              </div>
              <div className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50/60 dark:bg-red-950/30 p-4">
                <p className="text-xs font-medium text-red-900 dark:text-red-300">
                  False Negative (FN)
                </p>
                <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                  {cm.fn}
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Malicious missed
                </p>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
                  True Negative (TN)
                </p>
                <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                  {cm.tn}
                </p>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                  Benign cleared safely
                </p>
              </div>
            </div>
          </div>

          {/* 3-Model Comparison Table (7 cols) */}
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Multi-Classifier Scorecard Comparison
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              All three algorithms from Section 7.2 evaluated on the identical train/test partition.
            </p>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pr-3 font-medium">Algorithm</th>
                    <th className="py-2.5 px-2 text-right font-medium">Accuracy</th>
                    <th className="py-2.5 px-2 text-right font-medium">Precision</th>
                    <th className="py-2.5 px-2 text-right font-medium">Recall</th>
                    <th className="py-2.5 px-2 text-right font-medium">F1-Score</th>
                    <th className="py-2.5 px-2 text-right font-medium">FPR</th>
                    <th className="py-2.5 pl-2 text-right font-medium">Time</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {report.allModels.map((model) => {
                    const isPrimary = model.algorithm === selected.algorithm;
                    return (
                      <tr
                        key={model.algorithm}
                        className={`h-11 ${
                          isPrimary ? 'bg-sky-50/60 dark:bg-sky-950/30 font-semibold' : ''
                        }`}
                      >
                        <td className="py-2.5 pr-3 text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {model.displayName} {isPrimary ? '(Primary)' : ''}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                          {pct(model.accuracy)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                          {pct(model.precision)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                          {pct(model.recall)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-sky-700 dark:text-sky-400">
                          {pct(model.f1Score)}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums">
                          {pct(model.falsePositiveRate)}
                        </td>
                        <td className="py-2.5 pl-2 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400">
                          {model.trainTimeMs} ms
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Feature Importance + Inspectable Rules */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Feature Importance Breakdown
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Normalized influence across network-flow and campus phishing attributes.
            </p>

            <div className="mt-5 space-y-3.5">
              {selected.featureImportances.map((item) => (
                <div key={item.feature}>
                  <div className="flex justify-between text-xs">
                    <span className="font-medium text-slate-800 dark:text-slate-200">
                      {item.label}
                    </span>
                    <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400">
                      {(item.weight * 100).toFixed(1)}%
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-sky-700 dark:bg-sky-500"
                      style={{ width: `${Math.max(4, Math.round(item.weight * 100))}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
              Inspectable Model Rules &amp; Coefficients
            </h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Transparent logic extracted from the trained {selected.displayName} for SOC auditability.
            </p>

            <ul className="mt-5 space-y-2.5 text-xs font-mono text-slate-700 dark:text-slate-300">
              {selected.decisionRules.map((rule, idx) => (
                <li
                  key={idx}
                  className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 leading-relaxed"
                >
                  {rule}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Held-Out Test Prediction Ledger */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Held-Out Test Prediction Ledger
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Inspect individual test predictions to audit false positives and false negatives.
              </p>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['ALL', 'TP', 'TN', 'FP', 'FN'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setOutcomeFilter(status)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                    outcomeFilter === status
                      ? 'bg-sky-700 text-white dark:bg-sky-600'
                      : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
          </div>

          {filteredPredictions.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
              No test records match the {outcomeFilter} filter.
            </p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pr-3 font-medium">Traffic Profile</th>
                    <th className="py-2.5 px-2 font-medium">Category</th>
                    <th className="py-2.5 px-2 font-medium">Actual</th>
                    <th className="py-2.5 px-2 font-medium">Predicted</th>
                    <th className="py-2.5 px-2 text-right font-medium">Risk %</th>
                    <th className="py-2.5 pl-2 text-right font-medium">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredPredictions.map((row) => (
                    <tr key={row.id} className="h-10">
                      <td className="py-2 pr-3 font-medium text-slate-800 dark:text-slate-200">
                        {row.profileName}
                      </td>
                      <td className="py-2 px-2 text-slate-600 dark:text-slate-300">
                        {row.category}
                      </td>
                      <td className="py-2 px-2">
                        {row.actualLabel === 1 ? 'Malicious' : 'Benign'}
                      </td>
                      <td className="py-2 px-2">
                        {row.predictedLabel === 1 ? 'Malicious' : 'Benign'}
                      </td>
                      <td className="py-2 px-2 text-right font-mono tabular-nums">
                        {(row.probability * 100).toFixed(1)}%
                      </td>
                      <td
                        className={`py-2 pl-2 text-right font-mono font-semibold ${
                          row.outcome === 'TP' || row.outcome === 'TN'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : row.outcome === 'FP'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {row.outcome}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <p className="mt-5 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
            Reproducibility Audit: {report.datasetMeta.leakageGuard}
          </p>
        </div>
      </div>
    </section>
  );
};
