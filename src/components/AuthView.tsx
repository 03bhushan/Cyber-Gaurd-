import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Cpu,
  Lock,
  Shield,
  ShieldAlert,
  UserPlus,
} from 'lucide-react';
import type { UserProfile, UserRole } from '../types';

interface AuthViewProps {
  onAuthSuccess: (token: string, user: UserProfile) => void;
  onExploreStudy: () => void;
  onExploreMl: () => void;
}

interface AuthStatusResponse {
  adminClaimed: boolean;
  envAdminConfigured: boolean;
  registeredRoleCounts: {
    Admin: number;
    'SOC Analyst': number;
    Faculty: number;
  };
}

const ROLE_STAGES: Array<{
  role: UserRole;
  stepIndex: string;
  subtitle: string;
  redirectTarget: string;
  criteriaSummary: string;
  criteriaLabel: string;
  criteriaPlaceholder: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    role: 'Admin',
    stepIndex: 'Stage 01',
    subtitle: 'Governance, RBAC User Directory & Global ML Audit',
    redirectTarget: 'Admin Governance Dashboard',
    criteriaSummary: 'Verified email, password, and Admin Passcode (or first-run Admin claim).',
    criteriaLabel: 'Admin Authorization Passcode',
    criteriaPlaceholder: 'Enter ADMIN_PASSCODE (if configured)',
    icon: Shield,
  },
  {
    role: 'SOC Analyst',
    stepIndex: 'Stage 02',
    subtitle: 'Alert Triage Queue, Live ML Intrusion Detection & Escalation',
    redirectTarget: 'SOC Operations Dashboard',
    criteriaSummary: 'Institutional email, password, and SOC Clearance ID (min 4 chars).',
    criteriaLabel: 'SOC Clearance ID',
    criteriaPlaceholder: 'e.g. SOC-2026',
    icon: ShieldAlert,
  },
  {
    role: 'Faculty',
    stepIndex: 'Stage 03',
    subtitle: 'CICIDS2017 Benchmarks, Research Notes & Student Cohort',
    redirectTarget: 'Faculty Research Dashboard',
    criteriaSummary: 'Academic domain (.edu / .edu.in / .ac.* / college) and Faculty Dept ID.',
    criteriaLabel: 'Faculty Department ID',
    criteriaPlaceholder: 'e.g. SY-MSC-CA',
    icon: BookOpen,
  },
];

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

