import Link from 'next/link';
import { LAUNCH_CATEGORIES } from '@remotehaya/shared';
import { Badge, Button, Card, Input } from '@remotehaya/ui';
import { Search } from 'lucide-react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';

export const metadata = {
  title: 'Find global professionals',
  description: 'Search approved, assessment-reviewed global professionals by role, skill, experience, country, time zone, and availability.',
};

export default async function TalentDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const activeQuery = typeof sp.q === 'string' ? sp.q : '';
  const activeCategory = typeof sp.category === 'string' ? sp.category : '';
  const activeTimezone = typeof sp.timezone === 'string' ? sp.timezone : '';
  const activeAvailability = typeof sp.availability === 'string' ? sp.availability : '';

  const hasFilters = Boolean(activeQuery || activeCategory || activeTimezone || activeAvailability);

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA] text-[#17345C]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tight text-[#17345C]">
            Find global professionals
          </h1>
          <p className="text-sm text-[#4A5C75]">
            Only approved profiles with public visibility appear here. Free for verified employers.
          </p>
        </div>

        <form
          method="GET"
          action="/talent"
          className="mt-6 grid grid-cols-1 gap-3 rounded-[14px] border border-[#D9E1EC] bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-5"
        >
          <div className="lg:col-span-2">
            <label htmlFor="q" className="mb-1 block text-xs font-semibold">Keyword, role, or skill</label>
            <Input id="q" name="q" defaultValue={activeQuery} placeholder="e.g. Support, React, Finance" />
          </div>
          <div>
            <label htmlFor="category" className="mb-1 block text-xs font-semibold">Category</label>
            <select
              id="category"
              name="category"
              defaultValue={activeCategory}
              className="flex h-11 w-full rounded-md border border-[#D9E1EC] bg-white px-3 text-sm text-[#17345C]"
            >
              <option value="">All categories</option>
              {LAUNCH_CATEGORIES.map((c) => (
                <option key={c.slug} value={c.slug}>{c.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="timezone" className="mb-1 block text-xs font-semibold">Time zone</label>
            <Input id="timezone" name="timezone" defaultValue={activeTimezone} placeholder="e.g. UTC" />
          </div>
          <div className="flex items-end">
            <Button type="submit" variant="primary" className="w-full">
              <Search className="h-4 w-4" aria-hidden="true" />
              Apply Filters
            </Button>
          </div>
        </form>

        {hasFilters ? (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {activeQuery ? <Badge variant="blue">Search: {activeQuery}</Badge> : null}
            {activeCategory ? <Badge variant="blue">Category: {activeCategory}</Badge> : null}
            {activeTimezone ? <Badge variant="blue">Zone: {activeTimezone}</Badge> : null}
            <Link href="/talent" className="text-xs font-semibold text-[#1456B8] hover:underline">
              Clear all
            </Link>
          </div>
        ) : null}

        <Card className="mt-8 py-14 text-center">
          <h2 className="text-lg font-semibold text-[#17345C]">No approved public profiles yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#4A5C75]">
            Live profiles appear here automatically once professionals complete their assessment,
            pass admin review, and opt into public visibility.
          </p>
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}
