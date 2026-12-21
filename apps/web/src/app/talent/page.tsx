import Link from 'next/link';
import { LAUNCH_CATEGORIES } from '@remotehaya/shared';
import { Avatar, Badge, Button, Card, Input, buttonVariants } from '@remotehaya/ui';
import { ArrowRight, Clock, Globe2, Languages, Search } from 'lucide-react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { Reveal, StaggerGrid, StaggerItem } from '@/components/motion';

const API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export const metadata = {
  title: 'Find global professionals',
  description:
    'Search approved, assessment-reviewed global professionals by role, skill, experience, country, time zone, and availability.',
};

interface PublicTalentItem {
  slug: string;
  displayName: string;
  headline: string | null;
  summary: string | null;
  country: string;
  timezone: string;
  yearsExperience: number | null;
  primaryCategory: { slug: string; name: string } | null;
  roles: Array<{ isPrimary: boolean; backedByAssessment: boolean; role: { slug: string; name: string } }>;
  skills: Array<{ skill: { slug: string; name: string } }>;
  languages: Array<{ code: string; name: string; proficiency: string }>;
  availability: { status: string } | null;
}

const AVAILABILITY_LABEL: Record<string, string> = {
  AVAILABLE_NOW: 'Available now',
  AVAILABLE_SOON: 'Available soon',
  OPEN_TO_OFFERS: 'Open to offers',
  NOT_AVAILABLE: 'Not available',
};

