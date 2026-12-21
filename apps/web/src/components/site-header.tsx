'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { BrandLogo, buttonVariants } from '@remotehaya/ui';
import { LayoutDashboard, Menu, X } from 'lucide-react';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

const NAV_LINKS = [
  { href: '/talent', label: 'Find Talent' },
  { href: '/how-it-works', label: 'How It Works' },
  { href: '/for-professionals', label: 'For Professionals' },
  { href: '/for-companies', label: 'For Companies' },
  { href: '/about', label: 'About' },
];

export function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [session, setSession] = useState<{ email: string; role: string } | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${API_URL}/api/v1/auth/me`, { credentials: 'include' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { email?: string; role?: string } | null) => {
        if (active && data?.email && data.role) {
          setSession({ email: data.email, role: data.role });
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const dashboardHref = session?.role === 'EMPLOYER' ? '/company' : '/pro';

  return (
    <header className="sticky top-0 z-30 border-b border-[#D9E1EC] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="shrink-0 rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1456B8]"
        >
          <BrandLogo />
        </Link>

        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-6 text-sm font-medium text-[#17345C] lg:flex"
        >
          {NAV_LINKS.map((item) => (
            <Link key={item.href} href={item.href} className="hover:text-[#1456B8]">
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 sm:flex">
          {session ? (
            <Link href={dashboardHref} className={buttonVariants({ variant: 'primary', size: 'sm' })}>
              <LayoutDashboard className="h-4 w-4" aria-hidden="true" />
              Dashboard
            </Link>
          ) : (
            <>
              <Link href="/sign-in" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
                Sign In
              </Link>
              <Link href="/join" className={buttonVariants({ variant: 'primary', size: 'sm' })}>
                Join
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          aria-expanded={open}
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((v) => !v)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#D9E1EC] text-[#17345C] lg:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open ? (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-[#D9E1EC] bg-white px-4 py-4 lg:hidden"
        >
          <div className="flex flex-col gap-3 text-sm font-medium text-[#17345C]">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className="rounded-md py-1.5 hover:text-[#1456B8]"
              >
                {item.label}
              </Link>
            ))}
            <Link
              href="/help"
              onClick={() => setOpen(false)}
              className="rounded-md py-1.5 hover:text-[#1456B8]"
            >
              Help / FAQs
            </Link>
            <div className="mt-2 flex flex-col gap-2 border-t border-[#D9E1EC] pt-3 sm:hidden">
              {session ? (
                <Link
                  href={dashboardHref}
                  onClick={() => setOpen(false)}
                  className={buttonVariants({ variant: 'primary', size: 'md' })}
                >
                  Open Dashboard
                </Link>
              ) : (
                <>
                  <Link
                    href="/sign-in"
                    onClick={() => setOpen(false)}
                    className={buttonVariants({ variant: 'secondary', size: 'md' })}
                  >
                    Sign In
                  </Link>
                  <Link
                    href="/join"
                    onClick={() => setOpen(false)}
                    className={buttonVariants({ variant: 'primary', size: 'md' })}
                  >
                    Join RemoteHaya
                  </Link>
                </>
              )}
            </div>
          </div>
        </nav>
      ) : null}
    </header>
  );
}
