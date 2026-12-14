import 'dotenv/config';
import crypto from 'crypto';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import {
  hashPassword,
  requireAuth,
  requireRole,
  resolveBearerUser,
  signAuthToken,
  toPublicUser,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import { RESEARCH_PAPER_CONTEXT } from './server/paperContext.ts';
import {
  PUBLIC_DOMAIN_DATABASE,
  formatPublicDomainContext,
  retrievePublicDomainRecords,
} from './server/publicDomainDb.ts';
import {
  getStoreSnapshot,
  mutateStore,
  type SocAlertStatus,
  type StoredUser,
  type UserRole,
} from './server/store.ts';
import { runMlPipelineEvaluation, type ModelAlgorithm } from './server/mlEngine.ts';

const PORT = process.env.PORT ? Number(process.env.PORT) : 3000;

const VALID_ROLES: UserRole[] = ['Admin', 'SOC Analyst', 'Faculty'];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DOMAIN_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9.-]{1,100}\.[a-zA-Z]{2,}$/;

function isAcademicDomain(domain: string): boolean {
  const d = domain.toLowerCase();
  return (
    d.endsWith('.edu') ||
    d.endsWith('.edu.in') ||
    d.includes('.ac.') ||
    d.includes('college') ||
    d.includes('univ') ||
    d.includes('institute') ||
    d.endsWith('.org')
  );
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function sanitizeSafeUrl(raw: unknown): string | undefined {
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString().slice(0, 400);
    }
    return undefined;
  } catch {
    return undefined;
  }
}

