export type UserRole = 'Admin' | 'SOC Analyst' | 'Faculty';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  privateDomain: string;
  institution: string;
  role: UserRole;
  criteriaLabel: string;
  isAdmin: boolean;
  createdAt: string;
}

export interface PhishingAssessmentRecord {
  id: string;
  userId: string;
  privateDomain: string;
  scenarioTitle: string;
  verdictCorrect: boolean;
  confidence: 'Low' | 'Medium' | 'High';
  scoreEarned: number;
  createdAt: string;
}

export interface DomainNoteRecord {
  id: string;
  userId: string;
  privateDomain: string;
  title: string;
  category: 'Phishing Advisory' | 'SOC Triage' | 'Campus Awareness' | 'Public-to-Private Intel';
  content: string;
  publicSourceUrl?: string;
  createdAt: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface ChatTurnRecord {
  id: string;
  userId: string;
  privateDomain: string;
  question: string;
  answer: string;
  sources: GroundingSource[];
  createdAt: string;
}

export interface MlRunRecord {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  privateDomain: string;
  algorithm: ModelAlgorithm;
  displayName: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  falsePositiveRate: number;
  customVerdict: 'Malicious' | 'Benign';
  customProbability: number;
  triageSignal: 'Normal Clearance' | 'Analyst Review' | 'High-Priority Escalation';
  testCount: number;
  createdAt: string;
}

export type SocAlertStatus = 'Pending Review' | 'Escalated' | 'False Positive' | 'Resolved';

export interface SocAlertRecord {
  id: string;
  title: string;
  sourceIp: string;
  targetDomain: string;
  attackType: string;
  mlModel: string;
  riskScore: number;
  status: SocAlertStatus;
  updatedBy?: string;
  updatedAt: string;
}

export interface AdminUserSummary {
  id: string;
  name: string;
  email: string;
  privateDomain: string;
  institution: string;
  role: UserRole;
  criteriaLabel: string;
  createdAt: string;
}

export interface AdminDashboardPanel {
  totalRegisteredUsers: number;
  roleCounts: {
    Admin: number;
    'SOC Analyst': number;
    Faculty: number;
  };
  totalAssessmentsLogged: number;
  overallAccuracyRate: number;
  distinctPrivateDomains: number;
  totalMlRuns: number;
  users: AdminUserSummary[];
  globalMlRuns: MlRunRecord[];
  socAlertsSummary: {
    pending: number;
    escalated: number;
    falsePositive: number;
    resolved: number;
  };
}

export interface SocDashboardPanel {
  alerts: SocAlertRecord[];
  analystMlRuns: MlRunRecord[];
  openAlertCount: number;
  escalatedCount: number;
  falsePositiveCount: number;
  latestFprPercent: number | null;
}

export interface FacultyDashboardPanel {
  cohortAssessmentsCount: number;
  cohortAccuracyRate: number;
  facultyMlRuns: MlRunRecord[];
  paperBenchmarks: Array<{
    algorithm: string;
    strength: string;
    socConsideration: string;
  }>;
  scenarioBreakdown: Array<{
    scenarioTitle: string;
    attempts: number;
    accuracyPct: number;
  }>;
}

export interface DashboardPayload {
  user: UserProfile;
  assessments: PhishingAssessmentRecord[];
  notes: DomainNoteRecord[];
  chatHistory: ChatTurnRecord[];
  mlRuns: MlRunRecord[];
  domainColleaguesCount: number;
  adminPanel: AdminDashboardPanel | null;
  socPanel: SocDashboardPanel | null;
  facultyPanel: FacultyDashboardPanel | null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  sources?: GroundingSource[];
  mode?: 'private-domain' | 'public-visitor';
  privateDomain?: string | null;
  userRole?: UserRole | null;
  createdAt: string;
}

export interface PhishingScenario {
  id: string;
  title: string;
  category: string;
  senderName: string;
  senderEmail: string;
  replyToEmail: string;
  subject: string;
  timestamp: string;
  bodyParagraphs: string[];
  ctaLabel: string;
  displayedUrl: string;
  actualTargetUrl: string;
  attachmentName?: string;
  isPhishing: boolean;
  indicators: Array<{
    id: string;
    label: string;
    detail: string;
    severity: 'suspicious' | 'verified';
  }>;
  explanation: string;
  socTelemetryNote: string;
}

export type ModelAlgorithm = 'decision_tree' | 'random_forest' | 'logistic_regression';

export interface TrafficFeaturesInput {
  flowDurationMs: number;
  totalFwdPackets: number;
  totalBwdPackets: number;
  totalBytes: number;
  packetLengthMean: number;
  synFlagCount: number;
  urlEntropyScore: number;
  senderDomainMismatch: number;
}

export interface MlEvaluationRequest {
  selectedModel: ModelAlgorithm;
  totalSamples: number;
  trainSplitRatio: number;
  maliciousRatio: number;
  includeBurstTransfers: boolean;
  maxTreeDepth: number;
  forestTrees: number;
  decisionThreshold: number;
  customSample: TrafficFeaturesInput;
}

export interface ModelMetricsSummary {
  algorithm: ModelAlgorithm;
  displayName: string;
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  falsePositiveRate: number;
  confusionMatrix: {
    tp: number;
    tn: number;
    fp: number;
    fn: number;
  };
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
  customSample: TrafficFeaturesInput;
}
