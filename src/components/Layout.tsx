import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  BedDouble,
  Bot,
  Building2,
  LayoutDashboard,
  Menu,
  Play,
  RotateCcw,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { useHospital } from '../context/HospitalContext';
import { PageRoute } from '../types/hospital';

interface NavItem {
  id: PageRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Command Center', icon: LayoutDashboard },
  { id: 'ai-agents', label: 'AI Command Center', icon: Bot },
  { id: 'patients', label: 'Patient Management', icon: Users },
  { id: 'beds', label: 'Bed Management', icon: BedDouble },
  { id: 'staff', label: 'Staff Management', icon: UserCheck },
  { id: 'departments', label: 'Departments', icon: Building2 },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
];

const PAGE_TITLES: Record<PageRoute, string> = {
  dashboard: 'Hospital Command Center',
  'ai-agents': 'AI Command Center',
  patients: 'Patient Management',
  beds: 'Bed Management',
  staff: 'Staff Management',
  departments: 'Department Management',
  analytics: 'Hospital Analytics',
};

export function Layout({ children }: { children: React.ReactNode }) {
  const {
    activePage,
    setActivePage,
    setDepartmentFilter,
    runAllAgents,
    runningAgentId,
    resetDemoData,
    toasts,
    dismissToast,
    allAlerts,
  } = useHospital();
  const [mobileOpen, setMobileOpen] = useState(false);

  const criticalCount = allAlerts.filter((a) => a.severity === 'critical').length;

  const handleNav = (id: PageRoute) => {
    setActivePage(id);
    if (id !== 'patients' && id !== 'beds' && id !== 'staff') {
      setDepartmentFilter('All');
    }
    setMobileOpen(false);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#0E2240] text-slate-200">
      {/* Brand Wordmark */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-5">
        <button
          onClick={() => handleNav('dashboard')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 rounded-md"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-500/20 text-blue-300 border border-blue-400/30">
            <Activity className="h-4.5 w-4.5" />
          </span>
          <span className="font-display text-base font-bold tracking-tight text-white">
            MediCommand AI
          </span>
        </button>
        <button
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-md p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          aria-label="Close navigation menu"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-1" aria-label="Main navigation">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              onClick={() => handleNav(item.id)}
              className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
                isActive
                  ? 'bg-[#1B3A66] text-white'
                  : 'text-slate-300 hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-3 min-w-0">
                <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-blue-300' : 'text-slate-400'}`} />
                <span className="truncate">{item.label}</span>
              </span>
              {item.id === 'ai-agents' && criticalCount > 0 && (
                <span className="text-xs font-mono tabular-nums text-amber-300">
                  {criticalCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Bottom Reset Demo Control */}
      <div className="border-t border-white/10 px-4 py-4 space-y-3">
        <p className="text-xs leading-relaxed text-slate-400">
          Synthetic hospital dataset persisted locally in your browser.
        </p>
        <button
          onClick={resetDemoData}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset Demo Data
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#F4F7FB] text-slate-900">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-64 lg:flex-col z-30">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-[1px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 w-72 max-w-[82vw] shadow-xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex flex-1 flex-col lg:pl-64 min-w-0">
        {/* Top Bar (Clean single row, crisp white) */}
        <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 backdrop-blur-xs px-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg border border-slate-200 p-2 text-slate-700 hover:bg-slate-50"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            <h1 className="truncate font-display text-lg font-semibold tracking-tight text-[#0E2240]">
              {PAGE_TITLES[activePage]}
            </h1>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              onClick={runAllAgents}
              disabled={runningAgentId !== null}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs sm:text-sm font-medium text-white transition-colors hover:bg-[#1E40AF] disabled:opacity-60 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
            >
              <Play className="h-3.5 w-3.5 fill-current" />
              {runningAgentId === 'all' ? 'Running Agents...' : 'Run All Agents'}
            </button>
          </div>
        </header>

        {/* Active Page Viewport */}
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Non-blocking Toast Feedback */}
      {toasts.length > 0 && (
        <div
          className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] sm:w-auto"
          aria-live="polite"
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-[#0E2240] px-4 py-3 text-sm text-white shadow-lg"
            >
              <span className="leading-snug">{toast.message}</span>
              <button
                onClick={() => dismissToast(toast.id)}
                className="shrink-0 text-slate-300 hover:text-white"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
