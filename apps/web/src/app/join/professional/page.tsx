'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Badge, Button, Card, Input } from '@remotehaya/ui';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { Reveal } from '@/components/motion';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export default function JoinProfessionalPage() {
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    password: '',
    country: 'US',
    timezone: 'UTC',
    acceptTerms: false,
  });
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [error, setError] = useState('');

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('loading');
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/auth/register/professional`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) {
        setStatus('error');
        setError(typeof data.message === 'string' ? data.message : 'Please check your details and try again.');
        return;
      }
      window.location.href = '/pro';
    } catch {
      setStatus('error');
      setError('Unable to reach the server. Please try again.');
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA] text-[#17345C]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-xl flex-1 px-4 py-12 sm:px-6">
        <Reveal>
        <Card className="space-y-6 p-8 shadow-[0_12px_32px_rgba(23,52,92,0.08)]">
          <div>
            <Badge variant="blue">Step 1 of 4 — Account</Badge>
            <h1 className="mt-3 text-2xl font-bold text-[#17345C]">Create your professional profile</h1>
            <p className="mt-1 text-sm text-[#4A5C75]">
              Your profile stays private until you opt in and pass assessment review.
            </p>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="firstName" className="flex items-center justify-between text-xs font-semibold">
                  <span>First name</span>
                  <span className="text-[#5D6F87]">Public</span>
                </label>
                <Input
                  id="firstName"
                  required
                  value={form.firstName}
                  onChange={(e) => setForm({ ...form, firstName: e.target.value })}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="lastName" className="flex items-center justify-between text-xs font-semibold">
                  <span>Last name</span>
                  <span className="text-[#5D6F87]">Public</span>
                </label>
                <Input
                  id="lastName"
                  required
                  value={form.lastName}
                  onChange={(e) => setForm({ ...form, lastName: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="email" className="flex items-center justify-between text-xs font-semibold">
                <span>Email address</span>
                <span className="text-[#1456B8]">Private</span>
              </label>
              <Input
                id="email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="password" className="flex items-center justify-between text-xs font-semibold">
                <span>Password (10+ characters)</span>
                <span className="text-[#1456B8]">Private</span>
              </label>
              <Input
                id="password"
                type="password"
                minLength={10}
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="country" className="flex items-center justify-between text-xs font-semibold">
                  <span>Country code (ISO-2)</span>
                  <span className="text-[#5D6F87]">Public</span>
                </label>
                <Input
                  id="country"
                  maxLength={2}
                  required
                  value={form.country}
                  onChange={(e) => setForm({ ...form, country: e.target.value.toUpperCase() })}
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="timezone" className="flex items-center justify-between text-xs font-semibold">
                  <span>Time zone (IANA)</span>
                  <span className="text-[#5D6F87]">Public</span>
                </label>
                <Input
                  id="timezone"
                  required
                  value={form.timezone}
                  onChange={(e) => setForm({ ...form, timezone: e.target.value })}
                />
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-[#4A5C75]">
              <input
                type="checkbox"
                required
                checked={form.acceptTerms}
                onChange={(e) => setForm({ ...form, acceptTerms: e.target.checked })}
                className="mt-0.5 h-4 w-4 rounded border-[#D9E1EC] text-[#1456B8]"
              />
              <span>
                I acknowledge the draft{' '}
                <Link href="/legal/terms" className="font-semibold text-[#1456B8] hover:underline">
                  Terms of Use
                </Link>{' '}
                and{' '}
                <Link href="/legal/membership-terms" className="font-semibold text-[#1456B8] hover:underline">
                  Membership Terms
                </Link>{' '}
                (proposed 5% fee is not yet active).
              </span>
            </label>

            {status === 'error' ? (
              <p role="alert" className="rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs font-medium text-[#991B1B]">
                {error}
              </p>
            ) : null}

            <Button type="submit" variant="primary" className="w-full" disabled={status === 'loading'}>
              {status === 'loading' ? 'Creating account...' : 'Create Professional Account'}
            </Button>
          </form>
        </Card>
        </Reveal>
      </main>
      <SiteFooter />
    </div>
  );
}