export default async function TalentDirectoryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const q = typeof sp.q === 'string' ? sp.q : '';
  const category = typeof sp.category === 'string' ? sp.category : '';
  const timezone = typeof sp.timezone === 'string' ? sp.timezone : '';
  const experienceMin = typeof sp.experienceMin === 'string' ? sp.experienceMin : '';
  const availability = typeof sp.availability === 'string' ? sp.availability : '';
  const sort = sp.sort === 'updated' ? 'updated' : 'relevance';
  const page = typeof sp.page === 'string' ? sp.page : '1';

  const qs = new URLSearchParams();
  if (q) qs.set('q', q);
  if (category) qs.set('category', category);
  if (timezone) qs.set('timezone', timezone);
  if (experienceMin) qs.set('experienceMin', experienceMin);
  if (availability) qs.set('availability', availability);
  qs.set('sort', sort);
  qs.set('page', page);

  let items: PublicTalentItem[] = [];
  let total = 0;
  let totalPages = 1;
  let fetchError = false;

  try {
    const res = await fetch(`${API_URL}/api/v1/talent?${qs.toString()}`, {
      cache: 'no-store',
    });
    if (res.ok) {
      const data = (await res.json()) as {
        items: PublicTalentItem[];
        total: number;
        totalPages: number;
      };
      items = data.items;
      total = data.total;
      totalPages = data.totalPages;
    } else {
      fetchError = true;
    }
  } catch {
    fetchError = true;
  }

  const hasFilters = Boolean(q || category || timezone || experienceMin || availability);

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA] text-[#17345C]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6">
        <Reveal className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#1456B8]">Directory</p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#17345C]">
              Find global professionals
            </h1>
            <p className="mt-1 text-sm text-[#4A5C75]">
              Only approved profiles with public visibility appear here. Free for verified employers.
            </p>
          </div>
          {!fetchError ? (
            <Badge variant="blue">
              {total} {total === 1 ? 'professional' : 'professionals'} found
            </Badge>
          ) : null}
        </Reveal>

        <Reveal delay={0.08}>
          <form
            method="GET"
            action="/talent"
            className="mt-6 grid grid-cols-1 gap-3 rounded-2xl border border-[#D9E1EC] bg-white p-4 shadow-[0_8px_24px_rgba(23,52,92,0.06)] sm:grid-cols-2 lg:grid-cols-5"
          >
            <div className="lg:col-span-2">
              <label htmlFor="q" className="mb-1 block text-xs font-semibold">Keyword, role, or skill</label>
              <Input id="q" name="q" defaultValue={q} placeholder="e.g. Support, React, Finance" />
            </div>
            <div>
              <label htmlFor="category" className="mb-1 block text-xs font-semibold">Category</label>
              <select
                id="category"
                name="category"
                defaultValue={category}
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
              <Input id="timezone" name="timezone" defaultValue={timezone} placeholder="e.g. Europe, Asia" />
            </div>
            <div className="flex items-end">
              <Button type="submit" variant="primary" className="w-full">
                <Search className="h-4 w-4" aria-hidden="true" />
                Search
              </Button>
            </div>
          </form>
        </Reveal>

        {hasFilters ? (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            {q ? <Badge variant="blue">Search: {q}</Badge> : null}
            {category ? <Badge variant="blue">Category: {category}</Badge> : null}
            {timezone ? <Badge variant="blue">Zone: {timezone}</Badge> : null}
            {experienceMin ? <Badge variant="blue">{experienceMin}+ yrs</Badge> : null}
            {availability ? <Badge variant="blue">{AVAILABILITY_LABEL[availability] ?? availability}</Badge> : null}
            <Link href="/talent" className="text-xs font-semibold text-[#1456B8] hover:underline">
              Clear all
            </Link>
          </div>
        ) : null}

        {fetchError ? (
          <Card className="mt-8 border-[#FECACA] bg-[#FEF2F2] py-10 text-center">
            <h2 className="text-base font-semibold text-[#991B1B]">Unable to reach the talent API</h2>
            <p className="mx-auto mt-1 max-w-md text-sm text-[#991B1B]/90">
              Start the API server (`pnpm dev` or `pnpm --filter @remotehaya/api dev`) on port 4000 to load live profiles from PostgreSQL.
            </p>
          </Card>
        ) : items.length === 0 ? (
          <Card className="mt-8 py-14 text-center">
            <h2 className="text-lg font-semibold text-[#17345C]">No matching profiles</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-[#4A5C75]">
              Adjust your filters or run the dev seed script to load demo approved profiles.
            </p>
          </Card>
        ) : (
          <StaggerGrid className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
            {items.map((p) => {
              const primaryRole = p.roles.find((r) => r.isPrimary)?.role.name ?? p.headline ?? 'Professional';
              const availLabel = p.availability ? AVAILABILITY_LABEL[p.availability.status] ?? p.availability.status : 'Not specified';
              return (
                <StaggerItem key={p.slug}>
                  <Card className="group flex h-full flex-col justify-between space-y-4 transition-all hover:border-[#1456B8]/40 hover:shadow-[0_12px_28px_rgba(23,52,92,0.08)]">
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <Avatar name={p.displayName} />
                        <div className="min-w-0 flex-1">
                          <h2 className="truncate text-base font-bold text-[#17345C] group-hover:text-[#1456B8]">
                            {p.displayName}
                          </h2>
                          <p className="truncate text-sm font-medium text-[#1456B8]">{primaryRole}</p>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 text-xs text-[#4A5C75]">
                        <span className="inline-flex items-center gap-1">
                          <Globe2 className="h-3.5 w-3.5" aria-hidden="true" />
                          {p.country} · {p.timezone}
                        </span>
                        {p.yearsExperience !== null ? (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            {p.yearsExperience} yrs
                          </span>
                        ) : null}
                      </div>

                      {p.skills.length > 0 ? (
                        <div className="flex flex-wrap gap-1.5">
                          {p.skills.slice(0, 4).map((s) => (
                            <Badge key={s.skill.slug} variant="neutral">
                              {s.skill.name}
                            </Badge>
                          ))}
                        </div>
                      ) : null}

                      {p.languages.length > 0 ? (
                        <p className="inline-flex items-center gap-1.5 text-xs text-[#5D6F87]">
                          <Languages className="h-3.5 w-3.5" aria-hidden="true" />
                          {p.languages.map((l) => l.name).join(', ')}
                        </p>
                      ) : null}
                    </div>

                    <div className="flex items-center justify-between border-t border-[#EDF1F6] pt-3">
                      <Badge variant={p.availability?.status === 'AVAILABLE_NOW' ? 'success' : 'blue'}>
                        {availLabel}
                      </Badge>
                      <Link
                        href={`/talent/${p.slug}`}
                        className={buttonVariants({ variant: 'secondary', size: 'sm' })}
                      >
                        View Profile
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </Link>
                    </div>
                  </Card>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        )}

        {totalPages > 1 ? (
          <div className="mt-8 flex items-center justify-center gap-2 text-sm">
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => {
              const pqs = new URLSearchParams(qs);
              pqs.set('page', String(n));
              return (
                <Link
                  key={n}
                  href={`/talent?${pqs.toString()}`}
                  className={buttonVariants({ variant: String(n) === page ? 'primary' : 'secondary', size: 'sm' })}
                >
                  {n}
                </Link>
              );
            })}
          </div>
        ) : null}
      </main>
      <SiteFooter />
    </div>
  );
}
