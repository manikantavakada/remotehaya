import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LAUNCH_CATEGORIES } from '@remotehaya/shared';
import { Badge, buttonVariants } from '@remotehaya/ui';
import { ArrowRight, CheckCircle2, Globe2, ShieldCheck } from 'lucide-react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { Reveal, StaggerGrid, StaggerItem } from '@/components/motion';

export function generateStaticParams() {
  return LAUNCH_CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = LAUNCH_CATEGORIES.find((c) => c.slug === slug);
  if (!cat) return { title: 'Category not found' };
  return {
    title: `${cat.name} Professionals`,
    description: `Discover approved remote ${cat.name.toLowerCase()} professionals on RemoteHaya. Free employer access.`,
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cat = LAUNCH_CATEGORIES.find((c) => c.slug === slug);
  if (!cat) notFound();

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA] text-[#17345C]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-10 px-4 py-14 sm:px-6">
        <Reveal className="rounded-2xl border border-[#D9E1EC] bg-white p-8 shadow-[0_10px_28px_rgba(23,52,92,0.06)] sm:p-12">
          <Badge variant="accent">Category · Free Employer Access</Badge>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#17345C] sm:text-5xl">
            {cat.name} professionals
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#4A5C75]">
            Browse curated, assessment-reviewed {cat.name.toLowerCase()} professionals worldwide.
            Companies search, save shortlists, and request interviews completely free.
          </p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href={`/talent?category=${cat.slug}`}
              className={buttonVariants({ variant: 'primary', size: 'lg' })}
            >
              Search {cat.name} talent
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/join/professional"
              className={buttonVariants({ variant: 'secondary', size: 'lg' })}
            >
              List your {cat.name} profile
            </Link>
          </div>
        </Reveal>

        <StaggerGrid className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <StaggerItem>
            <div className="rounded-2xl border border-[#D9E1EC] bg-white p-6 shadow-sm">
              <CheckCircle2 className="h-5 w-5 text-[#1456B8]" aria-hidden="true" />
              <h2 className="mt-3 text-sm font-bold">Assessment-reviewed</h2>
              <p className="mt-1 text-sm text-[#4A5C75]">Every approved listing passes human review.</p>
            </div>
          </StaggerItem>
          <StaggerItem>
            <div className="rounded-2xl border border-[#D9E1EC] bg-white p-6 shadow-sm">
              <ShieldCheck className="h-5 w-5 text-[#1456B8]" aria-hidden="true" />
              <h2 className="mt-3 text-sm font-bold">Verified credentials</h2>
              <p className="mt-1 text-sm text-[#4A5C75]">Clearly distinguishes verified vs. self-declared.</p>
            </div>
          </StaggerItem>
          <StaggerItem>
            <div className="rounded-2xl border border-[#D9E1EC] bg-white p-6 shadow-sm">
              <Globe2 className="h-5 w-5 text-[#1456B8]" aria-hidden="true" />
              <h2 className="mt-3 text-sm font-bold">Global time zones</h2>
              <p className="mt-1 text-sm text-[#4A5C75]">Filter by country, zone, and member availability.</p>
            </div>
          </StaggerItem>
        </StaggerGrid>
      </main>
      <SiteFooter />
    </div>
  );
}
