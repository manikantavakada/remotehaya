import { InfoPage } from '@/components/info-page';

export default function ReportPage() {
  return (
    <InfoPage
      title="Report a profile or safety issue"
      description="Help keep RemoteHaya trustworthy. Report inaccurate profiles, suspicious employer activity, or policy violations for prompt operations review."
      ctaHref="/sign-in"
      ctaLabel="Submit a Report"
    />
  );
}
