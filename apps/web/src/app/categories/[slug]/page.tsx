import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { LAUNCH_CATEGORIES } from '@remotehaya/shared';
import { Badge, buttonVariants } from '@remotehaya/ui';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';

export function generateStaticParams() {
  return LAUNCH_CATEGORIES.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const cat = LAUNCH_CATEGORIES.find((c) => c.slug === slug);
  if (!cat) return { title: 'Category not found' };
  return {
    title: `${cat.name} Professionals`,
    description: `Discover approved remote ${cat.name.toLowerCase()} professionals on RemoteHaya. Free employer access.`,
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const cat = LAUNCH_CATEGORIES.find((c) => c.slug === slug);
  if (!cat) notFound();

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#17345C]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-14 sm:px-6">
        <Badge variant="blue">Category</Badge>
        <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#17345C] sm:text-4xl">
          {cat.name} professionals
        </h1>
        <p className="mt-3 max-w-2xl text-base text-[#4A5C75]">
          Browse curated, assessment-reviewed {cat.name.toLowerCase()} professionals worldwide.
          Companies search, shortlist, and request interviews free of charge.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href={`/talent?category=${cat.slug}`}
            className={buttonVariants({ variant: 'primary', size: 'md' })}
          >
            Search {cat.name} talent
          </Link>
          <Link
            href="/join/professional"
            className={buttonVariants({ variant: 'secondary', size: 'md' })}
          >
            List your {cat.name} profile
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
