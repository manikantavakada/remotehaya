'use client';

import * as React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge, BrandLogo, Button, Card, Input } from '@remotehaya/ui';
import {
  LayoutDashboard,
  ClipboardCheck,
  ShieldCheck,
  LifeBuoy,
  History,
  Lock,
  LogOut,
  CheckCircle2,
  AlertCircle,
  KeyRound,
} from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

function getCsrf(): string {
  const m = document.cookie.match(/(?:^|; )rh_csrf=([^;]+)/);
  return m?.[1] ? decodeURIComponent(m[1]) : '';
}

interface StaffUser {
  id: string;
  email: string;
  role: 'ADMIN' | 'SUPPORT';
  mfaEnabled: boolean;
}

interface AdminProfileRow {
  id: string;
  displayName: string;
  headline: string | null;
  country: string;
  status: string;
  statusReason: string | null;
  isPublic: boolean;
  user: { email: string };
}

interface AdminEmployerRow {
  id: string;
  companyName: string;
  website: string;
  businessEmail: string;
  registrationCountry: string;
  status: string;
  statusReason: string | null;
}

interface SupportCaseRow {
  id: string;
  subject: string;
  description: string;
  status: string;
  requester: { email: string; role: string };
  assignedTo: { id: string; email: string; role: string } | null;
}

interface StaffMember {
  id: string;
  email: string;
  role: string;
}

interface AuditRow {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  reason: string | null;
  createdAt: string;
  actor: { email: string; role: string } | null;
}

const ALL_TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, adminOnly: false },
  { id: 'reviews', label: 'Profile Reviews', icon: ClipboardCheck, adminOnly: true },
  { id: 'verification', label: 'Employer Verification', icon: ShieldCheck, adminOnly: true },
  { id: 'support', label: 'Support Cases', icon: LifeBuoy, adminOnly: false },
  { id: 'audit', label: 'Audit Log', icon: History, adminOnly: true },
] as const;

type TabId = (typeof ALL_TABS)[number]['id'];

