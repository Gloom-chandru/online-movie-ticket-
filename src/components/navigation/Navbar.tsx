import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  Compass,
  Film,
  LayoutDashboard,
  LogOut,
  MapPin,
  Menu,
  Search,
  Sparkles,
  Tag,
  User as UserIcon,
  X,
} from 'lucide-react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Button } from '@/components/common/Button';
import { useApp } from '@/context/AppContext';
import { cinemaService } from '@/services/cinemaService';
import { SupportedLocale } from '@/types';
import { getInitials } from '@/utils/format';

export const Navbar: React.FC = () => {
  const { user, logout, dataVersion, locale, setLocale, t } = useApp();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const featuredShowId = useMemo(() => {
    const shows = cinemaService.getShowtimes();
    return shows[0]?.id ?? '';
  }, [dataVersion]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/movies?q=${encodeURIComponent(q)}` : '/movies');
    setMobileOpen(false);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium tracking-wide transition-colors ${
      isActive ? 'text-[var(--primary)]' : 'text-[var(--text-muted)] hover:text-[var(--text-heading)]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link to="/" className="flex shrink-0 items-center gap-3">
          <img
            src="/nova-streams-logo.jpg"
            alt="NOVA Streams Logo"
            className="h-9 w-9 rounded-xl border border-[var(--primary)]/45 object-cover shadow-goldGlow"
          />
          <div className="leading-none">
            <span className="font-heading text-xl font-bold tracking-tight text-[var(--text-heading)]">
              NOVA <span className="text-[var(--primary)]">Streams</span>
            </span>
            <span className="hidden text-[9px] font-medium uppercase tracking-[0.26em] text-[var(--text-muted)] sm:block">
              Bukhara • Uzbekistan
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-6 lg:flex">
          <NavLink to="/" end className={navLinkClass}>
            {t.nav.home}
          </NavLink>
          <NavLink to="/movies" className={navLinkClass}>
            {t.nav.movies}
          </NavLink>
          <NavLink to="/cinemas" className={navLinkClass}>
            {t.nav.cinemas}
          </NavLink>
          <NavLink
            to={featuredShowId ? `/shows/${featuredShowId}/seats` : '/movies'}
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 text-sm font-medium tracking-wide transition-colors ${
                isActive ? 'text-[var(--primary)]' : 'text-[var(--primary)] hover:text-[var(--primary)]'
              }`
            }
          >
            <Sparkles className="h-3.5 w-3.5" /> {t.nav.bestSeats}
          </NavLink>
          <NavLink to="/offers" className={navLinkClass}>
            {t.nav.offers}
          </NavLink>
        </nav>

        {/* Search + Language + Locked Location Badge + Auth */}
        <div className="hidden items-center gap-2.5 md:flex">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search titles, cast..."
              className="h-9 w-40 rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-[13px] text-[var(--text-heading)] placeholder:text-[var(--text-muted)]/70 focus:border-[var(--primary)] focus:outline-none xl:w-52"
            />
          </form>

          {/* Language Switcher (EN / UZ / RU) */}
          <div
            className="inline-flex h-9 items-center rounded-xl border border-[var(--border)] bg-[var(--surface)] p-0.5"
            role="group"
            aria-label="Language selection"
          >
            {(['en', 'uz', 'ru'] as SupportedLocale[]).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLocale(code)}
                className={`rounded-lg px-2 py-1 text-[13px] font-semibold uppercase transition ${
                  locale === code
                    ? 'bg-[var(--primary)] text-[var(--surface)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-heading)]'
                }`}
              >
                {code}
              </button>
            ))}
          </div>

          {/* Exclusive Bukhara, Uzbekistan Location Indicator */}
          <div
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--primary)]/35 bg-[var(--surface)] px-3 text-[13px] font-medium text-[var(--primary)]"
            title="Serving Bukhara, Uzbekistan exclusively"
          >
            <MapPin className="h-3.5 w-3.5 text-[var(--primary)]" />
            <span>Bukhara, UZ</span>
          </div>

          {/* Auth / Profile */}
          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => setProfileOpen((o) => !o)}
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-1.5 pr-3 text-[13px] font-medium text-[var(--text-heading)] transition hover:border-[var(--primary)]/60"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--primary)] text-[13px] font-bold text-white">
                  {getInitials(user.name)}
                </span>
                <span className="max-w-[100px] truncate">{user.name.split(' ')[0]}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[var(--text-muted)]" />
              </button>

              {profileOpen && (
                <div
                  className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-2 shadow-cinematic"
                  onMouseLeave={() => setProfileOpen(false)}
                >
                  <div className="border-b border-[var(--border)] px-3 py-2.5">
                    <p className="truncate text-sm font-semibold text-[var(--text-heading)]">{user.name}</p>
                    <p className="truncate text-[13px] text-[var(--text-muted)]">{user.email}</p>
                    <span className="mt-1.5 inline-block rounded-full border border-[var(--primary)]/40 bg-[var(--primary)]/15 px-2 py-0.5 text-[13px] font-semibold text-[var(--primary)]">
                      {user.role}
                    </span>
                  </div>

                  <div className="mt-1 space-y-0.5">
                    <Link
                      to="/profile"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-[13px] text-[var(--text-heading)] hover:bg-[var(--primary-soft)]"
                    >
                      <UserIcon className="h-3.5 w-3.5 text-[var(--primary)]" /> My Profile & Bookings
                    </Link>
                    {user.role === 'ADMIN' && (
                      <Link
                        to="/admin"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-[13px] text-[var(--primary)] hover:bg-[var(--primary-soft)]"
                      >
                        <LayoutDashboard className="h-3.5 w-3.5" /> Admin Dashboard
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        void logout();
                        setProfileOpen(false);
                        navigate('/');
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-[13px] text-[var(--primary-hover)] hover:bg-[var(--primary-hover)]/25"
                    >
                      <LogOut className="h-3.5 w-3.5" /> Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login">
                <Button variant="ghost" size="sm">
                  Login
                </Button>
              </Link>
              <Link to="/register">
                <Button size="sm">Sign Up</Button>
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Menu Trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text-heading)] md:hidden"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[var(--border)] bg-[var(--surface)] px-4 py-4 md:hidden">
          <form onSubmit={handleSearchSubmit} className="relative mb-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search movie, actor, language..."
              className="h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] pl-9 pr-3 text-sm text-[var(--text-heading)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] focus:outline-none"
            />
          </form>

          <div className="mb-4 flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[13px]">
            <span className="flex items-center gap-2 text-[var(--text-muted)]">
              <MapPin className="h-4 w-4 text-[var(--primary)]" /> Location
            </span>
            <span className="font-semibold text-[var(--primary)]">Bukhara, Uzbekistan</span>
          </div>

          <nav className="grid grid-cols-2 gap-2">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--text-heading)]"
            >
              <Film className="h-4 w-4 text-[var(--primary)]" /> Home
            </Link>
            <Link
              to="/movies"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--text-heading)]"
            >
              <Compass className="h-4 w-4 text-[var(--primary)]" /> Movies
            </Link>
            <Link
              to="/cinemas"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--text-heading)]"
            >
              <MapPin className="h-4 w-4 text-[var(--primary)]" /> Cinemas
            </Link>
            <Link
              to={featuredShowId ? `/shows/${featuredShowId}/seats` : '/movies'}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-xl border border-[var(--primary)]/40 bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--primary)]"
            >
              <Sparkles className="h-4 w-4 text-[var(--primary)]" /> Best Seats
            </Link>
            <Link
              to="/offers"
              onClick={() => setMobileOpen(false)}
              className="col-span-2 flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-sm text-[var(--text-heading)]"
            >
              <Tag className="h-4 w-4 text-[var(--success)]" /> Offers & Privileges
            </Link>
          </nav>

          <div className="mt-4 border-t border-[var(--border)] pt-4">
            {user ? (
              <div className="flex flex-wrap gap-2">
                <Link to="/profile" onClick={() => setMobileOpen(false)} className="flex-1">
                  <Button variant="secondary" className="w-full" size="sm">
                    Profile ({user.name.split(' ')[0]})
                  </Button>
                </Link>
                {user.role === 'ADMIN' && (
                  <Link to="/admin" onClick={() => setMobileOpen(false)} className="flex-1">
                    <Button size="sm" className="w-full">
                      Admin
                    </Button>
                  </Link>
                )}
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    void logout();
                    setMobileOpen(false);
                    navigate('/');
                  }}
                >
                  Logout
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Link to="/login" onClick={() => setMobileOpen(false)}>
                  <Button variant="secondary" className="w-full" size="sm">
                    Login
                  </Button>
                </Link>
                <Link to="/register" onClick={() => setMobileOpen(false)}>
                  <Button className="w-full" size="sm">
                    Sign Up
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
