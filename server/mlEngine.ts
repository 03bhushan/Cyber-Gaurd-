import {
  createSeededRng,
  FEATURE_LABELS,
  FEATURE_NAMES,
  generateCampusCicidsDataset,
  type TrafficFeatureRecord,
} from './mlDataset.ts';

export type ModelAlgorithm = 'decision_tree' | 'random_forest' | 'logistic_regression';

export interface MlEvaluationRequest {
  selectedModel: ModelAlgorithm;
  totalSamples: number;
  trainSplitRatio: number; // e.g., 0.7, 0.75, 0.8
  maliciousRatio: number; // e.g., 0.15 to 0.5
  includeBurstTransfers: boolean;
  maxTreeDepth: number; // 2 to 6
  forestTrees: number; // 5 to 25
  decisionThreshold: number; // 0.3 to 0.7
  customSample: TrafficFeatureRecord['features'];
}

export interface ConfusionMatrixCounts {
  tp: number;
  tn: number;
  fp: number;
  fn: number;
}

export interface ModelMetricsSummary {
  algorithm: ModelAlgorithm;
  displayName: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  falsePositiveRate: number;
  confusionMatrix: ConfusionMatrixCounts;
  trainTimeMs: number;
  featureImportances: Array<{ feature: string; label: string; weight: number }>;
  decisionRules: string[];
  customSamplePrediction: {
    predictedLabel: 0 | 1;
    probability: number;
    triageSignal: 'Normal Clearance' | 'Analyst Review' | 'High-Priority Escalation';
  };
}

export interface TestPredictionRow {
  id: string;
  profileName: string;
  category: string;
  actualLabel: 0 | 1;
  predictedLabel: 0 | 1;
  probability: number;
  outcome: 'TP' | 'TN' | 'FP' | 'FN';
}

export interface MlEvaluationReport {
  runId: string;
  executedAt: string;
  datasetMeta: {
    totalRecords: number;
    trainCount: number;
    testCount: number;
    trainSplitPercent: number;
    maliciousPrevalencePercent: number;
    includeBurstTransfers: boolean;
    leakageGuard: string;
  };
  hyperparameters: {
    selectedModel: ModelAlgorithm;
    maxTreeDepth: number;
    forestTrees: number;
    decisionThreshold: number;
  };
  selectedResult: ModelMetricsSummary;
  allModels: ModelMetricsSummary[];
  testPredictions: TestPredictionRow[];
  customSample: TrafficFeatureRecord['features'];
}

interface TreeNode {
  leaf: boolean;
  prob: number;
  featureIndex?: number;
  threshold?: number;
  left?: TreeNode;
  right?: TreeNode;
}

function toVector(rec: TrafficFeatureRecord['features']): number[] {
  return FEATURE_NAMES.map((name) => rec[name]);
}

function fitMinMaxScaler(vectors: number[][]): { mins: number[]; ranges: number[] } {
  const dims = FEATURE_NAMES.length;
  const mins = new Array<number>(dims).fill(Infinity);
  const maxs = new Array<number>(dims).fill(-Infinity);

  for (const vec of vectors) {
    for (let d = 0; d < dims; d++) {
      if (vec[d] < mins[d]) mins[d] = vec[d];
      if (vec[d] > maxs[d]) maxs[d] = vec[d];
    }
  }

  const ranges = mins.map((min, idx) => {
    const diff = maxs[idx] - min;
    return diff > 1e-9 ? diff : 1;
  });

  return { mins, ranges };
}

function applyScaler(vec: number[], scaler: { mins: number[]; ranges: number[] }): number[] {
  return vec.map((v, idx) => Math.max(0, Math.min(1, (v - scaler.mins[idx]) / scaler.ranges[idx])));
}

function giniImpurity(labels: number[]): number {
  if (labels.length === 0) return 0;
  let pos = 0;
  for (const y of labels) if (y === 1) pos++;
  const p = pos / labels.length;
  return 1 - (p * p + (1 - p) * (1 - p));
}

