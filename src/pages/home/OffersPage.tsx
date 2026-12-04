import React, { useState } from 'react';
import { Check, Copy, Sparkles, Tag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { MOCK_OFFERS } from '@/data/mockCoupons';

export const OffersPage: React.FC = () => {
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const handleCopy = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1800);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8">
        <Badge variant="gold">
          <Tag className="h-3.5 w-3.5" /> Promo Codes & Rewards
        </Badge>
        <h1 className="mt-3 font-display text-3xl font-bold text-white">CineBook Offers</h1>
        <p className="mt-1 text-sm text-[#A1A1AA]">
          Apply any verified promo code during checkout to unlock instant ticket discounts.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {MOCK_OFFERS.map((offer) => (
          <div
            key={offer.id}
            className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#18181F] p-6"
          >
            <div>
              <div className="flex items-center justify-between">
                <span
                  className="rounded-full px-3 py-1 text-xs font-bold text-white"
                  style={{ backgroundColor: `${offer.accentHex}30`, color: offer.accentHex }}
                >
                  {offer.badge}
                </span>
                <span className="text-xs text-[#71717A]">Valid until {offer.validUntil}</span>
              </div>
              <h2 className="mt-4 font-display text-xl font-bold text-white">{offer.title}</h2>
              <p className="mt-2 text-sm text-[#A1A1AA]">{offer.subtitle}</p>
            </div>

            <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-dashed border-white/20 bg-[#111114] px-4 py-3">
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[#71717A]">
                  Coupon Code
                </span>
                <span className="font-mono text-base font-bold tracking-wider text-white">
                  {offer.code}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Button size="sm" variant="secondary" onClick={() => handleCopy(offer.code)}>
                  {copiedCode === offer.code ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#22C55E]" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Copy
                    </>
                  )}
                </Button>
                <Link to="/movies">
                  <Button size="sm">
                    <Sparkles className="h-3.5 w-3.5" /> Book
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
