import { PrismaClient, AvailabilityStatus, PayPeriod } from '@prisma/client';
import { hash } from '@node-rs/argon2';
import { LAUNCH_CATEGORIES } from '@remotehaya/shared';

const prisma = new PrismaClient();

async function hashPw(pw: string): Promise<string> {
  return hash(pw, { memoryCost: 19456, timeCost: 2, parallelism: 1 });
}

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run dev seed in production environment.');
  }

  console.log('Seeding RemoteHaya development database (visibly fictional demo data)...');

  // 1. Launch categories
  const categoryMap = new Map<string, string>();
  for (const cat of LAUNCH_CATEGORIES) {
    const row = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, sortOrder: cat.order, isActive: true },
      create: {
        slug: cat.slug,
        name: cat.name,
        sortOrder: cat.order,
        isActive: true,
      },
    });
    categoryMap.set(cat.slug, row.id);
  }

  // 2. Hard-gated feature flags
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

  // 3. Draft membership terms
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

  // 4. Skills
  const skillNames = [
    'Zendesk', 'Customer Onboarding', 'SLA Management', 'Executive Calendar', 'Travel Planning',
    'Notion', 'Figma', 'Design Systems', 'UX Research', 'TypeScript', 'React', 'PostgreSQL',
    'Node.js', 'Bookkeeping', 'QuickBooks', 'Financial Modeling', 'SEO', 'Content Strategy',
    'Paid Search', 'HubSpot',
  ];
  const skillMap = new Map<string, string>();
  for (const name of skillNames) {
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const row = await prisma.skill.upsert({
      where: { slug },
      update: { name },
      create: { slug, name },
    });
    skillMap.set(slug, row.id);
  }

  // 5. Roles
  const rolesDef = [
    { categorySlug: 'customer-support', slug: 'customer-support-specialist', name: 'Customer Support Specialist' },
    { categorySlug: 'virtual-assistance', slug: 'executive-virtual-assistant', name: 'Executive Virtual Assistant' },
    { categorySlug: 'design', slug: 'product-designer', name: 'Product Designer' },
    { categorySlug: 'technology', slug: 'full-stack-engineer', name: 'Full-Stack Software Engineer' },
    { categorySlug: 'finance', slug: 'senior-bookkeeper', name: 'Senior Bookkeeper' },
    { categorySlug: 'marketing', slug: 'growth-marketing-specialist', name: 'Growth Marketing Specialist' },
  ];
  const roleMap = new Map<string, string>();
  for (const r of rolesDef) {
    const row = await prisma.role.upsert({
      where: { slug: r.slug },
      update: { name: r.name, categoryId: categoryMap.get(r.categorySlug)! },
      create: {
        slug: r.slug,
        name: r.name,
        categoryId: categoryMap.get(r.categorySlug)!,
      },
    });
    roleMap.set(r.slug, row.id);
  }

  // 6. Staff accounts (dev only)
  const adminPw = await hashPw('AdminPass!2026');
  const supportPw = await hashPw('SupportPass!2026');
  const employerPw = await hashPw('EmployerPass!2026');
  const talentPw = await hashPw('TalentPass!2026');

  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@remotehaya.example.com' },
    update: { passwordHash: adminPw, role: 'ADMIN', status: 'ACTIVE', emailVerifiedAt: new Date() },
    create: {
      email: 'admin@remotehaya.example.com',
      passwordHash: adminPw,
      role: 'ADMIN',
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
      mfaEnabled: false,
    },
  });

  const supportUser = await prisma.user.upsert({
    where: { email: 'support@remotehaya.example.com' },
    update: { passwordHash: supportPw, role: 'SUPPORT', status: 'ACTIVE', emailVerifiedAt: new Date() },
    create: {
      email: 'support@remotehaya.example.com',
      passwordHash: supportPw,
      role: 'SUPPORT',
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
      mfaEnabled: false,
    },
  });

  // 7. Employer accounts (1 Verified, 1 Pending)
  const verifiedEmployerUser = await prisma.user.upsert({
    where: { email: 'hiring@northwind-demo.example.com' },
    update: { passwordHash: employerPw, role: 'EMPLOYER', status: 'ACTIVE', emailVerifiedAt: new Date() },
    create: {
      email: 'hiring@northwind-demo.example.com',
      passwordHash: employerPw,
      role: 'EMPLOYER',
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
    },
  });

  const verifiedEmployer = await prisma.employerAccount.upsert({
    where: { userId: verifiedEmployerUser.id },
    update: { status: 'VERIFIED', verifiedAt: new Date() },
    create: {
      userId: verifiedEmployerUser.id,
      companyName: 'Northwind Labs (Demo)',
      website: 'https://northwind-demo.example.com',
      registrationCountry: 'GB',
      businessEmail: 'hiring@northwind-demo.example.com',
      representativeName: 'Alex Rivera (Demo)',
      representativeRole: 'Operations Lead',
      industry: 'Software',
      description: 'Fictional development seed company used to demonstrate verified employer access.',
      status: 'VERIFIED',
      verifiedAt: new Date(),
    },
  });

  const pendingEmployerUser = await prisma.user.upsert({
    where: { email: 'pending@harbor-demo.example.com' },
    update: { passwordHash: employerPw, role: 'EMPLOYER', status: 'ACTIVE', emailVerifiedAt: new Date() },
    create: {
      email: 'pending@harbor-demo.example.com',
      passwordHash: employerPw,
      role: 'EMPLOYER',
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
    },
  });

  await prisma.employerAccount.upsert({
    where: { userId: pendingEmployerUser.id },
    update: { status: 'PENDING' },
    create: {
      userId: pendingEmployerUser.id,
      companyName: 'Harbor Advisory (Demo)',
      website: 'https://harbor-demo.example.com',
      registrationCountry: 'CA',
      businessEmail: 'pending@harbor-demo.example.com',
      representativeName: 'Jordan Lee (Demo)',
      representativeRole: 'Founder',
      industry: 'Consulting',
      description: 'Fictional pending company awaiting admin verification in development seed.',
      status: 'PENDING',
    },
  });

  // 8. Six visibly fictional APPROVED & PUBLIC professionals (one per launch category)
  const demoProfiles = [
    {
      email: 'demo-support@talent.example.com',
      slug: 'maya-santos-demo',
      firstName: 'Maya',
      lastName: 'Santos (Demo)',
      categorySlug: 'customer-support',
      roleSlug: 'customer-support-specialist',
      headline: 'Senior Customer Support Specialist (B2B SaaS)',
      summary: 'Fictional demo profile. 6 years resolving technical escalations, improving CSAT, and building self-serve knowledge bases.',
      country: 'PH',
      timezone: 'Asia/Manila',
      yearsExperience: 6,
      availability: AvailabilityStatus.AVAILABLE_NOW,
      skills: ['zendesk', 'customer-onboarding', 'sla-management'],
      languages: [{ code: 'en', name: 'English', proficiency: 'Fluent' }, { code: 'tl', name: 'Tagalog', proficiency: 'Native' }],
      compAmountMinor: 180000,
      compCurrency: 'USD',
      compPeriod: PayPeriod.MONTHLY,
    },
    {
      email: 'demo-va@talent.example.com',
      slug: 'amara-okafor-demo',
      firstName: 'Amara',
      lastName: 'Okafor (Demo)',
      categorySlug: 'virtual-assistance',
      roleSlug: 'executive-virtual-assistant',
      headline: 'Executive Virtual Assistant & Operations Coordinator',
      summary: 'Fictional demo profile. Supporting distributed founders with multi-timezone calendar orchestration, travel logistics, and Notion workspaces.',
      country: 'NG',
      timezone: 'Africa/Lagos',
      yearsExperience: 5,
      availability: AvailabilityStatus.AVAILABLE_SOON,
      skills: ['executive-calendar', 'travel-planning', 'notion'],
      languages: [{ code: 'en', name: 'English', proficiency: 'Native' }],
      compAmountMinor: 160000,
      compCurrency: 'USD',
      compPeriod: PayPeriod.MONTHLY,
    },
    {
      email: 'demo-design@talent.example.com',
      slug: 'clara-mendez-demo',
      firstName: 'Clara',
      lastName: 'Mendez (Demo)',
      categorySlug: 'design',
      roleSlug: 'product-designer',
      headline: 'Product Designer & Design Systems Specialist',
      summary: 'Fictional demo profile. Designing accessible web and mobile products, component libraries, and research-backed onboarding flows.',
      country: 'PT',
      timezone: 'Europe/Lisbon',
      yearsExperience: 7,
      availability: AvailabilityStatus.OPEN_TO_OFFERS,
      skills: ['figma', 'design-systems', 'ux-research'],
      languages: [{ code: 'en', name: 'English', proficiency: 'Fluent' }, { code: 'pt', name: 'Portuguese', proficiency: 'Native' }],
      compAmountMinor: 420000,
      compCurrency: 'EUR',
      compPeriod: PayPeriod.MONTHLY,
    },
    {
      email: 'demo-tech@talent.example.com',
      slug: 'arjun-nair-demo',
      firstName: 'Arjun',
      lastName: 'Nair (Demo)',
      categorySlug: 'technology',
      roleSlug: 'full-stack-engineer',
      headline: 'Full-Stack TypeScript & PostgreSQL Engineer',
      summary: 'Fictional demo profile. Experienced building APIs, accessible React/Next.js frontends, and reliable database-backed web platforms.',
      country: 'IN',
      timezone: 'Asia/Kolkata',
      yearsExperience: 8,
      availability: AvailabilityStatus.AVAILABLE_NOW,
      skills: ['typescript', 'react', 'postgresql', 'node-js'],
      languages: [{ code: 'en', name: 'English', proficiency: 'Fluent' }],
      compAmountMinor: 450000,
      compCurrency: 'USD',
      compPeriod: PayPeriod.MONTHLY,
    },
    {
      email: 'demo-finance@talent.example.com',
      slug: 'tomasz-kowalski-demo',
      firstName: 'Tomasz',
      lastName: 'Kowalski (Demo)',
      categorySlug: 'finance',
      roleSlug: 'senior-bookkeeper',
      headline: 'Senior Bookkeeper & FP&A Analyst',
      summary: 'Fictional demo profile. Monthly closes, multi-currency reconciliation, management reporting, and cash-flow forecasting for remote teams.',
      country: 'PL',
      timezone: 'Europe/Warsaw',
      yearsExperience: 9,
      availability: AvailabilityStatus.AVAILABLE_NOW,
      skills: ['bookkeeping', 'quickbooks', 'financial-modeling'],
      languages: [{ code: 'en', name: 'English', proficiency: 'Fluent' }, { code: 'pl', name: 'Polish', proficiency: 'Native' }],
      compAmountMinor: 380000,
      compCurrency: 'EUR',
      compPeriod: PayPeriod.MONTHLY,
    },
    {
      email: 'demo-marketing@talent.example.com',
      slug: 'nadia-benali-demo',
      firstName: 'Nadia',
      lastName: 'Benali (Demo)',
      categorySlug: 'marketing',
      roleSlug: 'growth-marketing-specialist',
      headline: 'Growth & Content Marketing Specialist',
      summary: 'Fictional demo profile. Organic SEO growth, conversion copywriting, HubSpot lifecycle campaigns, and measurable demand generation.',
      country: 'GB',
      timezone: 'Europe/London',
      yearsExperience: 5,
      availability: AvailabilityStatus.AVAILABLE_SOON,
      skills: ['seo', 'content-strategy', 'paid-search', 'hubspot'],
      languages: [{ code: 'en', name: 'English', proficiency: 'Fluent' }, { code: 'fr', name: 'French', proficiency: 'Fluent' }],
      compAmountMinor: 360000,
      compCurrency: 'GBP',
      compPeriod: PayPeriod.MONTHLY,
    },
  ];

  let firstProfileId: string | null = null;
  for (const p of demoProfiles) {
    const user = await prisma.user.upsert({
      where: { email: p.email },
      update: { passwordHash: talentPw, role: 'PROFESSIONAL', status: 'ACTIVE', emailVerifiedAt: new Date() },
      create: {
        email: p.email,
        passwordHash: talentPw,
        role: 'PROFESSIONAL',
        status: 'ACTIVE',
        emailVerifiedAt: new Date(),
      },
    });

    const profile = await prisma.professionalProfile.upsert({
      where: { userId: user.id },
      update: {
        displayName: `${p.firstName} ${p.lastName}`,
        headline: p.headline,
        summary: p.summary,
        primaryCategoryId: categoryMap.get(p.categorySlug)!,
        country: p.country,
        timezone: p.timezone,
        yearsExperience: p.yearsExperience,
        status: 'APPROVED',
        isPublic: true,
        indexOptIn: true,
        approvedAt: new Date(),
        compAmountMinor: p.compAmountMinor,
        compCurrency: p.compCurrency,
        compPeriod: p.compPeriod,
        compPublic: false,
      },
      create: {
        userId: user.id,
        slug: p.slug,
        displayName: `${p.firstName} ${p.lastName}`,
        firstName: p.firstName,
        lastName: p.lastName,
        headline: p.headline,
        summary: p.summary,
        primaryCategoryId: categoryMap.get(p.categorySlug)!,
        country: p.country,
        timezone: p.timezone,
        yearsExperience: p.yearsExperience,
        status: 'APPROVED',
        isPublic: true,
        indexOptIn: true,
        approvedAt: new Date(),
        compAmountMinor: p.compAmountMinor,
        compCurrency: p.compCurrency,
        compPeriod: p.compPeriod,
        compPublic: false,
      },
    });

    if (!firstProfileId) firstProfileId = profile.id;

    await prisma.availability.upsert({
      where: { profileId: profile.id },
      update: { status: p.availability, timezone: p.timezone, hoursPerWeek: 40, workingHours: '09:00–17:00' },
      create: { profileId: profile.id, status: p.availability, timezone: p.timezone, hoursPerWeek: 40, workingHours: '09:00–17:00' },
    });

    await prisma.profileRole.upsert({
      where: { profileId_roleId: { profileId: profile.id, roleId: roleMap.get(p.roleSlug)! } },
      update: { isPrimary: true, backedByAssessment: true },
      create: { profileId: profile.id, roleId: roleMap.get(p.roleSlug)!, isPrimary: true, backedByAssessment: true },
    });

    for (const sk of p.skills) {
      const skillId = skillMap.get(sk);
      if (skillId) {
        await prisma.profileSkill.upsert({
          where: { profileId_skillId: { profileId: profile.id, skillId } },
          update: {},
          create: { profileId: profile.id, skillId, yearsUsed: 3 },
        });
      }
    }

    for (const lang of p.languages) {
      await prisma.language.upsert({
        where: { profileId_code: { profileId: profile.id, code: lang.code } },
        update: { name: lang.name, proficiency: lang.proficiency },
        create: { profileId: profile.id, code: lang.code, name: lang.name, proficiency: lang.proficiency },
      });
    }

    const expCount = await prisma.experience.count({ where: { profileId: profile.id } });
    if (expCount === 0) {
      await prisma.experience.create({
        data: {
          profileId: profile.id,
          title: p.headline,
          company: 'Example Remote Co (Demo)',
          startDate: new Date('2022-01-01'),
          isCurrent: true,
          description: 'Fictional experience entry for local development demonstration.',
          isPublic: true,
        },
      });
    }

    const credCount = await prisma.credential.count({ where: { profileId: profile.id } });
    if (credCount === 0) {
      await prisma.credential.createMany({
        data: [
          {
            profileId: profile.id,
            type: 'Certification',
            title: 'RemoteHaya Role Assessment Passed',
            issuer: 'RemoteHaya Review Team (Demo)',
            issuedYear: 2026,
            verificationStatus: 'VERIFIED',
            isPublic: true,
          },
          {
            profileId: profile.id,
            type: 'Education',
            title: 'Bachelor Degree (Demo)',
            issuer: 'Example University',
            issuedYear: 2019,
            verificationStatus: 'SELF_DECLARED',
            isPublic: true,
          },
        ],
      });
    }
  }

  // 9. One DRAFT/PRIVATE profile (must never appear in /talent)
  const draftUser = await prisma.user.upsert({
    where: { email: 'draft-pro@talent.example.com' },
    update: { passwordHash: talentPw, role: 'PROFESSIONAL', status: 'ACTIVE' },
    create: {
      email: 'draft-pro@talent.example.com',
      passwordHash: talentPw,
      role: 'PROFESSIONAL',
      status: 'ACTIVE',
    },
  });
  await prisma.professionalProfile.upsert({
    where: { userId: draftUser.id },
    update: { status: 'DRAFT', isPublic: false },
    create: {
      userId: draftUser.id,
      slug: 'private-draft-demo',
      displayName: 'Private Draft Member (Demo)',
      firstName: 'Private',
      lastName: 'Draft',
      country: 'US',
      timezone: 'America/New_York',
      status: 'DRAFT',
      isPublic: false,
      indexOptIn: false,
    },
  });

  // 10. Sample shortlist & support case
  const shortlist = await prisma.shortlist.upsert({
    where: { employerId_name: { employerId: verifiedEmployer.id, name: 'Q1 Operations Shortlist (Demo)' } },
    update: {},
    create: { employerId: verifiedEmployer.id, name: 'Q1 Operations Shortlist (Demo)' },
  });
  if (firstProfileId) {
    await prisma.shortlistItem.upsert({
      where: { shortlistId_profileId: { shortlistId: shortlist.id, profileId: firstProfileId } },
      update: {},
      create: { shortlistId: shortlist.id, profileId: firstProfileId, note: 'Strong B2B SaaS support experience (demo).' },
    });
  }

  const caseCount = await prisma.supportCase.count({ where: { requesterId: verifiedEmployerUser.id } });
  if (caseCount === 0) {
    await prisma.supportCase.create({
      data: {
        requesterId: verifiedEmployerUser.id,
        assignedToId: supportUser.id,
        subject: 'Demo: Question about interview scheduling time zones',
        description: 'Fictional support case assigned to support@remotehaya.example.com.',
        status: 'OPEN',
      },
    });
  }

  await prisma.auditLog.create({
    data: {
      actorUserId: adminUser.id,
      action: 'DEV_SEED_COMPLETED',
      entityType: 'System',
      entityId: 'seed-v1',
      reason: 'Populated visibly fictional development seed data',
    },
  });

  console.log('Seed completed successfully! Dev login accounts:');
  console.log('  ADMIN:        admin@remotehaya.example.com       / AdminPass!2026');
  console.log('  SUPPORT:      support@remotehaya.example.com     / SupportPass!2026');
  console.log('  EMPLOYER (V): hiring@northwind-demo.example.com  / EmployerPass!2026');
  console.log('  EMPLOYER (P): pending@harbor-demo.example.com    / EmployerPass!2026');
  console.log('  PRO (Public): demo-support@talent.example.com    / TalentPass!2026');
  console.log('  PRO (Draft):  draft-pro@talent.example.com       / TalentPass!2026');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
