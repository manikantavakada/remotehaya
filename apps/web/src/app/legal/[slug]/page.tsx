import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { LegalPageShell } from '@/components/legal-shell';

const LEGAL_DOCS: Record<string, { title: string; sections: Array<{ heading: string; body: string }> }> = {
  terms: {
    title: 'Terms of Use',
    sections: [
      {
        heading: '1. Platform Role',
        body: 'RemoteHaya operates a global talent-discovery marketplace connecting independent professionals and companies. RemoteHaya is not the legal employer, employer of record, or payroll agent.',
      },
      {
        heading: '2. Accounts & Truthfulness',
        body: 'Professionals and companies must provide accurate information, maintain account security, and comply with applicable laws in their jurisdictions.',
      },
    ],
  },
  privacy: {
    title: 'Privacy Notice',
    sections: [
      {
        heading: '1. Data We Collect',
        body: 'Account details, profile information you choose to provide, assessment submissions, verification documents (restricted to authorised staff), and security logs.',
      },
      {
        heading: '2. Public vs Private Fields',
        body: 'Private contact details, home addresses, and identity documents are never exposed publicly. Approved public profiles display only explicitly allow-listed fields.',
      },
      {
        heading: '3. Your Rights',
        body: 'Users may request data export or account deletion through platform settings or support.',
      },
    ],
  },
  cookies: {
    title: 'Cookie Notice',
    sections: [
      {
        heading: '1. Essential Cookies',
        body: 'We use strictly necessary httpOnly session cookies and CSRF protection cookies to keep your account secure.',
      },
      {
        heading: '2. Optional Cookies',
        body: 'Non-essential cookies remain disabled unless you explicitly consent via the cookie preference banner.',
      },
    ],
  },
  'membership-terms': {
    title: 'Professional Membership Terms',
    sections: [
      {
        heading: '1. Proposed Fee Status',
        body: 'The proposed ongoing 5% membership and services fee on qualifying earnings is NOT yet active and is subject to legal and payment-provider validation.',
      },
      {
        heading: '2. Versioned Acceptance',
        body: 'Any future updates to membership terms or fee rules will require advance notice and explicit, immutable acknowledgement before taking effect.',
      },
    ],
  },
  'employer-acceptable-use': {
    title: 'Employer Acceptable Use Policy',
    sections: [
      {
        heading: '1. Legitimate Hiring Only',
        body: 'Verified employers may use RemoteHaya solely for genuine hiring and talent evaluation. Scraping, spam, discrimination, and fraudulent offers are prohibited.',
      },
    ],
  },
  'marketplace-standards': {
    title: 'Marketplace Standards',
    sections: [
      {
        heading: '1. Professional Conduct',
        body: 'All members must represent skills, credentials, and availability truthfully and communicate respectfully throughout assessments, interviews, and hiring.',
      },
    ],
  },
  disputes: {
    title: 'Disputes and Complaints Process',
    sections: [
      {
        heading: '1. Manual Review',
        body: 'During launch, disputes, cancellations, and complaints are handled manually through tracked Support Cases and reviewed by authorised operations staff.',
      },
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(LEGAL_DOCS).map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const doc = LEGAL_DOCS[slug];
  return { title: doc ? `${doc.title} (Draft)` : 'Legal Document' };
}

export default async function LegalDocumentPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = LEGAL_DOCS[slug];
  if (!doc) notFound();

  return (
    <LegalPageShell title={doc.title}>
      {doc.sections.map((section) => (
        <section key={section.heading} className="space-y-1.5">
          <h2 className="text-base font-semibold text-[#17345C]">{section.heading}</h2>
          <p>{section.body}</p>
        </section>
      ))}
    </LegalPageShell>
  );
}
