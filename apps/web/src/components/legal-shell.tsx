import Link from 'next/link';
import { SiteFooter } from './site-footer';
import { SiteHeader } from './site-header';
import { AlertTriangle } from 'lucide-react';
import { Reveal } from './motion';

const LEGAL_LINKS = [
  { href: '/legal/terms', label: 'Terms of Use' },
  { href: '/legal/privacy', label: 'Privacy Notice' },
  { href: '/legal/cookies', label: 'Cookie Notice' },
  { href: '/legal/membership-terms', label: 'Membership Terms' },
  { href: '/legal/employer-acceptable-use', label: 'Employer Acceptable Use' },
  { href: '/legal/marketplace-standards', label: 'Marketplace Standards' },
  { href: '/legal/disputes', label: 'Disputes & Complaints' },
];

export function LegalPageShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#17345C]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
        <div
          role="note"
          className="mb-8 flex items-start gap-3 rounded-lg border border-[#FDE68A] bg-[#FEF9C3] p-4 text-sm text-[#854D0E]"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <p className="font-semibold">Draft — for lawyer review only</p>
            <p className="mt-0.5">
              This policy document is a placeholder draft and does not constitute legal advice. It
              must be reviewed and approved by qualified legal counsel before production launch.
            </p>
          </div>
        </div>

        <Reveal>
          <h1 className="text-3xl font-bold tracking-tight text-[#17345C]">{title}</h1>

          <div className="mt-6 space-y-4 rounded-2xl border border-[#D9E1EC] bg-white p-6 text-sm leading-relaxed text-[#4A5C75] shadow-sm sm:p-8">
            {children}
          </div>
        </Reveal>

        <div className="mt-12 border-t border-[#D9E1EC] pt-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#5D6F87]">
            All Legal Drafts
          </p>
          <div className="mt-3 flex flex-wrap gap-3 text-sm">
            {LEGAL_LINKS.map((item) => (
              <Link key={item.href} href={item.href} className="text-[#1456B8] hover:underline">
                {item.label}
              </Link>
            ))}
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
