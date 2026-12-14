import React, { useEffect, useRef, useState } from 'react';
import { Database, ExternalLink, Globe, RotateCcw, Send, X } from 'lucide-react';
import type { ChatMessage, UserProfile } from '../types';

interface ChatbotDrawerProps {
  open: boolean;
  onClose: () => void;
  user: UserProfile | null;
  authToken: string | null;
  queuedPrompt: string | null;
  onClearQueuedPrompt: () => void;
}

interface PublicDbRecordPreview {
  id: string;
  title: string;
  authority: string;
  category: string;
  url: string;
}

const PUBLIC_STARTER_PROMPTS = [
  'How do phishing attacks target college students and how does a SOC detect them?',
  'Why does the research paper say Accuracy alone is insufficient for intrusion detection?',
  'Compare Decision Tree, Random Forest, and Logistic Regression in SOC threat detection.',
  'What do CISA, CERT-In, and MITRE ATT&CK T1566 recommend for campus phishing defense?',
];

function getRoleStarterPrompts(user: UserProfile | null): string[] {
  if (!user) return PUBLIC_STARTER_PROMPTS;
  if (user.role === 'Admin') {
    return [
      `Summarize RBAC governance (OWASP A01 / NIST CSF) and ML audit controls for ${user.privateDomain}.`,
      'Why must benchmark accuracy on CICIDS2017 be paired with Precision, Recall, F1, and FPR?',
      'How do false positives and false negatives impact campus SOC staffing and risk?',
    ];
  }
  if (user.role === 'SOC Analyst') {
    return [
      `How can a SOC Analyst on ${user.privateDomain} tune Random Forest thresholds to reduce alert fatigue?`,
      'What NIST SP 800-61 SIEM and endpoint checks should confirm an ML-flagged credential alert?',
      'Compare Decision Tree vs Random Forest for inspecting live malicious network flows.',
    ];
  }
  return [
    'Summarize the key research gap and objectives in Bhushankumar Kshirsagar’s AI-SOC paper.',
    'Explain CICIDS2017 dataset quality issues (class imbalance & data leakage) for students.',
    `Suggest classroom phishing defense exercises (CISA / EDUCAUSE) tailored to ${user.institution}.`,
  ];
}

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function renderFormattedText(text: string): React.ReactNode {
  const lines = text.split('\n');
  return (
    <div className="space-y-2 text-xs sm:text-sm leading-relaxed">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim();
        if (!line) return <div key={idx} className="h-1" />;

        if (line.startsWith('### ') || line.startsWith('## ') || line.startsWith('# ')) {
          const heading = line.replace(/^#{1,3}\s+/, '');
          return (
            <p key={idx} className="font-semibold text-slate-900 dark:text-slate-50 pt-1">
              {heading}
            </p>
          );
        }

        const isBullet = line.startsWith('- ') || line.startsWith('* ');
        const cleanLine = isBullet ? line.slice(2) : line;

        const segments = cleanLine.split(/(\*\*[^*]+\*\*)/g);
        const renderedSegments = segments.map((seg, sIdx) => {
          if (seg.startsWith('**') && seg.endsWith('**') && seg.length > 4) {
            return (
              <strong key={sIdx} className="font-semibold text-slate-900 dark:text-slate-100">
                {seg.slice(2, -2)}
              </strong>
            );
          }
          return <React.Fragment key={sIdx}>{seg}</React.Fragment>;
        });

        if (isBullet) {
          return (
            <div key={idx} className="flex items-start gap-2 pl-1">
              <span className="mt-2 h-1 w-1 rounded-full bg-sky-600 dark:bg-sky-400 shrink-0" aria-hidden="true" />
              <span>{renderedSegments}</span>
            </div>
          );
        }

        return <p key={idx}>{renderedSegments}</p>;
      })}
    </div>
  );
}

