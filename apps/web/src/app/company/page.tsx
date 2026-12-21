'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { LAUNCH_CATEGORIES } from '@remotehaya/shared';
import { Avatar, Badge, Button, Card, Input, buttonVariants } from '@remotehaya/ui';
import {
  LayoutDashboard,
  Search,
  Bookmark,
  CalendarClock,
  GitBranch,
  Briefcase,
  Building2,
  LifeBuoy,
  CheckCircle2,
  LogOut,
  ShieldAlert,
  Plus,
  Trash2,
  ArrowRight,
  Globe2,
  X,
} from 'lucide-react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

function getCsrf(): string {
  const m = document.cookie.match(/(?:^|; )rh_csrf=([^;]+)/);
  return m?.[1] ? decodeURIComponent(m[1]) : '';
}

interface TalentItem {
  id: string;
  slug: string;
  displayName: string;
  headline: string | null;
  country: string;
  timezone: string;
  yearsExperience: number | null;
  skills: Array<{ skill: { slug: string; name: string } }>;
  availability: { status: string } | null;
}

interface ShortlistItem {
  id: string;
  profileId: string;
  note: string | null;
  profile: TalentItem;
}

interface Shortlist {
  id: string;
  name: string;
  items: ShortlistItem[];
}

interface InterviewRow {
  id: string;
  startsAtUtc: string;
  durationMinutes: number;
  employerTimezone: string;
  professionalTimezone: string;
  format: string;
  status: string;
  message: string | null;
  profile: { id: string; slug: string; displayName: string; headline: string | null };
}

interface PipelineRow {
  id: string;
  profileId: string;
  stage: string;
  note: string | null;
  profile: { id: string; slug: string; displayName: string; headline: string | null };
}

interface HireRow {
  id: string;
  roleTitle: string;
  status: string;
  startedAt: string;
  profile: { slug: string; displayName: string };
}

interface SupportCaseRow {
  id: string;
  subject: string;
  description: string;
  status: string;
  createdAt: string;
}

interface OverviewResponse {
  id: string;
  companyName: string;
  website: string;
  registrationCountry: string;
  businessEmail: string;
  representativeName: string;
  representativeRole: string;
  industry: string;
  description: string;
  status: string;
  stats: {
    savedProfiles: number;
    pendingRequests: number;
    upcomingInterviews: number;
    activeHires: number;
    pipelineEntries: number;
  };
  suggestedProfiles: TalentItem[];
}

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'talent', label: 'Find Talent', icon: Search },
  { id: 'saved', label: 'Saved Talent', icon: Bookmark },
  { id: 'interviews', label: 'Interviews', icon: CalendarClock },
  { id: 'pipeline', label: 'Hiring Pipeline', icon: GitBranch },
  { id: 'hires', label: 'Active Hires', icon: Briefcase },
  { id: 'profile', label: 'Company Profile', icon: Building2 },
  { id: 'support', label: 'Support', icon: LifeBuoy },
] as const;

type TabId = (typeof NAV_ITEMS)[number]['id'];

