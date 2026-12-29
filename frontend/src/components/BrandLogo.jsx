import React from "react";

export function BrandLogo({ size = 34 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="av-brand-grad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2563eb" />
          <stop offset="100%" stopColor="#7c3aed" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" rx="12" fill="url(#av-brand-grad)" />
      {/* Stylized corner recognition brackets + eye/iris */}
      <path d="M10 15V12.5C10 11.12 11.12 10 12.5 10H15" stroke="white" strokeWidth="2.2" strokeLinecap="round" opacity="0.9" />
      <path d="M30 15V12.5C30 11.12 28.88 10 27.5 10H25" stroke="white" strokeWidth="2.2" strokeLinecap="round" opacity="0.9" />
      <path d="M10 25V27.5C10 28.88 11.12 30 12.5 30H15" stroke="white" strokeWidth="2.2" strokeLinecap="round" opacity="0.9" />
      <path d="M30 25V27.5C30 28.88 28.88 30 27.5 30H25" stroke="white" strokeWidth="2.2" strokeLinecap="round" opacity="0.9" />
      <path
        d="M11.5 20C13.8 15.8 16.7 14 20 14C23.3 14 26.2 15.8 28.5 20C26.2 24.2 23.3 26 20 26C16.7 26 13.8 24.2 11.5 20Z"
        stroke="white"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="20" r="3.4" fill="white" />
      <circle cx="21" cy="19" r="1.1" fill="#2563eb" />
    </svg>
  );
}
