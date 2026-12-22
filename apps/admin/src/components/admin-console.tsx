'use client';

import * as React from 'react';
import { createPortalFetch, portalCsrfToken } from '@remotehaya/shared';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge, BrandLogo, Button, Card, Input } from '@remotehaya/ui';
import {
  LayoutDashboard,
  ClipboardCheck,
  FileCheck2,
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
  LogOut,
  CheckCircle2,
  AlertCircle,
  Search,
  Plus,
  Eye,
  X,
  ExternalLink,
} from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
const apiFetch = createPortalFetch('staff');

function getCsrf(): string {
  return portalCsrfToken(document.cookie, 'staff');
}

interface StaffUser {
  id: string;
  email: string;
  role: 'ADMIN' | 'SUPPORT';
  mfaEnabled: boolean;
}

const ALL_TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, adminOnly: false },
  { id: 'reviews', label: 'Professionals & Reviews', icon: ClipboardCheck, adminOnly: true },
  { id: 'assessments', label: 'Assessments', icon: FileCheck2, adminOnly: true },
  { id: 'verification', label: 'Employers & Verify', icon: ShieldCheck, adminOnly: true },
  { id: 'categories', label: 'Categories', icon: Tags, adminOnly: true },
  { id: 'interviews', label: 'Interviews', icon: CalendarClock, adminOnly: true },
  { id: 'employment', label: 'Employment', icon: Briefcase, adminOnly: true },
  { id: 'fees', label: 'Fee Rules & Ledger', icon: Scale, adminOnly: true },
  { id: 'reconciliation', label: 'Reconciliation (Off)', icon: RefreshCw, adminOnly: true },
  { id: 'support', label: 'Support Cases', icon: LifeBuoy, adminOnly: false },
  { id: 'reports', label: 'Reports', icon: Flag, adminOnly: true },
  { id: 'audit', label: 'Audit Log', icon: History, adminOnly: true },
  { id: 'permissions', label: 'Users & Permissions', icon: KeyRound, adminOnly: true },
] as const;

type TabId = (typeof ALL_TABS)[number]['id'];

