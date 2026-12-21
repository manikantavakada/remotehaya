import Link from 'next/link';
import { Badge, Input, buttonVariants } from '@remotehaya/ui';
import { LAUNCH_CATEGORIES } from '@remotehaya/shared';
import {
  ArrowRight,
  Calculator,
  CalendarCheck2,
  CheckCircle2,
  Clock,
  Code2,
  Globe2,
  Headphones,
  PenTool,
  Search,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { FaqAccordion } from '@/components/faq-accordion';
import {
  BorderlessNetworkCanvas,
  Reveal,
  StaggerGrid,
  StaggerItem,
} from '@/components/motion';

const CATEGORY_META: Record<
  string,
  { icon: React.ComponentType<{ className?: string }>; desc: string }
> = {
  'customer-support': {
    icon: Headphones,
    desc: 'Escalations, onboarding, SLA ownership & multi-channel CX.',
  },
  'virtual-assistance': {
    icon: CalendarCheck2,
    desc: 'Executive scheduling, travel, research & async operations.',
  },
  design: {
    icon: PenTool,
    desc: 'Product design, accessible UI systems & UX research.',
  },
  technology: {
    icon: Code2,
    desc: 'Full-stack, backend, frontend & cloud engineering.',
  },
  finance: {
    icon: Calculator,
    desc: 'Bookkeeping, reconciliation, reporting & FP&A.',
  },
  marketing: {
    icon: TrendingUp,
    desc: 'SEO, content strategy, lifecycle & growth execution.',
  },
};

const STEPS = [
  { step: '01', title: 'Discover', body: 'Search approved professionals by role, skill, experience, country, or time zone.' },
  { step: '02', title: 'Review', body: 'Evaluate structured profiles, backed skills, credentials, and member availability.' },
  { step: '03', title: 'Interview', body: 'Send direct interview requests with automatic time-zone labelling and .ics invites.' },
  { step: '04', title: 'Hire', body: 'Track pipeline stages and record hiring outcomes — free for verified companies.' },
];

const FAQS = [
  {
    q: 'Is RemoteHaya free for employers?',
    a: 'Yes. Searching approved profiles, saving named shortlists, and requesting interviews are completely free for verified companies.',
  },
  {
    q: 'How are professionals approved?',
    a: 'Professionals build a structured profile, complete a role-appropriate assessment, and pass human review before becoming discoverable.',
  },
  {
    q: 'Is RemoteHaya the legal employer or payroll agent?',
    a: 'No. RemoteHaya is a talent-discovery marketplace, not the legal employer, employer of record, or payroll agent.',
  },
  {
    q: 'Is the proposed 5% fee active right now?',
    a: 'No. Online payments and fee collection are disabled pending legal and payment-provider validation.',
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#17345C]">
      <SiteHeader />

      <main className="flex-1">
        {/* Flagship Hero */}
        <section className="relative overflow-hidden border-b border-[#D9E1EC] bg-[#F8FAFD]">
          <BorderlessNetworkCanvas className="absolute inset-0 h-full w-full opacity-95" />

          <div className="relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pb-24 sm:pt-16">
            <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
              {/* Left: Editorial headline + CTAs */}
              <Reveal className="lg:col-span-7">
                <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#E6BA00] bg-[#FEF9E1] px-3.5 py-1.5 text-xs font-semibold text-[#17345C] shadow-sm">
                  <span className="h-2 w-2 rounded-full bg-[#F2C400]" aria-hidden="true" />
                  Free employer access · Curated global talent
                </div>

                <h1 className="text-4xl font-bold tracking-tight text-[#17345C] sm:text-6xl sm:leading-[1.06]">
                  Find the talent your business needs.{' '}
                  <span className="text-[#1456B8]">Across borders.</span>
                </h1>

                <p className="mt-6 max-w-xl text-base leading-relaxed text-[#4A5C75] sm:text-lg">
                  Discover curated, assessment-reviewed global professionals directly. Companies
                  search profiles, save shortlists, and request interviews completely free.
                </p>

                <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                  <Link
                    href="/talent"
                    className={
                      buttonVariants({ variant: 'primary', size: 'lg' }) +
                      ' shadow-[0_8px_22px_rgba(20,86,184,0.24)] transition-transform hover:-translate-y-0.5'
                    }
                  >
                    Explore Talent
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/join/professional"
                    className={
                      buttonVariants({ variant: 'secondary', size: 'lg' }) +
                      ' bg-white transition-transform hover:-translate-y-0.5'
                    }
                  >
                    Create Your Professional Profile
                  </Link>
                </div>
              </Reveal>

              {/* Right: Clean Platform Highlights Panel (zero fake metrics/testimonials) */}
              <Reveal delay={0.1} className="lg:col-span-5">
                <div className="rounded-2xl border border-[#D9E1EC] bg-white p-6 shadow-[0_18px_48px_rgba(23,52,92,0.09)]">
                  <div className="flex items-center justify-between border-b border-[#EDF1F6] pb-4">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-[#1456B8]">
                        Platform Standard
                      </p>
                      <h2 className="mt-0.5 text-base font-bold text-[#17345C]">
                        Built for direct, trusted hiring
                      </h2>
                    </div>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FEF9E1] text-[#17345C]">
                      <Globe2 className="h-5 w-5" aria-hidden="true" />
                    </span>
                  </div>

                  <div className="mt-4 space-y-3.5 text-sm">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#166534]" aria-hidden="true" />
                      <div>
                        <p className="font-semibold text-[#17345C]">$0 for companies to use</p>
                        <p className="text-xs text-[#5D6F87]">No subscriptions, profile-view fees, or interview charges.</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#1456B8]" aria-hidden="true" />
                      <div>
                        <p className="font-semibold text-[#17345C]">Assessment &amp; human review</p>
                        <p className="text-xs text-[#5D6F87]">Only approved, opted-in profiles appear in public search.</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[#1456B8]" aria-hidden="true" />
                      <div>
                        <p className="font-semibold text-[#17345C]">Time-zone aware interviews</p>
                        <p className="text-xs text-[#5D6F87]">UTC storage, local zone labels, and conflict protection.</p>
                      </div>
                    </div>
                  </div>
                </div>
              </Reveal>
            </div>

            {/* Elevated Search Bar */}
            <Reveal delay={0.14}>
              <form
                action="/talent"
                method="GET"
                className="mt-12 grid grid-cols-1 gap-3 rounded-2xl border border-[#D9E1EC] bg-white p-4 shadow-[0_14px_38px_rgba(23,52,92,0.09)] sm:grid-cols-4"
              >
                <div>
                  <label htmlFor="hero-q" className="mb-1.5 block text-xs font-semibold text-[#17345C]">
                    Role or skill
                  </label>
                  <Input id="hero-q" name="q" placeholder="e.g. Support, Design, React" />
                </div>
                <div>
                  <label htmlFor="hero-exp" className="mb-1.5 block text-xs font-semibold text-[#17345C]">
                    Min. experience (years)
                  </label>
                  <Input id="hero-exp" name="experienceMin" type="number" min={0} max={50} placeholder="e.g. 2" />
                </div>
                <div>
                  <label htmlFor="hero-tz" className="mb-1.5 block text-xs font-semibold text-[#17345C]">
                    Country or time zone
                  </label>
                  <Input id="hero-tz" name="timezone" placeholder="e.g. Europe, Asia, UTC" />
                </div>
                <div className="flex items-end">
                  <button type="submit" className={buttonVariants({ variant: 'primary', size: 'md' }) + ' w-full'}>
                    <Search className="h-4 w-4" aria-hidden="true" />
                    Search Talent
                  </button>
                </div>
              </form>
            </Reveal>
          </div>
        </section>

        {/* Value Strip */}
        <section className="border-b border-[#D9E1EC] bg-white">
          <div className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 py-9 sm:grid-cols-3 sm:px-6">
            <div className="flex items-start gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF4FC] text-[#1456B8]">
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-[#17345C]">Free employer access</h2>
                <p className="mt-1 text-sm text-[#4A5C75]">Search, shortlist, and request interviews at zero cost.</p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF4FC] text-[#1456B8]">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-[#17345C]">Curated profiles</h2>
                <p className="mt-1 text-sm text-[#4A5C75]">Structured experience, backed skills, and clear credentials.</p>
              </div>
            </div>
            <div className="flex items-start gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF4FC] text-[#1456B8]">
                <Globe2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-[#17345C]">Direct interview requests</h2>
                <p className="mt-1 text-sm text-[#4A5C75]">Coordinate across borders with transparent status tracking.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Categories Bento Grid */}
        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <Reveal className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#1456B8]">Disciplines</p>
              <h2 className="mt-1 text-3xl font-bold tracking-tight text-[#17345C]">Popular categories</h2>
            </div>
            <Link href="/talent" className="text-sm font-semibold text-[#1456B8] hover:underline">
              Browse all professionals →
            </Link>
          </Reveal>

          <StaggerGrid className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {LAUNCH_CATEGORIES.map((cat) => {
              const meta = CATEGORY_META[cat.slug];
              const Icon = meta?.icon ?? Globe2;
              return (
                <StaggerItem key={cat.slug}>
                  <Link
                    href={`/categories/${cat.slug}`}
                    className="group flex h-full flex-col justify-between rounded-2xl border border-[#D9E1EC] bg-white p-6 shadow-[0_1px_3px_rgba(23,52,92,0.04)] transition-all hover:border-[#1456B8]/50 hover:shadow-[0_12px_28px_rgba(23,52,92,0.08)]"
                  >
                    <div>
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#EEF4FC] text-[#1456B8] transition-colors group-hover:bg-[#1456B8] group-hover:text-white">
                        <Icon className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <h3 className="mt-4 text-lg font-bold text-[#17345C] group-hover:text-[#1456B8]">
                        {cat.name}
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-[#4A5C75]">
                        {meta?.desc}
                      </p>
                    </div>
                    <div className="mt-5 flex items-center justify-between pt-2">
                      <Badge variant="blue">Explore</Badge>
                      <ArrowRight className="h-4 w-4 text-[#1456B8] transition-transform group-hover:translate-x-1" aria-hidden="true" />
                    </div>
                  </Link>
                </StaggerItem>
              );
            })}
          </StaggerGrid>
        </section>

        {/* How It Works */}
        <section className="border-y border-[#D9E1EC] bg-[#F5F7FA] py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <Reveal>
              <p className="text-xs font-bold uppercase tracking-wider text-[#1456B8]">Process</p>
              <h2 className="mt-1 text-3xl font-bold tracking-tight text-[#17345C]">How it works</h2>
            </Reveal>

            <StaggerGrid className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((item) => (
                <StaggerItem key={item.step}>
                  <div className="h-full rounded-2xl border border-[#D9E1EC] bg-white p-6 shadow-[0_1px_3px_rgba(23,52,92,0.04)]">
                    <span className="inline-flex h-8 items-center rounded-full bg-[#FEF9E1] px-3 text-xs font-bold text-[#17345C]">
                      Step {item.step}
                    </span>
                    <h3 className="mt-4 text-base font-bold text-[#17345C]">{item.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4A5C75]">{item.body}</p>
                  </div>
                </StaggerItem>
              ))}
            </StaggerGrid>
          </div>
        </section>

        {/* Two Clear Paths */}
        <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <StaggerGrid className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <StaggerItem>
              <div className="flex h-full flex-col justify-between rounded-2xl border border-[#1456B8]/25 bg-[#17345C] p-8 text-white shadow-[0_14px_36px_rgba(23,52,92,0.16)]">
                <div>
                  <Badge variant="accent">Free for companies</Badge>
                  <h2 className="mt-5 text-3xl font-bold">I&apos;m hiring</h2>
                  <p className="mt-3 text-sm leading-relaxed text-white/80">
                    Create a verified company account to search approved professionals, build named
                    shortlists, and send direct interview requests at zero cost.
                  </p>
                </div>
                <Link
                  href="/join/company"
                  className="mt-8 inline-flex w-fit items-center gap-2 rounded-lg bg-[#F2C400] px-5 py-3 text-sm font-bold text-[#17345C] transition-transform hover:-translate-y-0.5"
                >
                  Register your company
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </StaggerItem>

            <StaggerItem>
              <div className="flex h-full flex-col justify-between rounded-2xl border border-[#D9E1EC] bg-white p-8 shadow-[0_8px_24px_rgba(23,52,92,0.06)]">
                <div>
                  <Badge variant="blue">Ongoing membership</Badge>
                  <h2 className="mt-5 text-3xl font-bold text-[#17345C]">I&apos;m a professional</h2>
                  <p className="mt-3 text-sm leading-relaxed text-[#4A5C75]">
                    Build your profile, complete a role-appropriate assessment, control your
                    visibility, and remain discoverable across multiple roles.
                  </p>
                </div>
                <Link
                  href="/join/professional"
                  className={buttonVariants({ variant: 'primary', size: 'lg' }) + ' mt-8 w-fit'}
                >
                  Create your profile
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </StaggerItem>
          </StaggerGrid>
        </section>

        {/* FAQ Accordion & Final CTA */}
        <section className="border-t border-[#D9E1EC] bg-[#F5F7FA] py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <Reveal className="mb-8 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-[#1456B8]">Answers</p>
              <h2 className="mt-1 text-3xl font-bold tracking-tight text-[#17345C]">
                Frequently asked questions
              </h2>
            </Reveal>

            <Reveal delay={0.08}>
              <FaqAccordion items={FAQS} />
            </Reveal>

            <Reveal delay={0.12}>
              <div className="mt-14 flex flex-col items-start justify-between gap-5 rounded-2xl bg-[#1456B8] p-8 text-white shadow-[0_14px_32px_rgba(20,86,184,0.22)] sm:flex-row sm:items-center">
                <div>
                  <h3 className="text-2xl font-bold">Ready to hire or get discovered?</h3>
                  <p className="mt-1 text-sm text-white/85">
                    Explore approved global talent or create your professional profile today.
                  </p>
                </div>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/talent"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#F2C400] px-5 py-2.5 text-sm font-bold text-[#17345C] transition-transform hover:-translate-y-0.5"
                  >
                    Explore Talent
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/join"
                    className="inline-flex items-center rounded-lg border border-white/40 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
                  >
                    Join RemoteHaya
                  </Link>
                </div>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
