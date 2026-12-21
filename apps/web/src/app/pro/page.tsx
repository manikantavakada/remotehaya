'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Badge, Button, Card, buttonVariants } from '@remotehaya/ui';
import {
  User,
  Briefcase,
  CheckCircle2,
  Eye,
  Clock,
  LogOut,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

interface MeResponse {
  id: string;
  email: string;
  role: string;
  profileId?: string | null;
}

interface ProfileResponse {
  displayName: string;
  headline: string | null;
  status: string;
  isPublic: boolean;
  country: string;
  timezone: string;
  profileViews: number;
  availability?: { status: string; hoursPerWeek: number | null } | null;
}

export default function ProDashboardPage() {
  const [me, setMe] = React.useState<MeResponse | null>(null);
  const [profile, setProfile] = React.useState<ProfileResponse | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch(`${API_URL}/api/v1/auth/me`, { credentials: 'include' });
        if (!res.ok) {
          if (active) setLoading(false);
          return;
        }
        const user = (await res.json()) as MeResponse;
        if (!active) return;
        setMe(user);

        if (user.role === 'PROFESSIONAL') {
          const pRes = await fetch(`${API_URL}/api/v1/pro/profile`, { credentials: 'include' });
          if (pRes.ok && active) {
            setProfile((await pRes.json()) as ProfileResponse);
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  async function signOut() {
    const csrfMatch = document.cookie.match(/(?:^|; )rh_csrf=([^;]+)/);
    const csrf = csrfMatch?.[1] ? decodeURIComponent(csrfMatch[1]) : '';
    await fetch(`${API_URL}/api/v1/auth/sign-out`, {
      method: 'POST',
      credentials: 'include',
      headers: { 'x-csrf-token': csrf },
    });
    window.location.href = '/sign-in';
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA] text-[#17345C]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-10 sm:px-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-3xl font-bold tracking-tight text-[#17345C]">
              {profile ? `Welcome, ${profile.displayName}` : 'Professional dashboard'}
            </h1>
            <p className="mt-1 text-sm text-[#4A5C75]">
              {me ? `Signed in as ${me.email}` : 'Manage your profile, assessment, visibility, and interviews.'}
            </p>
          </div>
          {me ? (
            <Button variant="secondary" size="sm" onClick={signOut}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Sign Out
            </Button>
          ) : (
            <Link href="/sign-in" className={buttonVariants({ variant: 'primary', size: 'sm' })}>
              Sign In
            </Link>
          )}
        </div>

        {loading ? (
          <Card className="py-12 text-center text-sm text-[#5D6F87]">Loading your workspace...</Card>
        ) : !me ? (
          <Card className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-[#17345C]">Sign in to view your live profile</h2>
              <p className="text-sm text-[#4A5C75]">
                Try demo login: <code className="rounded bg-[#EDF1F6] px-1.5 py-0.5 text-xs">demo-va@talent.example.com</code> / <code className="rounded bg-[#EDF1F6] px-1.5 py-0.5 text-xs">TalentPass!2026</code>
              </p>
            </div>
            <Link href="/sign-in" className={buttonVariants({ variant: 'primary', size: 'md' })}>
              Go to Sign In
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Card>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="space-y-6"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card className="p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#5D6F87]">
                  <span>Profile Status</span>
                  <CheckCircle2 className="h-4 w-4 text-[#1456B8]" />
                </div>
                <p className="mt-3 text-xl font-bold">{profile?.status ?? 'N/A'}</p>
              </Card>
              <Card className="p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#5D6F87]">
                  <span>Visibility</span>
                  <Eye className="h-4 w-4 text-[#1456B8]" />
                </div>
                <p className="mt-3 text-xl font-bold">{profile?.isPublic ? 'Public' : 'Private'}</p>
              </Card>
              <Card className="p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#5D6F87]">
                  <span>Availability</span>
                  <Clock className="h-4 w-4 text-[#1456B8]" />
                </div>
                <p className="mt-3 text-lg font-bold">
                  {profile?.availability?.status?.replaceAll('_', ' ') ?? 'Not set'}
                </p>
              </Card>
              <Card className="p-5">
                <div className="flex items-center justify-between text-xs font-semibold text-[#5D6F87]">
                  <span>Profile Views</span>
                  <User className="h-4 w-4 text-[#1456B8]" />
                </div>
                <p className="mt-3 text-xl font-bold">{profile?.profileViews ?? 0}</p>
              </Card>
            </div>

            <div className="flex items-start gap-3 rounded-xl border border-[#FDE68A] bg-[#FEF9C3] p-4 text-sm text-[#854D0E]">
              <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p className="font-semibold">Membership &amp; fee status: Not yet active</p>
                <p className="mt-0.5 text-xs">
                  No fee collection is active (`PAYMENTS_ENABLED=false`). RemoteHaya is not the legal employer or payroll agent.
                </p>
              </div>
            </div>

            <Card className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <Briefcase className="h-5 w-5 text-[#1456B8]" />
                <div>
                  <h2 className="text-base font-bold">{profile?.headline ?? 'Your Profile'}</h2>
                  <p className="text-xs text-[#4A5C75]">
                    {profile ? `${profile.country} · ${profile.timezone}` : 'Account connected'}
                  </p>
                </div>
              </div>
              <Badge variant={profile?.isPublic ? 'success' : 'neutral'}>
                {profile?.isPublic ? 'Listed in Find Talent' : 'Private Draft'}
              </Badge>
            </Card>
          </motion.div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
