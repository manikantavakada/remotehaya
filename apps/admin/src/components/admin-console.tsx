'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge, BrandLogo, Card, Input } from '@remotehaya/ui';
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  FileCheck2,
  Building2,
  ShieldCheck,
  Tags,
  CalendarClock,
  Briefcase,
  Scale,
  RefreshCw,
  LifeBuoy,
  Flag,
  History,
  KeyRound,
  Lock,
  Search,
  AlertCircle,
  CheckCircle2,
  Clock,
  ArrowUpRight,
} from 'lucide-react';

interface NavSection {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  disabled?: boolean;
  description: string;
}

const SECTIONS: NavSection[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, description: 'Live marketplace health, verification queues, and governance alerts.' },
  { id: 'professionals', label: 'Professionals', icon: Users, description: 'Search, inspect, and manage registered professional accounts.' },
  { id: 'reviews', label: 'Profile Reviews', icon: ClipboardCheck, badge: 'Queue', description: 'Approve, request changes, or decline submitted profiles with mandatory reasons.' },
  { id: 'assessments', label: 'Assessments', icon: FileCheck2, description: 'Configure per-role assessments and review member submissions.' },
  { id: 'employers', label: 'Employers', icon: Building2, description: 'View registered company accounts and verification states.' },
  { id: 'verification', label: 'Verification', icon: ShieldCheck, badge: 'Queue', description: 'Review company verification evidence before unlocking search & outreach.' },
  { id: 'categories', label: 'Categories', icon: Tags, description: 'Manage the six launch disciplines, roles, and skills taxonomy.' },
  { id: 'interviews', label: 'Interviews', icon: CalendarClock, description: 'Monitor interview requests, time zones, cancellations, and outcomes.' },
  { id: 'employment', label: 'Employment', icon: Briefcase, description: 'Track hiring outcomes and active/ended employment records.' },
  { id: 'fees', label: 'Fee Rules & Ledger', icon: Scale, description: 'Versioned admin fee rules (currently Not yet active) & dual-approval ledger.' },
  { id: 'reconciliation', label: 'Reconciliation', icon: RefreshCw, badge: 'Off', disabled: true, description: 'Disabled while PAYMENTS_ENABLED=false.' },
  { id: 'support', label: 'Support Cases', icon: LifeBuoy, description: 'Manage user cases; Support role is strictly scoped to assigned cases.' },
  { id: 'reports', label: 'Reports', icon: Flag, description: 'Investigate reported profiles, employers, or policy violations.' },
  { id: 'audit', label: 'Audit Log', icon: History, description: 'Immutable, append-only record of approvals, verifications, and status changes.' },
  { id: 'permissions', label: 'Permissions', icon: KeyRound, description: 'Role assignments, staff MFA enforcement, and access policies.' },
];

const KPIS = [
  { label: 'Launch Categories', value: 6, icon: Tags, tone: 'blue' as const, note: 'Active taxonomy' },
  { label: 'Payments Gate', value: 'OFF', icon: Lock, tone: 'warning' as const, note: 'PAYMENTS_ENABLED=false' },
  { label: 'Staff MFA Policy', value: 'REQ', icon: ShieldCheck, tone: 'success' as const, note: 'Enforced on Admin API' },
  { label: 'Audit Mode', value: '100%', icon: History, tone: 'neutral' as const, note: 'Append-only ledger' },
];

