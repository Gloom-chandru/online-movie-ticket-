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
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <Badge variant="burgundy">
          <Tag className="h-3.5 w-3.5 text-[#D6B46A]" /> Privilege Codes & Rewards
        </Badge>
        <h1 className="font-heading mt-3 text-3xl font-bold text-[#F5F1E8] sm:text-4xl">
          NOVA Streams Privileges
        </h1>
        <p className="mt-1.5 text-sm text-[#A7A5A1]">
          Apply any verified privilege code during checkout to unlock instant ticket savings.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {MOCK_OFFERS.map((offer) => (
          <div
            key={offer.id}
            className="flex flex-col justify-between rounded-2xl border border-[#343238] bg-[#202026] p-6 transition hover:border-[#D6B46A]/50"
          >
            <div>
              <div className="flex items-center justify-between">
                <span
                  className="rounded-full border border-[#D6B46A]/40 bg-[#151519] px-3 py-1 text-[11px] font-bold tracking-wider"
                  style={{ color: offer.accentHex }}
                >
                  {offer.badge}
                </span>
                <span className="text-xs text-[#A7A5A1]">Valid until {offer.validUntil}</span>
              </div>
              <h2 className="font-heading mt-4 text-xl font-bold text-[#F5F1E8]">
                {offer.title}
              </h2>
              <p className="mt-2 text-sm text-[#A7A5A1]">{offer.subtitle}</p>
            </div>

            <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-dashed border-[#D6B46A]/45 bg-[#151519] px-4 py-3">
              <div>
                <span className="block text-[10px] uppercase tracking-[0.18em] text-[#A7A5A1]">
                  Privilege Code
                </span>
                <span className="font-mono text-base font-bold tracking-wider text-[#E8D5A3]">
                  {offer.code}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Button size="sm" variant="secondary" onClick={() => handleCopy(offer.code)}>
                  {copiedCode === offer.code ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#79A88A]" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[#D6B46A]" /> Copy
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