export const ChatbotDrawer: React.FC<ChatbotDrawerProps> = ({
  open,
  onClose,
  user,
  authToken,
  queuedPrompt,
  onClearQueuedPrompt,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPublicDb, setShowPublicDb] = useState(false);
  const [publicDbRecords, setPublicDbRecords] = useState<PublicDbRecordPreview[]>([]);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open || publicDbRecords.length > 0) return;
    fetch('/api/public-domain-db')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { records?: PublicDbRecordPreview[] } | null) => {
        if (data?.records) {
          setPublicDbRecords(data.records);
        }
      })
      .catch(() => {
        // Ignore transient preview fetch error
      });
  }, [open, publicDbRecords.length]);

  const sendMessage = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || sending) return;

    setError(null);
    // Capture prior conversation history BEFORE appending the new user message
    const priorHistory = messages.slice(-8).map((m) => ({ role: m.role, text: m.text }));

    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: 'user',
      text: trimmed,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (authToken) {
        headers.Authorization = `Bearer ${authToken}`;
      }

      const response = await fetch('/api/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          message: trimmed,
          history: priorHistory,
        }),
      });

      const payload = (await response.json()) as {
        answer?: string;
        sources?: Array<{ title: string; uri: string }>;
        mode?: 'private-domain' | 'public-visitor';
        privateDomain?: string | null;
        userRole?: UserProfile['role'] | null;
        error?: string;
      };

      if (!response.ok || !payload.answer) {
        setError(payload.error || 'Could not generate a response.');
        return;
      }

      const botMsg: ChatMessage = {
        id: `m_${Date.now()}`,
        role: 'model',
        text: payload.answer,
        sources: payload.sources,
        mode: payload.mode,
        privateDomain: payload.privateDomain,
        userRole: payload.userRole,
        createdAt: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, botMsg]);
    } catch {
      setError('Network error communicating with the AI assistant.');
    } finally {
      setSending(false);
    }
  };

  useEffect(() => {
    if (open && queuedPrompt) {
      const promptToRun = queuedPrompt;
      onClearQueuedPrompt();
      void sendMessage(promptToRun);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, queuedPrompt]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, sending]);

  if (!open) return null;

  const starterPrompts = getRoleStarterPrompts(user);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Cybersecurity and SOC Research AI Assistant"
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[1px]"
    >
      <div className="flex h-full w-full max-w-xl flex-col border-l border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 px-6 py-4">
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-50 truncate">
              Cybersecurity &amp; AI-SOC Assistant
            </h2>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
              <Globe className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400 shrink-0" aria-hidden="true" />
              <span>
                {user
                  ? `${user.role} Mode (${user.privateDomain}) · Public-Domain DB Grounded`
                  : 'Public Study Mode · Grounded in Research Paper & Public-Domain DB'}
              </span>
            </p>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowPublicDb((prev) => !prev)}
              aria-label="Toggle public-domain database references"
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium cursor-pointer transition-colors ${
                showPublicDb
                  ? 'border-sky-600 bg-sky-50 text-sky-800 dark:bg-sky-950/40 dark:text-sky-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              <span>DB ({publicDbRecords.length || 13})</span>
            </button>
            {messages.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setMessages([]);
                  setError(null);
                }}
                aria-label="Clear chat history"
                className="rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close AI Assistant"
              className="rounded-lg border border-slate-200 dark:border-slate-700 p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Collapsible Public-Domain Knowledge Database Drawer */}
        {showPublicDb && (
          <div className="max-h-56 overflow-y-auto border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-6 py-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Indexed Public-Domain Cybersecurity Database ({publicDbRecords.length} sources)
              </span>
              <button
                type="button"
                onClick={() => setShowPublicDb(false)}
                className="text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
              >
                Hide
              </button>
            </div>
            <div className="space-y-1.5">
              {publicDbRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="flex items-center justify-between gap-3 text-xs py-1 border-b border-slate-200/70 dark:border-slate-800 last:border-b-0"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-slate-800 dark:text-slate-200 truncate">
                      {rec.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {rec.category} · {rec.authority}
                    </p>
                  </div>
                  {isSafeHttpUrl(rec.url) && (
                    <a
                      href={rec.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sky-700 dark:text-sky-400 hover:underline shrink-0"
                    >
                      Open
                    </a>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Messages */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {messages.length === 0 && (
            <div className="space-y-4">
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Ask questions grounded in the attached AI-SOC research paper and the indexed Public-Domain Cybersecurity Database (CISA, CERT-In, NIST, MITRE ATT&amp;CK, OWASP, CICIDS2017, Scikit-learn, EDUCAUSE)
                {user ? ` — tailored for your ${user.role} stage on ${user.privateDomain}` : ''}.
              </p>
              <div className="space-y-2">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {user ? `${user.role} Recommended Prompts` : 'Suggested Questions'}
                </p>
                {starterPrompts.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendMessage(q)}
                    className="w-full text-left rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-300 hover:border-sky-500 transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`rounded-xl border p-4 ${
                msg.role === 'user'
                  ? 'ml-8 border-sky-200 dark:border-sky-900 bg-sky-50/70 dark:bg-sky-950/30 text-slate-900 dark:text-slate-100'
                  : 'mr-4 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300'
              }`}
            >
              <p className="mb-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
                {msg.role === 'user'
                  ? user
                    ? `${user.name} (${user.role})`
                    : 'You'
                  : msg.privateDomain
                    ? `Assistant · ${msg.userRole ?? 'Role'} (${msg.privateDomain})`
                    : 'Assistant · Research Paper & Public-Domain DB'}
              </p>

              {msg.role === 'user' ? (
                <p className="text-sm">{msg.text}</p>
              ) : (
                renderFormattedText(msg.text)
              )}

              {msg.sources && msg.sources.length > 0 && (
                <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 space-y-1.5">
                  <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Public-Domain Database Sources
                  </p>
                  <div className="flex flex-col gap-1">
                    {msg.sources
                      .filter((s) => isSafeHttpUrl(s.uri))
                      .map((src, i) => (
                        <a
                          key={i}
                          href={src.uri}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs text-sky-700 dark:text-sky-400 hover:underline truncate"
                        >
                          <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                          <span className="truncate">{src.title}</span>
                        </a>
                      ))}
                  </div>
                </div>
              )}
            </div>
          ))}

          {sending && (
            <div className="mr-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4 text-xs text-slate-500 dark:text-slate-400">
              Querying public-domain cybersecurity database and synthesizing answer...
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-300 dark:border-red-800 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-800 dark:text-red-300"
            >
              {error}
            </div>
          )}
        </div>

        {/* Input Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="border-t border-slate-200 dark:border-slate-800 p-4 flex items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              user
                ? `Ask as ${user.role} on ${user.privateDomain}...`
                : 'Ask about phishing, ML metrics, or public-domain standards...'
            }
            aria-label="Ask cybersecurity assistant"
            className="flex-1 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 focus-visible:outline-2 focus-visible:outline-sky-600"
          />
          <button
            type="submit"
            disabled={sending || !input.trim()}
            aria-label="Send message"
            className="inline-flex items-center justify-center rounded-lg bg-sky-700 hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 disabled:opacity-50 px-4 py-2.5 text-white transition-colors cursor-pointer"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
};
