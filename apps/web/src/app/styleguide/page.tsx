import { notFound } from 'next/navigation';
import { Avatar, Badge, BrandLogo, Button, Card, Input } from '@remotehaya/ui';
import { CheckCircle2, Info, ShieldAlert } from 'lucide-react';

export default function StyleguidePage() {
  if (process.env.NODE_ENV === 'production') {
    notFound();
  }

  return (
    <main className="mx-auto max-w-5xl space-y-12 px-4 py-12 sm:px-6">
      <div className="flex flex-col gap-4 border-b border-[#D9E1EC] pb-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[#1456B8]">
            Development Only
          </p>
          <h1 className="mt-1 text-3xl font-bold text-[#17345C]">RemoteHaya Design System</h1>
          <p className="mt-1 text-sm text-[#4A5C75]">
            WCAG 2.2 AA tokens and accessible primitives. Yellow (#F2C400) is never used as text on white.
          </p>
        </div>
        <BrandLogo />
      </div>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#17345C]">Colour Tokens</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="overflow-hidden rounded-lg border border-[#D9E1EC]">
            <div className="h-20 bg-[#1456B8]" />
            <div className="bg-white p-3 text-xs">
              <p className="font-semibold text-[#17345C]">Primary Blue</p>
              <p className="text-[#4A5C75]">#1456B8</p>
            </div>
          </div>
          <div className="overflow-hidden rounded-lg border border-[#D9E1EC]">
            <div className="flex h-20 items-center justify-center bg-[#F2C400] text-xs font-semibold text-[#17345C]">
              Navy on Yellow OK
            </div>
            <div className="bg-white p-3 text-xs">
              <p className="font-semibold text-[#17345C]">Accent Yellow</p>
              <p className="text-[#4A5C75]">#F2C400 (accents only)</p>
            </div>
          </div>
          <div className="overflow-hidden rounded-lg border border-[#D9E1EC]">
            <div className="h-20 bg-[#17345C]" />
            <div className="bg-white p-3 text-xs">
              <p className="font-semibold text-[#17345C]">Dark Navy</p>
              <p className="text-[#4A5C75]">#17345C</p>
            </div>
          </div>
          <div className="overflow-hidden rounded-lg border border-[#D9E1EC]">
            <div className="h-20 bg-[#F5F7FA]" />
            <div className="bg-white p-3 text-xs">
              <p className="font-semibold text-[#17345C]">Cool Grey Surface</p>
              <p className="text-[#4A5C75]">#F5F7FA</p>
            </div>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#17345C]">Buttons</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Button variant="primary">Primary Action</Button>
          <Button variant="secondary">Secondary Action</Button>
          <Button variant="ghost">Ghost Action</Button>
          <Button variant="danger">Suspend Profile</Button>
          <Button variant="primary" disabled>Disabled</Button>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#17345C]">Status Badges (text + icon, never colour alone)</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="success">
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            Approved
          </Badge>
          <Badge variant="blue">
            <Info className="h-3.5 w-3.5" aria-hidden="true" />
            Submitted
          </Badge>
          <Badge variant="accent">Free Employer Access</Badge>
          <Badge variant="warning">Changes Requested</Badge>
          <Badge variant="danger">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            Suspended
          </Badge>
          <Badge variant="neutral">Draft</Badge>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-[#17345C]">Card, Avatar &amp; Input</h2>
        <Card className="max-w-md space-y-4">
          <div className="flex items-center gap-3">
            <Avatar name="Sample Member" />
            <div>
              <p className="font-semibold text-[#17345C]">Initials Avatar</p>
              <p className="text-sm text-[#4A5C75]">Used when no consented portrait is provided</p>
            </div>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="demo-search" className="block text-sm font-medium text-[#17345C]">
              Search role or skill
            </label>
            <Input id="demo-search" placeholder="e.g. Customer Support, Figma, TypeScript" />
          </div>
        </Card>
      </section>
    </main>
  );
}
