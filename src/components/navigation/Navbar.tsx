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
import { getInitials } from '@/utils/format';

export const Navbar: React.FC = () => {
  const { user, selectedCity, cities, setSelectedCityId, logout, dataVersion } = useApp();
  const navigate = useNavigate();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [cityOpen, setCityOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  // Find a signature showtime in the selected city for the "Best Seats" quick link
  const featuredShowId = useMemo(() => {
    const shows = cinemaService.getShowtimes({ cityId: selectedCity.id });
    return shows[0]?.id ?? cinemaService.getShowtimes()[0]?.id ?? '';
  }, [selectedCity.id, dataVersion]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/movies?q=${encodeURIComponent(q)}` : '/movies');
    setMobileOpen(false);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium transition-colors ${
      isActive ? 'text-white' : 'text-[#A1A1AA] hover:text-white'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#09090B]/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Logo */}
        <Link to="/" className="flex shrink-0 items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#E11D48] to-[#9F1239] text-white shadow-glow">
            <Film className="h-5 w-5" />
          </div>
          <div className="leading-none">
            <span className="font-display text-lg font-bold tracking-tight text-white">
              Cine<span className="text-[#E11D48]">Book</span>
            </span>
            <span className="hidden text-[10px] font-medium uppercase tracking-widest text-[#A1A1AA] sm:block">
              Smart Cinema
            </span>
          </div>
        </Link>

        {/* Desktop Nav Links */}
        <nav className="hidden items-center gap-6 lg:flex">
          <NavLink to="/" end className={navLinkClass}>
            Home
          </NavLink>
          <NavLink to="/movies" className={navLinkClass}>
            Movies
          </NavLink>
          <NavLink to="/cinemas" className={navLinkClass}>
            Cinemas
          </NavLink>
          <NavLink
            to={featuredShowId ? `/shows/${featuredShowId}/seats` : '/movies'}
            className={({ isActive }) =>
              `inline-flex items-center gap-1.5 text-sm font-medium transition-colors ${
                isActive ? 'text-[#F59E0B]' : 'text-[#F59E0B]/90 hover:text-[#FBBF24]'
              }`
            }
          >
            <Sparkles className="h-3.5 w-3.5" /> Best Seats
          </NavLink>
          <NavLink to="/offers" className={navLinkClass}>
            Offers
          </NavLink>
        </nav>

        {/* Search + City + Auth */}
        <div className="hidden items-center gap-3 md:flex">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search movies, actors..."
              className="h-9 w-48 rounded-xl border border-white/10 bg-[#111114] pl-9 pr-3 text-xs text-white placeholder:text-[#71717A] focus:border-[#E11D48] focus:outline-none xl:w-60"
            />
          </form>

          {/* City selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setCityOpen((o) => !o);
                setProfileOpen(false);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-white/10 bg-[#111114] px-3 text-xs font-medium text-[#FAFAFA] transition hover:border-white/25"
            >
              <MapPin className="h-3.5 w-3.5 text-[#E11D48]" />
              <span>{selectedCity.name}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#71717A]" />
            </button>

            {cityOpen && (
              <div
                className="absolute right-0 mt-2 w-52 overflow-hidden rounded-2xl border border-white/10 bg-[#18181F] p-1.5 shadow-cinematic"
                onMouseLeave={() => setCityOpen(false)}
              >
                <p className="px-2.5 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#71717A]">
                  Select City
                </p>
                {cities.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedCityId(c.id);
                      setCityOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs transition ${
                      c.id === selectedCity.id
                        ? 'bg-[#E11D48]/15 font-semibold text-white'
                        : 'text-[#D4D4D8] hover:bg-white/5'
                    }`}
                  >
                    <span>{c.name}</span>
                    <span className="text-[10px] text-[#71717A]">{c.state}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Auth / Profile */}
          {user ? (
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setCityOpen(false);
                }}
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-white/10 bg-[#18181F] pl-1.5 pr-3 text-xs font-medium text-white transition hover:border-white/25"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#E11D48] text-[11px] font-bold">
                  {getInitials(user.name)}
                </span>
                <span className="max-w-[100px] truncate">{user.name.split(' ')[0]}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#71717A]" />
              </button>

              {profileOpen && (
                <div
                  className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-white/10 bg-[#18181F] p-2 shadow-cinematic"
                  onMouseLeave={() => setProfileOpen(false)}
                >
                  <div className="border-b border-white/10 px-3 py-2.5">
                    <p className="truncate text-sm font-semibold text-white">{user.name}</p>
                    <p className="truncate text-xs text-[#A1A1AA]">{user.email}</p>
                    <span className="mt-1.5 inline-block rounded-full bg-[#E11D48]/15 px-2 py-0.5 text-[10px] font-semibold text-[#FB7185]">
                      {user.role}
                    </span>
                  </div>

                  <div className="mt-1 space-y-0.5">
                    <Link
                      to="/profile"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-[#D4D4D8] hover:bg-white/5 hover:text-white"
                    >
                      <UserIcon className="h-3.5 w-3.5" /> My Profile & Bookings
                    </Link>
                    {user.role === 'ADMIN' && (
                      <Link
                        to="/admin"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-[#F59E0B] hover:bg-white/5"
                      >
                        <LayoutDashboard className="h-3.5 w-3.5" /> Admin Dashboard
                      </Link>
                    )}
                    {user.role === 'THEATRE_PARTNER' && (
                      <Link
                        to="/partner"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-[#F59E0B] hover:bg-white/5"
                      >
                        <LayoutDashboard className="h-3.5 w-3.5" /> Partner Portal
                      </Link>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setProfileOpen(false);
                        navigate('/');
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-[#EF4444] hover:bg-[#EF4444]/10"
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

        {/* Mobile menu trigger */}
        <button
          type="button"
          onClick={() => setMobileOpen((o) => !o)}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/10 bg-[#111114] text-white md:hidden"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#111114] px-4 py-4 md:hidden">
          <form onSubmit={handleSearchSubmit} className="relative mb-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#71717A]" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search movie, actor, genre..."
              className="h-10 w-full rounded-xl border border-white/10 bg-[#18181F] pl-9 pr-3 text-sm text-white placeholder:text-[#71717A] focus:border-[#E11D48] focus:outline-none"
            />
          </form>

          <div className="mb-4 flex items-center justify-between rounded-xl border border-white/10 bg-[#18181F] px-3 py-2">
            <span className="flex items-center gap-2 text-xs text-[#A1A1AA]">
              <MapPin className="h-4 w-4 text-[#E11D48]" /> City
            </span>
            <select
              value={selectedCity.id}
              onChange={(e) => setSelectedCityId(e.target.value)}
              className="bg-transparent text-xs font-semibold text-white focus:outline-none"
            >
              {cities.map((c) => (
                <option key={c.id} value={c.id} className="bg-[#18181F]">
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <nav className="grid grid-cols-2 gap-2">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-xl bg-[#18181F] px-3 py-2.5 text-sm text-white"
            >
              <Film className="h-4 w-4 text-[#E11D48]" /> Home
            </Link>
            <Link
              to="/movies"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-xl bg-[#18181F] px-3 py-2.5 text-sm text-white"
            >
              <Compass className="h-4 w-4 text-[#E11D48]" /> Movies
            </Link>
            <Link
              to="/cinemas"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-xl bg-[#18181F] px-3 py-2.5 text-sm text-white"
            >
              <MapPin className="h-4 w-4 text-[#E11D48]" /> Cinemas
            </Link>
            <Link
              to={featuredShowId ? `/shows/${featuredShowId}/seats` : '/movies'}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-xl bg-[#18181F] px-3 py-2.5 text-sm text-[#F59E0B]"
            >
              <Sparkles className="h-4 w-4" /> Best Seats
            </Link>
            <Link
              to="/offers"
              onClick={() => setMobileOpen(false)}
              className="col-span-2 flex items-center gap-2 rounded-xl bg-[#18181F] px-3 py-2.5 text-sm text-white"
            >
              <Tag className="h-4 w-4 text-[#22C55E]" /> Offers & Promo Codes
            </Link>
          </nav>

          <div className="mt-4 border-t border-white/10 pt-4">
            {user ? (
              <div className="flex flex-wrap gap-2">
                <Link to="/profile" onClick={() => setMobileOpen(false)} className="flex-1">
                  <Button variant="secondary" className="w-full" size="sm">
                    Profile ({user.name.split(' ')[0]})
                  </Button>
                </Link>
                {user.role === 'ADMIN' && (
                  <Link to="/admin" onClick={() => setMobileOpen(false)} className="flex-1">
                    <Button variant="gold" className="w-full" size="sm">
                      Admin
                    </Button>
                  </Link>
                )}
                {user.role === 'THEATRE_PARTNER' && (
                  <Link to="/partner" onClick={() => setMobileOpen(false)} className="flex-1">
                    <Button variant="gold" className="w-full" size="sm">
                      Partner
                    </Button>
                  </Link>
                )}
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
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
