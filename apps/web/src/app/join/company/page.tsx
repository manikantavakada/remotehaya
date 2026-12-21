'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Badge, Button, Card, Input } from '@remotehaya/ui';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { Reveal } from '@/components/motion';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export default function JoinCompanyPage() {
  const [form, setForm] = useState({
    companyName: '',
    website: 'https://',
    registrationCountry: 'US',
    industry: '',
    representativeName: '',
    representativeRole: '',
    email: '',
    password: '',
    description: '',
    acceptTerms: false,
  });
  const [status, setStatus] = useState<'idle' | 'loading' | 'error'>('idle');
  const [error, setError] = useState('');

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('loading');
    setError('');
    try {
      const res = await fetch(`${API_URL}/api/v1/auth/register/employer`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as { message?: string };
      if (!res.ok) {
        setStatus('error');
        setError(typeof data.message === 'string' ? data.message : 'Please check your company details.');
        return;
      }
      window.location.href = '/company';
    } catch {
      setStatus('error');
      setError('Unable to reach the server. Please try again.');
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA] text-[#17345C]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-12 sm:px-6">
        <Reveal>
        <Card className="space-y-6 p-8 shadow-[0_12px_32px_rgba(23,52,92,0.08)]">
          <div>
            <Badge variant="accent">Free employer access</Badge>
            <h1 className="mt-3 text-2xl font-bold text-[#17345C]">Register your company</h1>
            <p className="mt-1 text-sm text-[#4A5C75]">
              Our team verifies every employer before search actions and interview requests unlock.
            </p>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <label htmlFor="companyName" className="text-xs font-semibold">Company name</label>
                <Input id="companyName" required value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} />
              </div>
              <div className="space-y-1">
                <label htmlFor="website" className="text-xs font-semibold">Website</label>
                <Input id="website" type="url" required value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} />
              </div>
              <div className="space-y-1">
                <label htmlFor="registrationCountry" className="text-xs font-semibold">Registration country (ISO-2)</label>
                <Input id="registrationCountry" maxLength={2} required value={form.registrationCountry} onChange={(e) => setForm({ ...form, registrationCountry: e.target.value.toUpperCase() })} />
              </div>
              <div className="space-y-1">
                <label htmlFor="industry" className="text-xs font-semibold">Industry</label>
                <Input id="industry" required value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} />
              </div>
              <div className="space-y-1">
                <label htmlFor="representativeName" className="text-xs font-semibold">Representative name</label>
                <Input id="representativeName" required value={form.representativeName} onChange={(e) => setForm({ ...form, representativeName: e.target.value })} />
              </div>
              <div className="space-y-1">
                <label htmlFor="representativeRole" className="text-xs font-semibold">Representative role</label>
                <Input id="representativeRole" required value={form.representativeRole} onChange={(e) => setForm({ ...form, representativeRole: e.target.value })} />
              </div>
              <div className="space-y-1">
                <label htmlFor="email" className="text-xs font-semibold">Business email</label>
                <Input id="email" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div className="space-y-1">
                <label htmlFor="password" className="text-xs font-semibold">Password (10+ chars)</label>
                <Input id="password" type="password" minLength={10} required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="description" className="text-xs font-semibold">Company description (min 20 characters)</label>
              <textarea
                id="description"
                rows={3}
                minLength={20}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                className="w-full rounded-md border border-[#D9E1EC] bg-white px-3.5 py-2.5 text-sm text-[#17345C] focus-visible:border-[#1456B8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1456B8]/30"
              />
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
                I accept the draft{' '}
                <Link href="/legal/employer-acceptable-use" className="font-semibold text-[#1456B8] hover:underline">
                  Employer Acceptable Use Policy
                </Link>
                .
              </span>
            </label>

            {status === 'error' ? (
              <p role="alert" className="rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs font-medium text-[#991B1B]">
                {error}
              </p>
            ) : null}

            <Button type="submit" variant="primary" className="w-full" disabled={status === 'loading'}>
              {status === 'loading' ? 'Submitting...' : 'Submit Company Registration'}
            </Button>
          </form>
        </Card>
        </Reveal>
      </main>
      <SiteFooter />
    </div>
  );
}
