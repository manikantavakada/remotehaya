'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button } from '@remotehaya/ui';

const STORAGE_KEY = 'rh_cookie_consent_v1';

export function CookieConsentBanner() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (!saved) setVisible(true);
    } catch {
      setVisible(false);
    }
  }, []);

  function choose(value: 'essential' | 'accepted') {
    try {
      window.localStorage.setItem(STORAGE_KEY, value);
    } catch {
      // ignore storage errors
    }
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label="Cookie preferences"
      className="fixed bottom-4 left-4 right-4 z-40 mx-auto max-w-2xl rounded-xl border border-[#D9E1EC] bg-white p-4 shadow-lg"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-xs leading-relaxed text-[#4A5C75]">
          We use essential cookies for sign-in and security. Optional analytics cookies are off
          unless you accept.{' '}
          <Link href="/legal/cookies" className="font-semibold text-[#1456B8] hover:underline">
            Cookie Notice
          </Link>
        </p>
        <div className="flex shrink-0 gap-2">
          <Button variant="secondary" size="sm" onClick={() => choose('essential')}>
            Essential only
          </Button>
          <Button variant="primary" size="sm" onClick={() => choose('accepted')}>
            Accept all
          </Button>
        </div>
      </div>
    </div>
  );
}
