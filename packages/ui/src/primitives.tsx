import * as React from 'react';
import { cn, getInitials } from './utils.js';

export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-[14px] border border-[#D9E1EC] bg-white p-6 shadow-[0_1px_2px_rgba(23,52,92,0.05),0_1px_3px_rgba(23,52,92,0.04)]',
        className,
      )}
      {...props}
    />
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        'flex h-11 w-full rounded-md border border-[#D9E1EC] bg-white px-3.5 text-sm text-[#17345C] placeholder:text-[#5D6F87] transition-colors focus-visible:border-[#1456B8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1456B8]/30 disabled:cursor-not-allowed disabled:bg-[#F5F7FA] disabled:opacity-60',
        className,
      )}
      {...props}
    />
  );
}

export function Avatar({
  name,
  src,
  alt,
  size = 'md',
  className,
}: {
  name: string;
  src?: string | null;
  alt?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}) {
  const sizes = {
    sm: 'h-9 w-9 text-xs',
    md: 'h-12 w-12 text-sm',
    lg: 'h-16 w-16 text-base',
  };

  if (src) {
    return (
      <img
        src={src}
        alt={alt ?? name}
        className={cn(
          'shrink-0 rounded-full border border-[#D9E1EC] object-cover',
          sizes[size],
          className,
        )}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full border border-[#C4DAF8] bg-[#EEF4FC] font-semibold text-[#1456B8]',
        sizes[size],
        className,
      )}
    >
      {getInitials(name)}
    </span>
  );
}

/**
 * Displays the RemoteHaya brand logo cleanly at crisp vector resolution.
 * Uses logo-light.svg on white/light surfaces and logo-dark.svg on dark navy surfaces.
 */
export function BrandLogo({
  variant = 'light',
  src,
  alt = 'RemoteHaya — Borderless Opportunities',
  className,
}: {
  variant?: 'light' | 'dark';
  src?: string;
  alt?: string;
  className?: string;
}) {
  const resolvedSrc = src ?? (variant === 'dark' ? '/brand/logo-dark.svg' : '/brand/logo-light.svg');
  return (
    <span className={cn('inline-flex items-center', className)}>
      <img
        src={resolvedSrc}
        alt={alt}
        width={155}
        height={34}
        className="h-9 w-auto object-contain"
      />
    </span>
  );
}
