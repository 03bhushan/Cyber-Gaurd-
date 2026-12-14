import React, { useState } from 'react';
import { ArrowRight, Cpu, Database, Play, SlidersHorizontal } from 'lucide-react';
import type {
  MlEvaluationReport,
  MlEvaluationRequest,
  ModelAlgorithm,
  TrafficFeaturesInput,
} from '../types';

interface MlModelBuilderViewProps {
  initialConfig: MlEvaluationRequest;
  authToken?: string | null;
  onReportGenerated: (report: MlEvaluationReport, config: MlEvaluationRequest) => void;
  onBackToStudy: () => void;
}

const SAMPLE_PRESETS: Array<{
  id: string;
  label: string;
  description: string;
  features: TrafficFeaturesInput;
}> = [
  {
    id: 'phishing',
    label: 'Phishing SSO Callback',
    description: 'High URL entropy + mismatched sender domain returning credential POST traffic.',
    features: {
      flowDurationMs: 1450,
      totalFwdPackets: 22,
      totalBwdPackets: 6,
      totalBytes: 8400,
      packetLengthMean: 340,
      synFlagCount: 3,
      urlEntropyScore: 4.35,
      senderDomainMismatch: 1,
    },
  },
  {
    id: 'lms-download',
    label: 'Large Academic Download',
    description: 'Benign high-byte campus LMS download that often causes false positives.',
    features: {
      flowDurationMs: 11200,
      totalFwdPackets: 92,
      totalBwdPackets: 210,
      totalBytes: 145000,
      packetLengthMean: 1240,
      synFlagCount: 1,
      urlEntropyScore: 2.25,
      senderDomainMismatch: 0,
    },
  },
  {
    id: 'syn-flood',
    label: 'SYN Flood / DoS Burst',
    description: 'High forward packet rate and elevated SYN flags with minimal backward reply.',
    features: {
      flowDurationMs: 420,
      totalFwdPackets: 180,
      totalBwdPackets: 2,
      totalBytes: 19200,
      packetLengthMean: 92,
      synFlagCount: 34,
      urlEntropyScore: 2.85,
      senderDomainMismatch: 0,
    },
  },
  {
    id: 'normal-web',
    label: 'Normal Student Portal',
    description: 'Routine authenticated HTTPS campus portal traffic with matched domain.',
    features: {
      flowDurationMs: 980,
      totalFwdPackets: 12,
      totalBwdPackets: 14,
      totalBytes: 7200,
      packetLengthMean: 410,
      synFlagCount: 1,
      urlEntropyScore: 2.1,
      senderDomainMismatch: 0,
    },
  },
];

