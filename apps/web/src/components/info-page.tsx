import Link from 'next/link';
import { Badge, buttonVariants } from '@remotehaya/ui';
import { ArrowRight, CheckCircle2, Globe2, ShieldCheck } from 'lucide-react';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';
import { Reveal, StaggerGrid, StaggerItem } from './motion';

export function InfoPage({
  title,
  description,
  ctaHref,
  ctaLabel,
  eyebrow = 'RemoteHaya',
}: {
  title: string;
  description: string;
  ctaHref: string;
  ctaLabel: string;
  eyebrow?: string;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA] text-[#17345C]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 space-y-10 px-4 py-14 sm:px-6">
        <Reveal className="rounded-2xl border border-[#D9E1EC] bg-white p-8 shadow-[0_8px_24px_rgba(23,52,92,0.05)] sm:p-10">
          <Badge variant="blue">{eyebrow}</Badge>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#17345C] sm:text-4xl">
            {title}
          </h1>
          <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#4A5C75]">{description}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={ctaHref} className={buttonVariants({ variant: 'primary', size: 'lg' })}>
              {ctaLabel}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/talent" className={buttonVariants({ variant: 'secondary', size: 'lg' })}>
              Explore Talent
            </Link>
          </div>
        </Reveal>

        <StaggerGrid className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <StaggerItem>
            <div className="h-full rounded-2xl border border-[#D9E1EC] bg-white p-6 shadow-sm">
              <CheckCircle2 className="h-5 w-5 text-[#1456B8]" aria-hidden="true" />
              <h2 className="mt-3 text-sm font-bold text-[#17345C]">Free for employers</h2>
              <p className="mt-1.5 text-sm text-[#4A5C75]">
                No subscription, profile-view fee, or interview-scheduling fee.
              </p>
            </div>
          </StaggerItem>
          <StaggerItem>
            <div className="h-full rounded-2xl border border-[#D9E1EC] bg-white p-6 shadow-sm">
              <ShieldCheck className="h-5 w-5 text-[#1456B8]" aria-hidden="true" />
              <h2 className="mt-3 text-sm font-bold text-[#17345C]">Reviewed talent</h2>
              <p className="mt-1.5 text-sm text-[#4A5C75]">
                Professionals pass role-appropriate assessments before listing publicly.
              </p>
            </div>
          </StaggerItem>
          <StaggerItem>
            <div className="h-full rounded-2xl border border-[#D9E1EC] bg-white p-6 shadow-sm">
              <Globe2 className="h-5 w-5 text-[#1456B8]" aria-hidden="true" />
              <h2 className="mt-3 text-sm font-bold text-[#17345C]">Borderless access</h2>
              <p className="mt-1.5 text-sm text-[#4A5C75]">
                Time-zone labelled scheduling and transparent status tracking.
              </p>
            </div>
          </StaggerItem>
        </StaggerGrid>
      </main>
      <SiteFooter />
    </div>
  );
}
