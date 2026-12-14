import fs from 'fs';
import path from 'path';
import type { ModelAlgorithm } from './mlEngine.ts';

export type UserRole = 'Admin' | 'SOC Analyst' | 'Faculty';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  privateDomain: string;
  institution: string;
  role: UserRole;
  criteriaLabel: string;
  criteriaHash?: string;
  criteriaSalt?: string;
  isAdmin: boolean;
  passwordHash: string;
  passwordSalt: string;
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

export interface ChatTurnRecord {
  id: string;
  userId: string;
  privateDomain: string;
  question: string;
  answer: string;
  sources: Array<{ title: string; uri: string }>;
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

interface WorkspaceDatabase {
  adminClaimed: boolean;
  users: StoredUser[];
  assessments: PhishingAssessmentRecord[];
  notes: DomainNoteRecord[];
  chatHistory: ChatTurnRecord[];
  mlRuns: MlRunRecord[];
  socAlerts: SocAlertRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'server-data');
const DATA_FILE = path.join(DATA_DIR, 'workspace.json');

const INITIAL_SOC_ALERTS: SocAlertRecord[] = [
  {
    id: 'alt_cicids_01',
    title: 'Credential-Harvesting SSO Callback Burst',
    sourceIp: '198.51.100.42',
    targetDomain: 'sso-login-verify.example.edu',
    attackType: 'Campus Phishing / Credential Theft',
    mlModel: 'Random Forest',
    riskScore: 0.91,
    status: 'Pending Review',
    updatedAt: '2026-12-13T18:10:00.000Z',
  },
  {
    id: 'alt_cicids_02',
    title: 'High-Volume LMS Video Lecture Download',
    sourceIp: '10.24.18.105',
    targetDomain: 'lms.campus-network.edu',
    attackType: 'Benign Burst Transfer Check',
    mlModel: 'Decision Tree',
    riskScore: 0.56,
    status: 'Pending Review',
    updatedAt: '2026-12-13T18:25:00.000Z',
  },
  {
    id: 'alt_cicids_03',
    title: 'Elevated TCP SYN Flag Rate on Student Portal',
    sourceIp: '203.0.113.77',
    targetDomain: 'portal.campus-network.edu',
    attackType: 'SYN Flood / DoS Probe',
    mlModel: 'Random Forest',
    riskScore: 0.87,
    status: 'Escalated',
    updatedBy: 'SOC Pipeline Monitor',
    updatedAt: '2026-12-13T18:40:00.000Z',
  },
  {
    id: 'alt_cicids_04',
    title: 'High-Entropy URL Redirect in Exam Fee Notice',
    sourceIp: '192.0.2.19',
    targetDomain: 'exam-fees-portal.info',
    attackType: 'Spear-Phishing Lure',
    mlModel: 'Logistic Regression',
    riskScore: 0.79,
    status: 'Pending Review',
    updatedAt: '2026-12-13T19:05:00.000Z',
  },
];

const DEFAULT_DB: WorkspaceDatabase = {
  adminClaimed: false,
  users: [],
  assessments: [],
  notes: [],
  chatHistory: [],
  mlRuns: [],
  socAlerts: INITIAL_SOC_ALERTS,
};

function normalizeRole(rawRole: string, isAdmin?: boolean): UserRole {
  if (rawRole === 'Admin' || isAdmin) return 'Admin';
  if (rawRole === 'SOC Analyst') return 'SOC Analyst';
  if (rawRole === 'Faculty' || rawRole === 'Faculty Researcher') return 'Faculty';
  return 'SOC Analyst';
}

function ensureStore(): WorkspaceDatabase {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(DEFAULT_DB, null, 2), 'utf-8');
    return structuredClone(DEFAULT_DB);
  }
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<WorkspaceDatabase>;
    const users = Array.isArray(parsed.users)
      ? parsed.users.map((u) => {
          const normalizedRole = normalizeRole(u.role, u.isAdmin);
          return {
            ...u,
            role: normalizedRole,
            isAdmin: normalizedRole === 'Admin',
            criteriaLabel:
              u.criteriaLabel ||
              (normalizedRole === 'Admin' ? 'Lead Admin Verification' : 'Role Credential'),
          };
        })
      : [];
    const hasAdminUser = users.some((u) => u.role === 'Admin');
    return {
      adminClaimed: Boolean(parsed.adminClaimed) && hasAdminUser,
      users,
      assessments: Array.isArray(parsed.assessments) ? parsed.assessments : [],
      notes: Array.isArray(parsed.notes) ? parsed.notes : [],
      chatHistory: Array.isArray(parsed.chatHistory) ? parsed.chatHistory : [],
      mlRuns: Array.isArray(parsed.mlRuns) ? parsed.mlRuns : [],
      socAlerts:
        Array.isArray(parsed.socAlerts) && parsed.socAlerts.length > 0
          ? parsed.socAlerts
          : structuredClone(INITIAL_SOC_ALERTS),
    };
  } catch {
    return structuredClone(DEFAULT_DB);
  }
}

function saveStore(db: WorkspaceDatabase): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DATA_FILE);
}

export function getStoreSnapshot(): WorkspaceDatabase {
  return ensureStore();
}

export function mutateStore<T>(fn: (db: WorkspaceDatabase) => T): T {
  const db = ensureStore();
  const result = fn(db);
  saveStore(db);
  return result;
}
