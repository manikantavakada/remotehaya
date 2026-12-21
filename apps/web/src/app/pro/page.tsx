import type { Metadata } from 'next';
import Link from 'next/link';
import { Badge, Card, buttonVariants } from '@remotehaya/ui';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';

export const metadata: Metadata = {
  title: 'Professional Dashboard',
  robots: { index: false, follow: false },
};

const PRO_NAV = [
  'Overview',
  'My Profile',
  'Skills & Roles',
  'Assessment',
  'Visibility',
  'Interviews',
  'Employment',
  'Membership & Fees',
  'Payments',
  'Availability',
  'Support',
  'Settings',
];

export default function ProDashboardPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA] text-[#17345C]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-10 sm:px-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold text-[#17345C]">Professional dashboard</h1>
            <p className="text-sm text-[#4A5C75]">
              Manage your profile, role assessments, visibility, availability, and interviews.
            </p>
          </div>
          <Badge variant="neutral">Status: Private until approved</Badge>
        </div>

        <Card className="space-y-2 border-[#FDE68A] bg-[#FEF9C3]">
          <p className="text-sm font-semibold text-[#854D0E]">Membership &amp; fee status: Not yet active</p>
          <p className="text-xs text-[#854D0E]">
            No fee collection is active (`PAYMENTS_ENABLED=false`). RemoteHaya is not the legal employer or payroll agent.
          </p>
        </Card>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {PRO_NAV.map((item) => (
            <div key={item} className="rounded-lg border border-[#D9E1EC] bg-white px-4 py-3 text-sm font-medium text-[#17345C]">
              {item}
            </div>
          ))}
        </div>

        <Link href="/sign-in" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
          Sign in to load your live account
        </Link>
      </main>
      <SiteFooter />
    </div>
  );
}
