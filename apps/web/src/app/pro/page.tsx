'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge, Button, Card, Input, buttonVariants } from '@remotehaya/ui';
import {
  LayoutDashboard,
  User,
  Briefcase,
  GraduationCap,
  Sparkles,
  Eye,
  CalendarClock,
  Scale,
  LifeBuoy,
  LogOut,
  CheckCircle2,
  ShieldAlert,
  ArrowRight,
  Clock,
  ExternalLink,
  Plus,
  Trash2,
  Link2,
} from 'lucide-react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

function getCsrf(): string {
  const m = document.cookie.match(/(?:^|; )rh_csrf=([^;]+)/);
  return m?.[1] ? decodeURIComponent(m[1]) : '';
}

interface ProProfileResponse {
  id: string;
  slug: string;
  displayName: string;
  headline: string | null;
  summary: string | null;
  yearsExperience: number | null;
  country: string;
  timezone: string;
  compAmountMinor: number | null;
  compCurrency: string | null;
  compPeriod: string | null;
  compPublic: boolean;
  status: string;
  isPublic: boolean;
  indexOptIn: boolean;
  profileViews: number;
  availability: { status: string; hoursPerWeek: number | null; workingHours: string | null } | null;
  skills: Array<{ yearsUsed: number | null; skill: { id: string; slug: string; name: string } }>;
  experiences: Array<{ id: string; title: string; company: string; startDate: string; endDate: string | null; isCurrent: boolean; description: string | null }>;
  portfolioItems: Array<{ id: string; title: string; description: string | null; url: string | null }>;
  credentials: Array<{ id: string; type: string; title: string; issuer: string; issuedYear: number | null; verificationStatus: string }>;
  languages: Array<{ id: string; code: string; name: string; proficiency: string }>;
  interviewRequests: Array<{
    id: string;
    startsAtUtc: string;
    durationMinutes: number;
    professionalTimezone: string;
    format: string;
    status: string;
    message: string | null;
    employer: { companyName: string; industry: string };
  }>;
  employmentRecords: Array<{
    id: string;
    roleTitle: string;
    status: string;
    startedAt: string;
    employer: { companyName: string };
  }>;
}

interface SupportCaseRow {
  id: string;
  subject: string;
  description: string;
  status: string;
}

const PRO_NAV = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'profile', label: 'My Profile & Pay', icon: User },
  { id: 'experience', label: 'Work & Portfolio', icon: Briefcase },
  { id: 'education', label: 'Education & Certs', icon: GraduationCap },
  { id: 'skills', label: 'Skills & Languages', icon: Sparkles },
  { id: 'visibility', label: 'Visibility & Hours', icon: Eye },
  { id: 'interviews', label: 'Interviews', icon: CalendarClock },
  { id: 'membership', label: 'Membership & Fees', icon: Scale },
  { id: 'support', label: 'Support', icon: LifeBuoy },
] as const;

type TabId = (typeof PRO_NAV)[number]['id'];

