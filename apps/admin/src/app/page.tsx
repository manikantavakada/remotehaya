import { Badge, BrandLogo, Card } from '@remotehaya/ui';
import { Lock, ShieldCheck } from 'lucide-react';

const ADMIN_SECTIONS = [
  'Overview',
  'Professionals',
  'Reviews',
  'Assessments',
  'Employers',
  'Verification',
  'Categories',
  'Interviews',
  'Employment',
  'Fee Rules & Ledger',
  'Reconciliation (Off)',
  'Support Cases',
  'Reports',
  'Audit Log',
  'Permissions',
];

export default function AdminHomePage() {
  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#17345C]">
      <header className="border-b border-[#D9E1EC] bg-[#17345C] text-white">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <BrandLogo variant="dark" />
            <span className="hidden text-sm font-semibold text-white/90 sm:inline">
              Admin &amp; Support Console
            </span>
          </div>
          <Badge variant="accent">
            <Lock className="h-3 w-3" aria-hidden="true" />
            MFA Required
          </Badge>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-10 sm:px-6">
        <Card className="space-y-3">
          <div className="flex items-center gap-2 text-[#1456B8]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            <h1 className="text-xl font-bold text-[#17345C]">
              RemoteHaya Operations Console
            </h1>
          </div>
          <p className="max-w-2xl text-sm text-[#4A5C75]">
            This dedicated application is isolated from the public site, sends{' '}
            <code className="rounded bg-[#EDF1F6] px-1.5 py-0.5 text-xs">X-Robots-Tag: noindex</code>,
            and will require staff TOTP MFA once Authentication (Phase 2) is wired.
          </p>
          <p className="text-xs font-medium text-[#854D0E]">
            PAYMENTS_ENABLED=false — Reconciliation and live fee collection remain disabled.
          </p>
        </Card>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {ADMIN_SECTIONS.map((label) => (
            <div
              key={label}
              className="rounded-lg border border-[#D9E1EC] bg-white px-4 py-3 text-sm font-medium text-[#17345C]"
            >
              {label}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
