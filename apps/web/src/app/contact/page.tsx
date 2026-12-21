import { InfoPage } from '@/components/info-page';

export default function ContactPage() {
  return (
    <InfoPage
      title="Contact RemoteHaya"
      description="Questions about onboarding, company verification, privacy requests, or marketplace standards? Sign in to open a tracked support case."
      ctaHref="/sign-in"
      ctaLabel="Sign In for Support"
    />
  );
}
