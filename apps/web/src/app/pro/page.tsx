'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { Badge, Button, Card, Input, buttonVariants } from '@remotehaya/ui';
import {
  LayoutDashboard,
  User,
  Eye,
  CalendarClock,
  Briefcase,
  Scale,
  LifeBuoy,
  LogOut,
  CheckCircle2,
  ShieldAlert,
  ArrowRight,
  Clock,
  ExternalLink,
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
  status: string;
  isPublic: boolean;
  indexOptIn: boolean;
  profileViews: number;
  availability: { status: string; hoursPerWeek: number | null; workingHours: string | null } | null;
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
  { id: 'profile', label: 'My Profile', icon: User },
  { id: 'visibility', label: 'Visibility & Availability', icon: Eye },
  { id: 'interviews', label: 'Interviews', icon: CalendarClock },
  { id: 'employment', label: 'Employment', icon: Briefcase },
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

  const [headline, setHeadline] = React.useState('');
  const [summary, setSummary] = React.useState('');
  const [availStatus, setAvailStatus] = React.useState('AVAILABLE_NOW');
  const [hoursPerWeek, setHoursPerWeek] = React.useState(40);
  const [caseSubject, setCaseSubject] = React.useState('');
  const [caseDesc, setCaseDesc] = React.useState('');

  function notify(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  }

  const loadAll = React.useCallback(async () => {
    try {
      const meRes = await fetch(`${API_URL}/api/v1/auth/me`, { credentials: 'include' });
      if (!meRes.ok) return;
      const user = (await meRes.json()) as { email: string; role: string };
      setEmail(user.email);

      const [pRes, cRes] = await Promise.all([
        fetch(`${API_URL}/api/v1/pro/profile`, { credentials: 'include' }),
        fetch(`${API_URL}/api/v1/support/cases`, { credentials: 'include' }),
      ]);
      if (pRes.ok) {
        const p = (await pRes.json()) as ProProfileResponse;
        setProfile(p);
        setHeadline(p.headline ?? '');
        setSummary(p.summary ?? '');
        setAvailStatus(p.availability?.status ?? 'AVAILABLE_NOW');
        setHoursPerWeek(p.availability?.hoursPerWeek ?? 40);
      }
      if (cRes.ok) setCases((await cRes.json()) as SupportCaseRow[]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    void loadAll();
  }, [loadAll]);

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
      body: JSON.stringify({ headline, summary }),
    });
    if (res.ok) {
      const data = (await res.json()) as { revisionCreated?: boolean };
      notify(
        data.revisionCreated
          ? 'Revision submitted for review — your approved profile stays live.'
          : 'Profile saved.',
      );
      void loadAll();
    }
  }

  async function toggleVisibility(isPublic: boolean, indexOptIn: boolean) {
    const res = await fetch(`${API_URL}/api/v1/pro/visibility`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': getCsrf() },
      body: JSON.stringify({ isPublic, indexOptIn }),
    });
    if (res.ok) {
      notify('Visibility updated.');
      void loadAll();
    }
  }

  async function saveAvailability(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`${API_URL}/api/v1/pro/availability`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': getCsrf() },
      body: JSON.stringify({ status: availStatus, hoursPerWeek: Number(hoursPerWeek) }),
    });
    if (res.ok) {
      notify('Availability saved.');
      void loadAll();
    }
  }

  async function respondInterview(id: string, status: string) {
    const res = await fetch(`${API_URL}/api/v1/interviews/${id}/status`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': getCsrf() },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      notify(`Interview marked ${status}.`);
      void loadAll();
    } else {
      notify('Could not update interview (may overlap an accepted slot).');
    }
  }

  async function submitCase(e: React.FormEvent) {
    e.preventDefault();
    const res = await fetch(`${API_URL}/api/v1/support/cases`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': getCsrf() },
      body: JSON.stringify({ subject: caseSubject, description: caseDesc }),
    });
    if (res.ok) {
      setCaseSubject('');
      setCaseDesc('');
      notify('Support case opened.');
      void loadAll();
    }
  }

  const pendingInvites = profile?.interviewRequests.filter((i) => i.status === 'PENDING') ?? [];
  const upcoming = profile?.interviewRequests.filter((i) => i.status === 'ACCEPTED') ?? [];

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
            <p className="text-sm text-[#4A5C75]">Sign in to manage your profile, visibility, availability, and interview invitations.</p>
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
          <aside className="w-full shrink-0 lg:w-60">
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
                      <Card className="p-5"><p className="text-xs font-semibold text-[#5D6F87]">Profile Views</p><p className="mt-2 text-3xl font-bold">{profile.profileViews}</p></Card>
                      <Card className="p-5"><p className="text-xs font-semibold text-[#5D6F87]">Pending Invites</p><p className="mt-2 text-3xl font-bold">{pendingInvites.length}</p></Card>
                      <Card className="p-5"><p className="text-xs font-semibold text-[#5D6F87]">Upcoming Interviews</p><p className="mt-2 text-3xl font-bold">{upcoming.length}</p></Card>
                      <Card className="p-5"><p className="text-xs font-semibold text-[#5D6F87]">Visibility</p><p className="mt-2 text-xl font-bold">{profile.isPublic ? 'Public' : 'Private'}</p></Card>
                    </div>

                    {pendingInvites.length > 0 ? (
                      <Card className="space-y-3">
                        <h2 className="text-base font-bold">Interview Invitations Requiring Action</h2>
                        {pendingInvites.map((iv) => (
                          <div key={iv.id} className="flex flex-col justify-between gap-3 rounded-xl border border-[#D9E1EC] p-4 sm:flex-row sm:items-center">
                            <div>
                              <p className="text-sm font-bold">{iv.employer.companyName}</p>
                              <p className="text-xs text-[#4A5C75]">{new Date(iv.startsAtUtc).toLocaleString()} ({iv.professionalTimezone}) · {iv.durationMinutes} min</p>
                            </div>
                            <div className="flex flex-wrap gap-2">
                              <Button variant="primary" size="sm" onClick={() => respondInterview(iv.id, 'ACCEPTED')}>Accept</Button>
                              <Button variant="secondary" size="sm" onClick={() => respondInterview(iv.id, 'RESCHEDULE_REQUESTED')}>Reschedule</Button>
                              <Button variant="ghost" size="sm" onClick={() => respondInterview(iv.id, 'DECLINED')}>Decline</Button>
                            </div>
                          </div>
                        ))}
                      </Card>
                    ) : (
                      <Card>
                        <h2 className="text-base font-bold">No pending interview invitations</h2>
                        <p className="mt-1 text-sm text-[#4A5C75]">Keep your availability and profile up to date so verified companies can discover you.</p>
                      </Card>
                    )}
                  </>
                ) : null}

                {tab === 'profile' ? (
                  <Card className="space-y-4">
                    <div>
                      <h2 className="text-lg font-bold">Edit Profile</h2>
                      <p className="text-xs text-[#4A5C75]">Edits to an approved profile create a pending revision while your last approved version stays live.</p>
                    </div>
                    <form onSubmit={saveProfile} className="space-y-4">
                      <div>
                        <label className="mb-1 block text-xs font-semibold">Headline (Public)</label>
                        <Input value={headline} onChange={(e) => setHeadline(e.target.value)} />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-semibold">Professional Summary (Public)</label>
                        <textarea rows={4} value={summary} onChange={(e) => setSummary(e.target.value)} className="w-full rounded-md border border-[#D9E1EC] bg-white px-3.5 py-2 text-sm" />
                      </div>
                      <Button type="submit" variant="primary">Save Changes</Button>
                    </form>
                  </Card>
                ) : null}

                {tab === 'visibility' ? (
                  <div className="space-y-4">
                    <Card className="space-y-3">
                      <h2 className="text-lg font-bold">Profile Visibility</h2>
                      <div className="flex flex-wrap gap-3">
                        <Button variant={profile.isPublic ? 'primary' : 'secondary'} size="sm" onClick={() => toggleVisibility(true, true)}>Public &amp; Searchable</Button>
                        <Button variant={!profile.isPublic ? 'primary' : 'secondary'} size="sm" onClick={() => toggleVisibility(false, false)}>Private (Hidden)</Button>
                      </div>
                    </Card>
                    <Card className="space-y-3">
                      <h2 className="text-lg font-bold">Availability</h2>
                      <form onSubmit={saveAvailability} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <select value={availStatus} onChange={(e) => setAvailStatus(e.target.value)} className="h-11 rounded-md border border-[#D9E1EC] bg-white px-3 text-sm">
                          <option value="AVAILABLE_NOW">Available Now</option>
                          <option value="AVAILABLE_SOON">Available Soon</option>
                          <option value="OPEN_TO_OFFERS">Open to Offers</option>
                          <option value="NOT_AVAILABLE">Not Available</option>
                        </select>
                        <Input type="number" min={1} max={80} value={hoursPerWeek} onChange={(e) => setHoursPerWeek(Number(e.target.value))} />
                        <Button type="submit" variant="primary">Save Availability</Button>
                      </form>
                    </Card>
                  </div>
                ) : null}

                {tab === 'interviews' ? (
                  <Card className="space-y-3">
                    <h2 className="text-lg font-bold">All Interview Invitations</h2>
                    {profile.interviewRequests.length === 0 ? (
                      <p className="text-sm text-[#4A5C75]">No interview requests yet.</p>
                    ) : (
                      profile.interviewRequests.map((iv) => (
                        <div key={iv.id} className="flex flex-col justify-between gap-2 rounded-lg border border-[#EDF1F6] p-3 sm:flex-row sm:items-center">
                          <div>
                            <p className="text-sm font-bold">{iv.employer.companyName}</p>
                            <p className="text-xs text-[#4A5C75]">{new Date(iv.startsAtUtc).toLocaleString()} ({iv.professionalTimezone}) · {iv.format}</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={iv.status === 'ACCEPTED' ? 'success' : 'blue'}>{iv.status}</Badge>
                            {iv.status === 'PENDING' ? (
                              <Button variant="primary" size="sm" onClick={() => respondInterview(iv.id, 'ACCEPTED')}>Accept</Button>
                            ) : null}
                          </div>
                        </div>
                      ))
                    )}
                  </Card>
                ) : null}

                {tab === 'employment' ? (
                  <Card className="space-y-3">
                    <h2 className="text-lg font-bold">Employment History</h2>
                    {profile.employmentRecords.length === 0 ? (
                      <p className="text-sm text-[#4A5C75]">No employment records yet. After a hire ends, you remain listed and control your availability.</p>
                    ) : (
                      profile.employmentRecords.map((er) => (
                        <div key={er.id} className="flex items-center justify-between rounded-lg border border-[#EDF1F6] p-3">
                          <div>
                            <p className="text-sm font-bold">{er.roleTitle} — {er.employer.companyName}</p>
                            <p className="text-xs text-[#4A5C75]">Started {er.startedAt.slice(0, 10)}</p>
                          </div>
                          <Badge variant="success">{er.status}</Badge>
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
                        <p className="font-semibold">Fee Status: Not yet active (`PAYMENTS_ENABLED=false`)</p>
                        <p className="mt-0.5 text-xs">No fee collection, payroll, or payout processing is active. RemoteHaya is not your legal employer.</p>
                      </div>
                    </div>
                    <div className="rounded-xl border border-[#D9E1EC] p-4 text-sm">
                      <p className="font-bold">Illustrative Example (Not Active)</p>
                      <div className="mt-2 grid grid-cols-3 gap-2 text-xs">
                        <div className="rounded bg-[#F5F7FA] p-2"><p className="text-[#5D6F87]">Agreed</p><p className="font-bold">$1,000</p></div>
                        <div className="rounded bg-[#F5F7FA] p-2"><p className="text-[#5D6F87]">Illustrative 5%</p><p className="font-bold">$50</p></div>
                        <div className="rounded bg-[#F5F7FA] p-2"><p className="text-[#5D6F87]">Illustrative Net</p><p className="font-bold">$950</p></div>
                      </div>
                    </div>
                  </Card>
                ) : null}

                {tab === 'support' ? (
                  <div className="space-y-4">
                    <Card className="space-y-3">
                      <h2 className="text-base font-bold">Open a Support Case</h2>
                      <form onSubmit={submitCase} className="space-y-3">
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
