import React from 'react';
import { Film, Globe, Instagram, Mail, Twitter, Youtube } from 'lucide-react';
import { Link } from 'react-router-dom';

export const Footer: React.FC = () => {
  return (
    <footer className="border-t border-white/10 bg-[#09090B]">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E11D48] text-white">
                <Film className="h-5 w-5" />
              </div>
              <span className="font-display text-xl font-bold text-white">
                Cine<span className="text-[#E11D48]">Book</span>
              </span>
            </Link>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#A1A1AA]">
              Don’t Just Book a Seat. Experience the Best View. CineBook pairs intelligent seat
              sightline scoring with an interactive 3D auditorium preview across premier cinemas.
            </p>
            <div className="mt-5 flex items-center gap-3">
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
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-[#111114] text-[#A1A1AA] transition hover:border-white/25 hover:text-white"
                >
                  <s.icon className="h-4 w-4" />
                </Link>
              ))}
            </div>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold text-white">Explore</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-[#A1A1AA]">
              <li>
                <Link to="/movies" className="hover:text-white">
                  Now Showing
                </Link>
              </li>
              <li>
                <Link to="/cinemas" className="hover:text-white">
                  Partner Cinemas
                </Link>
              </li>
              <li>
                <Link to="/offers" className="hover:text-white">
                  Offers & Coupons
                </Link>
              </li>
              <li>
                <Link to="/profile" className="hover:text-white">
                  My Tickets
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-display text-sm font-semibold text-white">CineBook</h4>
            <ul className="mt-3 space-y-2.5 text-sm text-[#A1A1AA]">
              <li>
                <Link to="/info/about" className="hover:text-white">
                  About CineBook
                </Link>
              </li>
              <li>
                <Link to="/info/contact" className="inline-flex items-center gap-1.5 hover:text-white">
                  <Mail className="h-3.5 w-3.5" /> Contact Us
                </Link>
              </li>
              <li>
                <Link to="/info/help" className="hover:text-white">
                  Help Centre
                </Link>
              </li>
              <li>
                <Link to="/info/terms" className="hover:text-white">
                  Terms of Service
                </Link>
              </li>
              <li>
                <Link to="/info/privacy" className="hover:text-white">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-xs text-[#71717A] sm:flex-row">
          <p>© {new Date().getFullYear()} CineBook Entertainment Platforms. All rights reserved.</p>
          <p>Demo platform using simulated theatre schedules & test checkout flows.</p>
        </div>
      </div>
    </footer>
  );
};
