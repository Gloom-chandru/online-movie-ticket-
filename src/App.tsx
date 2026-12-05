import React, { useEffect } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom';
import { QueryClientProvider } from '@tanstack/react-query';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { MainLayout } from '@/components/layout/MainLayout';
import { AppProvider } from '@/context/AppContext';
import { queryClient } from '@/services/queryClient';
import { AdminDashboardPage } from '@/pages/admin/AdminDashboardPage';
import { ForgotPasswordPage, LoginPage, RegisterPage } from '@/pages/auth/AuthPages';
import { BookingSuccessPage } from '@/pages/booking/BookingSuccessPage';
import { CheckoutPage } from '@/pages/checkout/CheckoutPage';
import { HomePage } from '@/pages/home/HomePage';
import { InfoPage } from '@/pages/home/InfoPage';
import { NotFoundPage } from '@/pages/home/NotFoundPage';
import { OffersPage } from '@/pages/home/OffersPage';
import { MovieDetailsPage } from '@/pages/movies/MovieDetailsPage';
import { MoviesPage } from '@/pages/movies/MoviesPage';
import { ProfileDashboardPage } from '@/pages/profile/ProfileDashboardPage';
import { SmartSeatFinderPage } from '@/pages/seats/SmartSeatFinderPage';
import { CinemasPage } from '@/pages/theatres/CinemasPage';
import { MovieTheatresPage } from '@/pages/theatres/MovieTheatresPage';
import { ProtectedRoute } from '@/routes/ProtectedRoute';

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

export function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AppProvider>
          <BrowserRouter>
        <ScrollToTop />
        <MainLayout>
          <Routes>
            {/* Public Discovery & Booking Flow */}
            <Route path="/" element={<HomePage />} />
            <Route path="/movies" element={<MoviesPage />} />
            <Route path="/movies/:id" element={<MovieDetailsPage />} />
            <Route path="/movies/:id/theatres" element={<MovieTheatresPage />} />
            <Route path="/shows/:id/seats" element={<SmartSeatFinderPage />} />
            <Route path="/cinemas" element={<CinemasPage />} />
            <Route path="/offers" element={<OffersPage />} />
            <Route path="/info/:slug" element={<InfoPage />} />

            {/* Auth */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />

            {/* Checkout & Confirmation */}
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/booking/:id/success" element={<BookingSuccessPage />} />

            {/* User Dashboard */}
            <Route
              path="/profile"
              element={
                <ProtectedRoute allowedRoles={['USER', 'ADMIN']}>
                  <ProfileDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile/bookings"
              element={
                <ProtectedRoute allowedRoles={['USER', 'ADMIN']}>
                  <ProfileDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile/settings"
              element={
                <ProtectedRoute allowedRoles={['USER', 'ADMIN']}>
                  <ProfileDashboardPage />
                </ProtectedRoute>
              }
            />

            {/* Admin Dashboard */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/movies"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/theatres"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/shows"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/bookings"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/payments"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin/audit-logs"
              element={
                <ProtectedRoute allowedRoles={['ADMIN']}>
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />

            {/* Fallback 404 */}
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </MainLayout>
      </BrowserRouter>
    </AppProvider>
    </QueryClientProvider>
    </ErrorBoundary>
  );
}

export default App;