function buildDecisionTree(
  X: number[][],
  y: number[],
  depth: number,
  maxDepth: number,
  featureSubsetSize: number,
  rng: () => number,
  featureGainAccumulator: number[],
): TreeNode {
  const n = y.length;
  let posCount = 0;
  for (const label of y) if (label === 1) posCount++;
  const prob = n > 0 ? posCount / n : 0;

  if (depth >= maxDepth || n < 6 || posCount === 0 || posCount === n) {
    return { leaf: true, prob };
  }

  const totalDims = FEATURE_NAMES.length;
  const candidateDims: number[] = Array.from({ length: totalDims }, (_, idx) => idx);
  if (featureSubsetSize < totalDims) {
    for (let i = candidateDims.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = candidateDims[i];
      candidateDims[i] = candidateDims[j];
      candidateDims[j] = tmp;
    }
    candidateDims.length = featureSubsetSize;
  }

  const parentImpurity = giniImpurity(y);
  let bestGain = 0;
  let bestFeature = -1;
  let bestThreshold = 0;

  for (const fIdx of candidateDims) {
    const values = Array.from(new Set(X.map((row) => row[fIdx]))).sort((a, b) => a - b);
    if (values.length < 2) continue;

    // Sample up to 12 candidate midpoint thresholds for fast deterministic splitting
    const step = Math.max(1, Math.floor(values.length / 12));
    for (let i = 0; i < values.length - 1; i += step) {
      const thresh = (values[i] + values[i + 1]) / 2;
      const leftY: number[] = [];
      const rightY: number[] = [];
      for (let r = 0; r < n; r++) {
        if (X[r][fIdx] <= thresh) leftY.push(y[r]);
        else rightY.push(y[r]);
      }
      if (leftY.length < 2 || rightY.length < 2) continue;

      const weightedImpurity =
        (leftY.length / n) * giniImpurity(leftY) + (rightY.length / n) * giniImpurity(rightY);
      const gain = parentImpurity - weightedImpurity;
      if (gain > bestGain) {
        bestGain = gain;
        bestFeature = fIdx;
        bestThreshold = thresh;
      }
    }
  }

  if (bestFeature === -1 || bestGain <= 1e-6) {
    return { leaf: true, prob };
  }

  featureGainAccumulator[bestFeature] += bestGain * n;

  const leftX: number[][] = [];
  const leftY: number[] = [];
  const rightX: number[][] = [];
  const rightY: number[] = [];

  for (let r = 0; r < n; r++) {
    if (X[r][bestFeature] <= bestThreshold) {
      leftX.push(X[r]);
      leftY.push(y[r]);
    } else {
      rightX.push(X[r]);
      rightY.push(y[r]);
    }
  }

  return {
    leaf: false,
    prob,
    featureIndex: bestFeature,
    threshold: bestThreshold,
    left: buildDecisionTree(leftX, leftY, depth + 1, maxDepth, featureSubsetSize, rng, featureGainAccumulator),
    right: buildDecisionTree(rightX, rightY, depth + 1, maxDepth, featureSubsetSize, rng, featureGainAccumulator),
  };
}

function predictTree(node: TreeNode, vec: number[]): number {
  if (node.leaf || node.featureIndex === undefined || node.threshold === undefined) {
    return node.prob;
  }
  if (vec[node.featureIndex] <= node.threshold) {
    return node.left ? predictTree(node.left, vec) : node.prob;
  }
  return node.right ? predictTree(node.right, vec) : node.prob;
}

function extractTreeRules(
  node: TreeNode,
  scaler: { mins: number[]; ranges: number[] },
  prefix: string[],
  out: string[],
): void {
  if (out.length >= 6) return;
  if (node.leaf || node.featureIndex === undefined || node.threshold === undefined) {
    const label = node.prob >= 0.5 ? 'Malicious' : 'Benign';
    const ruleText =
      prefix.length > 0
        ? `IF ${prefix.join(' AND ')} THEN ${label} (${Math.round(node.prob * 100)}% risk)`
        : `ROOT -> ${label} (${Math.round(node.prob * 100)}% risk)`;
    out.push(ruleText);
    return;
  }

  const fName = FEATURE_NAMES[node.featureIndex];
  const fLabel = FEATURE_LABELS[fName];
  const rawThreshold = node.threshold * scaler.ranges[node.featureIndex] + scaler.mins[node.featureIndex];
  const formattedVal = rawThreshold >= 10 ? Math.round(rawThreshold).toString() : rawThreshold.toFixed(2);

  if (node.left) {
    extractTreeRules(node.left, scaler, [...prefix, `${fLabel} <= ${formattedVal}`], out);
  }
  if (node.right) {
    extractTreeRules(node.right, scaler, [...prefix, `${fLabel} > ${formattedVal}`], out);
  }
}