export function AdminConsole() {
  const [activeId, setActiveId] = React.useState('overview');
  const [query, setQuery] = React.useState('');

  const active = SECTIONS.find((s) => s.id === activeId) ?? SECTIONS[0]!;
  const filteredNav = SECTIONS.filter((s) =>
    s.label.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="flex min-h-screen bg-[#F5F7FA] text-[#17345C]">
      {/* Dark Navy Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#1E3F6E] bg-[#102542] text-white md:flex">
        <div className="flex h-16 items-center border-b border-white/10 px-5">
          <BrandLogo variant="dark" />
        </div>

        <div className="px-3 pt-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/50" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Jump to module..."
              aria-label="Filter admin modules"
              className="h-9 w-full rounded-lg border border-white/10 bg-white/5 pl-8 pr-3 text-xs text-white placeholder:text-white/45 focus:border-[#F2C400] focus:outline-none"
            />
          </div>
        </div>

        <nav aria-label="Admin navigation" className="mt-3 flex-1 space-y-0.5 overflow-y-auto px-3 pb-4">
          {filteredNav.map((section) => {
            const Icon = section.icon;
            const isActive = section.id === activeId;
            return (
              <button
                key={section.id}
                type="button"
                onClick={() => setActiveId(section.id)}
                className={`relative flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs font-medium transition-colors ${
                  isActive ? 'text-white' : 'text-white/70 hover:bg-white/5 hover:text-white'
                }`}
              >
                {isActive ? (
                  <motion.span
                    layoutId="admin-active-pill"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-lg bg-[#1456B8]"
                  />
                ) : null}
                <span className="relative z-10 flex items-center gap-2.5">
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span className={section.disabled ? 'opacity-60' : ''}>{section.label}</span>
                </span>
                {section.badge ? (
                  <span
                    className={`relative z-10 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                      section.badge === 'Off'
                        ? 'bg-white/10 text-white/60'
                        : 'bg-[#F2C400] text-[#17345C]'
                    }`}
                  >
                    {section.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-4 text-[11px] text-white/60">
          <div className="flex items-center gap-2 font-semibold text-white/90">
            <span className="h-2 w-2 rounded-full bg-[#F2C400]" />
            Isolated Console
          </div>
          <p className="mt-1">X-Robots-Tag: noindex · Staff MFA gated</p>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-[#D9E1EC] bg-white/95 px-4 backdrop-blur-sm sm:px-8">
          <div className="flex items-center gap-3">
            <div className="md:hidden">
              <BrandLogo variant="light" className="scale-90" />
            </div>
            <h1 className="hidden text-lg font-bold tracking-tight text-[#17345C] md:block">
              {active.label}
            </h1>
          </div>
          <div className="flex items-center gap-2.5">
            <Badge variant="warning">
              <Lock className="h-3 w-3" aria-hidden="true" />
              Payments Off
            </Badge>
            <Badge variant="accent">
              <ShieldCheck className="h-3 w-3" aria-hidden="true" />
              MFA Required
            </Badge>
          </div>
        </header>

        {/* Mobile horizontal module picker */}
        <div className="flex gap-2 overflow-x-auto border-b border-[#D9E1EC] bg-white px-4 py-2 md:hidden">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setActiveId(s.id)}
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                s.id === activeId ? 'bg-[#1456B8] text-white' : 'bg-[#EDF1F6] text-[#17345C]'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 p-4 sm:p-8">
          {/* KPI Strip */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {KPIS.map((kpi, i) => {
              const Icon = kpi.icon;
              return (
                <motion.div
                  key={kpi.label}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05, duration: 0.38, ease: [0.22, 1, 0.36, 1] }}
                >
                  <Card className="p-5 transition-shadow hover:shadow-[0_6px_18px_rgba(23,52,92,0.08)]">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#5D6F87]">{kpi.label}</span>
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#EEF4FC] text-[#1456B8]">
                        <Icon className="h-4 w-4" aria-hidden="true" />
                      </span>
                    </div>
                    <p className="mt-3 text-2xl font-bold tracking-tight text-[#17345C]">
                      {kpi.value}
                    </p>
                    <p className="mt-1 text-xs text-[#4A5C75]">{kpi.note}</p>
                  </Card>
                </motion.div>
              );
            })}
          </div>

          {/* Animated active module panel */}
          <AnimatePresence mode="wait">
            <motion.div
              key={active.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-4"
            >
              <Card className="space-y-4">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <h2 className="text-xl font-bold text-[#17345C]">{active.label}</h2>
                    <p className="mt-1 max-w-2xl text-sm text-[#4A5C75]">{active.description}</p>
                  </div>
                  <Badge variant={active.disabled ? 'neutral' : 'blue'}>
                    {active.disabled ? 'Feature-flagged off' : 'API connected'}
                  </Badge>
                </div>

                {active.id === 'overview' ? (
                  <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-3">
                    <div className="rounded-xl border border-[#D9E1EC] bg-[#F5F7FA] p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#166534]">
                        <CheckCircle2 className="h-4 w-4" />
                        Database &amp; Seed Ready
                      </div>
                      <p className="mt-2 text-xs text-[#4A5C75]">
                        PostgreSQL 16 holds 6 approved public profiles, 1 private draft, 2 employers, and 11 logins.
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#D9E1EC] bg-[#F5F7FA] p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#1456B8]">
                        <Clock className="h-4 w-4" />
                        Next Operations Step
                      </div>
                      <p className="mt-2 text-xs text-[#4A5C75]">
                        Enable staff TOTP MFA on your Admin account before approving profiles or verifying employers via API.
                      </p>
                    </div>
                    <div className="rounded-xl border border-[#FDE68A] bg-[#FEF9C3] p-4">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#854D0E]">
                        <AlertCircle className="h-4 w-4" />
                        Hard Legal Gate
                      </div>
                      <p className="mt-2 text-xs text-[#854D0E]">
                        Fee adjustments require dual Admin approval. Live payment collection stays disabled.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-dashed border-[#B9C6D8] bg-[#F5F7FA] p-6">
                    <div className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-center">
                      <div className="space-y-1">
                        <p className="text-sm font-semibold text-[#17345C]">
                          Interactive {active.label} API Explorer
                        </p>
                        <p className="text-xs text-[#4A5C75]">
                          Backend endpoints for this module are guarded by `SessionAuthGuard`, `RolesGuard`, and `MfaRequiredGuard`.
                        </p>
                      </div>
                      <a
                        href="http://localhost:4000/docs"
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#1456B8] bg-white px-3.5 py-2 text-xs font-semibold text-[#1456B8] transition-colors hover:bg-[#EEF4FC]"
                      >
                        Open OpenAPI Docs
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </div>
                    <div className="mt-4 max-w-md">
                      <label htmlFor="admin-search-inline" className="mb-1 block text-xs font-medium text-[#5D6F87]">
                        Quick filter preview
                      </label>
                      <Input id="admin-search-inline" placeholder={`Search ${active.label.toLowerCase()}...`} />
                    </div>
                  </div>
                )}
              </Card>
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
