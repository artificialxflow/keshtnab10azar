'use client';

import React, { useState } from 'react';

interface RiceImageProps {
  src: string;
  alt: string;
  title?: string;
  subtitle?: string;
  className?: string;
  aspectClass?: string;
}

export function RiceImage({
  src,
  alt,
  title,
  subtitle,
  className = '',
  aspectClass = 'aspect-[4/3]',
}: RiceImageProps) {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[#F5F3EE] via-[#EFECE4] to-[#E6E0D2] flex flex-col items-center justify-center p-6 text-center select-none ${aspectClass} ${className}`}
        role="img"
        aria-label={alt}
      >
        <svg
          width="88"
          height="88"
          viewBox="0 0 96 96"
          fill="none"
          aria-hidden="true"
          className="mb-3 opacity-90"
        >
          <circle cx="48" cy="48" r="42" stroke="#14532D" strokeOpacity="0.16" strokeWidth="1.5" />
          <path d="M48 76V26" stroke="#14532D" strokeWidth="2.2" strokeLinecap="round" />
          <path
            d="M48 18C52 22.5 52 29.5 48 34C44 29.5 44 22.5 48 18Z"
            fill="#D97706"
          />
          <path
            d="M48 42C41 41.5 34.5 36.8 32.5 30.2C39.5 30.7 46 35.4 48 42Z"
            fill="#14532D"
          />
          <path
            d="M48 42C55 41.5 61.5 36.8 63.5 30.2C56.5 30.7 50 35.4 48 42Z"
            fill="#D97706"
          />
          <path
            d="M48 54C41.2 53.5 35 49 33.2 42.6C40 43.1 46.2 47.6 48 54Z"
            fill="#D97706"
          />
          <path
            d="M48 54C54.8 53.5 61 49 62.8 42.6C56 43.1 49.8 47.6 48 54Z"
            fill="#14532D"
          />
          <path
            d="M48 65C42 64.6 36.6 60.8 35 55.2C41 55.6 46.4 59.4 48 65Z"
            fill="#14532D"
            fillOpacity="0.8"
          />
          <path
            d="M48 65C54 64.6 59.4 60.8 61 55.2C55 55.6 49.6 59.4 48 65Z"
            fill="#D97706"
            fillOpacity="0.85"
          />
        </svg>
        {title && (
          <p className="text-sm font-bold text-[#14532D] max-w-[22ch] leading-snug">{title}</p>
        )}
        {subtitle && (
          <p className="mt-1 text-xs text-[#57534E] max-w-[26ch]">{subtitle}</p>
        )}
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[#F4F2ED] ${aspectClass} ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </div>
  );
}
