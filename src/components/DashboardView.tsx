import React, { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  Cpu,
  Download,
  Globe,
  LogOut,
  MessageSquare,
  Moon,
  Plus,
  Shield,
  ShieldAlert,
  Sun,
  Trash2,
} from 'lucide-react';
import type {
  DashboardPayload,
  DomainNoteRecord,
  SocAlertStatus,
  UserProfile,
} from '../types';

interface DashboardViewProps {
  authToken: string;
  user: UserProfile;
  darkMode: boolean;
  onToggleTheme: () => void;
  onLogout: () => void;
  onAskChatbotWithPrompt: (prompt: string) => void;
  onGoToLab: () => void;
  onOpenMlLab: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  authToken,
  user,
  darkMode,
  onToggleTheme,
  onLogout,
  onAskChatbotWithPrompt,
  onGoToLab,
  onOpenMlLab,
}) => {
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // New Note Form State
  const [noteTitle, setNoteTitle] = useState('');
  const [noteCategory, setNoteCategory] =
    useState<DomainNoteRecord['category']>('Public-to-Private Intel');
  const [noteSourceUrl, setNoteSourceUrl] = useState('');
  const [noteContent, setNoteContent] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [noteError, setNoteError] = useState<string | null>(null);

  // SOC Alert Triage State
  const [updatingAlertId, setUpdatingAlertId] = useState<string | null>(null);
  const [alertStatusFilter, setAlertStatusFilter] = useState<'ALL' | SocAlertStatus>('ALL');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const dashRes = await fetch('/api/dashboard', {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (!dashRes.ok) {
        const errPayload = (await dashRes.json()) as { error?: string };
        throw new Error(errPayload.error || 'Failed to load role dashboard.');
      }
      const dashJson = (await dashRes.json()) as DashboardPayload;
      setData(dashJson);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard.');
    } finally {
      setLoading(false);
    }
  }, [authToken]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  async function handleTriageAlert(alertId: string, status: SocAlertStatus) {
    setUpdatingAlertId(alertId);
    try {
      const res = await fetch(`/api/soc/alerts/${encodeURIComponent(alertId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        await loadDashboard();
      }
    } catch {
      // Ignore transient triage error
    } finally {
      setUpdatingAlertId(null);
    }
  }

  async function handleAddNote(e: React.FormEvent) {
    e.preventDefault();
    setNoteError(null);
    setSavingNote(true);
    try {
      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
        },
        body: JSON.stringify({
          title: noteTitle,
          category: noteCategory,
          publicSourceUrl: noteSourceUrl.trim() || undefined,
          content: noteContent,
        }),
      });
      const json = (await res.json()) as { note?: DomainNoteRecord; error?: string };
      if (!res.ok || !json.note) {
        setNoteError(json.error || 'Could not save domain note.');
        return;
      }
      setNoteTitle('');
      setNoteSourceUrl('');
      setNoteContent('');
      await loadDashboard();
    } catch {
      setNoteError('Network error while saving note.');
    } finally {
      setSavingNote(false);
    }
  }

  async function handleDeleteNote(id: string) {
    try {
      const res = await fetch(`/api/notes/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        await loadDashboard();
      }
    } catch {
      // Ignore transient delete error
    }
  }

  function handleExportReport() {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `cyberguard-${user.role.toLowerCase().replace(/\s+/g, '-')}-${user.privateDomain}.json`;
    link.click();
    URL.revokeObjectURL(url);
  }

  const assessments = data?.assessments ?? [];
  const notes = data?.notes ?? [];
  const mlRuns = data?.mlRuns ?? [];
  const pct = (v: number) => `${(v * 100).toFixed(1)}%`;

  const rolePrompts: Record<UserProfile['role'], string[]> = {
    Admin: [
      `Summarize RBAC governance and model drift audit policies for ${user.privateDomain} across Admin, SOC Analyst, and Faculty roles.`,
      `How should an organization prevent data leakage and over-reliance on benchmark accuracy when auditing SOC ML classifiers?`,
      `What public-domain CISA and NIST access-control advisories apply to university domains like ${user.privateDomain}?`,
    ],
    'SOC Analyst': [
      `How can a SOC Analyst on ${user.privateDomain} balance Precision and Recall in Random Forest to cut false-positive alert fatigue?`,
      `Explain the operational difference between False Positives and False Negatives when triaging campus SSO phishing flows.`,
      `Give a step-by-step SIEM + endpoint correlation checklist for an elevated TCP SYN or credential-harvesting ML alert.`,
    ],
    Faculty: [
      `Compare Decision Tree, Random Forest, and Logistic Regression in Bhushankumar Kshirsagar's AI-SOC research paper for classroom teaching.`,
      `Explain CICIDS2017 dataset limitations (class imbalance, duplicate flows, generalization) for student cybersecurity research.`,
      `Design a phishing awareness module for college students at ${user.institution} grounded in recent public advisories.`,
    ],
  };

  const filteredAlerts =
    data?.socPanel?.alerts.filter((a) =>
      alertStatusFilter === 'ALL' ? true : a.status === alertStatusFilter,
    ) ?? [];

  return (
    <section className="py-10">
      <div className="mx-auto max-w-[1200px] px-6 space-y-8">
        {/* Redirected Role Output Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div>
            <p className="text-xs font-mono text-sky-700 dark:text-sky-400">
              Redirected Output · {user.role} Stage · {user.privateDomain} · {user.criteriaLabel}
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              {user.role} Dashboard — {user.name}
            </h1>
            <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
              {user.institution} · <span className="font-mono">{user.email}</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenMlLab}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 px-3.5 py-2 text-xs font-semibold text-white cursor-pointer whitespace-nowrap"
            >
              <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Run ML Model</span>
            </button>
            <button
              type="button"
              onClick={() =>
                onAskChatbotWithPrompt(
                  `Provide an actionable ${user.role} cybersecurity and AI-SOC briefing for ${user.privateDomain}.`,
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <MessageSquare className="h-3.5 w-3.5 text-sky-700 dark:text-sky-400" aria-hidden="true" />
              <span>AI Assistant</span>
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              {darkMode ? (
                <>
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Dark</span>
                </>
              )}
            </button>
            <button
              type="button"
              onClick={handleExportReport}
              disabled={!data}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export JSON</span>
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-4 text-sm text-red-800 dark:text-red-300"
          >
            {error}
          </div>
        )}

        {/* ==================== ADMIN REDIRECTED DASHBOARD ==================== */}
        {user.role === 'Admin' && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <p className="text-xs text-slate-500 dark:text-slate-400">Classified Accounts</p>
                <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                  {loading ? '—' : data?.adminPanel?.totalRegisteredUsers ?? 0}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {data?.adminPanel
                    ? `${data.adminPanel.roleCounts.Admin} Admin · ${data.adminPanel.roleCounts['SOC Analyst']} SOC · ${data.adminPanel.roleCounts.Faculty} Faculty`
                    : 'Across 3 stages'}
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <p className="text-xs text-slate-500 dark:text-slate-400">Verified Domains</p>
                <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                  {loading ? '—' : data?.adminPanel?.distinctPrivateDomains ?? 1}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Institutional boundaries
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <p className="text-xs text-slate-500 dark:text-slate-400">ML Runs Audited</p>
                <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-sky-700 dark:text-sky-400">
                  {loading ? '—' : data?.adminPanel?.totalMlRuns ?? 0}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  DT · RF · Logistic Reg.
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <p className="text-xs text-slate-500 dark:text-slate-400">SOC Queue Status</p>
                <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                  {loading
                    ? '—'
                    : (data?.adminPanel?.socAlertsSummary.pending ?? 0) +
                      (data?.adminPanel?.socAlertsSummary.escalated ?? 0)}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {data?.adminPanel?.socAlertsSummary.escalated ?? 0} escalated ·{' '}
                  {data?.adminPanel?.socAlertsSummary.resolved ?? 0} resolved
                </p>
              </div>
            </div>

            {/* Admin-Only RBAC User Registry & Global ML Audit */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <Shield className="h-4 w-4 text-sky-700 dark:text-sky-400" aria-hidden="true" />
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                      RBAC Classified User Directory
                    </h2>
                  </div>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    Admin Exclusive
                  </span>
                </div>

                {loading ? (
                  <div className="mt-4 space-y-2">
                    {[1, 2, 3].map((i) => (
                      <div key={i} className="h-10 rounded bg-slate-100 dark:bg-slate-800 animate-pulse" />
                    ))}
                  </div>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                          <th className="py-2 pr-3 font-medium">User</th>
                          <th className="py-2 px-2 font-medium">Stage Role</th>
                          <th className="py-2 px-2 font-medium">Domain</th>
                          <th className="py-2 pl-2 text-right font-medium">Verification</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {(data?.adminPanel?.users ?? []).map((u) => (
                          <tr key={u.id} className="h-10">
                            <td className="py-2 pr-3 font-medium text-slate-900 dark:text-slate-100">
                              <div className="truncate max-w-[160px]">{u.name}</div>
                              <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[160px]">
                                {u.email}
                              </div>
                            </td>
                            <td className="py-2 px-2 font-medium text-sky-700 dark:text-sky-400 whitespace-nowrap">
                              {u.role}
                            </td>
                            <td className="py-2 px-2 font-mono text-slate-600 dark:text-slate-300">
                              {u.privateDomain}
                            </td>
                            <td className="py-2 pl-2 text-right text-slate-500 dark:text-slate-400 whitespace-nowrap">
                              {u.criteriaLabel}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                    Global ML Evaluation Audit Log
                  </h2>
                  <button
                    type="button"
                    onClick={onOpenMlLab}
                    className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    New Evaluation
                  </button>
                </div>

                {!data?.adminPanel?.globalMlRuns.length ? (
                  <div className="py-10 text-center">
                    <p className="text-sm text-slate-600 dark:text-slate-300">
                      No ML model runs have been logged yet across roles.
                    </p>
                    <button
                      type="button"
                      onClick={onOpenMlLab}
                      className="mt-4 rounded-lg bg-sky-700 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                    >
                      Run First ML Classifier
                    </button>
                  </div>
                ) : (
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                          <th className="py-2 pr-3 font-medium">Model / Operator</th>
                          <th className="py-2 px-2 text-right font-medium">F1</th>
                          <th className="py-2 px-2 text-right font-medium">FPR</th>
                          <th className="py-2 pl-2 text-right font-medium">Sample Verdict</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {data.adminPanel.globalMlRuns.slice(0, 10).map((run) => (
                          <tr key={run.id} className="h-10">
                            <td className="py-2 pr-3">
                              <div className="font-medium text-slate-900 dark:text-slate-100">
                                {run.displayName}
                              </div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                                {run.userName} ({run.userRole})
                              </div>
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums">
                              {pct(run.f1Score)}
                            </td>
                            <td className="py-2 px-2 text-right font-mono tabular-nums">
                              {pct(run.falsePositiveRate)}
                            </td>
                            <td
                              className={`py-2 pl-2 text-right font-medium whitespace-nowrap ${
                                run.customVerdict === 'Malicious'
                                  ? 'text-red-700 dark:text-red-400'
                                  : 'text-emerald-700 dark:text-emerald-400'
                              }`}
                            >
                              {run.customVerdict} ({pct(run.customProbability)})
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* ==================== SOC ANALYST REDIRECTED DASHBOARD ==================== */}
        {user.role === 'SOC Analyst' && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <p className="text-xs text-slate-500 dark:text-slate-400">Pending Triage Queue</p>
                <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-amber-700 dark:text-amber-400">
                  {loading ? '—' : data?.socPanel?.openAlertCount ?? 0}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Awaiting analyst review
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <p className="text-xs text-slate-500 dark:text-slate-400">Escalated Alerts</p>
                <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-red-700 dark:text-red-400">
                  {loading ? '—' : data?.socPanel?.escalatedCount ?? 0}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Confirmed high-risk signals
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <p className="text-xs text-slate-500 dark:text-slate-400">False Positives Cleared</p>
                <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {loading ? '—' : data?.socPanel?.falsePositiveCount ?? 0}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Benign bursts isolated
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <p className="text-xs text-slate-500 dark:text-slate-400">Latest ML False Positive Rate</p>
                <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-sky-700 dark:text-sky-400">
                  {loading
                    ? '—'
                    : data?.socPanel?.latestFprPercent !== null &&
                        data?.socPanel?.latestFprPercent !== undefined
                      ? `${data.socPanel.latestFprPercent}%`
                      : 'Run ML'}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Alert-fatigue indicator
                </p>
              </div>
            </div>

            {/* Live SOC Alert Triage Queue */}
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <div className="flex items-center gap-2">
                    <ShieldAlert className="h-4 w-4 text-sky-700 dark:text-sky-400" aria-hidden="true" />
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                      AI-Assisted SOC Alert Triage Queue
                    </h2>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    Prioritized signals for human analyst investigation—escalate threats, dismiss false positives, or query the AI assistant.
                  </p>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {(['ALL', 'Pending Review', 'Escalated', 'False Positive', 'Resolved'] as const).map(
                    (status) => (
                      <button
                        key={status}
                        type="button"
                        onClick={() => setAlertStatusFilter(status)}
                        className={`rounded-md px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                          alertStatusFilter === status
                            ? 'bg-sky-700 text-white dark:bg-sky-600'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                      >
                        {status}
                      </button>
                    ),
                  )}
                </div>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-2.5 pr-3 font-medium">Alert Event</th>
                      <th className="py-2.5 px-2 font-medium">Source / Target</th>
                      <th className="py-2.5 px-2 font-medium">ML Model</th>
                      <th className="py-2.5 px-2 text-right font-medium">Risk</th>
                      <th className="py-2.5 px-2 font-medium">Status</th>
                      <th className="py-2.5 pl-2 text-right font-medium">Analyst Decision</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {filteredAlerts.map((alert) => (
                      <tr key={alert.id} className="h-12">
                        <td className="py-2.5 pr-3">
                          <div className="font-medium text-slate-900 dark:text-slate-100">
                            {alert.title}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400">
                            {alert.attackType}
                          </div>
                        </td>
                        <td className="py-2.5 px-2 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                          <div>{alert.sourceIp}</div>
                          <div className="text-slate-500 dark:text-slate-400">{alert.targetDomain}</div>
                        </td>
                        <td className="py-2.5 px-2 text-slate-700 dark:text-slate-300 whitespace-nowrap">
                          {alert.mlModel}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums font-semibold">
                          {Math.round(alert.riskScore * 100)}%
                        </td>
                        <td className="py-2.5 px-2 whitespace-nowrap font-medium">
                          <span
                            className={
                              alert.status === 'Escalated'
                                ? 'text-red-700 dark:text-red-400'
                                : alert.status === 'False Positive' || alert.status === 'Resolved'
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-amber-700 dark:text-amber-400'
                            }
                          >
                            {alert.status}
                          </span>
                        </td>
                        <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={updatingAlertId === alert.id}
                              onClick={() => void handleTriageAlert(alert.id, 'Escalated')}
                              className="rounded border border-red-300 dark:border-red-800 px-2 py-1 text-[11px] font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer"
                            >
                              Escalate
                            </button>
                            <button
                              type="button"
                              disabled={updatingAlertId === alert.id}
                              onClick={() => void handleTriageAlert(alert.id, 'False Positive')}
                              className="rounded border border-slate-300 dark:border-slate-700 px-2 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                            >
                              False Pos.
                            </button>
                            <button
                              type="button"
                              disabled={updatingAlertId === alert.id}
                              onClick={() => void handleTriageAlert(alert.id, 'Resolved')}
                              className="rounded border border-emerald-300 dark:border-emerald-800 px-2 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 cursor-pointer"
                            >
                              Resolve
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onAskChatbotWithPrompt(
                                  `SOC Triage Request for ${user.privateDomain}: Evaluate alert "${alert.title}" (${alert.attackType}) flagged by ${alert.mlModel} at ${Math.round(alert.riskScore * 100)}% risk from ${alert.sourceIp} targeting ${alert.targetDomain}. What SIEM/endpoint checks should I perform before escalating or closing as a false positive?`,
                                )
                              }
                              className="rounded border border-sky-300 dark:border-sky-800 px-2 py-1 text-[11px] font-medium text-sky-700 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/30 cursor-pointer"
                            >
                              AI Triage
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {/* ==================== FACULTY REDIRECTED DASHBOARD ==================== */}
        {user.role === 'Faculty' && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <p className="text-xs text-slate-500 dark:text-slate-400">Cohort Lab Attempts</p>
                <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                  {loading ? '—' : data?.facultyPanel?.cohortAssessmentsCount ?? 0}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Phishing detection exercises
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <p className="text-xs text-slate-500 dark:text-slate-400">Cohort Accuracy Rate</p>
                <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {loading ? '—' : `${data?.facultyPanel?.cohortAccuracyRate ?? 0}%`}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Verified phishing recognition
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <p className="text-xs text-slate-500 dark:text-slate-400">Faculty ML Benchmarks</p>
                <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-sky-700 dark:text-sky-400">
                  {loading ? '—' : data?.facultyPanel?.facultyMlRuns.length ?? 0}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  CICIDS2017 feature runs
                </p>
              </div>
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                <p className="text-xs text-slate-500 dark:text-slate-400">Research Advisories</p>
                <p className="mt-1 text-2xl font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-50">
                  {loading ? '—' : notes.length}
                </p>
                <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                  Curriculum &amp; domain notes
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-4 w-4 text-sky-700 dark:text-sky-400" aria-hidden="true" />
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                      Research Paper Classifier Synthesis (Section 7.2)
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={onOpenMlLab}
                    className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    Benchmark Live Models
                  </button>
                </div>

                <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
                  {(data?.facultyPanel?.paperBenchmarks ?? []).map((item) => (
                    <div key={item.algorithm} className="py-3.5">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {item.algorithm}
                      </p>
                      <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                        <span className="font-medium text-slate-800 dark:text-slate-200">Strength: </span>
                        {item.strength}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-medium text-slate-700 dark:text-slate-300">
                          SOC Consideration:{' '}
                        </span>
                        {item.socConsideration}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
                <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                    Student Phishing Cohort Breakdown
                  </h2>
                  <button
                    type="button"
                    onClick={onGoToLab}
                    className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
                  >
                    Open Lab
                  </button>
                </div>

                {!data?.facultyPanel?.scenarioBreakdown.length ? (
                  <p className="py-8 text-center text-xs text-slate-500 dark:text-slate-400">
                    No student phishing scenario attempts recorded yet.
                  </p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {data.facultyPanel.scenarioBreakdown.map((sc) => (
                      <div key={sc.scenarioTitle}>
                        <div className="flex justify-between text-xs">
                          <span className="font-medium text-slate-800 dark:text-slate-200 truncate pr-2">
                            {sc.scenarioTitle}
                          </span>
                          <span className="font-mono tabular-nums text-slate-600 dark:text-slate-400 shrink-0">
                            {sc.accuracyPct}% ({sc.attempts})
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 w-full rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-600 dark:bg-emerald-500"
                            style={{ width: `${Math.max(4, sc.accuracyPct)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </>
        )}

        {/* ==================== ROLE-AWARE AI CHATBOT BRIDGE ==================== */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-medium text-sky-700 dark:text-sky-400">
                <Globe className="h-4 w-4" aria-hidden="true" />
                <span>AI Assistant · Tailored for {user.role} Stage</span>
              </div>
              <h2 className="mt-1 text-lg font-semibold text-slate-900 dark:text-slate-50">
                Role-Scoped Cybersecurity &amp; ML Intelligence
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Query Gemini AI grounded in the attached AI-SOC research paper and live public threat intelligence for {user.privateDomain}.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onAskChatbotWithPrompt(
                  `Provide a concise ${user.role} briefing for ${user.privateDomain} combining the attached AI-SOC research paper with current public-domain advisories.`,
                )
              }
              className="inline-flex items-center gap-2 rounded-lg bg-sky-700 hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 px-4 py-2.5 text-xs font-semibold text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MessageSquare className="h-4 w-4" aria-hidden="true" />
              <span>Launch {user.role} Briefing</span>
            </button>
          </div>

          <div className="mt-5 grid grid-cols-1 md:grid-cols-3 gap-3">
            {rolePrompts[user.role].map((promptText, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onAskChatbotWithPrompt(promptText)}
                className="text-left rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5 text-xs text-slate-700 dark:text-slate-300 hover:border-sky-500 transition-colors cursor-pointer"
              >
                {promptText}
              </button>
            ))}
          </div>
        </div>

        {/* ==================== SHARED WORKSPACE: PERSONAL ML RUNS + NOTES ==================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* ML Runs & Phishing Lab Verdicts (6 cols) */}
          <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                Your ML Classifier Runs &amp; Lab History
              </h2>
              <button
                type="button"
                onClick={onOpenMlLab}
                className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer whitespace-nowrap"
              >
                Open ML Lab
              </button>
            </div>

            {mlRuns.length === 0 ? (
              <div className="py-6 text-center">
                <p className="text-sm text-slate-600 dark:text-slate-300">
                  No ML classifier evaluations logged in this session yet.
                </p>
                <button
                  type="button"
                  onClick={onOpenMlLab}
                  className="mt-3 rounded-lg bg-slate-900 dark:bg-sky-600 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  Train &amp; Evaluate ML Model
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-2 pr-3 font-medium">Model</th>
                      <th className="py-2 px-2 text-right font-medium">Accuracy</th>
                      <th className="py-2 px-2 text-right font-medium">F1</th>
                      <th className="py-2 pl-2 text-right font-medium">Sample</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {mlRuns.slice(0, 6).map((run) => (
                      <tr key={run.id} className="h-10">
                        <td className="py-2 pr-3 font-medium text-slate-900 dark:text-slate-100">
                          {run.displayName}
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums">
                          {pct(run.accuracy)}
                        </td>
                        <td className="py-2 px-2 text-right font-mono tabular-nums text-sky-700 dark:text-sky-400">
                          {pct(run.f1Score)}
                        </td>
                        <td
                          className={`py-2 pl-2 text-right font-medium ${
                            run.customVerdict === 'Malicious'
                              ? 'text-red-700 dark:text-red-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                          }`}
                        >
                          {run.customVerdict} ({pct(run.customProbability)})
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Phishing Inspector Verdicts ({assessments.length})
                </h3>
                <button
                  type="button"
                  onClick={onGoToLab}
                  className="text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  Inspect Scenarios
                </button>
              </div>
              {assessments.length === 0 ? (
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  No phishing lab verdicts recorded yet.
                </p>
              ) : (
                <div className="mt-3 space-y-2">
                  {assessments.slice(0, 5).map((row) => (
                    <div
                      key={row.id}
                      className="flex items-center justify-between text-xs py-1.5 border-b border-slate-100 dark:border-slate-800 last:border-b-0"
                    >
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate pr-3">
                        {row.scenarioTitle}
                      </span>
                      <span
                        className={`font-mono shrink-0 ${
                          row.verdictCorrect
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-red-700 dark:text-red-400'
                        }`}
                      >
                        {row.verdictCorrect ? 'Correct' : 'Missed'} (+{row.scoreEarned})
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Private Domain Notes Manager (6 cols) */}
          <div className="lg:col-span-6 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
            <div className="pb-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50">
                {user.role} Security Notes &amp; Advisories
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                Log domain advisories, ML observations, or public threat intelligence links for {user.privateDomain}.
              </p>
            </div>

            <form onSubmit={handleAddNote} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={140}
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  placeholder="Advisory or observation title"
                  aria-label="Note title"
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                />
                <select
                  value={noteCategory}
                  onChange={(e) =>
                    setNoteCategory(e.target.value as DomainNoteRecord['category'])
                  }
                  aria-label="Note category"
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
                >
                  <option value="Public-to-Private Intel">Public-to-Private Intel</option>
                  <option value="Phishing Advisory">Phishing Advisory</option>
                  <option value="SOC Triage">SOC Triage</option>
                  <option value="Campus Awareness">Campus Awareness</option>
                </select>
              </div>
              <input
                type="url"
                value={noteSourceUrl}
                onChange={(e) => setNoteSourceUrl(e.target.value)}
                placeholder="Optional public source URL (https://...)"
                aria-label="Optional public source URL"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs font-mono text-slate-900 dark:text-slate-100"
              />
              <textarea
                rows={3}
                required
                minLength={5}
                maxLength={2000}
                value={noteContent}
                onChange={(e) => setNoteContent(e.target.value)}
                placeholder="Record findings, triage notes, or curriculum guidance..."
                aria-label="Note content"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3 py-2 text-xs text-slate-900 dark:text-slate-100"
              />
              {noteError && (
                <p className="text-xs text-red-600 dark:text-red-400">{noteError}</p>
              )}
              <button
                type="submit"
                disabled={savingNote}
                className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 dark:bg-sky-600 hover:bg-slate-800 dark:hover:bg-sky-500 px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{savingNote ? 'Saving...' : 'Save Note'}</span>
              </button>
            </form>

            <div className="space-y-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              {notes.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400 py-2">
                  No domain notes recorded yet.
                </p>
              ) : (
                notes.map((note) => (
                  <div
                    key={note.id}
                    className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {note.category} · {new Date(note.createdAt).toLocaleDateString()}
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
                          {note.title}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleDeleteNote(note.id)}
                        aria-label={`Delete note ${note.title}`}
                        className="text-slate-400 hover:text-red-600 dark:hover:text-red-400 cursor-pointer p-1"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                      {note.content}
                    </p>
                    {note.publicSourceUrl && (
                      <a
                        href={note.publicSourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-block text-xs font-mono text-sky-700 dark:text-sky-400 hover:underline break-all"
                      >
                        Source: {note.publicSourceUrl}
                      </a>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