export function AdminConsole() {
  const [user, setUser] = React.useState<StaffUser | null>(null);
  const [checkingAuth, setCheckingAuth] = React.useState(true);
  const [tab, setTab] = React.useState<TabId>('overview');
  const [toast, setToast] = React.useState<string | null>(null);
  const [filterQ, setFilterQ] = React.useState('');

  // Auth / MFA state
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [authError, setAuthError] = React.useState('');
  const [signingIn, setSigningIn] = React.useState(false);
  const [mfaSecret, setMfaSecret] = React.useState('');
  const [mfaUrl, setMfaUrl] = React.useState('');
  const [mfaCode, setMfaCode] = React.useState('');
  const [mfaError, setMfaError] = React.useState('');

  // Live datasets
  const [overview, setOverview] = React.useState<Record<string, number | string>>({});
  const [profiles, setProfiles] = React.useState<Array<{ id: string; displayName: string; headline: string | null; country: string; status: string; isPublic: boolean; user: { email: string } }>>([]);
  const [employers, setEmployers] = React.useState<Array<{ id: string; companyName: string; website: string; businessEmail: string; registrationCountry: string; status: string }>>([]);
  const [categories, setCategories] = React.useState<Array<{ id: string; slug: string; name: string; isActive: boolean; _count: { profiles: number; roles: number } }>>([]);
  const [assessments, setAssessments] = React.useState<Array<{ id: string; status: string; reviewerNotes: string | null; assessment: { title: string }; profile: { displayName: string } }>>([]);
  const [interviews, setInterviews] = React.useState<Array<{ id: string; startsAtUtc: string; format: string; status: string; employerTimezone: string; employer: { companyName: string }; profile: { displayName: string } }>>([]);
  const [employment, setEmployment] = React.useState<Array<{ id: string; roleTitle: string; status: string; startedAt: string; employer: { companyName: string }; profile: { displayName: string } }>>([]);
  const [fees, setFees] = React.useState<{ paymentsEnabled: boolean; rules: Array<{ id: string; version: string; rateBps: number; feeBase: string; triggerEvent: string; isActive: boolean }>; ledger: Array<{ id: string; entryType: string; basisMinor: number; feeMinor: number; currency: string; status: string; reason: string; requestedBy: { email: string }; approvedBy: { email: string } | null }> }>({ paymentsEnabled: false, rules: [], ledger: [] });
  const [cases, setCases] = React.useState<Array<{ id: string; subject: string; description: string; status: string; requester: { email: string; role: string }; assignedTo: { id: string; email: string; role: string } | null }>>([]);
  const [reports, setReports] = React.useState<Array<{ id: string; targetType: string; targetId: string; reason: string; status: string; filer: { email: string } | null }>>([]);
  const [staff, setStaff] = React.useState<Array<{ id: string; email: string; role: string; mfaEnabled: boolean }>>([]);
  const [allUsers, setAllUsers] = React.useState<Array<{ id: string; email: string; role: string; status: string; mfaEnabled: boolean }>>([]);
  const [auditLogs, setAuditLogs] = React.useState<Array<{ id: string; action: string; entityType: string; entityId: string; reason: string | null; createdAt: string; actor: { email: string } | null }>>([]);

  const [reasonDraft, setReasonDraft] = React.useState<Record<string, string>>({});
  const [newCategoryName, setNewCategoryName] = React.useState('');
  const [feeForm, setFeeForm] = React.useState({ version: '', rateBps: 500, feeBase: 'Qualifying monthly earnings (TBD)', triggerEvent: 'After legal sign-off (TBD)' });
  const [selectedProfile, setSelectedProfile] = React.useState<any | null>(null);
  const [selectedEmployer, setSelectedEmployer] = React.useState<any | null>(null);

  async function openProfileDetail(id: string) {
    const res = await apiFetch(`${API_URL}/api/v1/admin/profiles/${id}`, { credentials: 'include' });
    if (res.ok) setSelectedProfile(await res.json());
  }

  async function openEmployerDetail(id: string) {
    const res = await apiFetch(`${API_URL}/api/v1/admin/employers/${id}`, { credentials: 'include' });
    if (res.ok) setSelectedEmployer(await res.json());
  }

  async function toggleCredential(credId: string, current: string, profileId: string) {
    const next = current === 'VERIFIED' ? 'SELF_DECLARED' : 'VERIFIED';
    const ok = await adminMutate(
      `/api/v1/admin/credentials/${credId}/verify`,
      'PATCH',
      { verificationStatus: next },
      `Credential marked ${next}.`,
    );
    if (ok) void openProfileDetail(profileId);
  }

  function notify(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  }

  const loadData = React.useCallback(async (u: StaffUser) => {
    if (!u.mfaEnabled) return;
    const [ovRes, caseRes] = await Promise.all([
      apiFetch(`${API_URL}/api/v1/admin/overview`, { credentials: 'include' }),
      apiFetch(`${API_URL}/api/v1/admin/support-cases`, { credentials: 'include' }),
    ]);
    if (ovRes.ok) setOverview((await ovRes.json()) as Record<string, number | string>);
    if (caseRes.ok) setCases(await caseRes.json());

    if (u.role === 'ADMIN') {
      const [p, e, c, a, iv, emp, f, r, s, us, au] = await Promise.all([
        apiFetch(`${API_URL}/api/v1/admin/profiles`, { credentials: 'include' }),
        apiFetch(`${API_URL}/api/v1/admin/employers`, { credentials: 'include' }),
        apiFetch(`${API_URL}/api/v1/admin/categories`, { credentials: 'include' }),
        apiFetch(`${API_URL}/api/v1/admin/assessments`, { credentials: 'include' }),
        apiFetch(`${API_URL}/api/v1/admin/interviews`, { credentials: 'include' }),
        apiFetch(`${API_URL}/api/v1/admin/employment`, { credentials: 'include' }),
        apiFetch(`${API_URL}/api/v1/admin/fees`, { credentials: 'include' }),
        apiFetch(`${API_URL}/api/v1/admin/reports`, { credentials: 'include' }),
        apiFetch(`${API_URL}/api/v1/admin/staff`, { credentials: 'include' }),
        apiFetch(`${API_URL}/api/v1/admin/users`, { credentials: 'include' }),
        apiFetch(`${API_URL}/api/v1/admin/audit`, { credentials: 'include' }),
      ]);
      if (p.ok) setProfiles(await p.json());
      if (e.ok) setEmployers(await e.json());
      if (c.ok) setCategories(await c.json());
      if (a.ok) setAssessments(await a.json());
      if (iv.ok) setInterviews(await iv.json());
      if (emp.ok) setEmployment(await emp.json());
      if (f.ok) setFees(await f.json());
      if (r.ok) setReports(await r.json());
      if (s.ok) setStaff(await s.json());
      if (us.ok) setAllUsers(await us.json());
      if (au.ok) setAuditLogs(await au.json());
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    apiFetch(`${API_URL}/api/v1/auth/me`, { credentials: 'include' })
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

  async function adminMutate(path: string, method: string, body: unknown, okMsg: string) {
    const res = await apiFetch(`${API_URL}${path}`, {
      method,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': getCsrf() },
      body: JSON.stringify(body),
    });
    if (res.ok && user) {
      notify(okMsg);
      void loadData(user);
      return true;
    }
    const d = (await res.json().catch(() => ({}))) as { message?: string };
    notify(typeof d.message === 'string' ? d.message : 'Action rejected — check reason and state.');
    return false;
  }

  async function handleSignIn(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    setSigningIn(true);
    try {
      const res = await apiFetch(`${API_URL}/api/v1/auth/sign-in`, {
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
    const res = await apiFetch(`${API_URL}/api/v1/auth/mfa/setup`, {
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
    const res = await apiFetch(`${API_URL}/api/v1/auth/mfa/confirm`, {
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
      setMfaError('Invalid 6-digit code. Check your authenticator app.');
    }
  }

  async function signOut() {
    await apiFetch(`${API_URL}/api/v1/auth/sign-out`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'x-csrf-token': getCsrf() },
    });
    setUser(null);
  }

  if (checkingAuth) {
    return <div className="flex min-h-screen items-center justify-center bg-[#F5F7FA] text-sm text-[#5D6F87]">Loading Operations Console...</div>;
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#102542] px-4 py-12 text-white">
        <div className="mb-6"><BrandLogo variant="dark" /></div>
        <Card className="w-full max-w-md space-y-5 p-8 text-[#17345C]">
          <div>
            <Badge variant="accent"><Lock className="h-3 w-3" /> Staff Console Only</Badge>
            <h1 className="mt-3 text-2xl font-bold">Admin &amp; Support Sign In</h1>
            <p className="mt-1 text-xs text-[#4A5C75]">Public accounts cannot sign in here.</p>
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
            {authError ? <p role="alert" className="rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs font-medium text-[#991B1B]">{authError}</p> : null}
            <Button type="submit" variant="primary" className="w-full" disabled={signingIn}>{signingIn ? 'Signing in...' : 'Sign In'}</Button>
          </form>
        </Card>
      </div>
    );
  }

  if (!user.mfaEnabled) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F7FA] px-4 py-12 text-[#17345C]">
        <Card className="w-full max-w-lg space-y-5 p-8">
          <div className="flex items-center gap-2 text-[#1456B8]">
            <KeyRound className="h-5 w-5" />
            <h1 className="text-xl font-bold text-[#17345C]">Enable Staff MFA (Required)</h1>
          </div>
          <p className="text-sm text-[#4A5C75]">Signed in as <strong>{user.email}</strong> ({user.role}). Complete TOTP MFA setup to unlock the console.</p>
          {!mfaSecret ? (
            <Button variant="primary" onClick={startMfaSetup}>Generate Authenticator Secret</Button>
          ) : (
            <form onSubmit={confirmMfa} className="space-y-4">
              <div className="rounded-lg border border-[#D9E1EC] bg-[#F5F7FA] p-4 text-xs">
                <p className="font-semibold">Add to Google Authenticator / Authy / 1Password:</p>
                <code className="mt-2 block break-all rounded bg-white p-2 text-sm font-bold text-[#1456B8]">{mfaSecret}</code>
                <p className="mt-2 break-all text-[11px] text-[#5D6F87]">{mfaUrl}</p>
              </div>
              <Input required maxLength={6} value={mfaCode} onChange={(e) => setMfaCode(e.target.value)} placeholder="6-digit code" />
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
  const needle = filterQ.trim().toLowerCase();

  return (
    <div className="flex min-h-screen bg-[#F5F7FA] text-[#17345C]">
      {toast ? <div role="status" className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#17345C] px-4 py-3 text-xs font-semibold text-white shadow-lg">{toast}</div> : null}

      <aside className="hidden w-64 shrink-0 flex-col border-r border-[#1E3F6E] bg-[#102542] text-white md:flex">
        <div className="flex h-16 items-center border-b border-white/10 px-5"><BrandLogo variant="dark" /></div>
        <div className="border-b border-white/10 px-5 py-3 text-xs">
          <p className="truncate font-semibold">{user.email}</p>
          <span className="mt-1 inline-block rounded-full bg-[#F2C400] px-2 py-0.5 text-[10px] font-bold text-[#17345C]">{user.role} · MFA ON</span>
        </div>
        <nav className="flex-1 space-y-0.5 overflow-y-auto p-3">
          {visibleTabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button key={t.id} type="button" onClick={() => { setTab(t.id); setFilterQ(''); }} className={`relative flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold ${active ? 'text-white' : 'text-white/70 hover:bg-white/5 hover:text-white'}`}>
                {active ? <motion.span layoutId="staff-nav-pill" transition={{ type: 'spring', stiffness: 460, damping: 34 }} className="absolute inset-0 rounded-lg bg-[#1456B8]" /> : null}
                <Icon className="relative z-10 h-4 w-4 shrink-0" />
                <span className="relative z-10 truncate">{t.label}</span>
              </button>
            );
          })}
        </nav>
        <div className="border-t border-white/10 p-3">
          <Button variant="ghost" size="sm" onClick={signOut} className="w-full justify-start text-xs text-white/80 hover:bg-white/10 hover:text-white"><LogOut className="h-4 w-4" /> Sign Out</Button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-16 items-center justify-between gap-4 border-b border-[#D9E1EC] bg-white px-6">
          <h1 className="truncate text-lg font-bold">{visibleTabs.find((t) => t.id === tab)?.label}</h1>
          <div className="flex items-center gap-3">
            {tab !== 'overview' && tab !== 'reconciliation' ? (
              <div className="relative hidden sm:block">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5D6F87]" />
                <Input value={filterQ} onChange={(e) => setFilterQ(e.target.value)} placeholder="Filter live..." className="h-9 w-48 pl-8 text-xs" />
              </div>
            ) : null}
            <Badge variant="warning"><Lock className="h-3 w-3" /> PAYMENTS_ENABLED=false</Badge>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 p-6">
          <AnimatePresence mode="wait">
            <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.2 }}>
              {tab === 'overview' ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {Object.entries(overview).filter(([k]) => k !== 'role').map(([k, v]) => (
                    <Card key={k} className="p-5">
                      <p className="text-xs font-semibold capitalize text-[#5D6F87]">{k.replace(/([A-Z])/g, ' $1')}</p>
                      <p className="mt-2 text-3xl font-bold">{v}</p>
                    </Card>
                  ))}
                </div>
              ) : null}

              {tab === 'reviews' && user.role === 'ADMIN' ? (
                <Card className="space-y-3">
                  <h2 className="text-lg font-bold">Professionals &amp; Review Queue ({profiles.length})</h2>
                  {profiles.filter((p) => !needle || p.displayName.toLowerCase().includes(needle) || p.user.email.toLowerCase().includes(needle)).map((p) => (
                    <div key={p.id} className="space-y-2 rounded-xl border border-[#D9E1EC] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold">{p.displayName} ({p.country})</p>
                          <p className="text-xs text-[#4A5C75]">{p.user.email} · {p.headline ?? 'No headline'} · {p.isPublic ? 'Public' : 'Private'}</p>
                        </div>
                        <Badge variant={p.status === 'APPROVED' ? 'success' : p.status === 'SUSPENDED' ? 'danger' : 'blue'}>{p.status}</Badge>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button variant="secondary" size="sm" onClick={() => openProfileDetail(p.id)}>
                          <Eye className="h-3.5 w-3.5" /> View Full Details
                        </Button>
                        <Input placeholder="Reason (required for changes/decline/suspend)" value={reasonDraft[p.id] ?? ''} onChange={(e) => setReasonDraft({ ...reasonDraft, [p.id]: e.target.value })} className="h-9 max-w-sm text-xs" />
                        {(p.status === 'SUBMITTED' || p.status === 'SUSPENDED') ? (
                          <Button variant="primary" size="sm" onClick={() => adminMutate(`/api/v1/admin/profiles/${p.id}/review`, 'PATCH', { status: 'APPROVED', reason: reasonDraft[p.id] }, 'Profile approved.')}><CheckCircle2 className="h-3.5 w-3.5" /> Approve</Button>
                        ) : null}
                        {(p.status === 'SUBMITTED' || p.status === 'APPROVED') ? (
                          <Button variant="secondary" size="sm" onClick={() => adminMutate(`/api/v1/admin/profiles/${p.id}/review`, 'PATCH', { status: 'CHANGES_REQUESTED', reason: reasonDraft[p.id] }, 'Changes requested.')}>Request Changes</Button>
                        ) : null}
                        {p.status === 'APPROVED' ? (
                          <Button variant="danger" size="sm" onClick={() => adminMutate(`/api/v1/admin/profiles/${p.id}/review`, 'PATCH', { status: 'SUSPENDED', reason: reasonDraft[p.id] }, 'Profile suspended.')}>Suspend</Button>
                        ) : null}
                        {p.status === 'DRAFT' ? (
                          <Badge variant="neutral">Awaiting member submission</Badge>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </Card>
              ) : null}

              {tab === 'verification' && user.role === 'ADMIN' ? (
                <Card className="space-y-3">
                  <h2 className="text-lg font-bold">Employers &amp; Verification ({employers.length})</h2>
                  {employers.filter((e) => !needle || e.companyName.toLowerCase().includes(needle) || e.businessEmail.toLowerCase().includes(needle)).map((emp) => (
                    <div key={emp.id} className="space-y-2 rounded-xl border border-[#D9E1EC] p-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold">{emp.companyName} ({emp.registrationCountry})</p>
                          <p className="text-xs text-[#4A5C75]">{emp.businessEmail} · {emp.website}</p>
                        </div>
                        <Badge variant={emp.status === 'VERIFIED' ? 'success' : emp.status === 'PENDING' ? 'accent' : 'danger'}>{emp.status}</Badge>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button variant="secondary" size="sm" onClick={() => openEmployerDetail(emp.id)}>
                          <Eye className="h-3.5 w-3.5" /> View Full Details
                        </Button>
                        <Input placeholder="Reason (required for reject/restrict)" value={reasonDraft[emp.id] ?? ''} onChange={(e) => setReasonDraft({ ...reasonDraft, [emp.id]: e.target.value })} className="h-9 max-w-sm text-xs" />
                        {(emp.status === 'PENDING' || emp.status === 'RESTRICTED') ? (
                          <Button variant="primary" size="sm" onClick={() => adminMutate(`/api/v1/admin/employers/${emp.id}/verify`, 'PATCH', { status: 'VERIFIED', reason: reasonDraft[emp.id] }, 'Employer verified.')}>Verify</Button>
                        ) : null}
                        {emp.status === 'PENDING' ? (
                          <Button variant="danger" size="sm" onClick={() => adminMutate(`/api/v1/admin/employers/${emp.id}/verify`, 'PATCH', { status: 'REJECTED', reason: reasonDraft[emp.id] }, 'Employer rejected.')}>Reject</Button>
                        ) : null}
                        {emp.status === 'VERIFIED' ? (
                          <Button variant="danger" size="sm" onClick={() => adminMutate(`/api/v1/admin/employers/${emp.id}/verify`, 'PATCH', { status: 'RESTRICTED', reason: reasonDraft[emp.id] }, 'Employer restricted.')}><AlertCircle className="h-3.5 w-3.5" /> Restrict</Button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </Card>
              ) : null}

              {tab === 'categories' && user.role === 'ADMIN' ? (
                <Card className="space-y-4">
                  <form onSubmit={async (e) => { e.preventDefault(); if (await adminMutate('/api/v1/admin/categories', 'POST', { name: newCategoryName }, 'Category created.')) setNewCategoryName(''); }} className="flex gap-2">
                    <Input required placeholder="New category name" value={newCategoryName} onChange={(e) => setNewCategoryName(e.target.value)} />
                    <Button type="submit" variant="primary"><Plus className="h-4 w-4" /> Add Category</Button>
                  </form>
                  <div className="space-y-2">
                    {categories.map((c) => (
                      <div key={c.id} className="flex items-center justify-between rounded-lg border border-[#EDF1F6] p-3 text-sm">
                        <div><p className="font-bold">{c.name}</p><p className="text-xs text-[#5D6F87]">{c._count.profiles} profiles · {c._count.roles} roles</p></div>
                        <Button variant="secondary" size="sm" onClick={() => adminMutate(`/api/v1/admin/categories/${c.id}/toggle`, 'PATCH', {}, 'Category updated.')}>{c.isActive ? 'Active (Disable)' : 'Disabled (Enable)'}</Button>
                      </div>
                    ))}
                  </div>
                </Card>
              ) : null}

              {tab === 'assessments' && user.role === 'ADMIN' ? (
                <Card className="space-y-3">
                  <h2 className="text-lg font-bold">Assessment Submissions ({assessments.length})</h2>
                  {assessments.length === 0 ? <p className="text-sm text-[#5D6F87]">No assessment submissions yet.</p> : assessments.map((a) => (
                    <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#D9E1EC] p-3">
                      <div><p className="text-sm font-bold">{a.profile.displayName} — {a.assessment.title}</p><Badge variant="blue">{a.status}</Badge></div>
                      <div className="flex gap-2">
                        <Button variant="primary" size="sm" onClick={() => adminMutate(`/api/v1/admin/assessments/${a.id}/review`, 'PATCH', { status: 'PASSED' }, 'Marked PASSED.')}>Pass</Button>
                        <Button variant="secondary" size="sm" onClick={() => adminMutate(`/api/v1/admin/assessments/${a.id}/review`, 'PATCH', { status: 'NEEDS_IMPROVEMENT' }, 'Marked NEEDS_IMPROVEMENT.')}>Needs Improvement</Button>
                      </div>
                    </div>
                  ))}
                </Card>
              ) : null}

              {tab === 'interviews' && user.role === 'ADMIN' ? (
                <Card className="space-y-3">
                  <h2 className="text-lg font-bold">All Interview Activity ({interviews.length})</h2>
                  {interviews.length === 0 ? <p className="text-sm text-[#5D6F87]">No interviews scheduled yet.</p> : interviews.map((iv) => (
                    <div key={iv.id} className="flex items-center justify-between rounded-lg border border-[#EDF1F6] p-3 text-xs">
                      <div><p className="text-sm font-bold">{iv.employer.companyName} → {iv.profile.displayName}</p><p className="text-[#5D6F87]">{new Date(iv.startsAtUtc).toLocaleString()} ({iv.employerTimezone}) · {iv.format}</p></div>
                      <Badge variant="blue">{iv.status}</Badge>
                    </div>
                  ))}
                </Card>
              ) : null}

              {tab === 'employment' && user.role === 'ADMIN' ? (
                <Card className="space-y-3">
                  <h2 className="text-lg font-bold">Employment Records ({employment.length})</h2>
                  {employment.length === 0 ? <p className="text-sm text-[#5D6F87]">No hires recorded yet.</p> : employment.map((er) => (
                    <div key={er.id} className="flex items-center justify-between rounded-lg border border-[#EDF1F6] p-3 text-xs">
                      <div><p className="text-sm font-bold">{er.roleTitle}: {er.profile.displayName} @ {er.employer.companyName}</p><p className="text-[#5D6F87]">Started {er.startedAt.slice(0, 10)}</p></div>
                      <div className="flex items-center gap-2">
                        <Badge variant={er.status === 'ACTIVE' ? 'success' : 'neutral'}>{er.status}</Badge>
                        {er.status === 'ACTIVE' ? <Button variant="secondary" size="sm" onClick={() => adminMutate(`/api/v1/admin/employment/${er.id}/status`, 'PATCH', { status: 'ENDED' }, 'Employment marked ENDED.')}>Mark Ended</Button> : null}
                      </div>
                    </div>
                  ))}
                </Card>
              ) : null}

              {tab === 'fees' && user.role === 'ADMIN' ? (
                <div className="space-y-4">
                  <Card className="space-y-3 border-[#FDE68A] bg-[#FEF9C3]">
                    <p className="text-sm font-bold text-[#854D0E]">Hard Legal Gate: Payments Disabled (`PAYMENTS_ENABLED=false`)</p>
                    <p className="text-xs text-[#854D0E]">Fee rules can only be saved as inactive drafts. Adjustments require a second Admin approver.</p>
                  </Card>
                  <Card className="space-y-3">
                    <h2 className="text-base font-bold">Draft Fee Rule</h2>
                    <form onSubmit={async (e) => { e.preventDefault(); if (await adminMutate('/api/v1/admin/fees/rules', 'POST', feeForm, 'Draft fee rule created (inactive).')) setFeeForm({ ...feeForm, version: '' }); }} className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                      <Input required placeholder="Version (e.g. v0.2-draft)" value={feeForm.version} onChange={(e) => setFeeForm({ ...feeForm, version: e.target.value })} />
                      <Input type="number" required placeholder="Rate BPS (500 = 5%)" value={feeForm.rateBps} onChange={(e) => setFeeForm({ ...feeForm, rateBps: Number(e.target.value) })} />
                      <Input required placeholder="Fee Base" value={feeForm.feeBase} onChange={(e) => setFeeForm({ ...feeForm, feeBase: e.target.value })} />
                      <Button type="submit" variant="primary">Save Inactive Draft</Button>
                    </form>
                    {fees.rules.map((r) => (
                      <div key={r.id} className="flex items-center justify-between rounded border border-[#EDF1F6] p-3 text-xs">
                        <span><strong>{r.version}</strong> · {(r.rateBps / 100).toFixed(2)}% · {r.feeBase}</span>
                        <Badge variant="neutral">{r.isActive ? 'Active' : 'Not yet active'}</Badge>
                      </div>
                    ))}
                  </Card>
                </div>
              ) : null}

              {tab === 'reconciliation' && user.role === 'ADMIN' ? (
                <Card className="py-12 text-center">
                  <Lock className="mx-auto h-8 w-8 text-[#854D0E]" />
                  <h2 className="mt-3 text-lg font-bold">Reconciliation Disabled</h2>
                  <p className="mx-auto mt-1 max-w-md text-sm text-[#4A5C75]">Feature-flagged off while `PAYMENTS_ENABLED=false`. Activate only after legal and licensed payment-provider sign-off.</p>
                </Card>
              ) : null}

              {tab === 'support' ? (
                <Card className="space-y-3">
                  <h2 className="text-lg font-bold">{user.role === 'SUPPORT' ? 'Your Assigned Support Cases' : 'All Support Cases'}</h2>
                  {cases.filter((c) => !needle || c.subject.toLowerCase().includes(needle)).map((c) => (
                    <div key={c.id} className="flex flex-col justify-between gap-3 rounded-xl border border-[#D9E1EC] p-4 sm:flex-row sm:items-start">
                      <div>
                        <p className="text-sm font-bold">{c.subject}</p>
                        <p className="mt-1 text-xs text-[#4A5C75]">{c.description}</p>
                        <p className="mt-1 text-[11px] text-[#5D6F87]">From: {c.requester.email} · Assigned: {c.assignedTo?.email ?? 'Unassigned'}</p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {user.role === 'ADMIN' ? (
                          <select value={c.assignedTo?.id ?? ''} onChange={(e) => adminMutate(`/api/v1/admin/support-cases/${c.id}/assign`, 'PATCH', { assignedToId: e.target.value || null }, 'Assignment updated.')} className="h-9 rounded-md border border-[#D9E1EC] bg-white px-2 text-xs">
                            <option value="">Unassigned</option>
                            {staff.map((s) => <option key={s.id} value={s.id}>{s.email} ({s.role})</option>)}
                          </select>
                        ) : null}
                        <select value={c.status} onChange={(e) => adminMutate(`/api/v1/admin/support-cases/${c.id}/status`, 'PATCH', { status: e.target.value }, 'Case status updated.')} className="h-9 rounded-md border border-[#D9E1EC] bg-white px-2 text-xs font-semibold">
                          <option value="OPEN">OPEN</option>
                          <option value="IN_PROGRESS">IN_PROGRESS</option>
                          <option value="WAITING_ON_USER">WAITING_ON_USER</option>
                          <option value="RESOLVED">RESOLVED</option>
                          <option value="CLOSED">CLOSED</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </Card>
              ) : null}

              {tab === 'reports' && user.role === 'ADMIN' ? (
                <Card className="space-y-3">
                  <h2 className="text-lg font-bold">Abuse &amp; Safety Reports ({reports.length})</h2>
                  {reports.length === 0 ? <p className="text-sm text-[#5D6F87]">No reports filed.</p> : reports.map((r) => (
                    <div key={r.id} className="flex items-center justify-between rounded-lg border border-[#D9E1EC] p-3 text-xs">
                      <div><p className="text-sm font-bold">{r.targetType}: {r.reason}</p><p className="text-[#5D6F87]">Filed by: {r.filer?.email ?? 'Anonymous'}</p></div>
                      <select value={r.status} onChange={(e) => adminMutate(`/api/v1/admin/reports/${r.id}/status`, 'PATCH', { status: e.target.value }, 'Report status updated.')} className="h-9 rounded-md border border-[#D9E1EC] bg-white px-2 text-xs font-semibold">
                        <option value="OPEN">OPEN</option>
                        <option value="UNDER_REVIEW">UNDER_REVIEW</option>
                        <option value="RESOLVED">RESOLVED</option>
                        <option value="DISMISSED">DISMISSED</option>
                      </select>
                    </div>
                  ))}
                </Card>
              ) : null}

              {tab === 'audit' && user.role === 'ADMIN' ? (
                <Card className="space-y-3">
                  <h2 className="text-lg font-bold">Append-Only Audit Log ({auditLogs.length})</h2>
                  {auditLogs.filter((a) => !needle || a.action.toLowerCase().includes(needle) || a.entityType.toLowerCase().includes(needle)).map((a) => (
                    <div key={a.id} className="flex flex-col justify-between gap-1 rounded-lg border border-[#EDF1F6] p-3 text-xs sm:flex-row sm:items-center">
                      <div><span className="font-bold text-[#1456B8]">{a.action}</span> <span className="text-[#4A5C75]">on {a.entityType}</span>{a.reason ? <p className="text-[#5D6F87]">Reason: {a.reason}</p> : null}</div>
                      <div className="text-right text-[#5D6F87]"><p>{a.actor?.email ?? 'system'}</p><p>{new Date(a.createdAt).toLocaleString()}</p></div>
                    </div>
                  ))}
                </Card>
              ) : null}

              {tab === 'permissions' && user.role === 'ADMIN' ? (
                <Card className="space-y-3">
                  <h2 className="text-lg font-bold">All Users &amp; Permissions ({allUsers.length})</h2>
                  {allUsers.filter((u) => !needle || u.email.toLowerCase().includes(needle) || u.role.toLowerCase().includes(needle)).map((u) => (
                    <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#EDF1F6] p-3 text-xs">
                      <div>
                        <p className="text-sm font-bold">{u.email}</p>
                        <p className="text-[#5D6F87]">{u.role} · MFA: {u.mfaEnabled ? 'ON' : 'OFF'}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant={u.status === 'ACTIVE' ? 'success' : 'danger'}>{u.status}</Badge>
                        {u.id !== user.id ? (
                          <Button variant={u.status === 'ACTIVE' ? 'danger' : 'primary'} size="sm" onClick={() => adminMutate(`/api/v1/admin/users/${u.id}/status`, 'PATCH', { status: u.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE', reason: 'Admin status action from Users & Permissions console' }, 'User status updated.')}>
                            {u.status === 'ACTIVE' ? 'Suspend' : 'Reactivate'}
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  ))}
                </Card>
              ) : null}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Professional Full Detail Modal */}
      {selectedProfile ? (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-[#17345C]/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#EDF1F6] pb-4">
              <div>
                <h2 className="text-xl font-bold">{selectedProfile.displayName}</h2>
                <p className="text-sm text-[#1456B8]">{selectedProfile.headline ?? 'No headline'}</p>
                <p className="mt-1 text-xs text-[#5D6F87]">
                  {selectedProfile.user?.email} · {selectedProfile.country} · {selectedProfile.timezone} · {selectedProfile.status} · {selectedProfile.isPublic ? 'Public' : 'Private'}
                </p>
              </div>
              <button type="button" onClick={() => setSelectedProfile(null)} aria-label="Close">
                <X className="h-5 w-5 text-[#5D6F87]" />
              </button>
            </div>
            <div className="mt-5 space-y-5 text-sm">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5D6F87]">Summary</h3>
                <p className="mt-1 text-[#4A5C75]">{selectedProfile.summary ?? 'No summary provided.'}</p>
              </div>
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F5F7FA] p-4 text-xs sm:grid-cols-4">
                <div><span className="text-[#5D6F87]">Experience</span><p className="font-bold">{selectedProfile.yearsExperience ?? '—'} yrs</p></div>
                <div><span className="text-[#5D6F87]">Availability</span><p className="font-bold">{selectedProfile.availability?.status ?? '—'}</p></div>
                <div><span className="text-[#5D6F87]">Compensation</span><p className="font-bold">{selectedProfile.compAmountMinor ? `${selectedProfile.compCurrency} ${(selectedProfile.compAmountMinor / 100).toFixed(0)}/${selectedProfile.compPeriod}` : 'Not set'}</p></div>
                <div><span className="text-[#5D6F87]">Interviews / Saved</span><p className="font-bold">{selectedProfile._count?.interviewRequests ?? 0} / {selectedProfile._count?.shortlistItems ?? 0}</p></div>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5D6F87]">Skills</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {(selectedProfile.skills ?? []).map((s: any) => <Badge key={s.id} variant="blue">{s.skill.name}</Badge>)}
                </div>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5D6F87]">Work Experience ({selectedProfile.experiences?.length ?? 0})</h3>
                <div className="mt-2 space-y-2">
                  {(selectedProfile.experiences ?? []).map((ex: any) => (
                    <div key={ex.id} className="rounded-lg border border-[#EDF1F6] p-3 text-xs">
                      <p className="font-bold">{ex.title} · {ex.company}</p>
                      <p className="text-[#5D6F87]">{ex.startDate?.slice(0, 10)} — {ex.isCurrent ? 'Present' : ex.endDate?.slice(0, 10)}</p>
                      {ex.description ? <p className="mt-1 text-[#4A5C75]">{ex.description}</p> : null}
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5D6F87]">Portfolio &amp; Resume Links ({selectedProfile.portfolioItems?.length ?? 0})</h3>
                <div className="mt-2 space-y-1.5">
                  {(selectedProfile.portfolioItems ?? []).map((pt: any) => (
                    <a key={pt.id} href={pt.url} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-xs font-semibold text-[#1456B8] hover:underline">
                      {pt.title} <ExternalLink className="h-3 w-3" />
                    </a>
                  ))}
                </div>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5D6F87]">Education &amp; Certifications ({selectedProfile.credentials?.length ?? 0})</h3>
                <div className="mt-2 space-y-2">
                  {(selectedProfile.credentials ?? []).map((c: any) => (
                    <div key={c.id} className="flex items-center justify-between rounded-lg border border-[#EDF1F6] p-3 text-xs">
                      <div>
                        <p className="font-bold">{c.title}</p>
                        <p className="text-[#5D6F87]">{c.type} · {c.issuer}{c.issuedYear ? ` · ${c.issuedYear}` : ''}</p>
                      </div>
                      <Button variant={c.verificationStatus === 'VERIFIED' ? 'secondary' : 'primary'} size="sm" onClick={() => toggleCredential(c.id, c.verificationStatus, selectedProfile.id)}>
                        {c.verificationStatus === 'VERIFIED' ? 'Verified (Undo)' : 'Mark Verified'}
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Employer Full Detail Modal */}
      {selectedEmployer ? (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-[#17345C]/50 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-start justify-between border-b border-[#EDF1F6] pb-4">
              <div>
                <h2 className="text-xl font-bold">{selectedEmployer.companyName}</h2>
                <a href={selectedEmployer.website} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-[#1456B8] hover:underline">
                  {selectedEmployer.website} <ExternalLink className="h-3 w-3" />
                </a>
              </div>
              <button type="button" onClick={() => setSelectedEmployer(null)} aria-label="Close">
                <X className="h-5 w-5 text-[#5D6F87]" />
              </button>
            </div>
            <div className="mt-5 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3 rounded-xl bg-[#F5F7FA] p-4 text-xs">
                <div><span className="text-[#5D6F87]">Status</span><p className="font-bold">{selectedEmployer.status}</p></div>
                <div><span className="text-[#5D6F87]">Country</span><p className="font-bold">{selectedEmployer.registrationCountry}</p></div>
                <div><span className="text-[#5D6F87]">Business Email</span><p className="font-bold">{selectedEmployer.businessEmail}</p></div>
                <div><span className="text-[#5D6F87]">Industry</span><p className="font-bold">{selectedEmployer.industry}</p></div>
                <div><span className="text-[#5D6F87]">Representative</span><p className="font-bold">{selectedEmployer.representativeName}</p></div>
                <div><span className="text-[#5D6F87]">Role</span><p className="font-bold">{selectedEmployer.representativeRole}</p></div>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5D6F87]">Company Description</h3>
                <p className="mt-1 text-xs leading-relaxed text-[#4A5C75]">{selectedEmployer.description}</p>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center text-xs">
                <div className="rounded-lg border border-[#EDF1F6] p-3"><p className="text-lg font-bold">{selectedEmployer.shortlists?.length ?? 0}</p><p className="text-[#5D6F87]">Shortlists</p></div>
                <div className="rounded-lg border border-[#EDF1F6] p-3"><p className="text-lg font-bold">{selectedEmployer.interviewRequests?.length ?? 0}</p><p className="text-[#5D6F87]">Interviews</p></div>
                <div className="rounded-lg border border-[#EDF1F6] p-3"><p className="text-lg font-bold">{selectedEmployer.employmentRecords?.length ?? 0}</p><p className="text-[#5D6F87]">Hires</p></div>
              </div>
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#5D6F87]">Verification Documents ({selectedEmployer.verificationDocuments?.length ?? 0})</h3>
                {selectedEmployer.verificationDocuments?.length ? (
                  selectedEmployer.verificationDocuments.map((d: any) => (
                    <div key={d.id} className="mt-2 rounded border border-[#EDF1F6] p-2 text-xs">{d.docType} · {d.scanStatus}</div>
                  ))
                ) : (
                  <p className="mt-1 text-xs text-[#5D6F87]">No documents uploaded yet.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
