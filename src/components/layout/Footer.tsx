import React from 'react';
import { Globe, Instagram, Mail, Twitter, Youtube } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-[var(--border)] bg-[var(--surface)]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex items-center gap-3">
              <img
                src="/nova-streams-logo.jpg"
                alt="NOVA Streams Logo"
                className="h-10 w-10 rounded-xl border border-[var(--primary)]/45 object-cover"
              />
              <span className="font-heading text-xl font-bold text-[var(--text-heading)]">
                NOVA <span className="text-[var(--primary)]">Streams</span>
              </span>
            </Link>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[var(--text-muted)]">
              Don’t Just Book a Seat. Experience the Best View. NOVA Streams pairs curated film
              discovery, intelligent seat sightline scoring, and an interactive 3D auditorium preview
              for Ark Cinema & Kino Theatre in Bukhara, Uzbekistan.
            </p>
            <div className="mt-6 flex items-center gap-3">
              {[
                { icon: Twitter, label: 'Twitter', href: '/info/contact' },
                { icon: Instagram, label: 'Instagram', href: '/info/contact' },
                { icon: Youtube, label: 'YouTube', href: '/info/contact' },
                { icon: Globe, label: 'Website', href: '/info/about' },
              ].map((s) => (
                <Link
                  key={s.label}
                  to={s.href}
                  aria-label={s.label}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] transition hover:border-[var(--primary)]/60 hover:text-[var(--primary)]"
                >
                  <s.icon className="h-4 w-4" />
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-heading text-sm font-semibold text-[var(--text-heading)]">Explore</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[var(--text-muted)]">
              <li>
                <Link to="/movies" className="transition hover:text-[var(--primary)]">
                  Now Showing
                </Link>
              </li>
              <li>
                <Link to="/cinemas" className="transition hover:text-[var(--primary)]">
                  Partner Cinemas
                </Link>
              </li>
              <li>
                <Link to="/offers" className="transition hover:text-[var(--primary)]">
                  Offers & Privileges
                </Link>
              </li>
              <li>
                <Link to="/profile" className="transition hover:text-[var(--primary)]">
                  My Tickets
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading text-sm font-semibold text-[var(--text-heading)]">NOVA Streams</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[var(--text-muted)]">
              <li>
                <Link to="/info/about" className="transition hover:text-[var(--primary)]">
                  About NOVA Streams
                </Link>
              </li>
              <li>
                <Link to="/info/contact" className="inline-flex items-center gap-1.5 transition hover:text-[var(--primary)]">
                  <Mail className="h-3.5 w-3.5" /> Contact Us
                </Link>
              </li>
              <li>
                <Link to="/info/help" className="transition hover:text-[var(--primary)]">
                  Help Centre
                </Link>
              </li>
              <li>
                <Link to="/info/public-offer" className="transition hover:text-[var(--primary)]">
                  Public Offer
                </Link>
              </li>
              <li>
                <Link to="/info/payment-policy" className="transition hover:text-[var(--primary)]">
                  Payment Policy
                </Link>
              </li>
              <li>
                <Link to="/info/refund-policy" className="transition hover:text-[var(--primary)]">
                  Refund & Cancellation
                </Link>
              </li>
              <li>
                <Link to="/info/terms" className="transition hover:text-[var(--primary)]">
                  Terms & Conditions
                </Link>
              </li>
              <li>
                <Link to="/info/privacy" className="transition hover:text-[var(--primary)]">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-[var(--border)] pt-6 text-[13px] text-[var(--text-muted)]/80 sm:flex-row">
          <p>© {new Date().getFullYear()} NOVA Streams Uzbekistan • Bukhara Region (UZS). All rights reserved.</p>
          <p>Ark Cinema (2K • Dolby 5.1) & Kino Theatre (4K • Dolby 7.1)</p>
        </div>
      </div>
    </footer>
  );
};
