import Link from 'next/link';
import { Badge, Card, buttonVariants } from '@remotehaya/ui';
import { ArrowRight, Building2, UserCheck } from 'lucide-react';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { Reveal, StaggerGrid, StaggerItem } from '@/components/motion';

export default function JoinPage() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA] text-[#17345C]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-16 sm:px-6">
        <Reveal className="text-center">
          <Badge variant="blue">Get Started</Badge>
          <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#17345C] sm:text-4xl">
            Join RemoteHaya
          </h1>
          <p className="mx-auto mt-2 max-w-xl text-sm text-[#4A5C75]">
            Choose the account type that matches how you want to use RemoteHaya.
          </p>
        </Reveal>

        <StaggerGrid className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          <StaggerItem>
            <Card className="flex h-full flex-col justify-between space-y-6 p-8 shadow-[0_8px_24px_rgba(23,52,92,0.06)]">
              <div>
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EEF4FC] text-[#1456B8]">
                  <UserCheck className="h-6 w-6" aria-hidden="true" />
                </span>
                <h2 className="mt-5 text-2xl font-bold text-[#17345C]">I&apos;m a professional</h2>
                <p className="mt-2 text-sm leading-relaxed text-[#4A5C75]">
                  Create your profile, complete a role assessment, control visibility, and receive
                  direct interview invitations across borders.
                </p>
              </div>
              <Link
                href="/join/professional"
                className={buttonVariants({ variant: 'primary', size: 'lg' }) + ' w-fit'}
              >
                Join as a Professional
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </Card>
          </StaggerItem>

          <StaggerItem>
            <div className="flex h-full flex-col justify-between space-y-6 rounded-2xl bg-[#17345C] p-8 text-white shadow-[0_14px_32px_rgba(23,52,92,0.16)]">
              <div>
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-white/10 text-[#F2C400]">
                  <Building2 className="h-6 w-6" aria-hidden="true" />
                </span>
                <h2 className="mt-5 text-2xl font-bold">I&apos;m hiring</h2>
                <p className="mt-2 text-sm leading-relaxed text-white/80">
                  Free company access. Verify your business to search approved talent, save
                  shortlists, and request interviews.
                </p>
              </div>
              <Link
                href="/join/company"
                className="inline-flex w-fit items-center gap-2 rounded-lg bg-[#F2C400] px-5 py-3 text-sm font-bold text-[#17345C] transition-transform hover:-translate-y-0.5"
              >
                Join as a Company
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </StaggerItem>
        </StaggerGrid>
      </main>
      <SiteFooter />
    </div>
  );
}
