import React from 'react';
import type { UserProfile } from '../types';

export type AppRoute = 'study' | 'ml-lab' | 'ml-report' | 'login' | 'dashboard';

interface NavbarProps {
  activeRoute: AppRoute;
  user: UserProfile | null;
  onNavigate: (route: AppRoute, sectionId?: string) => void;
  onOpenChat: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeRoute,
  user,
  onNavigate,
  onOpenChat,
}) => {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-[1200px] items-center justify-between gap-8 px-6 py-4">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate(user ? 'dashboard' : 'login')}
          className="text-left text-lg font-semibold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-600 cursor-pointer"
        >
          CyberGuard
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
        >
          <button
            type="button"
            onClick={() => onNavigate(user ? 'dashboard' : 'login')}
            className={`hover:text-slate-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeRoute === 'login' || activeRoute === 'dashboard'
                ? 'text-sky-700 dark:text-sky-400 underline'
                : ''
            }`}
          >
            {user ? `${user.role} Dashboard` : 'Role Login'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('ml-lab')}
            className={`hover:text-slate-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeRoute === 'ml-lab' || activeRoute === 'ml-report'
                ? 'text-sky-700 dark:text-sky-400 underline'
                : ''
            }`}
          >
            ML Model
          </button>
          <button
            type="button"
            onClick={() => onNavigate('study', 'phishing-lab')}
            className={`hover:text-slate-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              activeRoute === 'study' ? 'text-sky-700 dark:text-sky-400 underline' : ''
            }`}
          >
            Phishing Lab
          </button>
          <button
            type="button"
            onClick={() => onNavigate('study', 'soc-architecture')}
            className="hover:text-slate-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            SOC Research
          </button>
          <button
            type="button"
            onClick={onOpenChat}
            className="hover:text-slate-950 dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            AI Assistant
          </button>
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          {user ? (
            <button
              type="button"
              onClick={() => onNavigate(activeRoute === 'dashboard' ? 'ml-lab' : 'dashboard')}
              className="rounded-lg bg-sky-700 hover:bg-sky-800 dark:bg-sky-600 dark:hover:bg-sky-500 px-4 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              {activeRoute === 'dashboard' ? 'Run ML Model' : `${user.role} Dashboard`}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate(activeRoute === 'login' ? 'ml-lab' : 'login')}
              className="rounded-lg bg-slate-900 hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-500 px-4 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              {activeRoute === 'login' ? 'Try ML Model' : '3-Stage Login'}
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
