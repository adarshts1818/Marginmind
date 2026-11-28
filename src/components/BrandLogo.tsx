import React from "react";

export function BrandLogo({
  compact = false,
  light = false,
}: {
  compact?: boolean;
  light?: boolean;
}) {
  return (
    <div className="inline-flex items-center gap-2.5">
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
          light ? "bg-white/15 text-white" : "bg-[#143D2B] text-white"
        } shadow-sm`}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M4 17L9.5 11.5L13.5 14.5L20 7"
            stroke="#C4833D"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="7" r="2.2" fill="#FAF7F2" />
          <path
            d="M6 19.5H18"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            opacity="0.7"
          />
        </svg>
      </div>
      {!compact && (
        <div className="leading-tight">
          <span
            className={`font-display text-lg font-bold tracking-tight ${
              light ? "text-white" : "text-[#143D2B]"
            }`}
          >
            MarginMind
          </span>
          <span
            className={`block text-[10px] font-medium tracking-wider uppercase ${
              light ? "text-white/70" : "text-[#C4833D]"
            }`}
          >
            Profit Detective
          </span>
        </div>
      )}
    </div>
  );
}
