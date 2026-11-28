"use client";

import React from "react";
import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function Card({
  className,
  children,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-[#E4DFD5] bg-white shadow-[0_2px_12px_rgba(20,61,43,0.04)] transition-shadow",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "copper" | "outline" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}) {
  const variants = {
    primary:
      "bg-[#143D2B] text-white hover:bg-[#1D523A] shadow-sm disabled:opacity-50",
    secondary:
      "bg-[#E7EFEA] text-[#143D2B] hover:bg-[#D5E4DB] disabled:opacity-50",
    copper:
      "bg-[#C4833D] text-white hover:bg-[#AE7130] shadow-sm disabled:opacity-50",
    outline:
      "border border-[#D5CFC2] bg-white text-[#1C2420] hover:bg-[#FAF7F2] disabled:opacity-50",
    ghost: "text-[#1C2420] hover:bg-[#E7EFEA]/60 disabled:opacity-50",
    danger:
      "bg-[#B83B3B] text-white hover:bg-[#9D2F2F] shadow-sm disabled:opacity-50",
  };

  const sizes = {
    sm: "h-9 px-3.5 text-sm rounded-xl",
    md: "h-10 px-4 text-sm rounded-xl",
    lg: "h-12 px-6 text-base rounded-2xl",
  };

  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 font-medium transition-all cursor-pointer disabled:cursor-not-allowed",
        variants[variant],
        sizes[size],
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "w-full h-11 rounded-xl border border-[#D8D1C4] bg-white px-3.5 text-sm text-[#1C2420] placeholder:text-[#7B8780] focus:border-[#143D2B] focus:outline-none focus:ring-2 focus:ring-[#143D2B]/15 transition",
        className
      )}
      {...props}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "w-full h-11 rounded-xl border border-[#D8D1C4] bg-white px-3.5 text-sm text-[#1C2420] focus:border-[#143D2B] focus:outline-none focus:ring-2 focus:ring-[#143D2B]/15 transition",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "w-full rounded-xl border border-[#D8D1C4] bg-white px-3.5 py-2.5 text-sm text-[#1C2420] placeholder:text-[#7B8780] focus:border-[#143D2B] focus:outline-none focus:ring-2 focus:ring-[#143D2B]/15 transition",
        className
      )}
      {...props}
    />
  );
}

export function Badge({
  tone = "sage",
  className,
  children,
}: {
  tone?: "sage" | "forest" | "copper" | "danger" | "neutral";
  className?: string;
  children: React.ReactNode;
}) {
  const tones = {
    sage: "bg-[#E7EFEA] text-[#143D2B] border-[#C9DBCF]",
    forest: "bg-[#143D2B] text-white border-[#143D2B]",
    copper: "bg-[#F7ECDF] text-[#9A5E1F] border-[#E8CFAF]",
    danger: "bg-[#FBEAEA] text-[#9B2C2C] border-[#F2C6C6]",
    neutral: "bg-[#F2EFE8] text-[#4C5851] border-[#DFD8CA]",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium",
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
