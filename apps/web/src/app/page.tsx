import Link from 'next/link';
import { BrandLogo, Badge, buttonVariants } from '@remotehaya/ui';
import { ArrowRight, CheckCircle2, Globe2, ShieldCheck } from 'lucide-react';
import { LAUNCH_CATEGORIES } from '@remotehaya/shared';

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#17345C]">
      {/* Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#D9E1EC] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/" className="shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1456B8] rounded-md">
            <BrandLogo />
          </Link>

          <nav aria-label="Main navigation" className="hidden items-center gap-6 text-sm font-medium text-[#17345C] md:flex">
            <Link href="/talent" className="hover:text-[#1456B8]">Find Talent</Link>
            <Link href="/how-it-works" className="hover:text-[#1456B8]">How It Works</Link>
            <Link href="/for-professionals" className="hover:text-[#1456B8]">For Professionals</Link>
            <Link href="/for-companies" className="hover:text-[#1456B8]">For Companies</Link>
            <Link href="/about" className="hover:text-[#1456B8]">About</Link>
          </nav>

          <div className="flex items-center gap-2 sm:gap-3">
            <Link href="/sign-in" className={buttonVariants({ variant: 'ghost', size: 'sm' })}>
              Sign In
            </Link>
            <Link href="/join" className={buttonVariants({ variant: 'primary', size: 'sm' })}>
              Join
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* Hero — spacious, text-led, no decorative patterns or stock collages */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pb-24 sm:pt-20">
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
        </section>

        {/* Value Strip */}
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

        {/* Categories */}
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#17345C]">Popular categories</h2>
              <p className="mt-2 text-sm text-[#4A5C75]">
                Browse approved talent by discipline. Phase 1 foundation shell — full directory arrives in Phase 5.
              </p>
            </div>
            {process.env.NODE_ENV !== 'production' ? (
              <Link href="/styleguide" className="text-sm font-semibold text-[#1456B8] hover:underline">
                View dev /styleguide →
              </Link>
            ) : null}
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
      </main>

      {/* Footer */}
      <footer className="border-t border-[#D9E1EC] bg-[#17345C] text-white">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="text-sm font-semibold">RemoteHaya</p>
            <p className="mt-1 text-xs text-white/80">
              Global talent. Direct access. Seamless employment.
            </p>
          </div>
          <nav aria-label="Footer navigation" className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-white/90">
            <Link href="/about" className="hover:text-white">About</Link>
            <Link href="/talent" className="hover:text-white">Find Talent</Link>
            <Link href="/join" className="hover:text-white">Join</Link>
            <Link href="/help" className="hover:text-white">FAQs</Link>
            <Link href="/contact" className="hover:text-white">Contact</Link>
            <Link href="/legal/privacy" className="hover:text-white">Privacy</Link>
            <Link href="/legal/terms" className="hover:text-white">Terms</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
