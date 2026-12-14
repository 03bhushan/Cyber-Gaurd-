import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Cpu, Database, Eye, ShieldAlert } from 'lucide-react';
import { SOC_PIPELINE_NODES } from '../data/studyContent';

const NODE_ICONS: Record<string, React.ReactNode> = {
  sources: <Database className="h-4 w-4" aria-hidden="true" />,
  siem: <ShieldAlert className="h-4 w-4" aria-hidden="true" />,
  ml: <Cpu className="h-4 w-4" aria-hidden="true" />,
  priority: <Eye className="h-4 w-4" aria-hidden="true" />,
  analyst: <CheckCircle2 className="h-4 w-4" aria-hidden="true" />,
};

export const SocArchitectureDiagram: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string>(SOC_PIPELINE_NODES[0].id);
  const selectedNode =
    SOC_PIPELINE_NODES.find((node) => node.id === selectedId) ?? SOC_PIPELINE_NODES[0];

  return (
    <section
      id="soc-architecture"
      className="py-16 border-t border-slate-200 dark:border-slate-800"
    >
      <div className="mx-auto max-w-[1200px] px-6">
        <div className="max-w-2xl">
          <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
            Section 02 · Conceptual Architecture (Figure 1 &amp; Diagram 1)
          </p>
          <h2 className="mt-2 text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 [text-wrap:balance]">
            How AI-Assisted SOC Triage Connects Campus Events to Human Review
          </h2>
          <p className="mt-3 text-base leading-relaxed text-slate-600 dark:text-slate-300">
            Select any stage in the pipeline below to inspect how raw network, endpoint, and student login logs are normalized, scored by supervised classifiers, and validated by human SOC analysts.
          </p>
        </div>

        {/* Interactive Stage Flow */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left Stage Canvas (7 cols) */}
          <div className="lg:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Interactive SOC Signal Pipeline
              </span>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                5 Stages · Human-in-the-Loop
              </span>
            </div>

            {/* Interactive Pipeline SVG & Stage Buttons */}
            <div className="mt-6 space-y-3">
              {SOC_PIPELINE_NODES.map((node, idx) => {
                const isActive = node.id === selectedNode.id;
                return (
                  <React.Fragment key={node.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedId(node.id)}
                      className={`w-full text-left rounded-lg border px-4 py-3.5 transition-colors flex items-center justify-between gap-4 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                        isActive
                          ? 'border-sky-600 bg-sky-50/70 dark:bg-sky-950/40 dark:border-sky-500'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/50 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border ${
                            isActive
                              ? 'border-sky-600 bg-sky-700 text-white dark:bg-sky-600'
                              : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {NODE_ICONS[node.id]}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            {node.stage}
                          </p>
                          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {node.title}
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        className={`h-4 w-4 shrink-0 transition-transform ${
                          isActive
                            ? 'text-sky-700 dark:text-sky-400 translate-x-0.5'
                            : 'text-slate-400'
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                    {idx < SOC_PIPELINE_NODES.length - 1 && (
                      <div className="flex justify-center" aria-hidden="true">
                        <div className="h-3 w-px bg-slate-300 dark:bg-slate-700" />
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            <p className="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
              Core Principle: Human investigation remains essential — a machine-learning alert is a prioritization signal, not proof of an incident.
            </p>
          </div>

          {/* Right Concept & Control Deck (5 cols) */}
          <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6">
            <p className="text-xs font-medium text-sky-700 dark:text-sky-400">
              {selectedNode.stage}
            </p>
            <h3 className="mt-1 text-xl font-semibold text-slate-900 dark:text-slate-50">
              {selectedNode.title}
            </h3>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              {selectedNode.subtitle}
            </p>

            <p className="mt-5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
              {selectedNode.description}
            </p>

            <div className="mt-6 pt-5 border-t border-slate-200 dark:border-slate-800">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Observable Inputs &amp; Signals
              </p>
              <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                {selectedNode.signals.map((sig) => (
                  <li key={sig} className="flex items-start gap-2.5">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-sky-600 dark:bg-sky-400" aria-hidden="true" />
                    <span>{sig}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-6 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 p-4">
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Research Paper Takeaway
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {selectedNode.paperPrinciple}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
