import { InfoPage } from '@/components/info-page';

export default function HelpPage() {
  return (
    <InfoPage
      title="Help & FAQs"
      description="Find answers about profiles, assessments, employer verification, interview time zones, membership terms, and support cases."
      ctaHref="/contact"
      ctaLabel="Contact Support"
    />
  );
}
