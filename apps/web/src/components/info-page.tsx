import Link from 'next/link';
import { Card, buttonVariants } from '@remotehaya/ui';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';

export function InfoPage({
  title,
  description,
  ctaHref,
  ctaLabel,
}: {
  title: string;
  description: string;
  ctaHref: string;
  ctaLabel: string;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#17345C]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-14 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-[#17345C]">{title}</h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#4A5C75]">{description}</p>
        <Card className="mt-8 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <p className="text-sm text-[#4A5C75]">
            RemoteHaya connects companies and global professionals directly with transparent review
            and free employer access.
          </p>
          <Link href={ctaHref} className={buttonVariants({ variant: 'primary', size: 'md' })}>
            {ctaLabel}
          </Link>
        </Card>
      </main>
      <SiteFooter />
    </div>
  );
}
