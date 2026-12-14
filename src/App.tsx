import React, { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, MessageSquare, Moon, ShieldCheck, Sun } from 'lucide-react';
import { AuthView } from './components/AuthView';
import { ChatbotDrawer } from './components/ChatbotDrawer';
import { DashboardView } from './components/DashboardView';
import { MlModelBuilderView } from './components/MlModelBuilderView';
import { MlScorecardReportView } from './components/MlScorecardReportView';
import { Navbar, type AppRoute } from './components/Navbar';
import { PhishingInspectorLab } from './components/PhishingInspectorLab';
import { SocArchitectureDiagram } from './components/SocArchitectureDiagram';
import { SocResearchExplorer } from './components/SocResearchExplorer';
import { PAPER_METADATA } from './data/studyContent';
import type { MlEvaluationReport, MlEvaluationRequest, UserProfile } from './types';

const DEFAULT_ML_CONFIG: MlEvaluationRequest = {
  selectedModel: 'random_forest',
  totalSamples: 240,
  trainSplitRatio: 0.75,
  maliciousRatio: 0.3,
  includeBurstTransfers: true,
  maxTreeDepth: 4,
  forestTrees: 15,
  decisionThreshold: 0.5,
  customSample: {
    flowDurationMs: 1450,
    totalFwdPackets: 22,
    totalBwdPackets: 6,
    totalBytes: 8400,
    packetLengthMean: 340,
    synFlagCount: 3,
    urlEntropyScore: 4.35,
    senderDomainMismatch: 1,
  },
};

