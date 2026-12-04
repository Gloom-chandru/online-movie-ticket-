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
  const [cityFilter, setCityFilter] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  const featuredShowId = useMemo(() => {
    const shows = cinemaService.getShowtimes({ cityId: selectedCity.id });
    return shows[0]?.id ?? cinemaService.getShowtimes()[0]?.id ?? '';
  }, [selectedCity.id, dataVersion]);

  const filteredCities = useMemo(() => {
    const q = cityFilter.trim().toLowerCase();
    if (!q) return cities;
    return cities.filter(
      (c) => c.name.toLowerCase().includes(q) || c.state.toLowerCase().includes(q)
    );
  }, [cities, cityFilter]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchTerm.trim();
    navigate(q ? `/movies?q=${encodeURIComponent(q)}` : '/movies');
    setMobileOpen(false);
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `text-sm font-medium tracking-wide transition-colors ${
      isActive ? 'text-[#D6B46A]' : 'text-[#A7A5A1] hover:text-[#F5F1E8]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#343238] bg-[#0B0B0D]/90 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand Logo */}
        <Link to="/" className="flex shrink-0 items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#D6B46A]/40 bg-[#151519] text-[#D6B46A] shadow-goldGlow">
            <Film className="h-4.5 w-4.5" />
          </div>
          <div className="leading-none">
            <span className="font-heading text-xl font-bold tracking-tight text-[#F5F1E8]">
              Cine<span className="text-[#D6B46A]">Book</span>
            </span>
            <span className="hidden text-[9px] font-medium uppercase tracking-[0.26em] text-[#A7A5A1] sm:block">
              Private Cinema
            </span>
          </div>
        </Link>

        {/* Desktop Navigation */}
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
              `inline-flex items-center gap-1.5 text-sm font-medium tracking-wide transition-colors ${
                isActive ? 'text-[#E8D5A3]' : 'text-[#D6B46A] hover:text-[#E8D5A3]'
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
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#A7A5A1]" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search titles, cast, OTT..."
              className="h-9 w-48 rounded-xl border border-[#343238] bg-[#151519] pl-9 pr-3 text-xs text-[#F5F1E8] placeholder:text-[#A7A5A1]/70 focus:border-[#D6B46A] focus:outline-none xl:w-60"
            />
          </form>

          {/* Searchable 10-City Selector */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setCityOpen((o) => !o);
                setProfileOpen(false);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#343238] bg-[#151519] px-3 text-xs font-medium text-[#F5F1E8] transition hover:border-[#D6B46A]/60"
            >
              <MapPin className="h-3.5 w-3.5 text-[#D6B46A]" />
              <span>{selectedCity.name}</span>
              <ChevronDown className="h-3.5 w-3.5 text-[#A7A5A1]" />
            </button>

            {cityOpen && (
              <div
                className="absolute right-0 mt-2 w-64 overflow-hidden rounded-2xl border border-[#343238] bg-[#202026] p-2 shadow-cinematic"
                onMouseLeave={() => setCityOpen(false)}
              >
                <input
                  type="search"
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                  placeholder="Search city..."
                  className="mb-2 h-8 w-full rounded-lg border border-[#343238] bg-[#151519] px-2.5 text-xs text-[#F5F1E8] placeholder:text-[#A7A5A1]/60 focus:border-[#D6B46A] focus:outline-none"
                />
                <div className="max-h-60 overflow-y-auto space-y-0.5">
                  {filteredCities.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedCityId(c.id);
                        setCityOpen(false);
                        setCityFilter('');
                      }}
                      className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-left text-xs transition ${
                        c.id === selectedCity.id
                          ? 'bg-[#D6B46A]/15 font-semibold text-[#E8D5A3]'
                          : 'text-[#F5F1E8] hover:bg-[#29292F]'
                      }`}
                    >
                      <span>{c.name}</span>
                      <span className="text-[10px] text-[#A7A5A1]">{c.state}</span>
                    </button>
                  ))}
                  {filteredCities.length === 0 && (
                    <p className="px-2.5 py-2 text-xs text-[#A7A5A1]">No matching cities</p>
                  )}
                </div>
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
                className="inline-flex h-9 items-center gap-2 rounded-xl border border-[#343238] bg-[#202026] pl-1.5 pr-3 text-xs font-medium text-[#F5F1E8] transition hover:border-[#D6B46A]/60"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[#D6B46A] text-[11px] font-bold text-[#0B0B0D]">
                  {getInitials(user.name)}
                </span>
                <span className="max-w-[100px] truncate">{user.name.split(' ')[0]}</span>
                <ChevronDown className="h-3.5 w-3.5 text-[#A7A5A1]" />
              </button>

              {profileOpen && (
                <div
                  className="absolute right-0 mt-2 w-60 overflow-hidden rounded-2xl border border-[#343238] bg-[#202026] p-2 shadow-cinematic"
                  onMouseLeave={() => setProfileOpen(false)}
                >
                  <div className="border-b border-[#343238] px-3 py-2.5">
                    <p className="truncate text-sm font-semibold text-[#F5F1E8]">{user.name}</p>
                    <p className="truncate text-xs text-[#A7A5A1]">{user.email}</p>
                    <span className="mt-1.5 inline-block rounded-full border border-[#D6B46A]/40 bg-[#D6B46A]/15 px-2 py-0.5 text-[10px] font-semibold text-[#E8D5A3]">
                      {user.role}
                    </span>
                  </div>

                  <div className="mt-1 space-y-0.5">
                    <Link
                      to="/profile"
                      onClick={() => setProfileOpen(false)}
                      className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-[#F5F1E8] hover:bg-[#29292F]"
                    >
                      <UserIcon className="h-3.5 w-3.5 text-[#D6B46A]" /> My Profile & Reminders
                    </Link>
                    {user.role === 'ADMIN' && (
                      <Link
                        to="/admin"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-[#D6B46A] hover:bg-[#29292F]"
                      >
                        <LayoutDashboard className="h-3.5 w-3.5" /> Admin Dashboard
                      </Link>
                    )}
                    {user.role === 'THEATRE_PARTNER' && (
                      <Link
                        to="/partner"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-[#D6B46A] hover:bg-[#29292F]"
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
                      className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-xs text-[#E5A3B3] hover:bg-[#701C35]/25"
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
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#343238] bg-[#151519] text-[#F5F1E8] md:hidden"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#343238] bg-[#151519] px-4 py-4 md:hidden">
          <form onSubmit={handleSearchSubmit} className="relative mb-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#A7A5A1]" />
            <input
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search movie, actor, OTT..."
              className="h-10 w-full rounded-xl border border-[#343238] bg-[#202026] pl-9 pr-3 text-sm text-[#F5F1E8] placeholder:text-[#A7A5A1] focus:border-[#D6B46A] focus:outline-none"
            />
          </form>

          <div className="mb-4 flex items-center justify-between rounded-xl border border-[#343238] bg-[#202026] px-3 py-2">
            <span className="flex items-center gap-2 text-xs text-[#A7A5A1]">
              <MapPin className="h-4 w-4 text-[#D6B46A]" /> City
            </span>
            <select
              value={selectedCity.id}
              onChange={(e) => setSelectedCityId(e.target.value)}
              className="bg-transparent text-xs font-semibold text-[#F5F1E8] focus:outline-none"
            >
              {cities.map((c) => (
                <option key={c.id} value={c.id} className="bg-[#202026]">
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <nav className="grid grid-cols-2 gap-2">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-xl border border-[#343238] bg-[#202026] px-3 py-2.5 text-sm text-[#F5F1E8]"
            >
              <Film className="h-4 w-4 text-[#D6B46A]" /> Home
            </Link>
            <Link
              to="/movies"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-xl border border-[#343238] bg-[#202026] px-3 py-2.5 text-sm text-[#F5F1E8]"
            >
              <Compass className="h-4 w-4 text-[#D6B46A]" /> Movies
            </Link>
            <Link
              to="/cinemas"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-xl border border-[#343238] bg-[#202026] px-3 py-2.5 text-sm text-[#F5F1E8]"
            >
              <MapPin className="h-4 w-4 text-[#D6B46A]" /> Cinemas
            </Link>
            <Link
              to={featuredShowId ? `/shows/${featuredShowId}/seats` : '/movies'}
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2 rounded-xl border border-[#D6B46A]/40 bg-[#202026] px-3 py-2.5 text-sm text-[#E8D5A3]"
            >
              <Sparkles className="h-4 w-4 text-[#D6B46A]" /> Best Seats
            </Link>
            <Link
              to="/offers"
              onClick={() => setMobileOpen(false)}
              className="col-span-2 flex items-center gap-2 rounded-xl border border-[#343238] bg-[#202026] px-3 py-2.5 text-sm text-[#F5F1E8]"
            >
              <Tag className="h-4 w-4 text-[#79A88A]" /> Offers & Privileges
            </Link>
          </nav>

          <div className="mt-4 border-t border-[#343238] pt-4">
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
                {user.role === 'THEATRE_PARTNER' && (
                  <Link to="/partner" onClick={() => setMobileOpen(false)} className="flex-1">
                    <Button size="sm" className="w-full">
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
