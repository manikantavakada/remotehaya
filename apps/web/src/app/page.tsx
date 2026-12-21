import Link from 'next/link';
import { Badge, Card, Input, buttonVariants } from '@remotehaya/ui';
import { LAUNCH_CATEGORIES } from '@remotehaya/shared';
import {
  ArrowRight,
  CheckCircle2,
  Globe2,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';

const STEPS = [
  { step: '01', title: 'Discover', body: 'Search approved professionals by role, skill, experience, country, or time zone.' },
  { step: '02', title: 'Review', body: 'Evaluate structured profiles, backed skills, credentials, and availability.' },
  { step: '03', title: 'Interview', body: 'Send direct interview requests with automatic time-zone labelling.' },
  { step: '04', title: 'Hire', body: 'Record hiring outcomes clearly in your pipeline — free for companies.' },
];

const FAQS = [
  {
    q: 'Is RemoteHaya free for employers?',
    a: 'Yes. Searching approved profiles, saving shortlists, and requesting interviews are free for verified companies.',
  },
  {
    q: 'How are professionals approved?',
    a: 'Professionals build a detailed profile, complete a role-appropriate assessment, and pass human review before appearing in public search.',
  },
  {
    q: 'Is RemoteHaya the legal employer or payroll agent?',
    a: 'No. RemoteHaya is a talent-discovery marketplace, not the legal employer, employer of record, or payroll agent.',
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#17345C]">
      <SiteHeader />

      <main className="flex-1">
        {/* 2. Hero + 3. CTAs */}
        <section className="mx-auto max-w-6xl px-4 pb-12 pt-14 sm:px-6 sm:pt-20">
          <div className="max-w-3xl">
            <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-[#E6BA00] bg-[#FEF9E1] px-3 py-1 text-xs font-semibold text-[#17345C]">
              <span className="h-2 w-2 rounded-full bg-[#F2C400]" aria-hidden="true" />
              Free employer access
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-[#17345C] sm:text-5xl sm:leading-[1.12]">
              Find the talent your business needs. Across borders.
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#4A5C75] sm:text-lg">
              Discover curated, assessment-reviewed global professionals directly. Companies
              search profiles, shortlist candidates, and request interviews completely free.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <Link href="/talent" className={buttonVariants({ variant: 'primary', size: 'lg' })}>
                Explore Talent
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/join/professional"
                className={buttonVariants({ variant: 'secondary', size: 'lg' })}
              >
                Create Your Professional Profile
              </Link>
            </div>
          </div>

          {/* 4. Search Bar */}
          <form
            action="/talent"
            method="GET"
            className="mt-10 grid grid-cols-1 gap-3 rounded-[14px] border border-[#D9E1EC] bg-white p-4 shadow-[0_1px_3px_rgba(23,52,92,0.06)] sm:grid-cols-4"
          >
            <div>
              <label htmlFor="hero-q" className="mb-1 block text-xs font-semibold text-[#17345C]">
                Role or skill
              </label>
              <Input id="hero-q" name="q" placeholder="e.g. Support, Design, React" />
            </div>
            <div>
              <label htmlFor="hero-exp" className="mb-1 block text-xs font-semibold text-[#17345C]">
                Min. experience (years)
              </label>
              <Input id="hero-exp" name="experienceMin" type="number" min={0} max={50} placeholder="e.g. 2" />
            </div>
            <div>
              <label htmlFor="hero-tz" className="mb-1 block text-xs font-semibold text-[#17345C]">
                Country or time zone
              </label>
              <Input id="hero-tz" name="timezone" placeholder="e.g. UTC, Europe/London" />
            </div>
            <div className="flex items-end">
              <button type="submit" className={buttonVariants({ variant: 'primary', size: 'md' }) + ' w-full'}>
                <Search className="h-4 w-4" aria-hidden="true" />
                Search
              </button>
            </div>
          </form>
        </section>

        {/* 5. Value Strip */}
        <section className="border-y border-[#D9E1EC] bg-[#F5F7FA]">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-8 sm:grid-cols-3 sm:px-6">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#1456B8]" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-[#17345C]">Free employer access</h2>
                <p className="mt-1 text-sm text-[#4A5C75]">No subscriptions, profile-view fees, or interview charges.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[#1456B8]" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-[#17345C]">Curated profiles</h2>
                <p className="mt-1 text-sm text-[#4A5C75]">Every listed professional completes a role assessment and review.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <Globe2 className="mt-0.5 h-5 w-5 shrink-0 text-[#1456B8]" aria-hidden="true" />
              <div>
                <h2 className="text-sm font-semibold text-[#17345C]">Direct interview requests</h2>
                <p className="mt-1 text-sm text-[#4A5C75]">Schedule across time zones with clear status tracking.</p>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Categories */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <h2 className="text-2xl font-bold tracking-tight text-[#17345C]">Popular categories</h2>
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {LAUNCH_CATEGORIES.map((cat) => (
              <Link
                key={cat.slug}
                href={`/categories/${cat.slug}`}
                className="group rounded-[14px] border border-[#D9E1EC] bg-white p-5 shadow-[0_1px_2px_rgba(23,52,92,0.05)] transition-shadow hover:border-[#1456B8]/40 hover:shadow-[0_4px_12px_rgba(23,52,92,0.08)]"
              >
                <div className="flex items-center justify-between">
                  <span className="text-base font-semibold text-[#17345C] group-hover:text-[#1456B8]">
                    {cat.name}
                  </span>
                  <Badge variant="blue">Explore</Badge>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* 7. How It Works */}
        <section className="border-y border-[#D9E1EC] bg-[#F5F7FA] py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-2xl font-bold tracking-tight text-[#17345C]">How it works</h2>
            <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((item) => (
                <Card key={item.step} className="space-y-2">
                  <span className="text-xs font-bold tracking-wider text-[#1456B8]">{item.step}</span>
                  <h3 className="text-base font-semibold text-[#17345C]">{item.title}</h3>
                  <p className="text-sm text-[#4A5C75]">{item.body}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        {/* 8. Featured approved profiles — intentionally hidden when there are none */}

        {/* 9. Two Clear Paths */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <Card className="flex flex-col justify-between space-y-6">
              <div>
                <Badge variant="accent">Free for companies</Badge>
                <h2 className="mt-4 text-2xl font-bold text-[#17345C]">I&apos;m hiring</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#4A5C75]">
                  Create a verified company account to search approved professionals, build named
                  shortlists, and send direct interview requests at zero cost.
                </p>
              </div>
              <Link href="/join/company" className={buttonVariants({ variant: 'primary', size: 'md' }) + ' w-fit'}>
                Register your company
              </Link>
            </Card>
            <Card className="flex flex-col justify-between space-y-6">
              <div>
                <Badge variant="blue">Ongoing membership</Badge>
                <h2 className="mt-4 text-2xl font-bold text-[#17345C]">I&apos;m a professional</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#4A5C75]">
                  Build your profile, complete a role-appropriate assessment, control your
                  visibility, and remain discoverable across multiple roles.
                </p>
              </div>
              <Link href="/join/professional" className={buttonVariants({ variant: 'secondary', size: 'md' }) + ' w-fit'}>
                Create your profile
              </Link>
            </Card>
          </div>
        </section>

        {/* 10. Why RemoteHaya & FAQ Preview */}
        <section className="border-t border-[#D9E1EC] bg-[#F5F7FA] py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <h2 className="text-2xl font-bold tracking-tight text-[#17345C]">Frequently asked questions</h2>
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
              {FAQS.map((item) => (
                <Card key={item.q} className="space-y-2">
                  <h3 className="text-sm font-semibold text-[#17345C]">{item.q}</h3>
                  <p className="text-sm text-[#4A5C75]">{item.a}</p>
                </Card>
              ))}
            </div>
            <div className="mt-10 flex flex-col items-start justify-between gap-4 rounded-[14px] border border-[#D9E1EC] bg-white p-6 sm:flex-row sm:items-center">
              <div>
                <h3 className="text-lg font-bold text-[#17345C]">Ready to get started?</h3>
                <p className="mt-1 text-sm text-[#4A5C75]">
                  Explore approved global talent or create your professional profile today.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link href="/talent" className={buttonVariants({ variant: 'primary', size: 'md' })}>
                  Explore Talent
                </Link>
                <Link href="/join" className={buttonVariants({ variant: 'secondary', size: 'md' })}>
                  Join RemoteHaya
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