function sigmoid(z: number): number {
  const clamped = Math.max(-25, Math.min(25, z));
  return 1 / (1 + Math.exp(-clamped));
}

function trainLogisticRegression(
  X: number[][],
  y: number[],
  epochs = 260,
  lr = 0.45,
): { weights: number[]; bias: number } {
  const dims = FEATURE_NAMES.length;
  const weights = new Array<number>(dims).fill(0);
  let bias = 0;
  const n = X.length || 1;
  const l2 = 0.002;

  for (let epoch = 0; epoch < epochs; epoch++) {
    const gradW = new Array<number>(dims).fill(0);
    let gradB = 0;

    for (let i = 0; i < n; i++) {
      let z = bias;
      for (let d = 0; d < dims; d++) {
        z += weights[d] * X[i][d];
      }
      const err = sigmoid(z) - y[i];
      gradB += err;
      for (let d = 0; d < dims; d++) {
        gradW[d] += err * X[i][d];
      }
    }

    bias -= (lr * gradB) / n;
    for (let d = 0; d < dims; d++) {
      weights[d] -= lr * (gradW[d] / n + l2 * weights[d]);
    }
  }

  return { weights, bias };
}

function computeConfusionAndMetrics(
  actual: number[],
  probs: number[],
  threshold: number,
): {
  cm: ConfusionMatrixCounts;
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  falsePositiveRate: number;
} {
  let tp = 0;
  let tn = 0;
  let fp = 0;
  let fn = 0;

  for (let i = 0; i < actual.length; i++) {
    const pred = probs[i] >= threshold ? 1 : 0;
    const y = actual[i];
    if (y === 1 && pred === 1) tp++;
    else if (y === 0 && pred === 0) tn++;
    else if (y === 0 && pred === 1) fp++;
    else fn++;
  }

  const total = tp + tn + fp + fn;
  const accuracy = total > 0 ? (tp + tn) / total : 0;
  const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
  const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
  const f1Score = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;
  const falsePositiveRate = fp + tn > 0 ? fp / (fp + tn) : 0;

  return {
    cm: { tp, tn, fp, fn },
    accuracy,
    precision,
    recall,
    f1Score,
    falsePositiveRate,
  };
}

function normalizeImportances(rawWeights: number[]) {
  const absWeights = rawWeights.map((w) => Math.abs(w));
  const sum = absWeights.reduce((acc, v) => acc + v, 0) || 1;
  return FEATURE_NAMES.map((name, idx) => ({
    feature: name,
    label: FEATURE_LABELS[name],
    weight: Number((absWeights[idx] / sum).toFixed(4)),
  })).sort((a, b) => b.weight - a.weight);
}

function toTriageSignal(
  prob: number,
  threshold: number,
): 'Normal Clearance' | 'Analyst Review' | 'High-Priority Escalation' {
  if (prob >= Math.max(threshold + 0.18, 0.72)) return 'High-Priority Escalation';
  if (prob >= threshold) return 'Analyst Review';
  return 'Normal Clearance';
}