export function AdminConsole() {
  const [user, setUser] = React.useState<StaffUser | null>(null);
  const [checkingAuth, setCheckingAuth] = React.useState(true);
  const [tab, setTab] = React.useState<TabId>('overview');
  const [toast, setToast] = React.useState<string | null>(null);

  // Sign in state
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [authError, setAuthError] = React.useState('');
  const [signingIn, setSigningIn] = React.useState(false);

  // MFA setup state
  const [mfaSecret, setMfaSecret] = React.useState('');
  const [mfaUrl, setMfaUrl] = React.useState('');
  const [mfaCode, setMfaCode] = React.useState('');
  const [mfaError, setMfaError] = React.useState('');

  // Live data
  const [overview, setOverview] = React.useState<Record<string, number | string>>({});
  const [profiles, setProfiles] = React.useState<AdminProfileRow[]>([]);
  const [employers, setEmployers] = React.useState<AdminEmployerRow[]>([]);
  const [cases, setCases] = React.useState<SupportCaseRow[]>([]);
  const [staff, setStaff] = React.useState<StaffMember[]>([]);
  const [auditLogs, setAuditLogs] = React.useState<AuditRow[]>([]);
  const [reasonDraft, setReasonDraft] = React.useState<Record<string, string>>({});

  function notify(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  }

  const loadData = React.useCallback(async (u: StaffUser) => {
    if (!u.mfaEnabled) return;
    const [ovRes, caseRes] = await Promise.all([
      fetch(`${API_URL}/api/v1/admin/overview`, { credentials: 'include' }),
      fetch(`${API_URL}/api/v1/admin/support-cases`, { credentials: 'include' }),
    ]);
    if (ovRes.ok) setOverview((await ovRes.json()) as Record<string, number | string>);
    if (caseRes.ok) setCases((await caseRes.json()) as SupportCaseRow[]);

    if (u.role === 'ADMIN') {
      const [pRes, eRes, sRes, aRes] = await Promise.all([
        fetch(`${API_URL}/api/v1/admin/profiles`, { credentials: 'include' }),
        fetch(`${API_URL}/api/v1/admin/employers`, { credentials: 'include' }),
        fetch(`${API_URL}/api/v1/admin/staff`, { credentials: 'include' }),
        fetch(`${API_URL}/api/v1/admin/audit`, { credentials: 'include' }),
      ]);
      if (pRes.ok) setProfiles((await pRes.json()) as AdminProfileRow[]);
      if (eRes.ok) setEmployers((await eRes.json()) as AdminEmployerRow[]);
      if (sRes.ok) setStaff((await sRes.json()) as StaffMember[]);
      if (aRes.ok) setAuditLogs((await aRes.json()) as AuditRow[]);
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    fetch(`${API_URL}/api/v1/auth/me`, { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: StaffUser | null) => {
        if (!active) return;
        if (data && (data.role === 'ADMIN' || data.role === 'SUPPORT')) {
          setUser(data);
          void loadData(data);
        }
      })
      .finally(() => {
        if (active) setCheckingAuth(false);
      });
    return () => {
      active = false;
    };
  }, [loadData]);

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    setSigningIn(true);
    try {
      const res = await fetch(`${API_URL}/api/v1/auth/sign-in`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password, portal: 'staff' }),
      });
      const data = (await res.json()) as { user?: StaffUser; message?: string };
      if (!res.ok || !data.user) {
        setAuthError(typeof data.message === 'string' ? data.message : 'Invalid email or password.');
        return;
      }
      setUser(data.user);
      void loadData(data.user);
    } catch {
      setAuthError('Unable to reach the API server on port 4000.');
    } finally {
      setSigningIn(false);
    }
  }

  async function startMfaSetup() {
    setMfaError('');
    const res = await fetch(`${API_URL}/api/v1/auth/mfa/setup`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'x-csrf-token': getCsrf() },
    });
    if (res.ok) {
      const data = (await res.json()) as { secret: string; otpauthUrl: string };
      setMfaSecret(data.secret);
      setMfaUrl(data.otpauthUrl);
    } else {
      setMfaError('Could not start MFA setup.');
    }
  }

  async function confirmMfa(e: React.FormEvent) {
    e.preventDefault();
    setMfaError('');
    const res = await fetch(`${API_URL}/api/v1/auth/mfa/confirm`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': getCsrf() },
      body: JSON.stringify({ code: mfaCode }),
    });
    if (res.ok && user) {
      const updated = { ...user, mfaEnabled: true };
      setUser(updated);
      notify('MFA enabled — operations console unlocked!');
      void loadData(updated);
    } else {
      setMfaError('Invalid 6-digit verification code. Check your authenticator app.');
    }
  }

  async function signOut() {
    await fetch(`${API_URL}/api/v1/auth/sign-out`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'x-csrf-token': getCsrf() },
    });
    setUser(null);
    setCases([]);
    setProfiles([]);
    setEmployers([]);
    setAuditLogs([]);
  }

  async function reviewProfile(id: string, status: string) {
    const reason = reasonDraft[id] ?? '';
    const res = await fetch(`${API_URL}/api/v1/admin/profiles/${id}/review`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': getCsrf() },
      body: JSON.stringify({ status, reason: reason || undefined }),
    });
    if (res.ok && user) {
      notify(`Profile updated to ${status}.`);
      void loadData(user);
    } else {
      const d = (await res.json()) as { message?: string };
      notify(typeof d.message === 'string' ? d.message : 'Transition blocked (check reason/state).');
    }
  }

  async function verifyEmployer(id: string, status: string) {
    const reason = reasonDraft[id] ?? '';
    const res = await fetch(`${API_URL}/api/v1/admin/employers/${id}/verify`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': getCsrf() },
      body: JSON.stringify({ status, reason: reason || undefined }),
    });
    if (res.ok && user) {
      notify(`Employer updated to ${status}.`);
      void loadData(user);
    } else {
      const d = (await res.json()) as { message?: string };
      notify(typeof d.message === 'string' ? d.message : 'Transition blocked (check reason/state).');
    }
  }

  async function updateCaseStatus(id: string, status: string) {
    const res = await fetch(`${API_URL}/api/v1/admin/support-cases/${id}/status`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': getCsrf() },
      body: JSON.stringify({ status }),
    });
    if (res.ok && user) {
      notify(`Case status updated to ${status}.`);
      void loadData(user);
    }
  }

  async function assignCase(id: string, assignedToId: string) {
    const res = await fetch(`${API_URL}/api/v1/admin/support-cases/${id}/assign`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': getCsrf() },
      body: JSON.stringify({ assignedToId: assignedToId || null }),
    });
    if (res.ok && user) {
      notify('Support case assignment updated.');
      void loadData(user);
    }
  }

  if (checkingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F5F7FA] text-sm text-[#5D6F87]">
        Loading RemoteHaya Operations Console...
      </div>
    );
  }

  // Staff Sign-In Gate
  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#102542] px-4 py-12 text-white">
        <div className="mb-6">
          <BrandLogo variant="dark" />
        </div>
        <Card className="w-full max-w-md space-y-5 p-8 text-[#17345C]">
          <div>
            <Badge variant="accent">
              <Lock className="h-3 w-3" /> Staff Console Only
            </Badge>
            <h1 className="mt-3 text-2xl font-bold">Admin &amp; Support Sign In</h1>
            <p className="mt-1 text-xs text-[#4A5C75]">
              Public professional and employer accounts cannot sign in here.
            </p>
          </div>
          <form onSubmit={handleSignIn} className="space-y-4">
            <div>
              <label htmlFor="staff-email" className="mb-1 block text-xs font-semibold">Staff Email</label>
              <Input id="staff-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <label htmlFor="staff-pw" className="mb-1 block text-xs font-semibold">Password</label>
              <Input id="staff-pw" type="password" required value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            {authError ? (
              <p role="alert" className="rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs font-medium text-[#991B1B]">
                {authError}
              </p>
            ) : null}
            <Button type="submit" variant="primary" className="w-full" disabled={signingIn}>
              {signingIn ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>
        </Card>
      </div>
    );
  }

  // TOTP MFA Setup Gate
  if (!user.mfaEnabled) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F7FA] px-4 py-12 text-[#17345C]">
        <Card className="w-full max-w-lg space-y-5 p-8">
          <div className="flex items-center gap-2 text-[#1456B8]">
            <KeyRound className="h-5 w-5" />
            <h1 className="text-xl font-bold text-[#17345C]">Enable Staff MFA (Required)</h1>
          </div>
          <p className="text-sm text-[#4A5C75]">
            Signed in as <strong>{user.email}</strong> ({user.role}). RemoteHaya requires TOTP multi-factor authentication before accessing any staff endpoint.
          </p>
          {!mfaSecret ? (
            <Button variant="primary" onClick={startMfaSetup}>Generate Authenticator Secret</Button>
          ) : (
            <form onSubmit={confirmMfa} className="space-y-4">
              <div className="rounded-lg border border-[#D9E1EC] bg-[#F5F7FA] p-4 text-xs">
                <p className="font-semibold text-[#17345C]">Add this secret to Google Authenticator / 1Password / Authy:</p>
                <code className="mt-2 block break-all rounded bg-white p-2 text-sm font-bold text-[#1456B8]">{mfaSecret}</code>
                <p className="mt-2 break-all text-[11px] text-[#5D6F87]">{mfaUrl}</p>
              </div>
              <div>
                <label htmlFor="mfa-code" className="mb-1 block text-xs font-semibold">Enter 6-digit code from app</label>
                <Input id="mfa-code" required maxLength={6} value={mfaCode} onChange={(e) => setMfaCode(e.target.value)} placeholder="123456" />
              </div>
              {mfaError ? <p role="alert" className="text-xs font-medium text-[#991B1B]">{mfaError}</p> : null}
              <Button type="submit" variant="primary" className="w-full">Verify &amp; Unlock Console</Button>
            </form>
          )}
          <Button variant="ghost" size="sm" onClick={signOut}>Sign Out</Button>
        </Card>
      </div>
    );
  }

  const visibleTabs = ALL_TABS.filter((t) => (user.role === 'ADMIN' ? true : !t.adminOnly));

  return (
    <div className="flex min-h-screen bg-[#F5F7FA] text-[#17345C]">
      {toast ? (
        <div role="status" className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#17345C] px-4 py-3 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      ) : null}

      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#1E3F6E] bg-[#102542] text-white md:flex">
        <div className="flex h-16 items-center border-b border-white/10 px-5">
          <BrandLogo variant="dark" />
        </div>
        <div className="border-b border-white/10 px-5 py-3 text-xs">
          <p className="truncate font-semibold">{user.email}</p>
          <span className="mt-1 inline-block rounded-full bg-[#F2C400] px-2 py-0.5 text-[10px] font-bold text-[#17345C]">
            {user.role} · MFA ON
          </span>
        </div>
        <nav className="flex-1 space-y-1 p-3">
          {visibleTabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`relative flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  active ? 'text-white' : 'text-white/70 hover:bg-white/5 hover:text-white'
                }`}
              >
                {active ? (
                  <motion.span layoutId="staff-nav-pill" transition={{ type: 'spring', stiffness: 460, damping: 34 }} className="absolute inset-0 rounded-lg bg-[#1456B8]" />
                ) : null}
                <Icon className="relative z-10 h-4 w-4" />
                <span className="relative z-10">{t.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-3">
          <Button variant="ghost" size="sm" onClick={signOut} className="w-full justify-start text-xs text-white/80 hover:bg-white/10 hover:text-white">
            <LogOut className="h-4 w-4" /> Sign Out
          </Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between border-b border-[#D9E1EC] bg-white px-6">
          <h1 className="text-lg font-bold">{visibleTabs.find((t) => t.id === tab)?.label}</h1>
          <Badge variant="warning"><Lock className="h-3 w-3" /> PAYMENTS_ENABLED=false</Badge>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 p-6">
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
              {tab === 'overview' ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {Object.entries(overview)
                    .filter(([k]) => k !== 'role')
                    .map(([k, v]) => (
                      <Card key={k} className="p-5">
                        <p className="text-xs font-semibold capitalize text-[#5D6F87]">
                          {k.replace(/([A-Z])/g, ' $1')}
                        </p>
                        <p className="mt-2 text-3xl font-bold">{v}</p>
                      </Card>
                    ))}
                </div>
              ) : null}

              {tab === 'support' ? (
                <Card className="space-y-4">
                  <div>
                    <h2 className="text-lg font-bold">
                      {user.role === 'SUPPORT' ? 'Your Assigned Support Cases' : 'All Support Cases'}
                    </h2>
                    <p className="text-xs text-[#4A5C75]">
                      {user.role === 'SUPPORT'
                        ? 'Support accounts can view and update only cases assigned to them.'
                        : 'Assign cases to Support staff and update resolution statuses.'}
                    </p>
                  </div>
                  {cases.length === 0 ? (
                    <p className="text-sm text-[#5D6F87]">No support cases found.</p>
                  ) : (
                    <div className="space-y-3">
                      {cases.map((c) => (
                        <div key={c.id} className="rounded-xl border border-[#D9E1EC] p-4">
                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                            <div>
                              <p className="text-sm font-bold">{c.subject}</p>
                              <p className="mt-1 text-xs text-[#4A5C75]">{c.description}</p>
                              <p className="mt-2 text-[11px] text-[#5D6F87]">
                                From: {c.requester.email} ({c.requester.role}) · Assigned: {c.assignedTo?.email ?? 'Unassigned'}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              {user.role === 'ADMIN' ? (
                                <select
                                  value={c.assignedTo?.id ?? ''}
                                  onChange={(e) => assignCase(c.id, e.target.value)}
                                  className="h-9 rounded-md border border-[#D9E1EC] bg-white px-2 text-xs"
                                >
                                  <option value="">Unassigned</option>
                                  {staff.map((s) => (
                                    <option key={s.id} value={s.id}>{s.email} ({s.role})</option>
                                  ))}
                                </select>
                              ) : null}
                              <select
                                value={c.status}
                                onChange={(e) => updateCaseStatus(c.id, e.target.value)}
                                className="h-9 rounded-md border border-[#D9E1EC] bg-white px-2 text-xs font-semibold"
                              >
                                <option value="OPEN">OPEN</option>
                                <option value="IN_PROGRESS">IN_PROGRESS</option>
                                <option value="WAITING_ON_USER">WAITING_ON_USER</option>
                                <option value="RESOLVED">RESOLVED</option>
                                <option value="CLOSED">CLOSED</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </Card>
              ) : null}

              {tab === 'reviews' && user.role === 'ADMIN' ? (
                <Card className="space-y-3">
                  <h2 className="text-lg font-bold">Profile Review Queue</h2>
                  {profiles.map((p) => (
                    <div key={p.id} className="space-y-2 rounded-xl border border-[#D9E1EC] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold">{p.displayName} ({p.country})</p>
                          <p className="text-xs text-[#4A5C75]">{p.user.email} · {p.headline ?? 'No headline'}</p>
                        </div>
                        <Badge variant={p.status === 'APPROVED' ? 'success' : p.status === 'SUSPENDED' ? 'danger' : 'blue'}>{p.status}</Badge>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Input
                          placeholder="Reason (required for changes/decline/suspend)"
                          value={reasonDraft[p.id] ?? ''}
                          onChange={(e) => setReasonDraft({ ...reasonDraft, [p.id]: e.target.value })}
                          className="h-9 max-w-sm text-xs"
                        />
                        <Button variant="primary" size="sm" onClick={() => reviewProfile(p.id, 'APPROVED')}>
                          <CheckCircle2 className="h-3.5 w-3.5" /> Approve
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => reviewProfile(p.id, 'CHANGES_REQUESTED')}>Request Changes</Button>
                        <Button variant="danger" size="sm" onClick={() => reviewProfile(p.id, 'SUSPENDED')}>Suspend</Button>
                      </div>
                    </div>
                  ))}
                </Card>
              ) : null}

              {tab === 'verification' && user.role === 'ADMIN' ? (
                <Card className="space-y-3">
                  <h2 className="text-lg font-bold">Employer Verification Queue</h2>
                  {employers.map((emp) => (
                    <div key={emp.id} className="space-y-2 rounded-xl border border-[#D9E1EC] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold">{emp.companyName} ({emp.registrationCountry})</p>
                          <p className="text-xs text-[#4A5C75]">{emp.businessEmail} · {emp.website}</p>
                        </div>
                        <Badge variant={emp.status === 'VERIFIED' ? 'success' : emp.status === 'PENDING' ? 'accent' : 'danger'}>{emp.status}</Badge>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Input
                          placeholder="Reason (required for reject/restrict)"
                          value={reasonDraft[emp.id] ?? ''}
                          onChange={(e) => setReasonDraft({ ...reasonDraft, [emp.id]: e.target.value })}
                          className="h-9 max-w-sm text-xs"
                        />
                        <Button variant="primary" size="sm" onClick={() => verifyEmployer(emp.id, 'VERIFIED')}>Verify</Button>
                        <Button variant="danger" size="sm" onClick={() => verifyEmployer(emp.id, 'RESTRICTED')}>
                          <AlertCircle className="h-3.5 w-3.5" /> Restrict
                        </Button>
                      </div>
                    </div>
                  ))}
                </Card>
              ) : null}

              {tab === 'audit' && user.role === 'ADMIN' ? (
                <Card className="space-y-3">
                  <h2 className="text-lg font-bold">Append-Only Audit Log</h2>
                  <div className="space-y-2">
                    {auditLogs.map((a) => (
                      <div key={a.id} className="flex flex-col justify-between gap-1 rounded-lg border border-[#EDF1F6] p-3 text-xs sm:flex-row sm:items-center">
                        <div>
                          <span className="font-bold text-[#1456B8]">{a.action}</span>{' '}
                          <span className="text-[#4A5C75]">on {a.entityType} ({a.entityId.slice(0, 8)})</span>
                          {a.reason ? <p className="text-[#5D6F87]">Reason: {a.reason}</p> : null}
                        </div>
                        <div className="text-right text-[#5D6F87]">
                          <p>{a.actor?.email ?? 'system'}</p>
                          <p>{new Date(a.createdAt).toLocaleString()}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </Card>
              ) : null}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
