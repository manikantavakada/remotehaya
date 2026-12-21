import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Avatar, Badge, Card, buttonVariants } from '@remotehaya/ui';
import { ArrowLeft, CheckCircle2, Flag, Globe2 } from 'lucide-react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { Reveal } from '@/components/motion';

const API_URL = process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';

interface PublicProfileDetail {
  slug: string;
  displayName: string;
  headline: string | null;
  summary: string | null;
  country: string;
  timezone: string;
  yearsExperience: number | null;
  primaryCategory: { slug: string; name: string } | null;
  roles: Array<{ isPrimary: boolean; backedByAssessment: boolean; role: { slug: string; name: string } }>;
  skills: Array<{ yearsUsed: number | null; skill: { slug: string; name: string } }>;
  languages: Array<{ code: string; name: string; proficiency: string }>;
  availability: { status: string; hoursPerWeek: number | null; workingHours: string | null } | null;
  experiences: Array<{ title: string; company: string; startDate: string; endDate: string | null; isCurrent: boolean; description: string | null }>;
  portfolioItems: Array<{ title: string; description: string | null; url: string | null }>;
  credentials: Array<{ type: string; title: string; issuer: string; issuedYear: number | null; verificationStatus: 'VERIFIED' | 'SELF_DECLARED' }>;
}

export default async function TalentProfilePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let profile: PublicProfileDetail | null = null;

  try {
    const res = await fetch(`${API_URL}/api/v1/talent/${slug}`, { cache: 'no-store' });
    if (res.status === 404) notFound();
    if (res.ok) profile = (await res.json()) as PublicProfileDetail;
  } catch {
    profile = null;
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen flex-col bg-[#F5F7FA] text-[#17345C]">
        <SiteHeader />
        <main className="mx-auto max-w-4xl flex-1 px-4 py-14 sm:px-6">
          <Card className="py-10 text-center">
            <h1 className="text-xl font-bold">Profile unavailable</h1>
            <p className="mt-2 text-sm text-[#4A5C75]">Ensure the API server is running on port 4000.</p>
          </Card>
        </main>
        <SiteFooter />
      </div>
    );
  }

  const primaryRole = profile.roles.find((r) => r.isPrimary)?.role.name ?? profile.headline ?? 'Professional';

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA] text-[#17345C]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 space-y-6 px-4 py-10 sm:px-6">
        <Link href="/talent" className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1456B8] hover:underline">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to Find Talent
        </Link>

        <Reveal>
          <Card className="flex flex-col justify-between gap-6 p-8 shadow-[0_10px_28px_rgba(23,52,92,0.06)] sm:flex-row sm:items-start">
            <div className="flex items-start gap-4">
              <Avatar name={profile.displayName} size="lg" />
              <div>
                <h1 className="text-2xl font-bold text-[#17345C]">{profile.displayName}</h1>
                <p className="text-base font-medium text-[#1456B8]">{primaryRole}</p>
                <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-[#4A5C75]">
                  <Globe2 className="h-4 w-4" aria-hidden="true" />
                  {profile.country} · {profile.timezone}
                  {profile.yearsExperience !== null ? ` · ${profile.yearsExperience} years experience` : ''}
                </p>
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:items-end">
              <Link href="/join/company" className={buttonVariants({ variant: 'primary', size: 'sm' })}>
                Request Interview
              </Link>
              <Link href="/report" className="inline-flex items-center gap-1 text-xs text-[#5D6F87] hover:text-[#991B1B]">
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                Report Profile
              </Link>
            </div>
          </Card>
        </Reveal>

        {profile.summary ? (
          <Reveal delay={0.06}>
            <Card className="space-y-2">
              <h2 className="text-base font-bold text-[#17345C]">Professional summary</h2>
              <p className="text-sm leading-relaxed text-[#4A5C75]">{profile.summary}</p>
            </Card>
          </Reveal>
        ) : null}

        <Reveal delay={0.1}>
          <Card className="space-y-3">
            <h2 className="text-base font-bold text-[#17345C]">Core skills</h2>
            <div className="flex flex-wrap gap-2">
              {profile.skills.map((s) => (
                <Badge key={s.skill.slug} variant="blue">
                  {s.skill.name}
                </Badge>
              ))}
            </div>
          </Card>
        </Reveal>

        {profile.experiences.length > 0 ? (
          <Reveal delay={0.12}>
            <Card className="space-y-3">
              <h2 className="text-base font-bold text-[#17345C]">Work experience</h2>
              <div className="space-y-3">
                {profile.experiences.map((ex, idx) => (
                  <div key={idx} className="rounded-lg border border-[#EDF1F6] p-3">
                    <p className="text-sm font-semibold text-[#17345C]">{ex.title} · {ex.company}</p>
                    <p className="text-xs text-[#5D6F87]">{ex.startDate.slice(0, 10)} — {ex.isCurrent ? 'Present' : ex.endDate?.slice(0, 10)}</p>
                    {ex.description ? <p className="mt-1 text-xs leading-relaxed text-[#4A5C75]">{ex.description}</p> : null}
                  </div>
                ))}
              </div>
            </Card>
          </Reveal>
        ) : null}

        {profile.portfolioItems.length > 0 ? (
          <Reveal delay={0.13}>
            <Card className="space-y-3">
              <h2 className="text-base font-bold text-[#17345C]">Portfolio &amp; work samples</h2>
              <div className="space-y-2">
                {profile.portfolioItems.map((pt, idx) => (
                  <div key={idx} className="rounded-lg border border-[#EDF1F6] p-3">
                    <a href={pt.url ?? '#'} target="_blank" rel="noreferrer" className="text-sm font-semibold text-[#1456B8] hover:underline">
                      {pt.title} ↗
                    </a>
                    {pt.description ? <p className="mt-0.5 text-xs text-[#4A5C75]">{pt.description}</p> : null}
                  </div>
                ))}
              </div>
            </Card>
          </Reveal>
        ) : null}

        <Reveal delay={0.14}>
          <Card className="space-y-3">
            <h2 className="text-base font-bold text-[#17345C]">Credentials &amp; verification</h2>
            <div className="space-y-3">
              {profile.credentials.map((c, idx) => (
                <div key={idx} className="flex flex-col justify-between gap-2 rounded-lg border border-[#EDF1F6] p-3 sm:flex-row sm:items-center">
                  <div>
                    <p className="text-sm font-semibold text-[#17345C]">{c.title}</p>
                    <p className="text-xs text-[#4A5C75]">{c.issuer}{c.issuedYear ? ` · ${c.issuedYear}` : ''}</p>
                  </div>
                  <Badge variant={c.verificationStatus === 'VERIFIED' ? 'success' : 'neutral'}>
                    {c.verificationStatus === 'VERIFIED' ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Verified
                      </>
                    ) : (
                      'Self-declared'
                    )}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>
        </Reveal>
      </main>
      <SiteFooter />
    </div>
  );
}