function timingSafeCompareText(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  // Auth status endpoint (public metadata only, zero secrets)
  app.get('/api/auth/status', (_req: Request, res: Response) => {
    const db = getStoreSnapshot();
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    res.json({
      adminClaimed: db.adminClaimed,
      envAdminConfigured: Boolean(envPasscode),
      registeredRoleCounts: {
        Admin: db.users.filter((u) => u.role === 'Admin').length,
        'SOC Analyst': db.users.filter((u) => u.role === 'SOC Analyst').length,
        Faculty: db.users.filter((u) => u.role === 'Faculty').length,
      },
    });
  });

  // 3-Stage Role-Classified Registration
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const name = typeof body.name === 'string' ? body.name.trim() : '';
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const rawDomain = typeof body.privateDomain === 'string' ? body.privateDomain.trim().toLowerCase() : '';
    const institution = typeof body.institution === 'string' ? body.institution.trim() : '';
    const role = typeof body.role === 'string' && VALID_ROLES.includes(body.role as UserRole)
      ? (body.role as UserRole)
      : null;
    const password = typeof body.password === 'string' ? body.password : '';
    const criteriaCode = typeof body.criteriaCode === 'string' ? body.criteriaCode.trim() : '';

    if (!role) {
      res.status(400).json({
        error: 'Please select a valid classification stage: Admin, SOC Analyst, or Faculty.',
      });
      return;
    }
    if (name.length < 2 || name.length > 80) {
      res.status(400).json({ error: 'Full name must be between 2 and 80 characters.' });
      return;
    }
    if (!EMAIL_REGEX.test(email) || email.length > 120) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    const emailDomain = email.split('@')[1] || '';
    const privateDomain = rawDomain || emailDomain;
    if (!DOMAIN_REGEX.test(privateDomain)) {
      res.status(400).json({ error: 'Please provide a valid domain (e.g., smbstcollege.edu.in).' });
      return;
    }
    if (institution.length < 2 || institution.length > 140) {
      res.status(400).json({ error: 'Institution or organization name must be between 2 and 140 characters.' });
      return;
    }
    if (password.length < 8 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();

    // Enforce role-specific authentication criteria before creating the account
    if (role === 'SOC Analyst') {
      if (criteriaCode.length < 4 || criteriaCode.length > 40) {
        res.status(400).json({
          error: 'SOC Analyst stage requires a SOC Clearance Code (4–40 characters, e.g., SOC-2026).',
        });
        return;
      }
    } else if (role === 'Faculty') {
      if (!isAcademicDomain(privateDomain) && !isAcademicDomain(emailDomain)) {
        res.status(400).json({
          error:
            'Faculty stage requires an academic or institutional domain (.edu, .edu.in, .ac.*, .org, or college/university domain).',
        });
        return;
      }
      if (criteriaCode.length < 2 || criteriaCode.length > 40) {
        res.status(400).json({
          error: 'Faculty stage requires a Faculty Department ID (e.g., CS-FAC-01).',
        });
        return;
      }
    } else if (role === 'Admin') {
      if (envPasscode && (!criteriaCode || !timingSafeCompareText(criteriaCode, envPasscode))) {
        res.status(403).json({
          error: 'Admin stage requires a valid ADMIN_PASSCODE matching the configured secret.',
        });
        return;
      }
    }

    const result = mutateStore((db) => {
      const exists = db.users.some((u) => u.email === email);
      if (exists) {
        return { errorStatus: 409 as const, error: 'An account with this email already exists. Please sign in.' };
      }

      if (role === 'Admin' && !envPasscode && db.adminClaimed) {
        return {
          errorStatus: 403 as const,
          error:
            'Initial Admin account is already claimed. Set ADMIN_PASSCODE in Settings > Secrets to register additional Admin accounts.',
        };
      }

      const { hash, salt } = hashPassword(password);
      let criteriaHash: string | undefined;
      let criteriaSalt: string | undefined;
      let criteriaLabel = 'First-Run Admin Bootstrap';

      if (role === 'Admin') {
        criteriaLabel = envPasscode ? 'Admin Passcode Verified' : 'Initial Admin Bootstrap';
        db.adminClaimed = true;
      } else if (role === 'SOC Analyst') {
        const crit = hashPassword(criteriaCode.toUpperCase());
        criteriaHash = crit.hash;
        criteriaSalt = crit.salt;
        criteriaLabel = 'SOC Clearance Verified';
      } else {
        const crit = hashPassword(criteriaCode.toUpperCase());
        criteriaHash = crit.hash;
        criteriaSalt = crit.salt;
        criteriaLabel = 'Faculty Dept ID Verified';
      }

      const newUser: StoredUser = {
        id: `usr_${crypto.randomUUID()}`,
        name,
        email,
        privateDomain,
        institution,
        role,
        criteriaLabel,
        criteriaHash,
        criteriaSalt,
        isAdmin: role === 'Admin',
        passwordHash: hash,
        passwordSalt: salt,
        createdAt: new Date().toISOString(),
      };
      db.users.push(newUser);
      return { user: toPublicUser(newUser) };
    });

    if ('errorStatus' in result && result.errorStatus) {
      res.status(result.errorStatus).json({ error: result.error });
      return;
    }

    const token = signAuthToken(result.user.id, result.user.role);
    res.status(201).json({
      token,
      user: result.user,
      redirectTo: 'dashboard',
      roleStage: result.user.role,
    });
  });

  // 3-Stage Classified Login with Role Criteria Enforcement
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
    const password = typeof body.password === 'string' ? body.password : '';
    const expectedRole =
      typeof body.expectedRole === 'string' && VALID_ROLES.includes(body.expectedRole as UserRole)
        ? (body.expectedRole as UserRole)
        : null;
    const criteriaCode = typeof body.criteriaCode === 'string' ? body.criteriaCode.trim() : '';

    if (!EMAIL_REGEX.test(email) || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }
    if (!expectedRole) {
      res.status(400).json({ error: 'Select a login classification stage (Admin, SOC Analyst, or Faculty).' });
      return;
    }

    const db = getStoreSnapshot();
    const matched = db.users.find((u) => u.email === email);
    if (!matched || !verifyPassword(password, matched.passwordHash, matched.passwordSalt)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    if (matched.role !== expectedRole) {
      res.status(403).json({
        error: `Role classification mismatch: this account is authorized as ${matched.role}, not ${expectedRole}. Switch to the ${matched.role} stage to sign in.`,
      });
      return;
    }

    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (matched.role === 'Admin' && envPasscode) {
      if (!criteriaCode || !timingSafeCompareText(criteriaCode, envPasscode)) {
        res.status(403).json({
          error: 'Admin authentication criterion failed: passcode does not match ADMIN_PASSCODE.',
        });
        return;
      }
    } else if (
      (matched.role === 'SOC Analyst' || matched.role === 'Faculty') &&
      matched.criteriaHash &&
      matched.criteriaSalt
    ) {
      if (
        !criteriaCode ||
        !verifyPassword(criteriaCode.toUpperCase(), matched.criteriaHash, matched.criteriaSalt)
      ) {
        res.status(403).json({
          error:
            matched.role === 'SOC Analyst'
              ? 'SOC Analyst clearance code verification failed.'
              : 'Faculty Department ID verification failed.',
        });
        return;
      }
    }

    const publicUser = toPublicUser(matched);
    const token = signAuthToken(publicUser.id, publicUser.role);
    res.json({
      token,
      user: publicUser,
      redirectTo: 'dashboard',
      roleStage: publicUser.role,
    });
  });

  // Verify current Bearer session
  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    res.json({ user: req.authUser });
  });

  // Protected Role-Classified Dashboard Data
  app.get('/api/dashboard', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const authUser = req.authUser!;
    const db = getStoreSnapshot();

    const assessments = db.assessments
      .filter((a) => a.userId === authUser.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const notes = db.notes
      .filter((n) => n.userId === authUser.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    const chatHistory = db.chatHistory
      .filter((c) => c.userId === authUser.id)
      .slice(-20)
      .reverse();

    const mlRuns = db.mlRuns
      .filter((r) => r.userId === authUser.id)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 20);

    const domainColleaguesCount = db.users.filter(
      (u) => u.privateDomain === authUser.privateDomain,
    ).length;

    // Strictly Role-Scoped Panels
    const adminPanel =
      authUser.role === 'Admin'
        ? {
            totalRegisteredUsers: db.users.length,
            roleCounts: {
              Admin: db.users.filter((u) => u.role === 'Admin').length,
              'SOC Analyst': db.users.filter((u) => u.role === 'SOC Analyst').length,
              Faculty: db.users.filter((u) => u.role === 'Faculty').length,
            },
            totalAssessmentsLogged: db.assessments.length,
            overallAccuracyRate:
              db.assessments.length > 0
                ? Math.round(
                    (db.assessments.filter((a) => a.verdictCorrect).length /
                      db.assessments.length) *
                      100,
                  )
                : 0,
            distinctPrivateDomains: Array.from(new Set(db.users.map((u) => u.privateDomain))).length,
            totalMlRuns: db.mlRuns.length,
            users: db.users
              .map((u) => ({
                id: u.id,
                name: u.name,
                email: u.email,
                privateDomain: u.privateDomain,
                institution: u.institution,
                role: u.role,
                criteriaLabel: u.criteriaLabel,
                createdAt: u.createdAt,
              }))
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
            globalMlRuns: [...db.mlRuns]
              .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
              .slice(0, 25),
            socAlertsSummary: {
              pending: db.socAlerts.filter((a) => a.status === 'Pending Review').length,
              escalated: db.socAlerts.filter((a) => a.status === 'Escalated').length,
              falsePositive: db.socAlerts.filter((a) => a.status === 'False Positive').length,
              resolved: db.socAlerts.filter((a) => a.status === 'Resolved').length,
            },
          }
        : null;

    const socPanel =
      authUser.role === 'SOC Analyst'
        ? {
            alerts: [...db.socAlerts].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)),
            analystMlRuns: mlRuns,
            openAlertCount: db.socAlerts.filter((a) => a.status === 'Pending Review').length,
            escalatedCount: db.socAlerts.filter((a) => a.status === 'Escalated').length,
            falsePositiveCount: db.socAlerts.filter((a) => a.status === 'False Positive').length,
            latestFprPercent:
              mlRuns.length > 0 ? Number((mlRuns[0].falsePositiveRate * 100).toFixed(1)) : null,
          }
        : null;

    const scenarioStatsMap = new Map<string, { attempts: number; correct: number }>();
    for (const a of db.assessments) {
      const current = scenarioStatsMap.get(a.scenarioTitle) ?? { attempts: 0, correct: 0 };
      current.attempts += 1;
      if (a.verdictCorrect) current.correct += 1;
      scenarioStatsMap.set(a.scenarioTitle, current);
    }

    const facultyPanel =
      authUser.role === 'Faculty'
        ? {
            cohortAssessmentsCount: db.assessments.length,
            cohortAccuracyRate:
              db.assessments.length > 0
                ? Math.round(
                    (db.assessments.filter((a) => a.verdictCorrect).length /
                      db.assessments.length) *
                      100,
                  )
                : 0,
            facultyMlRuns: mlRuns,
            paperBenchmarks: [
              {
                algorithm: 'Decision Tree',
                strength: 'Rule-like IF/THEN partitions are easy for students and analysts to inspect.',
                socConsideration: 'Overly deep trees may overfit benchmark traffic.',
              },
              {
                algorithm: 'Random Forest',
                strength: 'Aggregates multiple decision trees to capture nonlinear flow features.',
                socConsideration: 'Higher compute cost; requires tuning against false-positive bursts.',
              },
              {
                algorithm: 'Logistic Regression',
                strength: 'Provides a fast, calibrated probability baseline for binary classification.',
                socConsideration: 'Complex nonlinear attack patterns may require extra feature engineering.',
              },
            ],
            scenarioBreakdown: Array.from(scenarioStatsMap.entries()).map(([scenarioTitle, stat]) => ({
              scenarioTitle,
              attempts: stat.attempts,
              accuracyPct: Math.round((stat.correct / stat.attempts) * 100),
            })),
          }
        : null;

    res.json({
      user: authUser,
      assessments,
      notes,
      chatHistory,
      mlRuns,
      domainColleaguesCount,
      adminPanel,
      socPanel,
      facultyPanel,
    });
  });

  // SOC Analyst & Admin Alert Triage Endpoint (RBAC enforced)
  app.patch(
    '/api/soc/alerts/:id',
    requireAuth,
    requireRole('Admin', 'SOC Analyst'),
    (req: AuthenticatedRequest, res: Response) => {
      const authUser = req.authUser!;
      const alertId = req.params.id;
      const body = req.body as Record<string, unknown>;
      const validStatuses: SocAlertStatus[] = [
        'Pending Review',
        'Escalated',
        'False Positive',
        'Resolved',
      ];
      const nextStatus = validStatuses.includes(body.status as SocAlertStatus)
        ? (body.status as SocAlertStatus)
        : null;

      if (!nextStatus) {
        res.status(400).json({ error: 'Invalid alert triage status.' });
        return;
      }

      const updated = mutateStore((db) => {
        const alert = db.socAlerts.find((a) => a.id === alertId);
        if (!alert) return null;
        alert.status = nextStatus;
        alert.updatedBy = `${authUser.name} (${authUser.role})`;
        alert.updatedAt = new Date().toISOString();
        return alert;
      });

      if (!updated) {
        res.status(404).json({ error: 'SOC alert not found.' });
        return;
      }

      res.json({ alert: updated });
    },
  );

  // Save a completed phishing assessment to the authenticated user's record
  app.post('/api/assessments', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const authUser = req.authUser!;
    const body = req.body as Record<string, unknown>;
    const scenarioTitle = typeof body.scenarioTitle === 'string' ? body.scenarioTitle.trim() : '';
    const verdictCorrect = Boolean(body.verdictCorrect);
    const confidence: 'Low' | 'Medium' | 'High' =
      body.confidence === 'Low' || body.confidence === 'Medium' || body.confidence === 'High'
        ? body.confidence
        : 'Medium';

    if (scenarioTitle.length < 3 || scenarioTitle.length > 140) {
      res.status(400).json({ error: 'Valid scenario title is required.' });
      return;
    }

    const scoreEarned = verdictCorrect ? (confidence === 'High' ? 25 : 20) : 5;

    const record = mutateStore((db) => {
      const entry = {
        id: `asm_${crypto.randomUUID()}`,
        userId: authUser.id,
        privateDomain: authUser.privateDomain,
        scenarioTitle,
        verdictCorrect,
        confidence,
        scoreEarned,
        createdAt: new Date().toISOString(),
      };
      db.assessments.push(entry);
      return entry;
    });

    res.status(201).json({ assessment: record });
  });

  // Save a private-domain note / public-to-private advisory log
  app.post('/api/notes', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const authUser = req.authUser!;
    const body = req.body as Record<string, unknown>;
    const title = typeof body.title === 'string' ? body.title.trim() : '';
    const content = typeof body.content === 'string' ? body.content.trim() : '';
    const validCategories = [
      'Phishing Advisory',
      'SOC Triage',
      'Campus Awareness',
      'Public-to-Private Intel',
    ] as const;
    const category = validCategories.includes(body.category as (typeof validCategories)[number])
      ? (body.category as (typeof validCategories)[number])
      : 'Public-to-Private Intel';
    const publicSourceUrl = sanitizeSafeUrl(body.publicSourceUrl);

    if (title.length < 2 || title.length > 140) {
      res.status(400).json({ error: 'Note title must be between 2 and 140 characters.' });
      return;
    }
    if (content.length < 5 || content.length > 2000) {
      res.status(400).json({ error: 'Note content must be between 5 and 2000 characters.' });
      return;
    }

    const note = mutateStore((db) => {
      const entry = {
        id: `note_${crypto.randomUUID()}`,
        userId: authUser.id,
        privateDomain: authUser.privateDomain,
        title,
        category,
        content,
        publicSourceUrl,
        createdAt: new Date().toISOString(),
      };
      db.notes.push(entry);
      return entry;
    });

    res.status(201).json({ note });
  });

  // Delete a note owned by the authenticated user (or Admin)
  app.delete('/api/notes/:id', requireAuth, (req: AuthenticatedRequest, res: Response) => {
    const authUser = req.authUser!;
    const noteId = req.params.id;
    const deleted = mutateStore((db) => {
      const idx = db.notes.findIndex(
        (n) => n.id === noteId && (n.userId === authUser.id || authUser.role === 'Admin'),
      );
      if (idx === -1) return false;
      db.notes.splice(idx, 1);
      return true;
    });

    if (!deleted) {
      res.status(404).json({ error: 'Note not found or not authorized to delete.' });
      return;
    }
    res.json({ deleted: true });
  });

  // Public-Domain Cybersecurity Knowledge Base endpoint
  app.get('/api/public-domain-db', (req: Request, res: Response) => {
    const query = typeof req.query.q === 'string' ? req.query.q.trim() : '';
    const records = query
      ? retrievePublicDomainRecords(query, null, PUBLIC_DOMAIN_DATABASE.length)
      : PUBLIC_DOMAIN_DATABASE;
    res.json({
      totalRecords: PUBLIC_DOMAIN_DATABASE.length,
      records,
    });
  });

  // Gemini AI Cybersecurity & Role-Aware SOC Intelligence Chatbot
  app.post('/api/chat', async (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const message = typeof body.message === 'string' ? body.message.trim() : '';
    const rawHistory = Array.isArray(body.history) ? body.history.slice(-10) : [];

    if (message.length < 2 || message.length > 4000) {
      res.status(400).json({ error: 'Please enter a question between 2 and 4000 characters.' });
      return;
    }

    const ai = getGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: 'Gemini AI service is not configured. Please verify GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    const authUser = resolveBearerUser(req);
    const db = getStoreSnapshot();

    // Retrieve top matching entries from the structured Public-Domain Cybersecurity Database
    const matchedPublicRecords = retrievePublicDomainRecords(message, authUser?.role ?? null, 5);
    const publicDomainContext = formatPublicDomainContext(matchedPublicRecords);

    // Include latest ML run / SOC alert summary for authenticated sessions
    const latestRun = authUser
      ? db.mlRuns
          .filter((r) => r.userId === authUser.id)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
      : undefined;

    const liveWorkspaceContext = latestRun
      ? `\nLATEST AUTHENTICATED ML RUN CONTEXT:
- Algorithm: ${latestRun.displayName} | Accuracy: ${(latestRun.accuracy * 100).toFixed(1)}% | Precision: ${(latestRun.precision * 100).toFixed(1)}% | Recall: ${(latestRun.recall * 100).toFixed(1)}% | F1: ${(latestRun.f1Score * 100).toFixed(1)}% | FPR: ${(latestRun.falsePositiveRate * 100).toFixed(1)}%
- Target Sample Verdict: ${latestRun.customVerdict} (${(latestRun.customProbability * 100).toFixed(1)}% · ${latestRun.triageSignal})`
      : '';

    const roleGuidanceMap: Record<UserRole, string> = {
      Admin:
        'Focus on institutional governance, RBAC oversight, model drift/auditability across SOC Analysts and Faculty, and enterprise policy enforcement.',
      'SOC Analyst':
        'Focus on alert triage prioritization, balancing Precision vs Recall, minimizing False Positive Rate to avoid alert fatigue, and correlating ML predictions with SIEM/endpoint evidence.',
      Faculty:
        'Focus on academic research methodology, CICIDS2017 dataset limitations (leakage, class imbalance, generalization), student phishing curriculum, and transparent multi-metric evaluation.',
    };

    const domainDirective = authUser
      ? `ACTIVE AUTHENTICATED SESSION:
- User Name: ${authUser.name}
- Classified Role Stage: ${authUser.role} (${authUser.criteriaLabel})
- Private Domain: ${authUser.privateDomain}
- Institution: ${authUser.institution}
ROLE-SPECIFIC DIRECTIVE:
${roleGuidanceMap[authUser.role]}
Combine the RETRIEVED PUBLIC-DOMAIN CYBERSECURITY DATABASE RECORDS (CISA, CERT-In, NIST, MITRE, OWASP, CICIDS2017, Scikit-learn, EDUCAUSE) with the attached research paper, and tailor your recommendations specifically for a ${authUser.role} operating on ${authUser.privateDomain}.${liveWorkspaceContext}`
      : `PUBLIC VISITOR SESSION:
Answer clearly using the attached research paper and the RETRIEVED PUBLIC-DOMAIN CYBERSECURITY DATABASE RECORDS below. Mention when helpful that signing into the Admin, SOC Analyst, or Faculty stage unlocks role-classified dashboards and domain-tailored briefings.`;

    const systemInstruction = `You are the CyberGuard Campus & AI-SOC Research Assistant.
You help Admins, SOC Analysts, Faculty, and learners understand:
1. Phishing attacks and cybersecurity awareness among college students (credential harvesting, spoofed university login/fee portals, spear-phishing, smishing, MFA fatigue, URL/email inspection).
2. The attached research paper ("AI-POWERED SECURITY OPERATIONS CENTER: INTELLIGENT CYBER THREAT DETECTION USING MACHINE LEARNING" by Mr. Bhushankumar Lahanu Kshirsagar, SY.MSC Computer Application, SMBST College, Sangamner).
3. Machine learning evaluation metrics (Accuracy, Precision, Recall, F1-Score, False Positive Rate) and live Decision Tree, Random Forest, and Logistic Regression model outputs.
4. Verified public-domain cybersecurity standards and advisories from the Public-Domain Database provided below.

STRICT ACCURACY RULES:
- Never fabricate experimental accuracy percentages, precision/recall numbers, or model rankings for the attached paper (the paper explicitly states it is a descriptive secondary-source review and conducts no new training experiments). If discussing metrics from a live ML Scorecard Run provided in the prompt, clearly distinguish live app experiment metrics from the paper's conceptual review.
- Keep responses concise, structured, and easy to read in plain Markdown (bullet points, clear headings).
- Cite relevant Public-Domain Database references (e.g. CISA, CERT-In, NIST SP 800-61, MITRE ATT&CK T1566, OWASP A01, CICIDS2017, Scikit-learn) when grounding recommendations.

${RESEARCH_PAPER_CONTEXT}

${publicDomainContext}

${domainDirective}`;

    // Sanitize history: enforce alternating user -> model turns and avoid duplicating current message
    const validTurns = rawHistory.filter(
      (item): item is { role: 'user' | 'model'; text: string } =>
        typeof item === 'object' &&
        item !== null &&
        (item.role === 'user' || item.role === 'model') &&
        typeof item.text === 'string' &&
        item.text.trim().length > 0,
    );

    const formattedHistory: Array<{ role: 'user' | 'model'; parts: Array<{ text: string }> }> = [];
    for (const item of validTurns) {
      const trimmedText = item.text.trim().slice(0, 1500);
      if (formattedHistory.length === 0 && item.role !== 'user') {
        continue;
      }
      const prevRole = formattedHistory[formattedHistory.length - 1]?.role;
      if (prevRole === item.role) {
        formattedHistory[formattedHistory.length - 1] = {
          role: item.role,
          parts: [{ text: trimmedText }],
        };
      } else {
        formattedHistory.push({
          role: item.role,
          parts: [{ text: trimmedText }],
        });
      }
    }
    // Ensure history ends on 'model' so the appended current 'user' message alternates cleanly
    if (formattedHistory[formattedHistory.length - 1]?.role === 'user') {
      formattedHistory.pop();
    }

    try {
      const contents = [...formattedHistory, { role: 'user', parts: [{ text: message }] }];
      const candidateModels = ['gemini-4-hydrogen', 'gemini-4-hydrogen', 'gemini-3.5-flash-lite'];
      let responseText: string | undefined;
      let lastErr: unknown;

      for (let attempt = 0; attempt < candidateModels.length; attempt++) {
        const modelName = candidateModels[attempt];
        try {
          if (attempt > 0) {
            await new Promise((resolve) => setTimeout(resolve, 400 * attempt));
          }
          const response = await ai.models.generateContent({
            model: modelName,
            contents,
            config: {
              systemInstruction,
            },
          });
          const candidateText = response.text?.trim();
          if (candidateText) {
            responseText = candidateText;
            break;
          }
        } catch (attemptErr: unknown) {
          lastErr = attemptErr;
          const errStr = attemptErr instanceof Error ? attemptErr.message : '';
          const isTransient =
            errStr.includes('503') ||
            errStr.includes('UNAVAILABLE') ||
            errStr.toLowerCase().includes('high demand') ||
            errStr.includes('500') ||
            errStr.includes('INTERNAL');
          if (!isTransient) {
            throw attemptErr;
          }
        }
      }

      const answer = responseText;
      if (!answer) {
        if (lastErr) throw lastErr;
        res.status(502).json({ error: 'The AI model returned an empty response. Please try again.' });
        return;
      }

      const sources: Array<{ title: string; uri: string }> = matchedPublicRecords.map((rec) => ({
        title: `${rec.title} (${rec.authority})`,
        uri: rec.url,
      }));

      if (authUser) {
        mutateStore((storeDb) => {
          storeDb.chatHistory.push({
            id: `chat_${crypto.randomUUID()}`,
            userId: authUser.id,
            privateDomain: authUser.privateDomain,
            question: message,
            answer,
            sources: sources.slice(0, 5),
            createdAt: new Date().toISOString(),
          });
          const userTurns = storeDb.chatHistory.filter((c) => c.userId === authUser.id);
          if (userTurns.length > 30) {
            const removeId = userTurns[0]?.id;
            if (removeId) {
              const idx = storeDb.chatHistory.findIndex((c) => c.id === removeId);
              if (idx !== -1) storeDb.chatHistory.splice(idx, 1);
            }
          }
        });
      }

      res.json({
        answer,
        sources: sources.slice(0, 5),
        publicDbCount: PUBLIC_DOMAIN_DATABASE.length,
        mode: authUser ? 'private-domain' : 'public-visitor',
        privateDomain: authUser?.privateDomain ?? null,
        userRole: authUser?.role ?? null,
      });
    } catch (err: unknown) {
      const rawMsg = err instanceof Error ? err.message : 'Failed to reach Gemini AI service.';
      let cleanMsg = rawMsg;
      try {
        const parsed = JSON.parse(rawMsg) as { error?: { message?: string; code?: number } };
        if (parsed?.error?.message) {
          cleanMsg = parsed.error.message;
        }
      } catch {
        // Keep rawMsg if not JSON
      }
      const statusCode =
        rawMsg.includes('403') || rawMsg.includes('PERMISSION_DENIED')
          ? 403
          : rawMsg.includes('429') || rawMsg.includes('RESOURCE_EXHAUSTED')
            ? 429
            : 502;
      res.status(statusCode).json({ error: cleanMsg });
    }
  });

  // Machine Learning Model Training & Scorecard Evaluation Endpoint
  app.post('/api/ml/evaluate', (req: Request, res: Response) => {
    const body = req.body as Record<string, unknown>;
    const validAlgorithms: ModelAlgorithm[] = [
      'decision_tree',
      'random_forest',
      'logistic_regression',
    ];
    const selectedModel: ModelAlgorithm = validAlgorithms.includes(
      body.selectedModel as ModelAlgorithm,
    )
      ? (body.selectedModel as ModelAlgorithm)
      : 'random_forest';

    const clamp = (val: unknown, min: number, max: number, fallback: number): number => {
      if (typeof val !== 'number' || Number.isNaN(val)) return fallback;
      return Math.max(min, Math.min(max, val));
    };

    const rawCustom =
      typeof body.customSample === 'object' && body.customSample !== null
        ? (body.customSample as Record<string, unknown>)
        : {};

    const report = runMlPipelineEvaluation({
      selectedModel,
      totalSamples: Math.round(clamp(body.totalSamples, 120, 400, 240)),
      trainSplitRatio: clamp(body.trainSplitRatio, 0.6, 0.85, 0.75),
      maliciousRatio: clamp(body.maliciousRatio, 0.15, 0.5, 0.3),
      includeBurstTransfers:
        typeof body.includeBurstTransfers === 'boolean' ? body.includeBurstTransfers : true,
      maxTreeDepth: Math.round(clamp(body.maxTreeDepth, 2, 6, 4)),
      forestTrees: Math.round(clamp(body.forestTrees, 5, 25, 15)),
      decisionThreshold: clamp(body.decisionThreshold, 0.3, 0.75, 0.5),
      customSample: {
        flowDurationMs: clamp(rawCustom.flowDurationMs, 10, 30000, 1450),
        totalFwdPackets: clamp(rawCustom.totalFwdPackets, 1, 500, 22),
        totalBwdPackets: clamp(rawCustom.totalBwdPackets, 0, 500, 6),
        totalBytes: clamp(rawCustom.totalBytes, 100, 300000, 8400),
        packetLengthMean: clamp(rawCustom.packetLengthMean, 40, 1500, 340),
        synFlagCount: clamp(rawCustom.synFlagCount, 0, 100, 3),
        urlEntropyScore: clamp(rawCustom.urlEntropyScore, 1, 5, 4.15),
        senderDomainMismatch: rawCustom.senderDomainMismatch === 1 ? 1 : 0,
      },
    });

    const authUser = resolveBearerUser(req);
    if (authUser) {
      const sel = report.selectedResult;
      mutateStore((db) => {
        db.mlRuns.push({
          id: report.runId,
          userId: authUser.id,
          userName: authUser.name,
          userRole: authUser.role,
          privateDomain: authUser.privateDomain,
          algorithm: sel.algorithm,
          displayName: sel.displayName,
          accuracy: sel.accuracy,
          precision: sel.precision,
          recall: sel.recall,
          f1Score: sel.f1Score,
          falsePositiveRate: sel.falsePositiveRate,
          customVerdict: sel.customSamplePrediction.predictedLabel === 1 ? 'Malicious' : 'Benign',
          customProbability: sel.customSamplePrediction.probability,
          triageSignal: sel.customSamplePrediction.triageSignal,
          testCount: report.datasetMeta.testCount,
          createdAt: report.executedAt,
        });

        // If custom sample triggers Analyst Review or High-Priority Escalation, log to SOC queue
        if (sel.customSamplePrediction.predictedLabel === 1) {
          db.socAlerts.unshift({
            id: `alt_${report.runId}`,
            title: `ML-Flagged Flow (${sel.displayName} · ${sel.customSamplePrediction.triageSignal})`,
            sourceIp: '192.168.14.88',
            targetDomain: authUser.privateDomain,
            attackType:
              report.customSample.senderDomainMismatch === 1
                ? 'Phishing / Domain Mismatch'
                : 'Anomalous Network Burst',
            mlModel: sel.displayName,
            riskScore: Number(sel.customSamplePrediction.probability.toFixed(2)),
            status: 'Pending Review',
            updatedBy: `ML Engine (${authUser.name})`,
            updatedAt: report.executedAt,
          });
          if (db.socAlerts.length > 20) {
            db.socAlerts.length = 20;
          }
        }
      });
    }

    res.json(report);
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Production build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CyberGuard Campus & AI-SOC server running on port ${PORT}`);
  });
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
