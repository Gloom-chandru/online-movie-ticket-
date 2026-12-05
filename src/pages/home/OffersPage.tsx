import React, { useState } from 'react';
import { Check, Copy, Sparkles, Tag } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { useApp } from '@/context/AppContext';

export const OffersPage: React.FC = () => {
  const { offers } = useApp();
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  const visibleOffers = offers.filter(
    (o) => o.active !== false && (o.publishStatus || 'PUBLISHED') === 'PUBLISHED'
  );

  const handleCopy = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedCode(code);
    window.setTimeout(() => setCopiedCode(null), 1800);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8">
        <Badge variant="burgundy">
          <Tag className="h-3.5 w-3.5 text-[var(--primary)]" /> Privilege Codes & Rewards
        </Badge>
        <h1 className="font-heading mt-3 text-3xl font-bold text-[var(--text-heading)] sm:text-4xl">
          NOVA Streams Privileges
        </h1>
        <p className="mt-1.5 text-sm text-[var(--text-muted)]">
          Apply any verified privilege code during checkout to unlock instant ticket savings.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {visibleOffers.map((offer) => (
          <div
            key={offer.id || offer.code}
            className="flex flex-col justify-between rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 transition hover:border-[var(--primary)]/50"
          >
            <div>
              <div className="flex items-center justify-between">
                <span
                  className="rounded-full border border-[var(--primary)]/40 bg-[var(--surface)] px-3 py-1 text-[13px] font-bold tracking-wider"
                  style={{ color: offer.accentHex || '#E11D48' }}
                >
                  {offer.badge}
                </span>
                <span className="text-[13px] text-[var(--text-muted)]">
                  Valid until {offer.validUntil}
                </span>
              </div>
              <h2 className="font-heading mt-4 text-xl font-bold text-[var(--text-heading)]">
                {offer.title}
              </h2>
              <p className="mt-2 text-sm text-[var(--text-muted)]">
                {offer.subtitle || offer.description}
              </p>
            </div>

            <div className="mt-6 flex items-center justify-between gap-3 rounded-xl border border-dashed border-[var(--primary)]/45 bg-[var(--surface)] px-4 py-3">
              <div>
                <span className="block text-[13px] uppercase tracking-[0.18em] text-[var(--text-muted)]">
                  Privilege Code
                </span>
                <span className="font-mono text-base font-bold tracking-wider text-[var(--primary)]">
                  {offer.code}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <Button size="sm" variant="secondary" onClick={() => handleCopy(offer.code)}>
                  {copiedCode === offer.code ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[var(--success)]" /> Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5 text-[var(--primary)]" /> Copy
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
