import React from 'react';
import { PaymentMethod } from '@/types';

export const PaymentProviderLogo: React.FC<{ method: PaymentMethod }> = ({ method }) => {
  switch (method) {
    case 'uzcard':
      return (
        <span className="inline-flex h-8 w-12 shrink-0 items-center justify-center rounded-lg border border-[#1D4ED8]/25 bg-[#EFF6FF] px-1 text-[11px] font-extrabold tracking-tight text-[#1D4ED8]">
          UZCARD
        </span>
      );
    case 'humo':
      return (
        <span className="inline-flex h-8 w-12 shrink-0 items-center justify-center rounded-lg border border-[#B45309]/25 bg-[#FFFBEB] px-1 text-[11px] font-extrabold tracking-tight text-[#B45309]">
          HUMO
        </span>
      );
    case 'click':
      return (
        <span className="inline-flex h-8 w-12 shrink-0 items-center justify-center rounded-lg border border-[#0284C7]/25 bg-[#F0F9FF] px-1 text-[11px] font-extrabold tracking-tight text-[#0369A1]">
          CLICK
        </span>
      );
    case 'payme':
      return (
        <span className="inline-flex h-8 w-12 shrink-0 items-center justify-center rounded-lg border border-[#0D9488]/25 bg-[#F0FDFA] px-1 text-[11px] font-extrabold tracking-tight text-[#0F766E]">
          payme
        </span>
      );
    case 'uzum_bank':
      return (
        <span className="inline-flex h-8 w-12 shrink-0 items-center justify-center rounded-lg border border-[#6D28D9]/25 bg-[#F5F3FF] px-1 text-[11px] font-extrabold tracking-tight text-[#6D28D9]">
          UZUM
        </span>
      );
    case 'visa':
      return (
        <span className="inline-flex h-8 w-12 shrink-0 items-center justify-center rounded-lg border border-[#1E3A8A]/25 bg-[#EFF6FF] px-1 text-[11px] font-black italic tracking-wider text-[#1E3A8A]">
          VISA
        </span>
      );
    case 'mastercard':
    case 'credit_card':
    default:
      return (
        <span
          className="inline-flex h-8 w-12 shrink-0 items-center justify-center rounded-lg border border-[var(--border)] bg-[#F8FAFC]"
          aria-label="Mastercard"
        >
          <svg viewBox="0 0 32 20" className="h-4 w-7" aria-hidden="true">
            <circle cx="11" cy="10" r="7" fill="#EB001B" />
            <circle cx="21" cy="10" r="7" fill="#F79E1B" fillOpacity="0.88" />
          </svg>
        </span>
      );
  }
};

