'use client';

import * as React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Badge, Button, Card, buttonVariants } from '@remotehaya/ui';
import { Building2, CheckCircle2, LogOut, Search, ShieldAlert, ArrowRight } from 'lucide-react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

interface OverviewResponse {
  id: string;
  companyName: string;
  status: string;
  statusReason: string | null;
}

export default function CompanyDashboardPage() {
  const [overview, setOverview] = React.useState<OverviewResponse | null>(null);
  const [email, setEmail] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await fetch(`${API_URL}/api/v1/auth/me`, { credentials: 'include' });
        if (!res.ok) return;
        const user = (await res.json()) as { email: string; role: string };
        if (!active) return;
        setEmail(user.email);
        if (user.role === 'EMPLOYER') {
          const oRes = await fetch(`${API_URL}/api/v1/company/overview`, { credentials: 'include' });
          if (oRes.ok && active) {
            setOverview((await oRes.json()) as OverviewResponse);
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
              {overview ? overview.companyName : 'Employer dashboard'}
            </h1>
            <p className="mt-1 text-sm text-[#4A5C75]">
              {email ? `Signed in as ${email} · Free employer access` : 'Free company access — search, shortlist, and interview approved professionals.'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/talent" className={buttonVariants({ variant: 'primary', size: 'sm' })}>
              <Search className="h-4 w-4" aria-hidden="true" />
              Find Talent
            </Link>
            {email ? (
              <Button variant="secondary" size="sm" onClick={signOut}>
                <LogOut className="h-4 w-4" aria-hidden="true" />
                Sign Out
              </Button>
            ) : null}
          </div>
        </div>

        {loading ? (
          <Card className="py-12 text-center text-sm text-[#5D6F87]">Loading your company workspace...</Card>
        ) : !email ? (
          <Card className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-[#17345C]">Sign in to access your company portal</h2>
              <p className="text-sm text-[#4A5C75]">
                Demo verified employer: <code className="rounded bg-[#EDF1F6] px-1.5 py-0.5 text-xs">hiring@northwind-demo.example.com</code> / <code className="rounded bg-[#EDF1F6] px-1.5 py-0.5 text-xs">EmployerPass!2026</code>
              </p>
            </div>
            <Link href="/sign-in" className={buttonVariants({ variant: 'primary', size: 'md' })}>
              Sign In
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
            <Card className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF4FC] text-[#1456B8]">
                  <Building2 className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold">{overview?.companyName ?? 'Company Account'}</h2>
                  <p className="text-xs text-[#4A5C75]">Verification status controls outreach &amp; interview requests.</p>
                </div>
              </div>
              <Badge variant={overview?.status === 'VERIFIED' ? 'success' : 'accent'}>
                {overview?.status === 'VERIFIED' ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Verified
                  </>
                ) : (
                  <>
                    <ShieldAlert className="h-3.5 w-3.5" />
                    {overview?.status ?? 'Pending'}
                  </>
                )}
              </Badge>
            </Card>
          </motion.div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