export default function CompanyDashboardPage() {
  const [tab, setTab] = React.useState<TabId>('overview');
  const [loading, setLoading] = React.useState(true);
  const [email, setEmail] = React.useState<string | null>(null);
  const [overview, setOverview] = React.useState<OverviewResponse | null>(null);
  const [talent, setTalent] = React.useState<TalentItem[]>([]);
  const [searchQ, setSearchQ] = React.useState('');
  const [searchCategory, setSearchCategory] = React.useState('');
  const [searchAvailability, setSearchAvailability] = React.useState('');
  const [searchTimezone, setSearchTimezone] = React.useState('');
  const [overviewFilterQ, setOverviewFilterQ] = React.useState('');
  const [shortlists, setShortlists] = React.useState<Shortlist[]>([]);
  const [interviews, setInterviews] = React.useState<InterviewRow[]>([]);
  const [pipeline, setPipeline] = React.useState<PipelineRow[]>([]);
  const [hires, setHires] = React.useState<HireRow[]>([]);
  const [cases, setCases] = React.useState<SupportCaseRow[]>([]);
  const [toast, setToast] = React.useState<string | null>(null);

  // Forms
  const [newShortlistName, setNewShortlistName] = React.useState('');
  const [interviewTarget, setInterviewTarget] = React.useState<TalentItem | null>(null);
  const [interviewDate, setInterviewDate] = React.useState('2026-12-28T10:00');
  const [interviewDuration, setInterviewDuration] = React.useState(30);
  const [interviewFormat, setInterviewFormat] = React.useState('VIDEO');
  const [interviewMessage, setInterviewMessage] = React.useState('');
  const [caseSubject, setCaseSubject] = React.useState('');
  const [caseDesc, setCaseDesc] = React.useState('');
  const [hireForm, setHireForm] = React.useState({ profileId: '', roleTitle: '', startedAt: '2027-01-05' });

  function notify(msg: string) {
    setToast(msg);
    window.setTimeout(() => setToast(null), 3500);
  }

  const loadAll = React.useCallback(async () => {
    try {
      const meRes = await fetch(`${API_URL}/api/v1/auth/me`, { credentials: 'include' });
      if (!meRes.ok) {
        setLoading(false);
        return;
      }
      const user = (await meRes.json()) as { email: string; role: string; employerStatus?: string };
      setEmail(user.email);

      const [ovRes, talRes, caseRes] = await Promise.all([
        fetch(`${API_URL}/api/v1/company/overview`, { credentials: 'include' }),
        fetch(`${API_URL}/api/v1/talent?limit=24`),
        fetch(`${API_URL}/api/v1/support/cases`, { credentials: 'include' }),
      ]);

      if (ovRes.ok) {
        const ov = (await ovRes.json()) as OverviewResponse;
        setOverview(ov);
        if (ov.status === 'VERIFIED') {
          const [slRes, ivRes, plRes, hRes] = await Promise.all([
            fetch(`${API_URL}/api/v1/company/shortlists`, { credentials: 'include' }),
            fetch(`${API_URL}/api/v1/company/interviews`, { credentials: 'include' }),
            fetch(`${API_URL}/api/v1/company/pipeline`, { credentials: 'include' }),
            fetch(`${API_URL}/api/v1/company/hires`, { credentials: 'include' }),
          ]);
          if (slRes.ok) setShortlists((await slRes.json()) as Shortlist[]);
          if (ivRes.ok) setInterviews((await ivRes.json()) as InterviewRow[]);
          if (plRes.ok) setPipeline((await plRes.json()) as PipelineRow[]);
          if (hRes.ok) setHires((await hRes.json()) as HireRow[]);
        }
      }
      if (talRes.ok) {
        const td = (await talRes.json()) as { items: TalentItem[] };
        setTalent(td.items);
      }
      if (caseRes.ok) setCases((await caseRes.json()) as SupportCaseRow[]);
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

  const savedProfileIds = React.useMemo(() => {
    const ids = new Set<string>();
    for (const sl of shortlists) {
      for (const item of sl.items) ids.add(item.profileId);
    }
    return ids;
  }, [shortlists]);

  // Live search while typing in Find Talent tab
  React.useEffect(() => {
    if (tab !== 'talent') return;
    const timer = window.setTimeout(async () => {
      const qs = new URLSearchParams({ limit: '24' });
      if (searchQ.trim()) qs.set('q', searchQ.trim());
      if (searchCategory) qs.set('category', searchCategory);
      if (searchAvailability) qs.set('availability', searchAvailability);
      if (searchTimezone.trim()) qs.set('timezone', searchTimezone.trim());
      const res = await fetch(`${API_URL}/api/v1/talent?${qs.toString()}`);
      if (res.ok) {
        const td = (await res.json()) as { items: TalentItem[] };
        setTalent(td.items);
      }
    }, 200);
    return () => window.clearTimeout(timer);
  }, [tab, searchQ, searchCategory, searchAvailability, searchTimezone]);

  async function createShortlist(e: React.FormEvent) {
    e.preventDefault();
    if (!newShortlistName.trim()) return;
    const res = await fetch(`${API_URL}/api/v1/company/shortlists`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': getCsrf() },
      body: JSON.stringify({ name: newShortlistName.trim() }),
    });
    if (res.ok) {
      setNewShortlistName('');
      notify('Shortlist created.');
      void loadAll();
    }
  }

  async function saveToShortlist(profileId: string) {
    if (savedProfileIds.has(profileId)) {
      notify('Already saved in your shortlist.');
      return;
    }
    let targetId = shortlists[0]?.id;
    if (!targetId) {
      const createRes = await fetch(`${API_URL}/api/v1/company/shortlists`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'x-csrf-token': getCsrf() },
        body: JSON.stringify({ name: 'Saved Talent' }),
      });
      if (createRes.ok) {
        const created = (await createRes.json()) as { id: string };
        targetId = created.id;
      }
    }
    if (!targetId) return;
    const res = await fetch(`${API_URL}/api/v1/company/shortlists/${targetId}/items`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': getCsrf() },
      body: JSON.stringify({ profileId }),
    });
    if (res.ok) {
      notify('Saved to shortlist and added to Hiring Pipeline.');
      void loadAll();
    }
  }

  async function removeFromShortlist(shortlistId: string, profileId: string) {
    const res = await fetch(`${API_URL}/api/v1/company/shortlists/${shortlistId}/items/${profileId}`, {
      method: 'DELETE',
      credentials: 'include',
      headers: { 'x-csrf-token': getCsrf() },
    });
    if (res.ok) {
      notify('Removed from shortlist.');
      void loadAll();
    }
  }

  async function submitInterviewRequest(e: React.FormEvent) {
    e.preventDefault();
    if (!interviewTarget) return;
    const res = await fetch(`${API_URL}/api/v1/interviews`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': getCsrf() },
      body: JSON.stringify({
        profileId: interviewTarget.id,
        startsAtUtc: new Date(interviewDate).toISOString(),
        durationMinutes: Number(interviewDuration),
        employerTimezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
        format: interviewFormat,
        message: interviewMessage || undefined,
      }),
    });
    if (res.ok) {
      notify(`Interview requested with ${interviewTarget.displayName}!`);
      setInterviewTarget(null);
      setInterviewMessage('');
      void loadAll();
      setTab('interviews');
    } else {
      notify('Could not schedule interview — check fields and try again.');
    }
  }

  async function updateInterviewStatus(id: string, status: string) {
    const res = await fetch(`${API_URL}/api/v1/interviews/${id}/status`, {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': getCsrf() },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      notify(`Interview marked ${status}.`);
      void loadAll();
    }
  }

  async function updatePipelineStage(profileId: string, stage: string) {
    const res = await fetch(`${API_URL}/api/v1/company/pipeline`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': getCsrf() },
      body: JSON.stringify({ profileId, stage }),
    });
    if (res.ok) {
      notify(`Pipeline stage updated to ${stage}.`);
      void loadAll();
    } else {
      notify('Transition not allowed from the current stage.');
    }
  }

  async function submitHire(e: React.FormEvent) {
    e.preventDefault();
    if (!hireForm.profileId || !hireForm.roleTitle) return;
    const res = await fetch(`${API_URL}/api/v1/company/hires`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', 'x-csrf-token': getCsrf() },
      body: JSON.stringify(hireForm),
    });
    if (res.ok) {
      setHireForm({ profileId: '', roleTitle: '', startedAt: '2027-01-05' });
      notify('Hire recorded!');
      void loadAll();
      setTab('hires');
    }
  }

  async function submitSupportCase(e: React.FormEvent) {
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
          Loading employer workspace...
        </main>
      ) : !email || !overview ? (
        <main className="mx-auto flex w-full max-w-2xl flex-1 items-center px-4 py-14">
          <Card className="w-full space-y-4 p-8">
            <h1 className="text-2xl font-bold">Employer workspace</h1>
            <p className="text-sm text-[#4A5C75]">
              Sign in as a verified company to search talent, save shortlists, request interviews, and manage hires.
            </p>
            <p className="rounded-lg bg-[#EEF4FC] p-3 text-xs text-[#17345C]">
              Demo verified employer: <code>hiring@northwind-demo.example.com</code> / <code>EmployerPass!2026</code>
            </p>
            <Link href="/sign-in" className={buttonVariants({ variant: 'primary', size: 'md' })}>
              Sign In
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Card>
        </main>
      ) : (
        <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-6 px-4 py-8 sm:px-6 lg:flex-row">
          {/* Left Navigation Sidebar */}
          <aside className="w-full shrink-0 lg:w-60">
            <div className="rounded-2xl border border-[#D9E1EC] bg-white p-3 shadow-sm">
              <div className="mb-3 border-b border-[#EDF1F6] px-2 pb-3">
                <p className="truncate text-sm font-bold text-[#17345C]">{overview.companyName}</p>
                <Badge variant={overview.status === 'VERIFIED' ? 'success' : 'accent'} className="mt-1.5">
                  {overview.status === 'VERIFIED' ? (
                    <>
                      <CheckCircle2 className="h-3 w-3" />
                      Verified
                    </>
                  ) : (
                    <>
                      <ShieldAlert className="h-3 w-3" />
                      {overview.status}
                    </>
                  )}
                </Badge>
              </div>
              <nav aria-label="Employer dashboard navigation" className="flex gap-1 overflow-x-auto lg:flex-col">
                {NAV_ITEMS.map((item) => {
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
                        <motion.span
                          layoutId="company-nav-pill"
                          transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                          className="absolute inset-0 rounded-lg bg-[#1456B8]"
                        />
                      ) : null}
                      <Icon className="relative z-10 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="relative z-10">{item.label}</span>
                    </button>
                  );
                })}
              </nav>
              <div className="mt-3 hidden border-t border-[#EDF1F6] pt-3 lg:block">
                <Button variant="ghost" size="sm" onClick={signOut} className="w-full justify-start text-xs">
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </Button>
              </div>
            </div>
          </aside>

          {/* Main Dashboard Area */}
          <main className="min-w-0 flex-1 space-y-6">
            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.22 }}
                className="space-y-6"
              >
                {tab === 'overview' ? (
                  <>
                    <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                      <Card className="p-5">
                        <p className="text-xs font-semibold text-[#5D6F87]">Saved Profiles</p>
                        <p className="mt-2 text-3xl font-bold">{overview.stats.savedProfiles}</p>
                      </Card>
                      <Card className="p-5">
                        <p className="text-xs font-semibold text-[#5D6F87]">Pending Requests</p>
                        <p className="mt-2 text-3xl font-bold">{overview.stats.pendingRequests}</p>
                      </Card>
                      <Card className="p-5">
                        <p className="text-xs font-semibold text-[#5D6F87]">Upcoming Interviews</p>
                        <p className="mt-2 text-3xl font-bold">{overview.stats.upcomingInterviews}</p>
                      </Card>
                      <Card className="p-5">
                        <p className="text-xs font-semibold text-[#5D6F87]">Active Hires</p>
                        <p className="mt-2 text-3xl font-bold">{overview.stats.activeHires}</p>
                      </Card>
                    </div>

                    <Card className="space-y-4">
                      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-center">
                        <div>
                          <h2 className="text-lg font-bold">Suggested Approved Professionals</h2>
                          <p className="text-xs text-[#4A5C75]">Free employer access — save to a shortlist or schedule an interview directly.</p>
                        </div>
                        <div className="flex gap-2">
                          <Input
                            value={overviewFilterQ}
                            onChange={(e) => setOverviewFilterQ(e.target.value)}
                            placeholder="Filter suggested..."
                            className="h-9 w-44 text-xs"
                          />
                          <Button variant="secondary" size="sm" onClick={() => setTab('talent')}>
                            View all talent
                          </Button>
                        </div>
                      </div>
                      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {overview.suggestedProfiles
                          .filter((p) => {
                            const needle = overviewFilterQ.trim().toLowerCase();
                            if (!needle) return true;
                            return (
                              p.displayName.toLowerCase().includes(needle) ||
                              (p.headline ?? '').toLowerCase().includes(needle) ||
                              p.timezone.toLowerCase().includes(needle) ||
                              p.skills.some((s) => s.skill.name.toLowerCase().includes(needle))
                            );
                          })
                          .map((p) => {
                            const isSaved = savedProfileIds.has(p.id);
                            return (
                          <div key={p.id} className="flex flex-col justify-between rounded-xl border border-[#D9E1EC] bg-[#F5F7FA]/50 p-4">
                            <div>
                              <div className="flex items-center gap-2.5">
                                <Avatar name={p.displayName} size="sm" />
                                <div className="min-w-0">
                                  <p className="truncate text-sm font-bold">{p.displayName}</p>
                                  <p className="truncate text-xs text-[#1456B8]">{p.headline}</p>
                                </div>
                              </div>
                              <p className="mt-2 inline-flex items-center gap-1 text-xs text-[#5D6F87]">
                                <Globe2 className="h-3 w-3" /> {p.country} · {p.timezone}
                              </p>
                            </div>
                            {overview.status === 'VERIFIED' ? (
                              <div className="mt-4 flex gap-2">
                                <Button
                                  variant={isSaved ? 'ghost' : 'secondary'}
                                  size="sm"
                                  className={`flex-1 text-xs ${isSaved ? 'border border-[#BBF7D0] bg-[#ECFDF3] text-[#166534] hover:bg-[#ECFDF3]' : ''}`}
                                  onClick={() => saveToShortlist(p.id)}
                                >
                                  {isSaved ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                                  {isSaved ? 'Saved' : 'Save'}
                                </Button>
                                <Button variant="primary" size="sm" className="flex-1 text-xs" onClick={() => setInterviewTarget(p)}>
                                  Schedule Interview
                                </Button>
                              </div>
                            ) : null}
                          </div>
                            );
                          })}
                      </div>
                    </Card>
                  </>
                ) : null}

                {tab === 'talent' ? (
                  <Card className="space-y-5">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                      <div className="relative lg:col-span-2">
                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5D6F87]" />
                        <Input
                          value={searchQ}
                          onChange={(e) => setSearchQ(e.target.value)}
                          placeholder="Type to search instantly..."
                          className="pl-9"
                        />
                      </div>
                      <select
                        value={searchCategory}
                        onChange={(e) => setSearchCategory(e.target.value)}
                        className="h-11 rounded-md border border-[#D9E1EC] bg-white px-3 text-sm"
                      >
                        <option value="">All categories</option>
                        {LAUNCH_CATEGORIES.map((c) => (
                          <option key={c.slug} value={c.slug}>{c.name}</option>
                        ))}
                      </select>
                      <select
                        value={searchAvailability}
                        onChange={(e) => setSearchAvailability(e.target.value)}
                        className="h-11 rounded-md border border-[#D9E1EC] bg-white px-3 text-sm"
                      >
                        <option value="">Any availability</option>
                        <option value="AVAILABLE_NOW">Available now</option>
                        <option value="AVAILABLE_SOON">Available soon</option>
                        <option value="OPEN_TO_OFFERS">Open to offers</option>
                      </select>
                      <Input
                        value={searchTimezone}
                        onChange={(e) => setSearchTimezone(e.target.value)}
                        placeholder="Time zone..."
                      />
                    </div>
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                      {talent.map((p) => {
                        const isSaved = savedProfileIds.has(p.id);
                        return (
                        <div key={p.id} className="flex flex-col justify-between rounded-xl border border-[#D9E1EC] p-4">
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-3">
                                <Avatar name={p.displayName} size="sm" />
                                <div>
                                  <Link href={`/talent/${p.slug}`} className="text-sm font-bold text-[#17345C] hover:text-[#1456B8]">
                                    {p.displayName}
                                  </Link>
                                  <p className="text-xs text-[#1456B8]">{p.headline}</p>
                                </div>
                              </div>
                              <Badge variant="neutral">{p.country}</Badge>
                            </div>
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {p.skills.slice(0, 4).map((s) => (
                                <Badge key={s.skill.slug} variant="neutral">{s.skill.name}</Badge>
                              ))}
                            </div>
                          </div>
                          {overview.status === 'VERIFIED' ? (
                            <div className="mt-4 flex gap-2 border-t border-[#EDF1F6] pt-3">
                              <Button
                                variant={isSaved ? 'ghost' : 'secondary'}
                                size="sm"
                                className={isSaved ? 'border border-[#BBF7D0] bg-[#ECFDF3] text-[#166534] hover:bg-[#ECFDF3]' : ''}
                                onClick={() => saveToShortlist(p.id)}
                              >
                                {isSaved ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                                {isSaved ? 'Saved' : 'Save to Shortlist'}
                              </Button>
                              <Button variant="primary" size="sm" onClick={() => setInterviewTarget(p)}>
                                Schedule Interview
                              </Button>
                            </div>
                          ) : (
                            <p className="mt-3 text-xs text-[#854D0E]">Verify your company to save or schedule interviews.</p>
                          )}
                        </div>
                        );
                      })}
                    </div>
                  </Card>
                ) : null}

                {tab === 'saved' ? (
                  <div className="space-y-4">
                    <Card>
                      <form onSubmit={createShortlist} className="flex flex-col gap-2 sm:flex-row">
                        <Input value={newShortlistName} onChange={(e) => setNewShortlistName(e.target.value)} placeholder="New shortlist name (e.g. Q2 Design Candidates)" />
                        <Button type="submit" variant="primary"><Plus className="h-4 w-4" /> Create Shortlist</Button>
                      </form>
                    </Card>
                    {shortlists.map((sl) => (
                      <Card key={sl.id} className="space-y-3">
                        <div className="flex items-center justify-between">
                          <h2 className="text-base font-bold">{sl.name}</h2>
                          <Badge variant="blue">{sl.items.length} saved</Badge>
                        </div>
                        {sl.items.length === 0 ? (
                          <p className="text-xs text-[#5D6F87]">No profiles saved in this shortlist yet.</p>
                        ) : (
                          <div className="space-y-2">
                            {sl.items.map((item) => (
                              <div key={item.id} className="flex flex-col justify-between gap-2 rounded-lg border border-[#EDF1F6] p-3 sm:flex-row sm:items-center">
                                <div>
                                  <Link href={`/talent/${item.profile.slug}`} className="text-sm font-semibold hover:text-[#1456B8]">
                                    {item.profile.displayName}
                                  </Link>
                                  <p className="text-xs text-[#4A5C75]">{item.profile.headline}</p>
                                </div>
                                <div className="flex gap-2">
                                  <Button variant="primary" size="sm" onClick={() => setInterviewTarget(item.profile)}>Request Interview</Button>
                                  <Button variant="ghost" size="sm" onClick={() => removeFromShortlist(sl.id, item.profileId)} aria-label="Remove from shortlist">
                                    <Trash2 className="h-4 w-4 text-[#991B1B]" />
                                  </Button>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </Card>
                    ))}
                  </div>
                ) : null}

                {tab === 'interviews' ? (
                  <Card className="space-y-4">
                    <h2 className="text-lg font-bold">Interview Requests</h2>
                    {interviews.length === 0 ? (
                      <p className="text-sm text-[#4A5C75]">No interview requests yet. Select a professional in Find Talent to request one.</p>
                    ) : (
                      <div className="space-y-3">
                        {interviews.map((iv) => (
                          <div key={iv.id} className="flex flex-col justify-between gap-3 rounded-xl border border-[#D9E1EC] p-4 sm:flex-row sm:items-center">
                            <div>
                              <p className="text-sm font-bold">{iv.profile.displayName}</p>
                              <p className="text-xs text-[#4A5C75]">
                                {new Date(iv.startsAtUtc).toLocaleString()} ({iv.employerTimezone}) · {iv.durationMinutes} min · {iv.format}
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant={iv.status === 'ACCEPTED' ? 'success' : iv.status === 'DECLINED' ? 'danger' : 'blue'}>
                                {iv.status}
                              </Badge>
                              {iv.status === 'ACCEPTED' ? (
                                <Button variant="secondary" size="sm" onClick={() => updateInterviewStatus(iv.id, 'COMPLETED')}>
                                  Mark Completed
                                </Button>
                              ) : null}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                ) : null}

                {tab === 'pipeline' ? (
                  <Card className="space-y-4">
                    <h2 className="text-lg font-bold">Hiring Pipeline</h2>
                    {pipeline.length === 0 ? (
                      <p className="text-sm text-[#4A5C75]">Save a professional to a shortlist to start tracking them in your pipeline.</p>
                    ) : (
                      <div className="space-y-3">
                        {pipeline.map((entry) => (
                          <div key={entry.id} className="flex flex-col justify-between gap-3 rounded-xl border border-[#D9E1EC] p-4 sm:flex-row sm:items-center">
                            <div>
                              <p className="text-sm font-bold">{entry.profile.displayName}</p>
                              <p className="text-xs text-[#4A5C75]">{entry.profile.headline}</p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant="blue">{entry.stage}</Badge>
                              <select
                                aria-label={`Update stage for ${entry.profile.displayName}`}
                                value={entry.stage}
                                onChange={(e) => updatePipelineStage(entry.profileId, e.target.value)}
                                className="h-9 rounded-md border border-[#D9E1EC] bg-white px-2.5 text-xs font-medium"
                              >
                                <option value="DISCOVERED">DISCOVERED</option>
                                <option value="SHORTLISTED">SHORTLISTED</option>
                                <option value="INTERVIEW">INTERVIEW</option>
                                <option value="OFFER">OFFER</option>
                                <option value="HIRED">HIRED</option>
                                <option value="NOT_PROCEEDING">NOT_PROCEEDING</option>
                              </select>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </Card>
                ) : null}

                {tab === 'hires' ? (
                  <div className="space-y-4">
                    <Card className="space-y-3">
                      <h2 className="text-base font-bold">Record a Hiring Outcome</h2>
                      <form onSubmit={submitHire} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <select
                          required
                          value={hireForm.profileId}
                          onChange={(e) => setHireForm({ ...hireForm, profileId: e.target.value })}
                          className="h-11 rounded-md border border-[#D9E1EC] bg-white px-3 text-sm"
                        >
                          <option value="">Select professional...</option>
                          {talent.map((t) => (
                            <option key={t.id} value={t.id}>{t.displayName}</option>
                          ))}
                        </select>
                        <Input required placeholder="Role title" value={hireForm.roleTitle} onChange={(e) => setHireForm({ ...hireForm, roleTitle: e.target.value })} />
                        <Button type="submit" variant="primary">Record Hire</Button>
                      </form>
                    </Card>
                    <Card className="space-y-3">
                      <h2 className="text-base font-bold">Active Hires</h2>
                      {hires.length === 0 ? (
                        <p className="text-sm text-[#4A5C75]">No recorded hires yet.</p>
                      ) : (
                        hires.map((h) => (
                          <div key={h.id} className="flex items-center justify-between rounded-lg border border-[#EDF1F6] p-3">
                            <div>
                              <p className="text-sm font-bold">{h.profile.displayName}</p>
                              <p className="text-xs text-[#4A5C75]">{h.roleTitle} · Started {h.startedAt.slice(0, 10)}</p>
                            </div>
                            <Badge variant="success">{h.status}</Badge>
                          </div>
                        ))
                      )}
                    </Card>
                  </div>
                ) : null}

                {tab === 'profile' ? (
                  <Card className="space-y-3">
                    <h2 className="text-lg font-bold">Company Profile</h2>
                    <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                      <div><span className="text-xs font-semibold text-[#5D6F87]">Company</span><p>{overview.companyName}</p></div>
                      <div><span className="text-xs font-semibold text-[#5D6F87]">Website</span><p>{overview.website}</p></div>
                      <div><span className="text-xs font-semibold text-[#5D6F87]">Industry</span><p>{overview.industry}</p></div>
                      <div><span className="text-xs font-semibold text-[#5D6F87]">Country</span><p>{overview.registrationCountry}</p></div>
                      <div><span className="text-xs font-semibold text-[#5D6F87]">Representative</span><p>{overview.representativeName} ({overview.representativeRole})</p></div>
                      <div><span className="text-xs font-semibold text-[#5D6F87]">Business Email</span><p>{overview.businessEmail}</p></div>
                    </div>
                  </Card>
                ) : null}

                {tab === 'support' ? (
                  <div className="space-y-4">
                    <Card className="space-y-3">
                      <h2 className="text-base font-bold">Open a Support Case</h2>
                      <form onSubmit={submitSupportCase} className="space-y-3">
                        <Input required placeholder="Subject" value={caseSubject} onChange={(e) => setCaseSubject(e.target.value)} />
                        <textarea
                          required
                          minLength={10}
                          rows={3}
                          placeholder="Describe your question or issue..."
                          value={caseDesc}
                          onChange={(e) => setCaseDesc(e.target.value)}
                          className="w-full rounded-md border border-[#D9E1EC] bg-white px-3.5 py-2 text-sm"
                        />
                        <Button type="submit" variant="primary">Submit Support Case</Button>
                      </form>
                    </Card>
                    <Card className="space-y-3">
                      <h2 className="text-base font-bold">Your Cases</h2>
                      {cases.length === 0 ? (
                        <p className="text-sm text-[#4A5C75]">No support cases opened.</p>
                      ) : (
                        cases.map((c) => (
                          <div key={c.id} className="flex items-center justify-between rounded-lg border border-[#EDF1F6] p-3">
                            <div>
                              <p className="text-sm font-semibold">{c.subject}</p>
                              <p className="text-xs text-[#4A5C75]">{c.description}</p>
                            </div>
                            <Badge variant="blue">{c.status}</Badge>
                          </div>
                        ))
                      )}
                    </Card>
                  </div>
                ) : null}
              </motion.div>
            </AnimatePresence>
          </main>
        </div>
      )}

      {/* Request Interview Modal */}
      {interviewTarget ? (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-50 flex items-center justify-center bg-[#17345C]/40 p-4 backdrop-blur-sm">
          <Card className="w-full max-w-md space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold">Request Interview</h2>
              <button type="button" onClick={() => setInterviewTarget(null)} aria-label="Close modal">
                <X className="h-5 w-5 text-[#5D6F87]" />
              </button>
            </div>
            <p className="text-sm text-[#4A5C75]">Candidate: <strong>{interviewTarget.displayName}</strong> ({interviewTarget.timezone})</p>
            <form onSubmit={submitInterviewRequest} className="space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold">Date &amp; time (your local zone)</label>
                <Input type="datetime-local" required value={interviewDate} onChange={(e) => setInterviewDate(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">Duration (min)</label>
                  <Input type="number" min={15} max={180} value={interviewDuration} onChange={(e) => setInterviewDuration(Number(e.target.value))} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">Format</label>
                  <select value={interviewFormat} onChange={(e) => setInterviewFormat(e.target.value)} className="h-11 w-full rounded-md border border-[#D9E1EC] bg-white px-3 text-sm">
                    <option value="VIDEO">VIDEO</option>
                    <option value="PHONE">PHONE</option>
                    <option value="IN_PERSON">IN_PERSON</option>
                    <option value="OTHER">OTHER</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold">Message</label>
                <textarea rows={2} value={interviewMessage} onChange={(e) => setInterviewMessage(e.target.value)} placeholder="Introduce the role..." className="w-full rounded-md border border-[#D9E1EC] bg-white px-3 py-2 text-sm" />
              </div>
              <Button type="submit" variant="primary" className="w-full">Send Interview Request</Button>
            </form>
          </Card>
        </div>
      ) : null}

      <SiteFooter />
    </div>
  );
}