export const AuthView: React.FC<AuthViewProps> = ({
  onAuthSuccess,
  onExploreStudy,
  onExploreMl,
}) => {
  const [selectedStage, setSelectedStage] = useState<UserRole>('SOC Analyst');
  const [mode, setMode] = useState<'login' | 'register'>('login');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [privateDomain, setPrivateDomain] = useState('');
  const [institution, setInstitution] = useState(
    'Sahakar Maharshi Bhausaheb Santuji Thorat College, Sangamner',
  );
  const [criteriaCode, setCriteriaCode] = useState('');
  const [password, setPassword] = useState('');

  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: AuthStatusResponse | null) => {
        if (active && data) {
          setAuthStatus(data);
        }
      })
      .catch(() => {
        // Ignore transient status fetch failure
      });
    return () => {
      active = false;
    };
  }, []);

  const currentStageConfig = useMemo(
    () => ROLE_STAGES.find((s) => s.role === selectedStage) ?? ROLE_STAGES[1],
    [selectedStage],
  );

  function handleEmailChange(val: string) {
    setEmail(val);
    const parts = val.split('@');
    if (parts.length === 2 && parts[1].includes('.')) {
      setPrivateDomain(parts[1].trim().toLowerCase());
    }
  }

  const effectiveDomain = (privateDomain || email.split('@')[1] || '').trim().toLowerCase();

  // Interactive criteria verification checklist
  const criteriaChecks = useMemo(() => {
    const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
    const passwordOk = mode === 'login' ? password.length >= 1 : password.length >= 8;

    let stageCriterionOk = false;
    let stageCriterionLabel = '';

    if (selectedStage === 'Admin') {
      const envSet = authStatus?.envAdminConfigured ?? false;
      const claimed = authStatus?.adminClaimed ?? false;
      if (envSet) {
        stageCriterionOk = criteriaCode.trim().length >= 1;
        stageCriterionLabel = 'Environment Admin Passcode provided';
      } else if (mode === 'register' && claimed) {
        stageCriterionOk = false;
        stageCriterionLabel = 'Initial Admin already claimed (set ADMIN_PASSCODE in Secrets)';
      } else {
        stageCriterionOk = true;
        stageCriterionLabel =
          mode === 'register'
            ? 'First-run Admin bootstrap unlocked'
            : 'Registered Admin credentials ready';
      }
    } else if (selectedStage === 'SOC Analyst') {
      stageCriterionOk = criteriaCode.trim().length >= 4;
      stageCriterionLabel = 'SOC Clearance ID (4+ characters)';
    } else {
      const domainValid = effectiveDomain.length > 0 && isAcademicDomain(effectiveDomain);
      const deptValid = criteriaCode.trim().length >= 2;
      stageCriterionOk = domainValid && deptValid;
      stageCriterionLabel = domainValid
        ? 'Academic domain & Faculty Dept ID verified'
        : 'Requires academic domain (.edu, .edu.in, .ac.*, college) + Dept ID';
    }

    return {
      emailOk,
      passwordOk,
      stageCriterionOk,
      stageCriterionLabel,
    };
  }, [authStatus, criteriaCode, effectiveDomain, email, mode, password, selectedStage]);

  const showCriteriaInput =
    selectedStage !== 'Admin' || Boolean(authStatus?.envAdminConfigured);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login'
          ? {
              email,
              password,
              expectedRole: selectedStage,
              criteriaCode,
            }
          : {
              name,
              email,
              privateDomain: effectiveDomain,
              institution,
              role: selectedStage,
              criteriaCode,
              password,
            };

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await response.json()) as {
        token?: string;
        user?: UserProfile;
        error?: string;
      };

      if (!response.ok || !data.token || !data.user) {
        setError(data.error || 'Authentication failed. Please verify your role criteria.');
        return;
      }

      onAuthSuccess(data.token, data.user);
    } catch {
      setError('Unable to reach authentication server. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="py-10 lg:py-14">
      <div className="mx-auto max-w-[1200px] px-6 space-y-8">
        {/* Top Context Row */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
              Three-Stage Role-Classified Authentication · AI-SOC &amp; Campus Portal
            </p>
            <h1 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 [text-wrap:balance]">
              Authenticate by Role Stage to Launch Your Redirected Dashboard
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
              Select your access classification—Admin, SOC Analyst, or Faculty—satisfy its role verification criteria, and redirect directly to your role-scoped dashboard, ML model workspace, and AI chatbot.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onExploreMl}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Open ML Model</span>
            </button>
            <button
              type="button"
              onClick={onExploreStudy}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap"
            >
              <span>Public Study</span>
            </button>
          </div>
        </div>

        {/* Stage 1: Interactive 3-Stage Classification Selector */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4" role="radiogroup" aria-label="Select authentication stage">
          {ROLE_STAGES.map((stage) => {
            const Icon = stage.icon;
            const isSelected = selectedStage === stage.role;
            const registeredCount = authStatus?.registeredRoleCounts[stage.role] ?? 0;

            return (
              <button
                key={stage.role}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => {
                  setSelectedStage(stage.role);
                  setError(null);
                }}
                className={`text-left rounded-xl border p-5 transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-sky-600 bg-white dark:bg-slate-900 ring-1 ring-sky-600 dark:border-sky-500 dark:ring-sky-500'
                    : 'border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/60 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className={isSelected ? 'font-semibold text-sky-700 dark:text-sky-400' : 'font-medium'}>
                    {stage.stepIndex}
                  </span>
                  <span className="font-mono tabular-nums">{registeredCount} registered</span>
                </div>

                <div className="mt-2.5 flex items-center gap-2.5">
                  <Icon
                    className={`h-5 w-5 shrink-0 ${
                      isSelected ? 'text-sky-700 dark:text-sky-400' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  />
                  <span className="text-base font-semibold text-slate-900 dark:text-slate-50">
                    {stage.role}
                  </span>
                </div>

                <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                  {stage.subtitle}
                </p>

                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-slate-700 dark:text-slate-300">Redirect: </span>
                  <span>{stage.redirectTarget}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Stage 2 & 3: Live Criteria Verification + Form */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* Left Criteria & Pipeline Panel (5 cols) */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-7 flex flex-col justify-between">
            <div>
              <p className="text-xs font-mono text-sky-700 dark:text-sky-400">
                Active Classification · {currentStageConfig.stepIndex} / {currentStageConfig.role}
              </p>
              <h2 className="mt-2 text-xl font-semibold text-slate-900 dark:text-slate-50">
                Role Authentication Criteria
              </h2>
              <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                {currentStageConfig.criteriaSummary}
              </p>

              {/* Live Criteria Checklist */}
              <div className="mt-6 space-y-3 pt-5 border-t border-slate-200 dark:border-slate-800">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  Verification Gate Status
                </p>

                <div className="flex items-center gap-2.5 text-xs">
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                      criteriaChecks.emailOk
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                        : 'border-slate-300 dark:border-slate-700 text-slate-400'
                    }`}
                  >
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </span>
                  <span className="text-slate-700 dark:text-slate-300">
                    Valid institutional email address
                  </span>
                </div>

                <div className="flex items-center gap-2.5 text-xs">
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                      criteriaChecks.passwordOk
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                        : 'border-slate-300 dark:border-slate-700 text-slate-400'
                    }`}
                  >
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </span>
                  <span className="text-slate-700 dark:text-slate-300">
                    {mode === 'register' ? 'Password strength (8+ characters)' : 'Account password provided'}
                  </span>
                </div>

                <div className="flex items-center gap-2.5 text-xs">
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                      criteriaChecks.stageCriterionOk
                        ? 'border-emerald-600 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                        : 'border-slate-300 dark:border-slate-700 text-slate-400'
                    }`}
                  >
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </span>
                  <span className="text-slate-700 dark:text-slate-300">
                    {criteriaChecks.stageCriterionLabel}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-5 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs text-slate-500 dark:text-slate-400">
              <p className="font-semibold text-slate-800 dark:text-slate-200">
                Strict Role-Only Enforcement
              </p>
              <p className="leading-relaxed">
                Signing into a stage validates both your scrypt-hashed password and your registered role classification on the server. Cross-role access is blocked with HTTP 403.
              </p>
            </div>
          </div>

          {/* Right Sign-In / Registration Form (7 cols) */}
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-7">
            <div className="flex items-center gap-2 p-1 rounded-lg bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`flex-1 rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Sign In as {selectedStage}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`flex-1 rounded-md py-2 text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-50 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Register {selectedStage} Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {mode === 'register' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="auth-name"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Full Name
                    </label>
                    <input
                      id="auth-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Bhushan Kshirsagar"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus-visible:outline-2 focus-visible:outline-sky-600"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="auth-institution"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      College / Organization
                    </label>
                    <input
                      id="auth-institution"
                      type="text"
                      required
                      minLength={2}
                      maxLength={140}
                      value={institution}
                      onChange={(e) => setInstitution(e.target.value)}
                      className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus-visible:outline-2 focus-visible:outline-sky-600"
                    />
                  </div>
                </div>
              )}

              <div className={mode === 'register' ? 'grid grid-cols-1 sm:grid-cols-2 gap-4' : ''}>
                <div>
                  <label
                    htmlFor="auth-email"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    Email Address
                  </label>
                  <input
                    id="auth-email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => handleEmailChange(e.target.value)}
                    placeholder={
                      selectedStage === 'Faculty'
                        ? 'faculty@smbstcollege.edu.in'
                        : selectedStage === 'SOC Analyst'
                          ? 'analyst@soc-campus.edu'
                          : 'admin@smbstcollege.edu.in'
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus-visible:outline-2 focus-visible:outline-sky-600"
                  />
                </div>

                {mode === 'register' && (
                  <div>
                    <label
                      htmlFor="auth-domain"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Verified Private Domain
                    </label>
                    <input
                      id="auth-domain"
                      type="text"
                      required
                      value={privateDomain}
                      onChange={(e) => setPrivateDomain(e.target.value)}
                      placeholder="smbstcollege.edu.in"
                      className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-slate-100 focus-visible:outline-2 focus-visible:outline-sky-600"
                    />
                  </div>
                )}
              </div>

              {showCriteriaInput ? (
                <div>
                  <label
                    htmlFor="auth-criteria"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                  >
                    {currentStageConfig.criteriaLabel}
                  </label>
                  <input
                    id="auth-criteria"
                    type={selectedStage === 'Admin' ? 'password' : 'text'}
                    required
                    value={criteriaCode}
                    onChange={(e) => setCriteriaCode(e.target.value)}
                    placeholder={currentStageConfig.criteriaPlaceholder}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm font-mono text-slate-900 dark:text-slate-100 focus-visible:outline-2 focus-visible:outline-sky-600"
                  />
                </div>
              ) : (
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                  {mode === 'register' && authStatus?.adminClaimed
                    ? 'An initial Admin account has already been claimed. Configure ADMIN_PASSCODE in Settings > Secrets to register additional Admin accounts.'
                    : mode === 'register'
                      ? 'First-run Admin setup active: your chosen strong password will claim the initial Admin role on the server.'
                      : 'Admin authentication uses your registered Admin email and scrypt-verified password.'}
                </div>
              )}

              <div>
                <label
                  htmlFor="auth-password"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Password {mode === 'register' && '(minimum 8 characters)'}
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={mode === 'register' ? 8 : 1}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="mt-1.5 w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus-visible:outline-2 focus-visible:outline-sky-600"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-xs font-medium text-red-800 dark:text-red-300"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-sky-700 hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 disabled:opacity-60 px-5 py-3 text-sm font-semibold text-white transition-colors cursor-pointer"
              >
                {mode === 'login' ? (
                  <>
                    <Lock className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {loading
                        ? 'Verifying Role & Signing In...'
                        : `Verify & Redirect to ${currentStageConfig.redirectTarget}`}
                    </span>
                  </>
                ) : (
                  <>
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {loading
                        ? 'Creating Classified Account...'
                        : `Register ${selectedStage} & Redirect`}
                    </span>
                  </>
                )}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};
