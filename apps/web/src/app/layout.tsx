import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { CookieConsentBanner } from '@/components/cookie-consent';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'RemoteHaya — Borderless Opportunities',
    template: '%s | RemoteHaya',
  },
  description:
    'Global talent. Direct access. Seamless employment. Free employer access to discover curated, assessment-reviewed professionals across borders.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="min-h-screen font-sans antialiased">
        {children}
        <CookieConsentBanner />
      </body>
    </html>
  );
}
