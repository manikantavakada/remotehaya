import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, Card, buttonVariants } from '@remotehaya/ui';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';

export const metadata: Metadata = {
  title: 'Employer Dashboard',
  robots: { index: false, follow: false },
};

const COMPANY_NAV = [
  'Overview',
  'Company Profile',
  'Find Talent',
  'Saved Talent',
  'Interviews',
  'Calendar',
  'Hiring Pipeline',
  'Active Hires',
  'Payments (Off)',
  'Support',
  'Settings',
];

export default function CompanyDashboardPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA] text-[#17345C]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-10 sm:px-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-[#17345C]">Employer dashboard</h1>
            <p className="text-sm text-[#4A5C75]">
              Free company access — search actions and interview requests unlock after verification.
            </p>
          </div>
          <Badge variant="accent">Verification required for outreach</Badge>
        </div>

        <Card className="space-y-2">
          <p className="text-sm font-semibold text-[#17345C]">Free employer access</p>
          <p className="text-xs text-[#4A5C75]">
            No subscription, profile-view fee, or interview-scheduling fee applies.
          </p>
        </Card>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {COMPANY_NAV.map((item) => (
            <div key={item} className="rounded-lg border border-[#D9E1EC] bg-white px-4 py-3 text-sm font-medium text-[#17345C]">
              {item}
            </div>
          ))}
        </div>

        <Link href="/talent" className={buttonVariants({ variant: 'primary', size: 'sm' })}>
          Explore Talent
        </Link>
      </main>
      <SiteFooter />
    </div>
  );
}
