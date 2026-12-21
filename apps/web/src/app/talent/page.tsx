import { Suspense } from 'react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { Reveal } from '@/components/motion';
import { TalentExplorer, type PublicTalentItem } from '@/components/talent-explorer';

const API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export const metadata = {
  title: 'Find global professionals',
  description:
    'Search approved, assessment-reviewed global professionals by role, skill, experience, country, time zone, and availability.',
};

export default async function TalentDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const qs = new URLSearchParams();
  for (const key of ['q', 'category', 'timezone', 'experienceMin', 'availability', 'sort', 'page']) {
    if (typeof sp[key] === 'string' && sp[key]) qs.set(key, sp[key]);
  }

  let items: PublicTalentItem[] = [];
  let total = 0;

  try {
    const res = await fetch(`${API_URL}/api/v1/talent?${qs.toString()}`, { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as { items: PublicTalentItem[]; total: number };
      items = data.items;
      total = data.total;
    }
  } catch {
    items = [];
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA] text-[#17345C]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 space-y-6 px-4 py-10 sm:px-6">
        <Reveal>
          <p className="text-xs font-bold uppercase tracking-wider text-[#1456B8]">Directory</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#17345C]">
            Find global professionals
          </h1>
          <p className="mt-1 text-sm text-[#4A5C75]">
            Search updates live while you type. Only approved profiles with public visibility appear here.
          </p>
        </Reveal>

        <Suspense fallback={<div className="text-sm text-[#5D6F87]">Loading directory...</div>}>
          <TalentExplorer initialItems={items} initialTotal={total} />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
