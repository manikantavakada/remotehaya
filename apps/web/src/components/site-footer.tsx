import Link from 'next/link';

export function SiteFooter() {
  return (
    <footer className="border-t border-[#D9E1EC] bg-[#17345C] text-white">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-start sm:justify-between sm:px-6">
        <div className="max-w-sm">
          <p className="text-base font-bold">RemoteHaya</p>
          <p className="mt-1 text-sm text-white/80">
            Global talent. Direct access. Seamless employment.
          </p>
          <p className="mt-3 text-xs text-white/70">
            RemoteHaya is a talent-discovery marketplace, not the legal employer, employer of
            record, or payroll agent.
          </p>
        </div>

        <nav aria-label="Footer navigation" className="grid grid-cols-2 gap-x-10 gap-y-2 text-sm text-white/90 sm:grid-cols-3">
          <Link href="/about" className="hover:text-white">About</Link>
          <Link href="/talent" className="hover:text-white">Find Talent</Link>
          <Link href="/join" className="hover:text-white">Join</Link>
          <Link href="/help" className="hover:text-white">FAQs</Link>
          <Link href="/contact" className="hover:text-white">Contact</Link>
          <Link href="/report" className="hover:text-white">Report</Link>
          <Link href="/legal/privacy" className="hover:text-white">Privacy</Link>
          <Link href="/legal/terms" className="hover:text-white">Terms</Link>
          <Link href="/legal/cookies" className="hover:text-white">Cookies</Link>
        </nav>
      </div>
    </footer>
  );
}
