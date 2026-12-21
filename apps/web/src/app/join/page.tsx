import Link from 'next/link';
import { Card, buttonVariants } from '@remotehaya/ui';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';

export default function JoinPage() {
  return (
    <div className="flex min-h-screen flex-col bg-white text-[#17345C]">
      <SiteHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-16 sm:px-6">
        <h1 className="text-3xl font-bold tracking-tight text-[#17345C]">Join RemoteHaya</h1>
        <p className="mt-2 text-sm text-[#4A5C75]">
          Choose the account type that matches how you want to use RemoteHaya.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
          <Card className="flex flex-col justify-between space-y-6">
            <div>
              <h2 className="text-xl font-bold text-[#17345C]">I&apos;m a professional</h2>
              <p className="mt-2 text-sm text-[#4A5C75]">
                Create your profile, complete a role assessment, control visibility, and receive
                direct interview invitations.
              </p>
            </div>
            <Link
              href="/join/professional"
              className={buttonVariants({ variant: 'primary', size: 'md' }) + ' w-fit'}
            >
              Join as a Professional
            </Link>
          </Card>

          <Card className="flex flex-col justify-between space-y-6">
            <div>
              <h2 className="text-xl font-bold text-[#17345C]">I&apos;m hiring</h2>
              <p className="mt-2 text-sm text-[#4A5C75]">
                Free company access. Verify your business to search approved talent, save
                shortlists, and request interviews.
              </p>
            </div>
            <Link
              href="/join/company"
              className={buttonVariants({ variant: 'secondary', size: 'md' }) + ' w-fit'}
            >
              Join as a Company
            </Link>
          </Card>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
