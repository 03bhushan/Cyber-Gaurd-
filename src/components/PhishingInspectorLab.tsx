import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Eye,
  Mail,
  Paperclip,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { PHISHING_SCENARIOS, STUDENT_HYGIENE_CHECKLIST } from '../data/studyContent';
import type { PhishingScenario, UserProfile } from '../types';

interface PhishingInspectorLabProps {
  user: UserProfile | null;
  authToken: string | null;
  onAssessmentLogged?: () => void;
  onPromptLogin?: () => void;
}

interface LocalAttempt {
  scenarioId: string;
  userGuessIsPhishing: boolean;
  correct: boolean;
  confidence: 'Low' | 'Medium' | 'High';
}

export const PhishingInspectorLab: React.FC<PhishingInspectorLabProps> = ({
  user,
  authToken,
  onAssessmentLogged,
  onPromptLogin,
}) => {
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [inspectDestination, setInspectDestination] = useState(false);
  const [confidence, setConfidence] = useState<'Low' | 'Medium' | 'High'>('Medium');
  const [attempts, setAttempts] = useState<Record<string, LocalAttempt>>(() => {
    try {
      const saved = localStorage.getItem('cyberguard_phishing_progress');
      return saved ? (JSON.parse(saved) as Record<string, LocalAttempt>) : {};
    } catch {
      return {};
    }
  });
  const [checkedHygiene, setCheckedHygiene] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('cyberguard_hygiene_checks');
      return saved ? (JSON.parse(saved) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const scenario: PhishingScenario = PHISHING_SCENARIOS[selectedIndex];
  const currentAttempt = attempts[scenario.id];

  const completedCount = Object.keys(attempts).length;
  const correctCount = Object.values(attempts).filter((a) => a.correct).length;

  async function handleClassify(guessIsPhishing: boolean) {
    const correct = guessIsPhishing === scenario.isPhishing;
    const nextAttempts = {
      ...attempts,
      [scenario.id]: {
        scenarioId: scenario.id,
        userGuessIsPhishing: guessIsPhishing,
        correct,
        confidence,
      },
    };
    setAttempts(nextAttempts);
    setSyncError(null);
    setSyncMessage(null);

    try {
      localStorage.setItem('cyberguard_phishing_progress', JSON.stringify(nextAttempts));
    } catch {
      // Ignore storage quota issues
    }

    if (user && authToken) {
      try {
        const response = await fetch('/api/assessments', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authToken}`,
          },
          body: JSON.stringify({
            scenarioTitle: scenario.title,
            verdictCorrect: correct,
            confidence,
          }),
        });
        if (!response.ok) {
          const payload = (await response.json()) as { error?: string };
          setSyncError(payload.error || 'Could not sync assessment to workspace.');
        } else {
          setSyncMessage(`Logged to ${user.privateDomain} workspace.`);
          onAssessmentLogged?.();
        }
      } catch {
        setSyncError('Network error while syncing assessment.');
      }
    }
  }

  function handleResetLab() {
    setAttempts({});
    setInspectDestination(false);
    setSyncMessage(null);
    setSyncError(null);
    try {
      localStorage.removeItem('cyberguard_phishing_progress');
    } catch {
      // Ignore storage errors
    }
  }

  function toggleHygiene(id: string) {
    const next = { ...checkedHygiene, [id]: !checkedHygiene[id] };
    setCheckedHygiene(next);
    try {
      localStorage.setItem('cyberguard_hygiene_checks', JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }

  return (
    <section id="phishing-lab" className="py-16 border-t border-slate-200 dark:border-slate-800">
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
              Section 01 · College Student Phishing Awareness Study
            </p>
            <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 [text-wrap:balance]">
              Interactive Campus Email &amp; URL Inspection Sandbox
            </h2>
            <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
              College students face targeted exam-fee, internship, and SSO credential lures. Inspect the sender header, reveal the real destination link, and classify each message to see how student awareness reduces SOC false alarms and missed intrusions.
            </p>
          </div>

          <div className="flex items-center gap-6 text-sm text-slate-600 dark:text-slate-300 shrink-0">
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400 block">Assessed</span>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {completedCount} / {PHISHING_SCENARIOS.length}
              </span>
            </div>
            <div>
              <span className="text-xs text-slate-500 dark:text-slate-400 block">Accuracy</span>
              <span className="font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                {completedCount > 0 ? `${Math.round((correctCount / completedCount) * 100)}%` : '0%'}
              </span>
            </div>
            <button
              type="button"
              onClick={handleResetLab}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Scenario Selector Tabs */}
        <div
          role="tablist"
          aria-label="Phishing study scenarios"
          className="mt-8 flex flex-wrap gap-2"
        >
          {PHISHING_SCENARIOS.map((item, index) => {
            const isSelected = index === selectedIndex;
            const done = attempts[item.id];
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => {
                  setSelectedIndex(index);
                  setInspectDestination(false);
                  setSyncMessage(null);
                  setSyncError(null);
                }}
                className={`rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2 ${
                  isSelected
                    ? 'border-sky-600 bg-sky-700 text-white dark:bg-sky-600'
                    : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <span className="tabular-nums">0{index + 1}.</span>
                <span>{item.category}</span>
                {done && (
                  <span className="font-mono">
                    {done.correct ? '✓' : '×'}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Two-Zone Sandbox Layout (7 cols Stage + 5 cols Control & Feedback Deck) */}
        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Interactive Email Stage */}
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 overflow-hidden">
            <div className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-6 py-4">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <Mail className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  <span>{scenario.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{scenario.timestamp}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectDestination((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{inspectDestination ? 'Hide Raw Link' : 'Inspect Link Target'}</span>
                </button>
              </div>
              <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-slate-50">
                {scenario.subject}
              </h3>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300">
                <div>
                  <span className="text-slate-400">From: </span>
                  <span className="font-medium text-slate-800 dark:text-slate-100">
                    {scenario.senderName}
                  </span>{' '}
                  <span className="font-mono text-slate-500 dark:text-slate-400">
                    &lt;{scenario.senderEmail}&gt;
                  </span>
                </div>
                <div>
                  <span className="text-slate-400">Reply-To: </span>
                  <span className="font-mono text-slate-700 dark:text-slate-200">
                    {scenario.replyToEmail}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-4 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {scenario.bodyParagraphs.map((para, i) => (
                <p key={i}>{para}</p>
              ))}

              {scenario.attachmentName && (
                <div className="flex items-center gap-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-xs">
                  <Paperclip className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
                  <span className="font-mono text-slate-800 dark:text-slate-200">
                    {scenario.attachmentName}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">· Attachment Preview</span>
                </div>
              )}

              <div className="pt-2">
                <div className="inline-flex items-center gap-2 rounded-lg border border-sky-200 dark:border-sky-800 bg-sky-50 dark:bg-sky-950/40 px-4 py-2.5 text-xs font-semibold text-sky-800 dark:text-sky-300">
                  <span>{scenario.ctaLabel}</span>
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </div>
                <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
                  Displayed text:{' '}
                  <span className="font-mono text-slate-700 dark:text-slate-300">
                    {scenario.displayedUrl}
                  </span>
                </p>

                {inspectDestination && (
                  <div className="mt-2 rounded-lg border border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 px-3.5 py-2.5 text-xs">
                    <span className="font-semibold text-amber-900 dark:text-amber-300">
                      Actual destination URL:{' '}
                    </span>
                    <span className="font-mono break-all text-amber-950 dark:text-amber-200">
                      {scenario.actualTargetUrl}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Control & Verdict Deck */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-6">
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                1. Select Confidence Level
              </p>
              <div className="mt-3 grid grid-cols-3 gap-2">
                {(['Low', 'Medium', 'High'] as const).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => setConfidence(level)}
                    className={`rounded-lg border py-2 text-xs font-medium transition-colors cursor-pointer ${
                      confidence === level
                        ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/50 text-sky-800 dark:text-sky-300'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                2. Submit Classification Verdict
              </p>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleClassify(true)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  <span>Flag as Phishing</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleClassify(false)}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-xs font-semibold text-white transition-colors cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>Mark Legitimate</span>
                </button>
              </div>
            </div>

            {currentAttempt && (
              <div
                className={`rounded-lg border p-4 space-y-3 ${
                  currentAttempt.correct
                    ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/30'
                    : 'border-red-300 dark:border-red-800 bg-red-50/70 dark:bg-red-950/30'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-semibold">
                  {currentAttempt.correct ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                      <span className="text-emerald-900 dark:text-emerald-200">
                        Correct Classification ({scenario.isPhishing ? 'Phishing Attempt' : 'Legitimate Email'})
                      </span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-4 w-4 text-red-700 dark:text-red-400 shrink-0" aria-hidden="true" />
                      <span className="text-red-900 dark:text-red-200">
                        Misclassified — Actually {scenario.isPhishing ? 'Phishing' : 'Legitimate'}
                      </span>
                    </>
                  )}
                </div>

                <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {scenario.explanation}
                </p>

                <div className="space-y-2 pt-2 border-t border-slate-200/80 dark:border-slate-800">
                  {scenario.indicators.map((ind) => (
                    <div key={ind.id} className="text-xs">
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {ind.severity === 'suspicious' ? 'Warning: ' : 'Verified: '}
                        {ind.label} —{' '}
                      </span>
                      <span className="text-slate-600 dark:text-slate-300">{ind.detail}</span>
                    </div>
                  ))}
                </div>

                <p className="pt-2 border-t border-slate-200/80 dark:border-slate-800 text-xs font-mono text-slate-700 dark:text-slate-300">
                  {scenario.socTelemetryNote}
                </p>
              </div>
            )}

            {syncMessage && (
              <p className="text-xs text-emerald-700 dark:text-emerald-400">{syncMessage}</p>
            )}
            {syncError && (
              <p className="text-xs text-red-600 dark:text-red-400">{syncError}</p>
            )}
            {!user && onPromptLogin && (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sign in to a{' '}
                <button
                  type="button"
                  onClick={onPromptLogin}
                  className="font-medium text-sky-700 dark:text-sky-400 underline cursor-pointer"
                >
                  Private-Domain Workspace
                </button>{' '}
                to save assessment scores and receive tailored institutional briefings.
              </p>
            )}
          </div>
        </div>

        {/* Student Cyber Hygiene Defense Checklist */}
        <div className="mt-14 pt-10 border-t border-slate-200 dark:border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-50">
                College Student Phishing Defense Checklist
              </h3>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                Track essential daily habits that stop credential harvesting before it reaches campus networks.
              </p>
            </div>
            <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
              {Object.values(checkedHygiene).filter(Boolean).length} / {STUDENT_HYGIENE_CHECKLIST.length} Practiced
            </span>
          </div>

          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {STUDENT_HYGIENE_CHECKLIST.map((item) => {
              const checked = Boolean(checkedHygiene[item.id]);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleHygiene(item.id)}
                  className={`text-left rounded-xl border p-5 transition-colors cursor-pointer ${
                    checked
                      ? 'border-emerald-500/70 bg-emerald-50/40 dark:bg-emerald-950/20'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {item.title}
                    </span>
                    <span
                      className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border text-xs font-mono ${
                        checked
                          ? 'border-emerald-600 bg-emerald-600 text-white'
                          : 'border-slate-300 dark:border-slate-700 text-transparent'
                      }`}
                      aria-hidden="true"
                    >
                      ✓
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                    {item.detail}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};