export const MlModelBuilderView: React.FC<MlModelBuilderViewProps> = ({
  initialConfig,
  authToken,
  onReportGenerated,
  onBackToStudy,
}) => {
  const [selectedModel, setSelectedModel] = useState<ModelAlgorithm>(initialConfig.selectedModel);
  const [totalSamples, setTotalSamples] = useState(initialConfig.totalSamples);
  const [trainSplitRatio, setTrainSplitRatio] = useState(initialConfig.trainSplitRatio);
  const [maliciousRatio, setMaliciousRatio] = useState(initialConfig.maliciousRatio);
  const [includeBurstTransfers, setIncludeBurstTransfers] = useState(
    initialConfig.includeBurstTransfers,
  );
  const [maxTreeDepth, setMaxTreeDepth] = useState(initialConfig.maxTreeDepth);
  const [forestTrees, setForestTrees] = useState(initialConfig.forestTrees);
  const [decisionThreshold, setDecisionThreshold] = useState(initialConfig.decisionThreshold);
  const [customSample, setCustomSample] = useState<TrafficFeaturesInput>(initialConfig.customSample);

  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateFeature<K extends keyof TrafficFeaturesInput>(key: K, value: number) {
    setCustomSample((prev) => ({ ...prev, [key]: value }));
  }

  async function handleRunEvaluation(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setRunning(true);

    const requestPayload: MlEvaluationRequest = {
      selectedModel,
      totalSamples,
      trainSplitRatio,
      maliciousRatio,
      includeBurstTransfers,
      maxTreeDepth,
      forestTrees,
      decisionThreshold,
      customSample,
    };

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }
      const response = await fetch('/api/ml/evaluate', {
        method: 'POST',
        headers,
        body: JSON.stringify(requestPayload),
      });
      if (!response.ok) {
        const errJson = (await response.json()) as { error?: string };
        throw new Error(errJson.error || 'Model evaluation failed.');
      }
      const report = (await response.json()) as MlEvaluationReport;
      onReportGenerated(report, requestPayload);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to execute ML pipeline.');
    } finally {
      setRunning(false);
    }
  }

  return (
    <section className="py-12">
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
              Interactive ML Pipeline · CICIDS2017 &amp; Campus Phishing Feature Space
            </p>
            <h1 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 [text-wrap:balance]">
              Train &amp; Evaluate SOC Intrusion Classifiers
            </h1>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-slate-600 dark:text-slate-300">
              Configure your supervised classifier, train/test split, and target traffic sample. Submitting trains Decision Tree, Random Forest, and Logistic Regression with leakage-free scaling and redirects you to the full Scorecard Report screen.
            </p>
          </div>
          <button
            type="button"
            onClick={onBackToStudy}
            className="text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white underline cursor-pointer self-start md:self-auto"
          >
            Back to Study Portal
          </button>
        </div>

        <form onSubmit={handleRunEvaluation} className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Column: Algorithm, Dataset Split & Hyperparameters (7 cols) */}
          <div className="lg:col-span-7 space-y-6">
            {/* Classifier Selector */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <Cpu className="h-4 w-4 text-sky-700 dark:text-sky-400" aria-hidden="true" />
                <span>01. Select Primary Classifier</span>
              </div>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                All three classifiers are benchmarked on the held-out test split; your selected primary model drives the detailed scorecard and prediction ledger.
              </p>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    ['decision_tree', 'Decision Tree', 'Inspectable Gini rule tree'],
                    ['random_forest', 'Random Forest', 'Bagged multi-tree ensemble'],
                    ['logistic_regression', 'Logistic Regression', 'Linear probability baseline'],
                  ] as const
                ).map(([alg, label, desc]) => {
                  const active = selectedModel === alg;
                  return (
                    <button
                      key={alg}
                      type="button"
                      onClick={() => setSelectedModel(alg)}
                      className={`text-left rounded-lg border p-4 transition-colors cursor-pointer ${
                        active
                          ? 'border-sky-600 bg-sky-50/70 dark:bg-sky-950/40 dark:border-sky-500'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {label}
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Dataset & Leakage-Free Preprocessing */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <Database className="h-4 w-4 text-sky-700 dark:text-sky-400" aria-hidden="true" />
                <span>02. Dataset Sampling &amp; Split Controls</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                    <label htmlFor="ml-samples">Total Labelled Flows</label>
                    <span className="font-mono tabular-nums">{totalSamples} records</span>
                  </div>
                  <input
                    id="ml-samples"
                    type="range"
                    min={120}
                    max={400}
                    step={20}
                    value={totalSamples}
                    onChange={(e) => setTotalSamples(Number(e.target.value))}
                    className="mt-2 w-full accent-sky-700 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                    <label htmlFor="ml-split">Training Split Ratio</label>
                    <span className="font-mono tabular-nums">
                      {Math.round(trainSplitRatio * 100)}% / {Math.round((1 - trainSplitRatio) * 100)}%
                    </span>
                  </div>
                  <input
                    id="ml-split"
                    type="range"
                    min={0.6}
                    max={0.85}
                    step={0.05}
                    value={trainSplitRatio}
                    onChange={(e) => setTrainSplitRatio(Number(e.target.value))}
                    className="mt-2 w-full accent-sky-700 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                    <label htmlFor="ml-malicious">Malicious Prevalence</label>
                    <span className="font-mono tabular-nums">
                      {Math.round(maliciousRatio * 100)}%
                    </span>
                  </div>
                  <input
                    id="ml-malicious"
                    type="range"
                    min={0.15}
                    max={0.5}
                    step={0.05}
                    value={maliciousRatio}
                    onChange={(e) => setMaliciousRatio(Number(e.target.value))}
                    className="mt-2 w-full accent-sky-700 cursor-pointer"
                  />
                </div>

                <div className="flex items-center justify-between rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-4 py-3">
                  <div>
                    <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Include Large Benign Transfers
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Tests False Positive resilience
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={includeBurstTransfers}
                    onChange={(e) => setIncludeBurstTransfers(e.target.checked)}
                    aria-label="Include large benign transfers"
                    className="h-4 w-4 accent-sky-700 cursor-pointer"
                  />
                </div>
              </div>
            </div>

            {/* Hyperparameters */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                <SlidersHorizontal className="h-4 w-4 text-sky-700 dark:text-sky-400" aria-hidden="true" />
                <span>03. Classifier Hyperparameters</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div>
                  <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                    <label htmlFor="ml-depth">Max Tree Depth</label>
                    <span className="font-mono tabular-nums">{maxTreeDepth}</span>
                  </div>
                  <input
                    id="ml-depth"
                    type="range"
                    min={2}
                    max={6}
                    step={1}
                    value={maxTreeDepth}
                    onChange={(e) => setMaxTreeDepth(Number(e.target.value))}
                    className="mt-2 w-full accent-sky-700 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                    <label htmlFor="ml-trees">Random Forest Trees</label>
                    <span className="font-mono tabular-nums">{forestTrees}</span>
                  </div>
                  <input
                    id="ml-trees"
                    type="range"
                    min={5}
                    max={25}
                    step={2}
                    value={forestTrees}
                    onChange={(e) => setForestTrees(Number(e.target.value))}
                    className="mt-2 w-full accent-sky-700 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                    <label htmlFor="ml-thresh">Alert Threshold</label>
                    <span className="font-mono tabular-nums">
                      {decisionThreshold.toFixed(2)}
                    </span>
                  </div>
                  <input
                    id="ml-thresh"
                    type="range"
                    min={0.35}
                    max={0.7}
                    step={0.05}
                    value={decisionThreshold}
                    onChange={(e) => setDecisionThreshold(Number(e.target.value))}
                    className="mt-2 w-full accent-sky-700 cursor-pointer"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Live Flow & Phishing Sample Inspector (5 cols) */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                04. Target Traffic / Phishing Sample to Classify
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Select a preset or customize feature values to evaluate alongside the test-set scorecard.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {SAMPLE_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setCustomSample(preset.features)}
                  className="text-left rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-sky-500 transition-colors cursor-pointer"
                >
                  {preset.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div>
                <label
                  htmlFor="feat-duration"
                  className="block text-xs text-slate-600 dark:text-slate-400"
                >
                  Flow Duration (ms)
                </label>
                <input
                  id="feat-duration"
                  type="number"
                  min={10}
                  max={30000}
                  value={customSample.flowDurationMs}
                  onChange={(e) => updateFeature('flowDurationMs', Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="feat-bytes"
                  className="block text-xs text-slate-600 dark:text-slate-400"
                >
                  Total Bytes
                </label>
                <input
                  id="feat-bytes"
                  type="number"
                  min={100}
                  max={300000}
                  value={customSample.totalBytes}
                  onChange={(e) => updateFeature('totalBytes', Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="feat-fwd"
                  className="block text-xs text-slate-600 dark:text-slate-400"
                >
                  Forward Packets
                </label>
                <input
                  id="feat-fwd"
                  type="number"
                  min={1}
                  max={500}
                  value={customSample.totalFwdPackets}
                  onChange={(e) => updateFeature('totalFwdPackets', Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="feat-bwd"
                  className="block text-xs text-slate-600 dark:text-slate-400"
                >
                  Backward Packets
                </label>
                <input
                  id="feat-bwd"
                  type="number"
                  min={0}
                  max={500}
                  value={customSample.totalBwdPackets}
                  onChange={(e) => updateFeature('totalBwdPackets', Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="feat-pktlen"
                  className="block text-xs text-slate-600 dark:text-slate-400"
                >
                  Mean Packet Len (B)
                </label>
                <input
                  id="feat-pktlen"
                  type="number"
                  min={40}
                  max={1500}
                  value={customSample.packetLengthMean}
                  onChange={(e) => updateFeature('packetLengthMean', Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="feat-syn"
                  className="block text-xs text-slate-600 dark:text-slate-400"
                >
                  TCP SYN Flags
                </label>
                <input
                  id="feat-syn"
                  type="number"
                  min={0}
                  max={100}
                  value={customSample.synFlagCount}
                  onChange={(e) => updateFeature('synFlagCount', Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="feat-entropy"
                  className="block text-xs text-slate-600 dark:text-slate-400"
                >
                  URL Entropy (1.0–5.0)
                </label>
                <input
                  id="feat-entropy"
                  type="number"
                  step="0.05"
                  min={1}
                  max={5}
                  value={customSample.urlEntropyScore}
                  onChange={(e) => updateFeature('urlEntropyScore', Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono tabular-nums text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label
                  htmlFor="feat-mismatch"
                  className="block text-xs text-slate-600 dark:text-slate-400"
                >
                  Domain Mismatch
                </label>
                <select
                  id="feat-mismatch"
                  value={customSample.senderDomainMismatch}
                  onChange={(e) => updateFeature('senderDomainMismatch', Number(e.target.value))}
                  className="mt-1 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value={1}>Yes (Mismatch Detected)</option>
                  <option value={0}>No (Verified Domain)</option>
                </select>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-800 dark:text-red-300"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={running}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-sky-700 hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 disabled:opacity-60 px-5 py-3 text-sm font-semibold text-white transition-colors cursor-pointer"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>{running ? 'Training & Evaluating...' : 'Train Model & Open Scorecard Report'}</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </section>
  );
};
