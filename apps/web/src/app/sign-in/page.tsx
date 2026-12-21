'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button, Card, Input } from '@remotehaya/ui';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { Reveal } from '@/components/motion';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export default function SignInPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<'idle' | 'loading' | 'error' | 'success'>('idle');
  const [message, setMessage] = useState('');

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus('loading');
    setMessage('');
    try {
      const res = await fetch(`${API_URL}/api/v1/auth/sign-in`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password, portal: 'public' }),
      });
      const data = (await res.json()) as { user?: { role?: string }; message?: string };
      if (!res.ok) {
        setStatus('error');
        setMessage(typeof data.message === 'string' ? data.message : 'Invalid email or password.');
        return;
      }
      setStatus('success');
      const role = data.user?.role;
      window.location.href = role === 'EMPLOYER' ? '/company' : '/pro';
    } catch {
      setStatus('error');
      setMessage('Unable to reach the server. Please try again.');
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA] text-[#17345C]">
      <SiteHeader />
      <main className="mx-auto flex w-full max-w-md flex-1 items-center px-4 py-14 sm:px-6">
        <Reveal className="w-full">
        <Card className="w-full space-y-6 p-8 shadow-[0_12px_32px_rgba(23,52,92,0.08)]">
          <div>
            <h1 className="text-2xl font-bold text-[#17345C]">Sign in</h1>
            <p className="mt-1 text-sm text-[#4A5C75]">
              Access your professional or employer dashboard.
            </p>
          </div>

          <form onSubmit={onSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-sm font-medium text-[#17345C]">
                Email
              </label>
              <Input
                id="email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-sm font-medium text-[#17345C]">
                Password
              </label>
              <Input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {status === 'error' ? (
              <p role="alert" className="rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs font-medium text-[#991B1B]">
                {message}
              </p>
            ) : null}

            <Button type="submit" variant="primary" className="w-full" disabled={status === 'loading'}>
              {status === 'loading' ? 'Signing in...' : 'Sign In'}
            </Button>
          </form>

          <p className="text-center text-xs text-[#4A5C75]">
            New to RemoteHaya?{' '}
            <Link href="/join" className="font-semibold text-[#1456B8] hover:underline">
              Create an account
            </Link>
          </p>
        </Card>
        </Reveal>
      </main>
      <SiteFooter />
    </div>
  );
}
