import { PrismaClient } from '@prisma/client';
import { LAUNCH_CATEGORIES } from '@remotehaya/shared';

const prisma = new PrismaClient();

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run dev seed in production environment.');
  }

  // 1. Seed the 6 launch categories (safe reference data)
  for (const cat of LAUNCH_CATEGORIES) {
    await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, sortOrder: cat.order, isActive: true },
      create: {
        slug: cat.slug,
        name: cat.name,
        sortOrder: cat.order,
        isActive: true,
      },
    });
  }

  // 2. Hard-gated feature flags (PAYMENTS_ENABLED=false by default)
  await prisma.featureFlag.upsert({
    where: { key: 'PAYMENTS_ENABLED' },
    update: {},
    create: {
      key: 'PAYMENTS_ENABLED',
      enabled: false,
      description: 'Hard gate for payment collection, payroll, and payouts. Must remain false until legal and provider sign-off.',
    },
  });

  await prisma.featureFlag.upsert({
    where: { key: 'RECONCILIATION_ENABLED' },
    update: {},
    create: {
      key: 'RECONCILIATION_ENABLED',
      enabled: false,
      description: 'Admin reconciliation console feature flag.',
    },
  });

  // 3. Draft Membership Terms v0.1 (marked draft for lawyer review)
  await prisma.membershipTermsVersion.upsert({
    where: { version: '0.1-draft' },
    update: {},
    create: {
      version: '0.1-draft',
      title: 'Professional Membership Terms (Draft — For Lawyer Review)',
      bodyHtml:
        '<p><strong>Draft for lawyer review only.</strong> RemoteHaya is a talent-discovery marketplace and is not the legal employer, employer of record, or payroll agent. Any proposed ongoing 5% membership and services fee is not yet active.</p>',
      isDraft: true,
    },
  });

  console.log('Seed completed: categories, feature flags (PAYMENTS_ENABLED=false), draft terms.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