export default function ProDashboardPage() {
  const [tab, setTab] = React.useState<TabId>('overview');
  const [loading, setLoading] = React.useState(true);
  const [email, setEmail] = React.useState<string | null>(null);
  const [profile, setProfile] = React.useState<ProProfileResponse | null>(null);
  const [cases, setCases] = React.useState<SupportCaseRow[]>([]);
  const [toast, setToast] = React.useState<string | null>(null);

  // Profile form
  const [headline, setHeadline] = React.useState('');
  const [summary, setSummary] = React.useState('');
  const [yearsExp, setYearsExp] = React.useState('');
  const [compMajor, setCompMajor] = React.useState('');
  const [compCurrency, setCompCurrency] = React.useState('USD');
  const [compPeriod, setCompPeriod] = React.useState('MONTHLY');
  const [compPublic, setCompPublic] = React.useState(false);

  // Availability
  const [availStatus, setAvailStatus] = React.useState('AVAILABLE_NOW');
  const [hoursPerWeek, setHoursPerWeek] = React.useState(40);
  const [workingHours, setWorkingHours] = React.useState('09:00–17:00');

  // Add Experience
  const [expForm, setExpForm] = React.useState({ title: '', company: '', startDate: '2023-01-01', endDate: '', isCurrent: true, description: '' });
  // Add Portfolio / Resume URL
  const [portForm, setPortForm] = React.useState({ title: '', description: '', url: 'https://' });
  // Add Credential (Education / Cert)
  const [credForm, setCredForm] = React.useState({ type: 'Education', title: '', issuer: '', issuedYear: '2024' });
  // Add Skill / Language
  const [skillName, setSkillName] = React.useState('');
  const [skillYears, setSkillYears] = React.useState('2');
  const [langForm, setLangForm] = React.useState({ code: 'en', name: 'English', proficiency: 'Fluent' });
  // Support
  const [caseSubject, setCaseSubject] = React.useState('');
  const [caseDesc, setCaseDesc] = React.useState('');
  const [membership, setMembership] = React.useState<{
    paymentsEnabled: boolean;
    latestTerms: { id: string; version: string; title: string; isDraft: boolean } | null;
    acceptances: Array<{ id: string; acceptedAt: string; termsVersion: { version: string; title: string; isDraft: boolean } }>;
    activeFeeRule: { version: string; rateBps: number } | null;
    statements: Array<{ id: string; periodStart: string; basisMinor: number; feeMinor: number; netMinor: number; currency: string }>;
  } | null>(null);

  function notify(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  }

  const loadAll = React.useCallback(async () => {
    try {
      const meRes = await fetch(`${API_URL}/api/v1/auth/me`, { credentials: 'include' });
      if (!meRes.ok) return;
      const user = (await meRes.json()) as { email: string };
      setEmail(user.email);

      const [pRes, cRes, mRes] = await Promise.all([
        fetch(`${API_URL}/api/v1/pro/profile`, { credentials: 'include' }),
        fetch(`${API_URL}/api/v1/support/cases`, { credentials: 'include' }),
        fetch(`${API_URL}/api/v1/pro/membership`, { credentials: 'include' }),
      ]);
      if (pRes.ok) {
        const p = (await pRes.json()) as ProProfileResponse;
        setProfile(p);
        setHeadline(p.headline ?? '');
        setSummary(p.summary ?? '');
        setYearsExp(p.yearsExperience !== null ? String(p.yearsExperience) : '');
        setCompMajor(p.compAmountMinor !== null ? String(Math.round(p.compAmountMinor / 100)) : '');
        setCompCurrency(p.compCurrency ?? 'USD');
        setCompPeriod(p.compPeriod ?? 'MONTHLY');
        setCompPublic(p.compPublic);
        setAvailStatus(p.availability?.status ?? 'AVAILABLE_NOW');
        setHoursPerWeek(p.availability?.hoursPerWeek ?? 40);
        setWorkingHours(p.availability?.workingHours ?? '09:00–17:00');
      }
      if (cRes.ok) setCases((await cRes.json()) as SupportCaseRow[]);
      if (mRes.ok) setMembership(await mRes.json());
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function apiCall(path: string, method: string, body?: unknown, successMsg?: string) {
    const res = await fetch(`${API_URL}${path}`, {
      method,
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': getCsrf() },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    if (res.ok) {
      if (successMsg) notify(successMsg);
      void loadAll();
      return true;
    }
    notify('Please check the entered fields and try again.');
    return false;
  }

  async function signOut() {
    await fetch(`${API_URL}/api/v1/auth/sign-out`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'x-csrf-token': getCsrf() },
    });
    window.location.href = '/sign-in';
  }

  async function saveProfile(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`${API_URL}/api/v1/pro/profile`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': getCsrf() },
      body: JSON.stringify({
        headline,
        summary,
        yearsExperience: yearsExp ? Number(yearsExp) : undefined,
        compAmountMinor: compMajor ? Math.round(Number(compMajor) * 100) : undefined,
        compCurrency,
        compPeriod,
        compPublic,
      }),
    });
    if (res.ok) {
      const data = (await res.json()) as { revisionCreated?: boolean };
      notify(data.revisionCreated ? 'Revision submitted for review — approved version stays live.' : 'Profile & preferences saved.');
      void loadAll();
    }
  }

  const checks = profile
    ? [
        { label: 'Headline & Summary', ok: Boolean(profile.headline && profile.summary) },
        { label: 'Work Experience', ok: profile.experiences.length > 0 },
        { label: 'Portfolio / Resume Link', ok: profile.portfolioItems.length > 0 },
        { label: 'Education / Certifications', ok: profile.credentials.length > 0 },
        { label: 'Core Skills', ok: profile.skills.length > 0 },
        { label: 'Languages', ok: profile.languages.length > 0 },
      ]
    : [];
  const completionPct = checks.length > 0 ? Math.round((checks.filter((c) => c.ok).length / checks.length) * 100) : 0;
  const pendingInvites = profile?.interviewRequests.filter((i) => i.status === 'PENDING') ?? [];

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA] text-[#17345C]">
      <SiteHeader />

      {toast ? (
        <div role="status" className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#17345C] px-4 py-3 text-xs font-semibold text-white shadow-lg">
          {toast}
        </div>
      ) : null}

      {loading ? (
        <main className="mx-auto flex max-w-4xl flex-1 items-center justify-center p-10 text-sm text-[#5D6F87]">
          Loading professional workspace...
        </main>
      ) : !email || !profile ? (
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-14">
          <Card className="w-full space-y-4 p-8">
            <h1 className="text-2xl font-bold">Professional workspace</h1>
            <p className="text-sm text-[#4A5C75]">Sign in to manage your experience, education, resume/portfolio links, skills, and interviews.</p>
            <p className="rounded-lg bg-[#EEF4FC] p-3 text-xs text-[#17345C]">
              Demo professional: <code>demo-va@talent.example.com</code> / <code>TalentPass!2026</code>
            </p>
            <Link href="/sign-in" className={buttonVariants({ variant: 'primary', size: 'md' })}>
              Sign In <ArrowRight className="h-4 w-4" />
            </Link>
          </Card>
        </main>
      ) : (
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row">
          <aside className="w-full shrink-0 lg:w-64">
            <div className="rounded-2xl border border-[#D9E1EC] bg-white p-3 shadow-sm">
              <div className="mb-3 border-b border-[#EDF1F6] px-2 pb-3">
                <p className="truncate text-sm font-bold">{profile.displayName}</p>
                <Badge variant={profile.status === 'APPROVED' ? 'success' : 'neutral'} className="mt-1.5">
                  {profile.status === 'APPROVED' ? <CheckCircle2 className="h-3 w-3" /> : <Clock className="h-3 w-3" />}
                  {profile.status}
                </Badge>
              </div>
              <nav aria-label="Professional dashboard navigation" className="flex gap-1 overflow-x-auto lg:flex-col">
                {PRO_NAV.map((item) => {
                  const Icon = item.icon;
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setTab(item.id)}
                      className={`relative flex shrink-0 items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold transition-colors ${
                        active ? 'text-white' : 'text-[#4A5C75] hover:bg-[#EDF1F6] hover:text-[#17345C]'
                      }`}
                    >
                      {active ? (
                        <motion.span layoutId="pro-nav-pill" transition={{ type: 'spring', stiffness: 460, damping: 34 }} className="absolute inset-0 rounded-lg bg-[#1456B8]" />
                      ) : null}
                      <Icon className="relative z-10 h-4 w-4 shrink-0" />
                      <span className="relative z-10">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
              <div className="mt-3 hidden space-y-1 border-t border-[#EDF1F6] pt-3 lg:block">
                {profile.isPublic && profile.status === 'APPROVED' ? (
                  <Link href={`/talent/${profile.slug}`} className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-[#1456B8] hover:bg-[#EEF4FC]">
                    <ExternalLink className="h-3.5 w-3.5" /> Preview Public Profile
                  </Link>
                ) : null}
                <Button variant="ghost" size="sm" onClick={signOut} className="w-full justify-start text-xs">
                  <LogOut className="h-3.5 w-3.5" /> Sign Out
                </Button>
              </div>
            </div>
          </aside>

          <main className="min-w-0 flex-1 space-y-6">
            <AnimatePresence mode="wait">
              <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22 }} className="space-y-6">
                {tab === 'overview' ? (
                  <>
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                      <Card className="p-5"><p className="text-xs font-semibold text-[#5D6F87]">Completion</p><p className="mt-2 text-3xl font-bold">{completionPct}%</p></Card>
                      <Card className="p-5"><p className="text-xs font-semibold text-[#5D6F87]">Profile Views</p><p className="mt-2 text-3xl font-bold">{profile.profileViews}</p></Card>
                      <Card className="p-5"><p className="text-xs font-semibold text-[#5D6F87]">Pending Invites</p><p className="mt-2 text-3xl font-bold">{pendingInvites.length}</p></Card>
                      <Card className="p-5"><p className="text-xs font-semibold text-[#5D6F87]">Visibility</p><p className="mt-2 text-xl font-bold">{profile.isPublic ? 'Public' : 'Private'}</p></Card>
                    </div>

                    <Card className="space-y-4">
                      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                        <div>
                          <h2 className="text-base font-bold">Profile Strength</h2>
                          <p className="text-xs text-[#4A5C75]">Complete all sections to stand out to verified employers.</p>
                        </div>
                        {(profile.status === 'DRAFT' || profile.status === 'CHANGES_REQUESTED') ? (
                          <Button variant="primary" size="sm" onClick={() => apiCall('/api/v1/pro/profile/submit', 'POST', undefined, 'Profile submitted for admin review!')}>
                            Submit for Review
                          </Button>
                        ) : null}
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-[#EDF1F6]">
                        <div className="h-full rounded-full bg-[#1456B8] transition-all" style={{ width: `${completionPct}%` }} />
                      </div>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                        {checks.map((c) => (
                          <div key={c.label} className="flex items-center gap-2 text-xs">
                            <CheckCircle2 className={`h-4 w-4 ${c.ok ? 'text-[#166534]' : 'text-[#B9C6D8]'}`} />
                            <span className={c.ok ? 'font-medium text-[#17345C]' : 'text-[#5D6F87]'}>{c.label}</span>
                          </div>
                        ))}
                      </div>
                    </Card>

                    {pendingInvites.length > 0 ? (
                      <Card className="space-y-3">
                        <h2 className="text-base font-bold">Interview Invitations</h2>
                        {pendingInvites.map((iv) => (
                          <div key={iv.id} className="flex flex-col justify-between gap-3 rounded-xl border border-[#D9E1EC] p-4 sm:flex-row sm:items-center">
                            <div>
                              <p className="text-sm font-bold">{iv.employer.companyName}</p>
                              <p className="text-xs text-[#4A5C75]">{new Date(iv.startsAtUtc).toLocaleString()} ({iv.professionalTimezone}) · {iv.durationMinutes} min</p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <Button variant="primary" size="sm" onClick={() => apiCall(`/api/v1/interviews/${iv.id}/status`, 'PATCH', { status: 'ACCEPTED' }, 'Interview accepted!')}>Accept</Button>
                              <Button variant="secondary" size="sm" onClick={() => apiCall(`/api/v1/interviews/${iv.id}/status`, 'PATCH', { status: 'RESCHEDULE_REQUESTED' }, 'Reschedule requested.')}>Reschedule</Button>
                              <Button variant="ghost" size="sm" onClick={() => apiCall(`/api/v1/interviews/${iv.id}/status`, 'PATCH', { status: 'DECLINED' }, 'Interview declined.')}>Decline</Button>
                            </div>
                          </div>
                        ))}
                      </Card>
                    ) : null}
                  </>
                ) : null}

                {tab === 'profile' ? (
                  <Card className="space-y-4">
                    <h2 className="text-lg font-bold">Profile Details &amp; Compensation Expectation</h2>
                    <form onSubmit={saveProfile} className="space-y-4">
                      <div>
                        <label className="mb-1 flex justify-between text-xs font-semibold"><span>Headline</span><span className="text-[#5D6F87]">Public</span></label>
                        <Input value={headline} onChange={(e) => setHeadline(e.target.value)} />
                      </div>
                      <div>
                        <label className="mb-1 flex justify-between text-xs font-semibold"><span>Professional Summary</span><span className="text-[#5D6F87]">Public</span></label>
                        <textarea rows={4} value={summary} onChange={(e) => setSummary(e.target.value)} className="w-full rounded-md border border-[#D9E1EC] bg-white px-3.5 py-2 text-sm" />
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                        <div>
                          <label className="mb-1 block text-xs font-semibold">Years Experience</label>
                          <Input type="number" min={0} max={60} value={yearsExp} onChange={(e) => setYearsExp(e.target.value)} />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold">Expected Amount</label>
                          <Input type="number" min={0} value={compMajor} onChange={(e) => setCompMajor(e.target.value)} placeholder="e.g. 2500" />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold">Currency</label>
                          <Input maxLength={3} value={compCurrency} onChange={(e) => setCompCurrency(e.target.value.toUpperCase())} />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-semibold">Pay Period</label>
                          <select value={compPeriod} onChange={(e) => setCompPeriod(e.target.value)} className="h-11 w-full rounded-md border border-[#D9E1EC] bg-white px-3 text-sm">
                            <option value="HOURLY">Hourly</option>
                            <option value="MONTHLY">Monthly</option>
                            <option value="ANNUAL">Annual</option>
                          </select>
                        </div>
                      </div>
                      <label className="flex items-center gap-2 text-xs text-[#4A5C75]">
                        <input type="checkbox" checked={compPublic} onChange={(e) => setCompPublic(e.target.checked)} />
                        Allow verified employers to filter by this compensation expectation (hidden from public visitors)
                      </label>
                      <Button type="submit" variant="primary">Save Profile &amp; Preferences</Button>
                    </form>
                  </Card>
                ) : null}

                {tab === 'experience' ? (
                  <div className="space-y-6">
                    <Card className="space-y-4">
                      <h2 className="text-lg font-bold">Work Experience</h2>
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const ok = await apiCall('/api/v1/pro/experiences', 'POST', expForm, 'Work experience added!');
                          if (ok) setExpForm({ title: '', company: '', startDate: '2023-01-01', endDate: '', isCurrent: true, description: '' });
                        }}
                        className="grid grid-cols-1 gap-3 rounded-xl border border-[#EDF1F6] bg-[#F5F7FA] p-4 sm:grid-cols-2"
                      >
                        <Input required placeholder="Job title" value={expForm.title} onChange={(e) => setExpForm({ ...expForm, title: e.target.value })} />
                        <Input required placeholder="Company name" value={expForm.company} onChange={(e) => setExpForm({ ...expForm, company: e.target.value })} />
                        <Input type="date" required value={expForm.startDate} onChange={(e) => setExpForm({ ...expForm, startDate: e.target.value })} />
                        <Input type="date" disabled={expForm.isCurrent} value={expForm.endDate} onChange={(e) => setExpForm({ ...expForm, endDate: e.target.value })} />
                        <label className="flex items-center gap-2 text-xs sm:col-span-2">
                          <input type="checkbox" checked={expForm.isCurrent} onChange={(e) => setExpForm({ ...expForm, isCurrent: e.target.checked })} />
                          I currently work here
                        </label>
                        <textarea rows={2} placeholder="Key achievements & responsibilities..." value={expForm.description} onChange={(e) => setExpForm({ ...expForm, description: e.target.value })} className="w-full rounded-md border border-[#D9E1EC] bg-white px-3 py-2 text-sm sm:col-span-2" />
                        <Button type="submit" variant="primary" size="sm" className="w-fit"><Plus className="h-4 w-4" /> Add Work</Button>
                      </form>
                      <div className="space-y-2">
                        {profile.experiences.map((ex) => (
                          <div key={ex.id} className="flex items-start justify-between gap-3 rounded-lg border border-[#D9E1EC] p-3">
                            <div>
                              <p className="text-sm font-bold">{ex.title} · {ex.company}</p>
                              <p className="text-xs text-[#5D6F87]">{ex.startDate.slice(0, 10)} — {ex.isCurrent ? 'Present' : ex.endDate?.slice(0, 10)}</p>
                              {ex.description ? <p className="mt-1 text-xs text-[#4A5C75]">{ex.description}</p> : null}
                            </div>
                            <Button variant="ghost" size="sm" onClick={() => apiCall(`/api/v1/pro/experiences/${ex.id}`, 'DELETE', undefined, 'Removed.')} aria-label="Delete experience">
                              <Trash2 className="h-4 w-4 text-[#991B1B]" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </Card>

                    <Card className="space-y-4">
                      <h2 className="text-lg font-bold">Portfolio &amp; Resume URLs</h2>
                      <p className="text-xs text-[#4A5C75]">Add links to your Resume/CV (Drive, Notion, personal site), GitHub, Dribbble, Behance, or live projects.</p>
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const ok = await apiCall('/api/v1/pro/portfolio', 'POST', portForm, 'Link added!');
                          if (ok) setPortForm({ title: '', description: '', url: 'https://' });
                        }}
                        className="grid grid-cols-1 gap-3 rounded-xl border border-[#EDF1F6] bg-[#F5F7FA] p-4 sm:grid-cols-2"
                      >
                        <Input required placeholder="Title (e.g. Resume PDF / GitHub)" value={portForm.title} onChange={(e) => setPortForm({ ...portForm, title: e.target.value })} />
                        <Input required type="url" placeholder="https://..." value={portForm.url} onChange={(e) => setPortForm({ ...portForm, url: e.target.value })} />
                        <Input placeholder="Short description (optional)" value={portForm.description} onChange={(e) => setPortForm({ ...portForm, description: e.target.value })} className="sm:col-span-2" />
                        <Button type="submit" variant="primary" size="sm" className="w-fit"><Link2 className="h-4 w-4" /> Add Link</Button>
                      </form>
                      <div className="space-y-2">
                        {profile.portfolioItems.map((pt) => (
                          <div key={pt.id} className="flex items-center justify-between gap-3 rounded-lg border border-[#D9E1EC] p-3">
                            <div>
                              <a href={pt.url ?? '#'} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-bold text-[#1456B8] hover:underline">
                                {pt.title} <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                              {pt.description ? <p className="text-xs text-[#4A5C75]">{pt.description}</p> : null}
                            </div>
                            <Button variant="ghost" size="sm" onClick={() => apiCall(`/api/v1/pro/portfolio/${pt.id}`, 'DELETE', undefined, 'Removed.')}>
                              <Trash2 className="h-4 w-4 text-[#991B1B]" />
                            </Button>
                          </div>
                        ))}
                      </div>
                    </Card>
                  </div>
                ) : null}

                {tab === 'education' ? (
                  <Card className="space-y-4">
                    <h2 className="text-lg font-bold">Schooling, College &amp; Certifications</h2>
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        const ok = await apiCall('/api/v1/pro/credentials', 'POST', {
                          ...credForm,
                          issuedYear: credForm.issuedYear ? Number(credForm.issuedYear) : undefined,
                        }, 'Credential added!');
                        if (ok) setCredForm({ type: 'Education', title: '', issuer: '', issuedYear: '2024' });
                      }}
                      className="grid grid-cols-1 gap-3 rounded-xl border border-[#EDF1F6] bg-[#F5F7FA] p-4 sm:grid-cols-2"
                    >
                      <select value={credForm.type} onChange={(e) => setCredForm({ ...credForm, type: e.target.value })} className="h-11 rounded-md border border-[#D9E1EC] bg-white px-3 text-sm">
                        <option value="Education">Education (School / College / Degree)</option>
                        <option value="Certification">Certification</option>
                        <option value="License">License</option>
                      </select>
                      <Input type="number" min={1950} max={2035} placeholder="Year" value={credForm.issuedYear} onChange={(e) => setCredForm({ ...credForm, issuedYear: e.target.value })} />
                      <Input required placeholder="Degree / Certificate title" value={credForm.title} onChange={(e) => setCredForm({ ...credForm, title: e.target.value })} />
                      <Input required placeholder="School / College / Issuer" value={credForm.issuer} onChange={(e) => setCredForm({ ...credForm, issuer: e.target.value })} />
                      <Button type="submit" variant="primary" size="sm" className="w-fit"><Plus className="h-4 w-4" /> Add Credential</Button>
                    </form>
                    <div className="space-y-2">
                      {profile.credentials.map((c) => (
                        <div key={c.id} className="flex items-center justify-between gap-3 rounded-lg border border-[#D9E1EC] p-3">
                          <div>
                            <p className="text-sm font-bold">{c.title}</p>
                            <p className="text-xs text-[#4A5C75]">{c.type} · {c.issuer}{c.issuedYear ? ` · ${c.issuedYear}` : ''}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={c.verificationStatus === 'VERIFIED' ? 'success' : 'neutral'}>
                              {c.verificationStatus === 'VERIFIED' ? 'Verified' : 'Self-declared'}
                            </Badge>
                            <Button variant="ghost" size="sm" onClick={() => apiCall(`/api/v1/pro/credentials/${c.id}`, 'DELETE', undefined, 'Removed.')}>
                              <Trash2 className="h-4 w-4 text-[#991B1B]" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </Card>
                ) : null}

                {tab === 'skills' ? (
                  <div className="space-y-6">
                    <Card className="space-y-4">
                      <h2 className="text-lg font-bold">Core Skills</h2>
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const ok = await apiCall('/api/v1/pro/skills', 'POST', { name: skillName, yearsUsed: Number(skillYears) }, 'Skill added!');
                          if (ok) setSkillName('');
                        }}
                        className="flex flex-col gap-2 sm:flex-row"
                      >
                        <Input required placeholder="Skill name (e.g. Figma, Python, Zendesk)" value={skillName} onChange={(e) => setSkillName(e.target.value)} />
                        <Input type="number" min={0} max={50} placeholder="Years" value={skillYears} onChange={(e) => setSkillYears(e.target.value)} className="sm:w-28" />
                        <Button type="submit" variant="primary"><Plus className="h-4 w-4" /> Add</Button>
                      </form>
                      <div className="flex flex-wrap gap-2">
                        {profile.skills.map((s) => (
                          <span key={s.skill.id} className="inline-flex items-center gap-1.5 rounded-full border border-[#C4DAF8] bg-[#EEF4FC] px-3 py-1 text-xs font-semibold text-[#1456B8]">
                            {s.skill.name}{s.yearsUsed !== null ? ` (${s.yearsUsed}y)` : ''}
                            <button type="button" onClick={() => apiCall(`/api/v1/pro/skills/${s.skill.id}`, 'DELETE', undefined, 'Skill removed.')} aria-label={`Remove ${s.skill.name}`}>×</button>
                          </span>
                        ))}
                      </div>
                    </Card>

                    <Card className="space-y-4">
                      <h2 className="text-lg font-bold">Languages</h2>
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          await apiCall('/api/v1/pro/languages', 'POST', langForm, 'Language saved!');
                        }}
                        className="grid grid-cols-1 gap-2 sm:grid-cols-4"
                      >
                        <Input required placeholder="Code (en)" value={langForm.code} onChange={(e) => setLangForm({ ...langForm, code: e.target.value })} />
                        <Input required placeholder="Language name" value={langForm.name} onChange={(e) => setLangForm({ ...langForm, name: e.target.value })} />
                        <select value={langForm.proficiency} onChange={(e) => setLangForm({ ...langForm, proficiency: e.target.value })} className="h-11 rounded-md border border-[#D9E1EC] bg-white px-3 text-sm">
                          <option value="Native">Native</option>
                          <option value="Fluent">Fluent</option>
                          <option value="Conversational">Conversational</option>
                          <option value="Basic">Basic</option>
                        </select>
                        <Button type="submit" variant="primary">Add Language</Button>
                      </form>
                      <div className="flex flex-wrap gap-2">
                        {profile.languages.map((l) => (
                          <span key={l.id} className="inline-flex items-center gap-1.5 rounded-full border border-[#D9E1EC] bg-white px-3 py-1 text-xs font-semibold text-[#17345C]">
                            {l.name} · {l.proficiency}
                            <button type="button" onClick={() => apiCall(`/api/v1/pro/languages/${l.id}`, 'DELETE', undefined, 'Language removed.')} aria-label={`Remove ${l.name}`}>×</button>
                          </span>
                        ))}
                      </div>
                    </Card>
                  </div>
                ) : null}

                {tab === 'visibility' ? (
                  <div className="space-y-4">
                    <Card className="space-y-3">
                      <h2 className="text-lg font-bold">Profile Visibility</h2>
                      <div className="flex flex-wrap gap-3">
                        <Button variant={profile.isPublic ? 'primary' : 'secondary'} size="sm" onClick={() => apiCall('/api/v1/pro/visibility', 'PATCH', { isPublic: true, indexOptIn: true }, 'Profile set to Public.')}>Public &amp; Searchable</Button>
                        <Button variant={!profile.isPublic ? 'primary' : 'secondary'} size="sm" onClick={() => apiCall('/api/v1/pro/visibility', 'PATCH', { isPublic: false, indexOptIn: false }, 'Profile set to Private.')}>Private (Hidden)</Button>
                      </div>
                    </Card>
                    <Card className="space-y-3">
                      <h2 className="text-lg font-bold">Availability &amp; Working Hours</h2>
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void apiCall('/api/v1/pro/availability', 'PATCH', { status: availStatus, hoursPerWeek: Number(hoursPerWeek), workingHours }, 'Availability saved.');
                        }}
                        className="grid grid-cols-1 gap-3 sm:grid-cols-4"
                      >
                        <select value={availStatus} onChange={(e) => setAvailStatus(e.target.value)} className="h-11 rounded-md border border-[#D9E1EC] bg-white px-3 text-sm">
                          <option value="AVAILABLE_NOW">Available Now</option>
                          <option value="AVAILABLE_SOON">Available Soon</option>
                          <option value="OPEN_TO_OFFERS">Open to Offers</option>
                          <option value="NOT_AVAILABLE">Not Available</option>
                        </select>
                        <Input type="number" min={1} max={80} value={hoursPerWeek} onChange={(e) => setHoursPerWeek(Number(e.target.value))} placeholder="Hours/week" />
                        <Input value={workingHours} onChange={(e) => setWorkingHours(e.target.value)} placeholder="e.g. 09:00–17:00" />
                        <Button type="submit" variant="primary">Save</Button>
                      </form>
                    </Card>
                  </div>
                ) : null}

                {tab === 'interviews' ? (
                  <Card className="space-y-3">
                    <h2 className="text-lg font-bold">Interview Invitations</h2>
                    {profile.interviewRequests.length === 0 ? (
                      <p className="text-sm text-[#4A5C75]">No interview requests yet.</p>
                    ) : (
                      profile.interviewRequests.map((iv) => (
                        <div key={iv.id} className="flex flex-col justify-between gap-2 rounded-lg border border-[#EDF1F6] p-3 sm:flex-row sm:items-center">
                          <div>
                            <p className="text-sm font-bold">{iv.employer.companyName}</p>
                            <p className="text-xs text-[#4A5C75]">{new Date(iv.startsAtUtc).toLocaleString()} ({iv.professionalTimezone}) · {iv.format}</p>
                          </div>
                          <Badge variant={iv.status === 'ACCEPTED' ? 'success' : 'blue'}>{iv.status}</Badge>
                        </div>
                      ))
                    )}
                  </Card>
                ) : null}

                {tab === 'membership' ? (
                  <Card className="space-y-4">
                    <div className="flex items-start gap-3 rounded-xl border border-[#FDE68A] bg-[#FEF9C3] p-4 text-sm text-[#854D0E]">
                      <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
                      <div>
                        <p className="font-semibold">
                          Fee Status: {membership?.activeFeeRule ? `${(membership.activeFeeRule.rateBps / 100).toFixed(2)}% active` : 'Not yet active'} (Online payments off)
                        </p>
                        <p className="mt-0.5 text-xs">
                          Companies pay nothing to use the platform. Professionals pay the proposed ongoing 5% membership &amp; services fee only after legal and payment-provider sign-off. For now, only terms acceptance and fee tracking are recorded.
                        </p>
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#D9E1EC] p-4 text-sm">
                      <p className="font-bold">Illustrative Monthly Example (Not Active)</p>
                      <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                        <div className="rounded bg-[#F5F7FA] p-2.5"><p className="text-[#5D6F87]">Agreed salary</p><p className="mt-0.5 font-bold">$1,000</p></div>
                        <div className="rounded bg-[#F5F7FA] p-2.5"><p className="text-[#5D6F87]">RemoteHaya fee (5%)</p><p className="mt-0.5 font-bold">$50</p></div>
                        <div className="rounded bg-[#F5F7FA] p-2.5"><p className="text-[#5D6F87]">Professional receives</p><p className="mt-0.5 font-bold">$950</p></div>
                      </div>
                    </div>
                    {membership?.latestTerms ? (
                      <div className="space-y-3 rounded-xl border border-[#D9E1EC] p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold">{membership.latestTerms.title}</p>
                            <p className="text-xs text-[#5D6F87]">Version: {membership.latestTerms.version}</p>
                          </div>
                          {membership.acceptances.some((a) => a.termsVersion.version === membership.latestTerms?.version) ? (
                            <Badge variant="success"><CheckCircle2 className="h-3.5 w-3.5" /> Accepted</Badge>
                          ) : (
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() =>
                                apiCall(
                                  '/api/v1/pro/membership/accept-terms',
                                  'POST',
                                  { termsVersionId: membership.latestTerms?.id },
                                  'Terms acceptance recorded (no online payment charged).',
                                )
                              }
                            >
                              Acknowledge Terms
                            </Button>
                          )}
                        </div>
                        {membership.acceptances.length > 0 ? (
                          <div className="border-t border-[#EDF1F6] pt-2 text-xs text-[#4A5C75]">
                            {membership.acceptances.map((a) => (
                              <p key={a.id}>
                                Accepted <strong>{a.termsVersion.version}</strong> on {new Date(a.acceptedAt).toLocaleString()}
                              </p>
                            ))}
                          </div>
                        ) : null}
                      </div>
                    ) : null}
                  </Card>
                ) : null}

                {tab === 'support' ? (
                  <div className="space-y-4">
                    <Card className="space-y-3">
                      <h2 className="text-base font-bold">Open a Support Case</h2>
                      <form
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const ok = await apiCall('/api/v1/support/cases', 'POST', { subject: caseSubject, description: caseDesc }, 'Support case opened.');
                          if (ok) {
                            setCaseSubject('');
                            setCaseDesc('');
                          }
                        }}
                        className="space-y-3"
                      >
                        <Input required placeholder="Subject" value={caseSubject} onChange={(e) => setCaseSubject(e.target.value)} />
                        <textarea required minLength={10} rows={3} placeholder="Describe your question..." value={caseDesc} onChange={(e) => setCaseDesc(e.target.value)} className="w-full rounded-md border border-[#D9E1EC] bg-white px-3.5 py-2 text-sm" />
                        <Button type="submit" variant="primary">Submit Case</Button>
                      </form>
                    </Card>
                    <Card className="space-y-2">
                      <h2 className="text-base font-bold">Your Cases</h2>
                      {cases.length === 0 ? <p className="text-sm text-[#4A5C75]">No support cases yet.</p> : cases.map((c) => (
                        <div key={c.id} className="flex items-center justify-between rounded-lg border border-[#EDF1F6] p-3">
                          <span className="text-sm font-semibold">{c.subject}</span>
                          <Badge variant="blue">{c.status}</Badge>
                        </div>
                      ))}
                    </Card>
                  </div>
                ) : null}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      )}

      <SiteFooter />
    </div>
  );
}
