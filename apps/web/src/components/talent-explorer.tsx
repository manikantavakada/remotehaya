'use client';

import * as React from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { LAUNCH_CATEGORIES } from '@remotehaya/shared';
import { Avatar, Badge, Card, Input, buttonVariants } from '@remotehaya/ui';
import { ArrowRight, Clock, Globe2, Languages, Search, X } from 'lucide-react';
import { StaggerGrid, StaggerItem } from '@/components/motion';

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

export interface PublicTalentItem {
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

export function TalentExplorer({
  initialItems,
  initialTotal,
}: {
  initialItems: PublicTalentItem[];
  initialTotal: number;
}) {
  const router = useRouter();
  const sp = useSearchParams();

  const [q, setQ] = React.useState(sp.get('q') ?? '');
  const [category, setCategory] = React.useState(sp.get('category') ?? '');
  const [timezone, setTimezone] = React.useState(sp.get('timezone') ?? '');
  const [availability, setAvailability] = React.useState(sp.get('availability') ?? '');
  const [experienceMin, setExperienceMin] = React.useState(sp.get('experienceMin') ?? '');
  const [sort, setSort] = React.useState(sp.get('sort') === 'updated' ? 'updated' : 'relevance');

  const [items, setItems] = React.useState<PublicTalentItem[]>(initialItems);
  const [total, setTotal] = React.useState(initialTotal);
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState(false);
  const didMount = React.useRef(false);

  React.useEffect(() => {
    if (!didMount.current) {
      didMount.current = true;
      return;
    }

    const timer = window.setTimeout(async () => {
      const qs = new URLSearchParams();
      if (q.trim()) qs.set('q', q.trim());
      if (category) qs.set('category', category);
      if (timezone.trim()) qs.set('timezone', timezone.trim());
      if (availability) qs.set('availability', availability);
      if (experienceMin) qs.set('experienceMin', experienceMin);
      if (sort !== 'relevance') qs.set('sort', sort);

      const urlStr = qs.toString();
      router.replace(urlStr ? `/talent?${urlStr}` : '/talent', { scroll: false });

      setLoading(true);
      setError(false);
      try {
        const res = await fetch(`${API_URL}/api/v1/talent?${urlStr}`);
        if (!res.ok) {
          setError(true);
          return;
        }
        const data = (await res.json()) as { items: PublicTalentItem[]; total: number };
        setItems(data.items);
        setTotal(data.total);
      } catch {
        setError(true);
      } finally {
        setLoading(false);
      }
    }, 200);

    return () => window.clearTimeout(timer);
  }, [q, category, timezone, availability, experienceMin, sort, router]);

  function clearAll() {
    setQ('');
    setCategory('');
    setTimezone('');
    setAvailability('');
    setExperienceMin('');
    setSort('relevance');
  }

  const hasFilters = Boolean(q || category || timezone || availability || experienceMin);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 rounded-2xl border border-[#D9E1EC] bg-white p-4 shadow-[0_8px_24px_rgba(23,52,92,0.06)] sm:grid-cols-2 lg:grid-cols-6">
        <div className="lg:col-span-2">
          <label htmlFor="live-q" className="mb-1 block text-xs font-semibold">Keyword, role, or skill</label>
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5D6F87]" />
            <Input
              id="live-q"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Type to search instantly..."
              className="pl-9"
            />
          </div>
        </div>
        <div>
          <label htmlFor="live-category" className="mb-1 block text-xs font-semibold">Category</label>
          <select
            id="live-category"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="flex h-11 w-full rounded-md border border-[#D9E1EC] bg-white px-3 text-sm text-[#17345C]"
          >
            <option value="">All categories</option>
            {LAUNCH_CATEGORIES.map((c) => (
              <option key={c.slug} value={c.slug}>{c.name}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="live-avail" className="mb-1 block text-xs font-semibold">Availability</label>
          <select
            id="live-avail"
            value={availability}
            onChange={(e) => setAvailability(e.target.value)}
            className="flex h-11 w-full rounded-md border border-[#D9E1EC] bg-white px-3 text-sm text-[#17345C]"
          >
            <option value="">Any status</option>
            <option value="AVAILABLE_NOW">Available now</option>
            <option value="AVAILABLE_SOON">Available soon</option>
            <option value="OPEN_TO_OFFERS">Open to offers</option>
          </select>
        </div>
        <div>
          <label htmlFor="live-tz" className="mb-1 block text-xs font-semibold">Time zone</label>
          <Input
            id="live-tz"
            value={timezone}
            onChange={(e) => setTimezone(e.target.value)}
            placeholder="e.g. Europe, Asia"
          />
        </div>
        <div>
          <label htmlFor="live-exp" className="mb-1 block text-xs font-semibold">Min. years</label>
          <Input
            id="live-exp"
            type="number"
            min={0}
            max={50}
            value={experienceMin}
            onChange={(e) => setExperienceMin(e.target.value)}
            placeholder="e.g. 3"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="blue">
            {loading ? 'Searching...' : `${total} ${total === 1 ? 'professional' : 'professionals'} found`}
          </Badge>
          {q ? (
            <button type="button" onClick={() => setQ('')} className="inline-flex items-center gap-1 rounded-full border border-[#C4DAF8] bg-[#EEF4FC] px-2.5 py-0.5 text-xs font-semibold text-[#1456B8]">
              Search: {q} <X className="h-3 w-3" />
            </button>
          ) : null}
          {category ? (
            <button type="button" onClick={() => setCategory('')} className="inline-flex items-center gap-1 rounded-full border border-[#C4DAF8] bg-[#EEF4FC] px-2.5 py-0.5 text-xs font-semibold text-[#1456B8]">
              {category} <X className="h-3 w-3" />
            </button>
          ) : null}
          {availability ? (
            <button type="button" onClick={() => setAvailability('')} className="inline-flex items-center gap-1 rounded-full border border-[#C4DAF8] bg-[#EEF4FC] px-2.5 py-0.5 text-xs font-semibold text-[#1456B8]">
              {AVAILABILITY_LABEL[availability] ?? availability} <X className="h-3 w-3" />
            </button>
          ) : null}
          {timezone ? (
            <button type="button" onClick={() => setTimezone('')} className="inline-flex items-center gap-1 rounded-full border border-[#C4DAF8] bg-[#EEF4FC] px-2.5 py-0.5 text-xs font-semibold text-[#1456B8]">
              Zone: {timezone} <X className="h-3 w-3" />
            </button>
          ) : null}
          {experienceMin ? (
            <button type="button" onClick={() => setExperienceMin('')} className="inline-flex items-center gap-1 rounded-full border border-[#C4DAF8] bg-[#EEF4FC] px-2.5 py-0.5 text-xs font-semibold text-[#1456B8]">
              {experienceMin}+ yrs <X className="h-3 w-3" />
            </button>
          ) : null}
          {hasFilters ? (
            <button type="button" onClick={clearAll} className="text-xs font-semibold text-[#1456B8] hover:underline">
              Clear all
            </button>
          ) : null}
        </div>

        <select
          aria-label="Sort results"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="h-9 rounded-md border border-[#D9E1EC] bg-white px-2.5 text-xs font-semibold text-[#17345C]"
        >
          <option value="relevance">Sort: Relevance</option>
          <option value="updated">Sort: Recently updated</option>
        </select>
      </div>

      {error ? (
        <Card className="border-[#FECACA] bg-[#FEF2F2] py-10 text-center">
          <h2 className="text-base font-semibold text-[#991B1B]">Unable to reach the talent API</h2>
          <p className="mt-1 text-sm text-[#991B1B]/90">Ensure the API server is running on port 4000.</p>
        </Card>
      ) : items.length === 0 ? (
        <Card className="py-14 text-center">
          <h2 className="text-lg font-semibold text-[#17345C]">No matching profiles</h2>
          <p className="mt-1 text-sm text-[#4A5C75]">Try adjusting your search or clearing filters.</p>
        </Card>
      ) : (
        <StaggerGrid className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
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
    </div>
  );
}
