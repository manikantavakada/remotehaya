import type { MetadataRoute } from 'next';
import { LAUNCH_CATEGORIES } from '@remotehaya/shared';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    '',
    '/talent',
    '/how-it-works',
    '/for-professionals',
    '/for-companies',
    '/about',
    '/help',
    '/contact',
    '/join',
    '/join/professional',
    '/join/company',
  ];

  const categoryRoutes = LAUNCH_CATEGORIES.map((c) => `/categories/${c.slug}`);

  return [...staticRoutes, ...categoryRoutes].map((route) => ({
    url: `${SITE_URL}${route}`,
    changeFrequency: route === '/talent' ? 'daily' : 'weekly',
    priority: route === '' ? 1 : route.startsWith('/categories/') ? 0.8 : 0.7,
  }));
}
