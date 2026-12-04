import React from 'react';
import { Globe, Instagram, Mail, Twitter, Youtube } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-[#343238] bg-[#0B0B0D]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex items-center gap-3">
              <img
                src="/nova-streams-logo.jpg"
                alt="NOVA Streams Logo"
                className="h-10 w-10 rounded-xl border border-[#D6B46A]/45 object-cover"
              />
              <span className="font-heading text-xl font-bold text-[#F5F1E8]">
                NOVA <span className="text-[#D6B46A]">Streams</span>
              </span>
            </Link>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#A7A5A1]">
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
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#343238] bg-[#151519] text-[#A7A5A1] transition hover:border-[#D6B46A]/60 hover:text-[#D6B46A]"
                >
                  <s.icon className="h-4 w-4" />
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-heading text-sm font-semibold text-[#F5F1E8]">Explore</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#A7A5A1]">
              <li>
                <Link to="/movies" className="transition hover:text-[#D6B46A]">
                  Now Showing
                </Link>
              </li>
              <li>
                <Link to="/cinemas" className="transition hover:text-[#D6B46A]">
                  Partner Cinemas
                </Link>
              </li>
              <li>
                <Link to="/offers" className="transition hover:text-[#D6B46A]">
                  Offers & Privileges
                </Link>
              </li>
              <li>
                <Link to="/profile" className="transition hover:text-[#D6B46A]">
                  My Tickets
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading text-sm font-semibold text-[#F5F1E8]">NOVA Streams</h4>
            <ul className="mt-4 space-y-2.5 text-sm text-[#A7A5A1]">
              <li>
                <Link to="/info/about" className="transition hover:text-[#D6B46A]">
                  About NOVA Streams
                </Link>
              </li>
              <li>
                <Link to="/info/contact" className="inline-flex items-center gap-1.5 transition hover:text-[#D6B46A]">
                  <Mail className="h-3.5 w-3.5" /> Contact Us
                </Link>
              </li>
              <li>
                <Link to="/info/help" className="transition hover:text-[#D6B46A]">
                  Help Centre
                </Link>
              </li>
              <li>
                <Link to="/info/terms" className="transition hover:text-[#D6B46A]">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/info/privacy" className="transition hover:text-[#D6B46A]">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-[#343238] pt-6 text-xs text-[#A7A5A1]/80 sm:flex-row">
          <p>© {new Date().getFullYear()} NOVA Streams Uzbekistan • Bukhara Region (UZS). All rights reserved.</p>
          <p>Ark Cinema (2K • Dolby 5.1) & Kino Theatre (4K • Dolby 7.1)</p>
        </div>
      </div>
    </footer>
  );
};
