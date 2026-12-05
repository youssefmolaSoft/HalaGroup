"use client";

import React, { useState } from "react";
import { resolveMediaUrl } from "@/lib/api/config";

interface ServiceIconProps {
  iconUrl?: string | null;
  alt: string;
  sizeClass?: string;
  imgClassName?: string;
}

export const ServiceIcon: React.FC<ServiceIconProps> = ({
  iconUrl,
  alt,
  sizeClass = "w-5 h-5",
  imgClassName = "w-full h-full object-contain",
}) => {
  const [hasError, setHasError] = useState(false);

  if (!iconUrl || hasError) {
    return (
      <svg
        className={`${sizeClass} text-brand-500 shrink-0`}
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={1.8}
          d="M5 13l4 4L19 7"
        />
      </svg>
    );
  }

  return (
    <span className={`inline-flex items-center justify-center shrink-0 overflow-hidden ${sizeClass}`}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={resolveMediaUrl(iconUrl)}
        alt={alt}
        className={imgClassName}
        loading="lazy"
        onError={() => setHasError(true)}
      />
    </span>
  );
};