export default function App() {
  const [route, setRoute] = useState<AppRoute>('login');
  const [darkMode, setDarkMode] = useState(false);

  // In-memory Bearer session only (never persisted to localStorage)
  const [authToken, setAuthToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);

  const [mlConfig, setMlConfig] = useState<MlEvaluationRequest>(DEFAULT_ML_CONFIG);
  const [mlReport, setMlReport] = useState<MlEvaluationReport | null>(null);

  const [chatOpen, setChatOpen] = useState(false);
  const [queuedPrompt, setQueuedPrompt] = useState<string | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [darkMode]);

  function handleNavigate(nextRoute: AppRoute, sectionId?: string) {
    if (nextRoute === 'dashboard' && !user) {
      setRoute('login');
      return;
    }
    setRoute(nextRoute);
    if (nextRoute === 'study' && sectionId) {
      window.setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  function handleAuthSuccess(token: string, authedUser: UserProfile) {
    setAuthToken(token);
    setUser(authedUser);
    setRoute('dashboard');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleLogout() {
    setAuthToken(null);
    setUser(null);
    setRoute('login');
  }

  function handleAskChatbotWithPrompt(prompt: string) {
    setQueuedPrompt(prompt);
    setChatOpen(true);
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <Navbar
        activeRoute={route}
        user={user}
        onNavigate={handleNavigate}
        onOpenChat={() => setChatOpen(true)}
      />

      <main>
        {route === 'login' && (
          <AuthView
            onAuthSuccess={handleAuthSuccess}
            onExploreStudy={() => handleNavigate('study')}
            onExploreMl={() => handleNavigate('ml-lab')}
          />
        )}

        {route === 'dashboard' && user && authToken && (
          <DashboardView
            authToken={authToken}
            user={user}
            darkMode={darkMode}
            onToggleTheme={() => setDarkMode((prev) => !prev)}
            onLogout={handleLogout}
            onAskChatbotWithPrompt={handleAskChatbotWithPrompt}
            onGoToLab={() => handleNavigate('study', 'phishing-lab')}
            onOpenMlLab={() => handleNavigate('ml-lab')}
          />
        )}

        {route === 'ml-lab' && (
          <MlModelBuilderView
            initialConfig={mlConfig}
            authToken={authToken}
            onReportGenerated={(report, config) => {
              setMlConfig(config);
              setMlReport(report);
              setRoute('ml-report');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBackToStudy={() => handleNavigate(user ? 'dashboard' : 'study')}
          />
        )}

        {route === 'ml-report' && mlReport && (
          <MlScorecardReportView
            report={mlReport}
            user={user}
            authToken={authToken}
            onBackToBuilder={() => handleNavigate('ml-lab')}
            onPromptLogin={() => handleNavigate('login')}
            onAskChatbotWithPrompt={handleAskChatbotWithPrompt}
          />
        )}

        {route === 'ml-report' && !mlReport && (
          <MlModelBuilderView
            initialConfig={mlConfig}
            authToken={authToken}
            onReportGenerated={(report, config) => {
              setMlConfig(config);
              setMlReport(report);
              setRoute('ml-report');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onBackToStudy={() => handleNavigate(user ? 'dashboard' : 'study')}
          />
        )}

        {route === 'study' && (
          <>
            {/* Hero Section */}
            <section className="py-16 lg:py-20">
              <div className="mx-auto max-w-[1200px] px-6">
                <div className="flex items-center justify-between gap-4 pb-8">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Research Study · {PAPER_METADATA.institution} · {PAPER_METADATA.program}
                  </p>
                  <button
                    type="button"
                    onClick={() => setDarkMode((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {darkMode ? (
                      <>
                        <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Light Mode</span>
                      </>
                    ) : (
                      <>
                        <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Dark Mode</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
                  <div className="lg:col-span-7 flex flex-col justify-center">
                    <h1 className="text-3xl sm:text-4xl lg:text-[2.75rem] font-bold tracking-tight leading-[1.15] text-slate-900 dark:text-slate-50 [text-wrap:balance]">
                      Phishing Awareness Among College Students &amp; AI-Powered SOC Threat Detection
                    </h1>
                    <p className="mt-5 text-base sm:text-lg leading-relaxed text-slate-600 dark:text-slate-300 max-w-2xl">
                      An interactive academic platform uniting campus phishing defense training with the secondary-source machine learning research paper by{' '}
                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                        {PAPER_METADATA.author}
                      </span>
                      .
                    </p>

                    <div className="mt-8 flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => handleNavigate('study', 'phishing-lab')}
                        className="inline-flex items-center gap-2 rounded-lg bg-sky-700 hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 px-5 py-3 text-sm font-semibold text-white transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>Start Phishing Lab</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleNavigate('ml-lab')}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-5 py-3 text-sm font-semibold text-slate-900 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>Run ML Model</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setChatOpen(true)}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 px-5 py-3 text-sm font-semibold text-slate-900 dark:text-slate-100 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <MessageSquare className="h-4 w-4 text-sky-700 dark:text-sky-400" aria-hidden="true" />
                        <span>Ask AI Assistant</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleNavigate(user ? 'dashboard' : 'login')}
                        className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-transparent hover:bg-slate-100 dark:hover:bg-slate-900 px-4 py-3 text-sm font-medium text-slate-700 dark:text-slate-300 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                        <span>{user ? 'Open Workspace' : 'Private-Domain Login'}</span>
                      </button>
                    </div>
                  </div>

                  {/* Right Visual Anchor: Custom Architectural Defense Loop SVG */}
                  <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 pb-4 border-b border-slate-200 dark:border-slate-800">
                        <span>Dual-Layer Defense Model</span>
                        <span className="font-mono">Campus + SOC</span>
                      </div>

                      <svg
                        viewBox="0 0 420 260"
                        className="mt-5 w-full h-auto"
                        role="img"
                        aria-label="Diagram showing how student phishing awareness and AI-assisted SOC triage work together"
                      >
                        <defs>
                          <marker
                            id="arrow"
                            viewBox="0 0 10 10"
                            refX="8"
                            refY="5"
                            markerWidth="6"
                            markerHeight="6"
                            orient="auto-start-reverse"
                          >
                            <path d="M 0 1 L 10 5 L 0 9 z" className="fill-slate-400 dark:fill-slate-600" />
                          </marker>
                        </defs>
                        <rect
                          x="12"
                          y="16"
                          width="176"
                          height="78"
                          rx="10"
                          className="fill-slate-50 dark:fill-slate-950 stroke-slate-300 dark:stroke-slate-700"
                          strokeWidth="1.5"
                        />
                        <text
                          x="26"
                          y="42"
                          className="fill-sky-700 dark:fill-sky-400 text-[11px] font-semibold"
                        >
                          01. Campus Threat Vector
                        </text>
                        <text
                          x="26"
                          y="62"
                          className="fill-slate-800 dark:fill-slate-200 text-[12px] font-medium"
                        >
                          Student Phishing Lures
                        </text>
                        <text
                          x="26"
                          y="80"
                          className="fill-slate-500 dark:fill-slate-400 text-[10px]"
                        >
                          Exam fees · SSO · Internships
                        </text>

                        <rect
                          x="232"
                          y="16"
                          width="176"
                          height="78"
                          rx="10"
                          className="fill-slate-50 dark:fill-slate-950 stroke-slate-300 dark:stroke-slate-700"
                          strokeWidth="1.5"
                        />
                        <text
                          x="246"
                          y="42"
                          className="fill-emerald-700 dark:fill-emerald-400 text-[11px] font-semibold"
                        >
                          02. Human Prevention
                        </text>
                        <text
                          x="246"
                          y="62"
                          className="fill-slate-800 dark:fill-slate-200 text-[12px] font-medium"
                        >
                          Student Cyber Hygiene
                        </text>
                        <text
                          x="246"
                          y="80"
                          className="fill-slate-500 dark:fill-slate-400 text-[10px]"
                        >
                          Domain check · MFA · Reporting
                        </text>

                        <path
                          d="M188 55 L228 55"
                          className="stroke-slate-400 dark:stroke-slate-600"
                          strokeWidth="1.5"
                          markerEnd="url(#arrow)"
                        />

                        <rect
                          x="12"
                          y="146"
                          width="396"
                          height="96"
                          rx="10"
                          className="fill-sky-50/70 dark:fill-sky-950/30 stroke-sky-600/50 dark:stroke-sky-500/40"
                          strokeWidth="1.5"
                        />
                        <text
                          x="28"
                          y="174"
                          className="fill-sky-800 dark:fill-sky-300 text-[11px] font-semibold"
                        >
                          03. AI-Assisted SOC Decision Support (Paper Framework)
                        </text>
                        <text
                          x="28"
                          y="196"
                          className="fill-slate-800 dark:fill-slate-100 text-[12px] font-medium"
                        >
                          SIEM Normalization → ML Prioritization → Analyst Review
                        </text>
                        <text
                          x="28"
                          y="218"
                          className="fill-slate-600 dark:fill-slate-400 text-[10px]"
                        >
                          Balances Precision, Recall &amp; FPR to prevent alert fatigue
                        </text>

                        <path
                          d="M100 94 L100 142"
                          className="stroke-slate-400 dark:stroke-slate-600"
                          strokeWidth="1.5"
                        />
                        <path
                          d="M320 94 L320 142"
                          className="stroke-slate-400 dark:stroke-slate-600"
                          strokeWidth="1.5"
                        />
                      </svg>
                    </div>

                    <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4 text-xs">
                      <span className="text-slate-500 dark:text-slate-400">
                        Reference Document
                      </span>
                      <button
                        type="button"
                        onClick={() => handleNavigate('study', 'research-paper')}
                        className="inline-flex items-center gap-1.5 font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
                      >
                        <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>View Study &amp; PDF</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Full-width 4-Column Study Scope Strip */}
                <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Campus Lab</p>
                    <p className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-50">
                      4 Phishing Scenarios
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                      Inspect headers, URLs &amp; SOC signals
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs text-slate-500 dark:text-slate-400">ML Models Reviewed</p>
                    <p className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-50">
                      3 Core Classifiers
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                      Decision Tree, Random Forest, Logistic Reg.
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Benchmark Dataset</p>
                    <p className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-50">
                      CICIDS2017 Analysis
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                      Class imbalance, leakage &amp; generalization
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5">
                    <p className="text-xs text-slate-500 dark:text-slate-400">Domain Intelligence</p>
                    <p className="mt-1 text-base font-semibold text-slate-900 dark:text-slate-50">
                      Search-Grounded AI
                    </p>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                      Bridges public intel to private domains
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* Interactive Phishing Awareness Lab */}
            <PhishingInspectorLab
              user={user}
              authToken={authToken}
              onPromptLogin={() => handleNavigate('login')}
            />

            {/* Interactive SOC Pipeline */}
            <SocArchitectureDiagram />

            {/* Classifier Comparison, Confusion Matrix Lab & PDF Paper Explorer */}
            <SocResearchExplorer />
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 py-10">
        <div className="mx-auto max-w-[1200px] px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-500 dark:text-slate-400">
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-200">
              CyberGuard Campus &amp; AI-SOC Research Portal
            </p>
            <p className="mt-1">
              Based on research by {PAPER_METADATA.author} · {PAPER_METADATA.institution}
            </p>
          </div>
          <div className="flex items-center gap-5">
            <a
              href={PAPER_METADATA.pdfPath}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-slate-900 dark:hover:text-slate-100 underline"
            >
              Research Paper PDF
            </a>
            <button
              type="button"
              onClick={() => setChatOpen(true)}
              className="hover:text-slate-900 dark:hover:text-slate-100 underline cursor-pointer"
            >
              Ask AI Assistant
            </button>
          </div>
        </div>
      </footer>

      <ChatbotDrawer
        open={chatOpen}
        onClose={() => setChatOpen(false)}
        user={user}
        authToken={authToken}
        queuedPrompt={queuedPrompt}
        onClearQueuedPrompt={() => setQueuedPrompt(null)}
      />
    </div>
  );
}
