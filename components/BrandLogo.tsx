import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  className?: string;
}

export function BrandLogo({ size = 'md', showText = true, className = '' }: BrandLogoProps) {
  const dim = size === 'sm' ? 28 : size === 'lg' ? 44 : 36;
  const textSize =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 ${className}`}>
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 48 48"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M24 3L41 9.5V22.5C41 33.4 33.8 41.6 24 45C14.2 41.6 7 33.4 7 22.5V9.5L24 3Z"
          fill="#14532D"
        />
        <path
          d="M24 6.2L38 11.6V22.4C38 31.4 32 38.4 24 41.4C16 38.4 10 31.4 10 22.4V11.6L24 6.2Z"
          stroke="#1E6B3C"
          strokeWidth="1.2"
        />
        <path d="M24 36V15.5" stroke="#D97706" strokeWidth="2" strokeLinecap="round" />
        <path d="M24 11C26.4 13.6 26.4 17.4 24 20C21.6 17.4 21.6 13.6 24 11Z" fill="#F59E0B" />
        <path
          d="M24 24.5C20.2 24.2 16.8 21.6 15.8 18C19.6 18.3 23 20.9 24 24.5Z"
          fill="#D97706"
        />
        <path
          d="M24 24.5C27.8 24.2 31.2 21.6 32.2 18C28.4 18.3 25 20.9 24 24.5Z"
          fill="#F59E0B"
        />
        <path
          d="M24 31C20.5 30.7 17.5 28.4 16.6 25.1C20.1 25.4 23.1 27.7 24 31Z"
          fill="#F59E0B"
        />
        <path
          d="M24 31C27.5 30.7 30.5 28.4 31.4 25.1C27.9 25.4 24.9 27.7 24 31Z"
          fill="#D97706"
        />
      </svg>
      {showText && (
        <span className={`${textSize} font-bold text-[#14532D] whitespace-nowrap shrink-0`}>
          کشت‌ناب فریدونکنار
        </span>
      )}
    </span>
  );
}