export function runMlPipelineEvaluation(req: MlEvaluationRequest): MlEvaluationReport {
  const dataset = generateCampusCicidsDataset({
    totalSamples: req.totalSamples,
    maliciousRatio: req.maliciousRatio,
    includeBurstTransfers: req.includeBurstTransfers,
  });

  const trainCount = Math.max(20, Math.round(dataset.length * req.trainSplitRatio));
  const trainRecords = dataset.slice(0, trainCount);
  const testRecords = dataset.slice(trainCount);

  const rawTrainX = trainRecords.map((r) => toVector(r.features));
  const trainY = trainRecords.map((r) => r.label);
  const rawTestX = testRecords.map((r) => toVector(r.features));
  const testY = testRecords.map((r) => r.label);

  // Fit scaler strictly on training split to prevent data leakage
  const scaler = fitMinMaxScaler(rawTrainX);
  const trainX = rawTrainX.map((vec) => applyScaler(vec, scaler));
  const testX = rawTestX.map((vec) => applyScaler(vec, scaler));
  const customVec = applyScaler(toVector(req.customSample), scaler);

  // 1. Decision Tree
  const dtStart = performance.now();
  const dtRng = createSeededRng(101);
  const dtGains = new Array<number>(FEATURE_NAMES.length).fill(0);
  const dtTree = buildDecisionTree(
    trainX,
    trainY,
    0,
    req.maxTreeDepth,
    FEATURE_NAMES.length,
    dtRng,
    dtGains,
  );
  const dtProbs = testX.map((v) => predictTree(dtTree, v));
  const dtCustomProb = predictTree(dtTree, customVec);
  const dtMetrics = computeConfusionAndMetrics(testY, dtProbs, req.decisionThreshold);
  const dtRules: string[] = [];
  extractTreeRules(dtTree, scaler, [], dtRules);
  const dtDuration = Number((performance.now() - dtStart).toFixed(2));

  const dtSummary: ModelMetricsSummary = {
    algorithm: 'decision_tree',
    displayName: 'Decision Tree',
    accuracy: dtMetrics.accuracy,
    precision: dtMetrics.precision,
    recall: dtMetrics.recall,
    f1Score: dtMetrics.f1Score,
    falsePositiveRate: dtMetrics.falsePositiveRate,
    confusionMatrix: dtMetrics.cm,
    trainTimeMs: dtDuration,
    featureImportances: normalizeImportances(dtGains),
    decisionRules: dtRules,
    customSamplePrediction: {
      predictedLabel: dtCustomProb >= req.decisionThreshold ? 1 : 0,
      probability: dtCustomProb,
      triageSignal: toTriageSignal(dtCustomProb, req.decisionThreshold),
    },
  };

  // 2. Random Forest
  const rfStart = performance.now();
  const rfRng = createSeededRng(404);
  const rfGains = new Array<number>(FEATURE_NAMES.length).fill(0);
  const forest: TreeNode[] = [];
  const subDims = Math.max(2, Math.round(Math.sqrt(FEATURE_NAMES.length)));

  for (let t = 0; t < req.forestTrees; t++) {
    const bootX: number[][] = [];
    const bootY: number[] = [];
    for (let i = 0; i < trainX.length; i++) {
      const idx = Math.floor(rfRng() * trainX.length);
      bootX.push(trainX[idx]);
      bootY.push(trainY[idx]);
    }
    forest.push(
      buildDecisionTree(bootX, bootY, 0, req.maxTreeDepth, subDims, rfRng, rfGains),
    );
  }

  const rfProbs = testX.map((vec) => {
    const sum = forest.reduce((acc, tree) => acc + predictTree(tree, vec), 0);
    return sum / forest.length;
  });
  const rfCustomProb =
    forest.reduce((acc, tree) => acc + predictTree(tree, customVec), 0) / forest.length;
  const rfMetrics = computeConfusionAndMetrics(testY, rfProbs, req.decisionThreshold);
  const rfRules: string[] = [];
  if (forest[0]) {
    extractTreeRules(forest[0], scaler, [], rfRules);
  }
  const rfDuration = Number((performance.now() - rfStart).toFixed(2));

  const rfSummary: ModelMetricsSummary = {
    algorithm: 'random_forest',
    displayName: 'Random Forest',
    accuracy: rfMetrics.accuracy,
    precision: rfMetrics.precision,
    recall: rfMetrics.recall,
    f1Score: rfMetrics.f1Score,
    falsePositiveRate: rfMetrics.falsePositiveRate,
    confusionMatrix: rfMetrics.cm,
    trainTimeMs: rfDuration,
    featureImportances: normalizeImportances(rfGains),
    decisionRules: rfRules.map((r) => `Tree #1 Sample -> ${r}`),
    customSamplePrediction: {
      predictedLabel: rfCustomProb >= req.decisionThreshold ? 1 : 0,
      probability: rfCustomProb,
      triageSignal: toTriageSignal(rfCustomProb, req.decisionThreshold),
    },
  };

  // 3. Logistic Regression
  const lrStart = performance.now();
  const lrModel = trainLogisticRegression(trainX, trainY);
  const predictLr = (vec: number[]) => {
    let z = lrModel.bias;
    for (let d = 0; d < vec.length; d++) z += lrModel.weights[d] * vec[d];
    return sigmoid(z);
  };
  const lrProbs = testX.map(predictLr);
  const lrCustomProb = predictLr(customVec);
  const lrMetrics = computeConfusionAndMetrics(testY, lrProbs, req.decisionThreshold);
  const lrDuration = Number((performance.now() - lrStart).toFixed(2));

  const lrSummary: ModelMetricsSummary = {
    algorithm: 'logistic_regression',
    displayName: 'Logistic Regression',
    accuracy: lrMetrics.accuracy,
    precision: lrMetrics.precision,
    recall: lrMetrics.recall,
    f1Score: lrMetrics.f1Score,
    falsePositiveRate: lrMetrics.falsePositiveRate,
    confusionMatrix: lrMetrics.cm,
    trainTimeMs: lrDuration,
    featureImportances: normalizeImportances(lrModel.weights),
    decisionRules: lrModel.weights.map((w, idx) => {
      const fLabel = FEATURE_LABELS[FEATURE_NAMES[idx]];
      const direction = w >= 0 ? 'increases' : 'reduces';
      return `${fLabel}: coefficient ${w.toFixed(3)} (${direction} malicious probability)`;
    }),
    customSamplePrediction: {
      predictedLabel: lrCustomProb >= req.decisionThreshold ? 1 : 0,
      probability: lrCustomProb,
      triageSignal: toTriageSignal(lrCustomProb, req.decisionThreshold),
    },
  };

  const allModels = [dtSummary, rfSummary, lrSummary];
  const selectedResult =
    allModels.find((m) => m.algorithm === req.selectedModel) ?? rfSummary;
  const selectedProbs =
    req.selectedModel === 'decision_tree'
      ? dtProbs
      : req.selectedModel === 'logistic_regression'
        ? lrProbs
        : rfProbs;

  const testPredictions: TestPredictionRow[] = testRecords.map((rec, idx) => {
    const prob = selectedProbs[idx];
    const pred: 0 | 1 = prob >= req.decisionThreshold ? 1 : 0;
    const outcome: 'TP' | 'TN' | 'FP' | 'FN' =
      rec.label === 1 && pred === 1
        ? 'TP'
        : rec.label === 0 && pred === 0
          ? 'TN'
          : rec.label === 0 && pred === 1
            ? 'FP'
            : 'FN';
    return {
      id: rec.id,
      profileName: rec.profileName,
      category: rec.category,
      actualLabel: rec.label,
      predictedLabel: pred,
      probability: Number(prob.toFixed(3)),
      outcome,
    };
  });

  return {
    runId: `ml_${Date.now().toString(36)}`,
    executedAt: new Date().toISOString(),
    datasetMeta: {
      totalRecords: dataset.length,
      trainCount: trainRecords.length,
      testCount: testRecords.length,
      trainSplitPercent: Math.round(req.trainSplitRatio * 100),
      maliciousPrevalencePercent: Math.round(req.maliciousRatio * 100),
      includeBurstTransfers: req.includeBurstTransfers,
      leakageGuard: 'Min-max normalization fitted on training split only; zero overlap with test split.',
    },
    hyperparameters: {
      selectedModel: req.selectedModel,
      maxTreeDepth: req.maxTreeDepth,
      forestTrees: req.forestTrees,
      decisionThreshold: req.decisionThreshold,
    },
    selectedResult,
    allModels,
    testPredictions: testPredictions.slice(0, 40),
    customSample: req.customSample,
  };
}
