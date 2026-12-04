import React from 'react';
import { ShieldAlert } from 'lucide-react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/common/Button';
import { EmptyState } from '@/components/common/Feedback';
import { useApp } from '@/context/AppContext';
import { UserRole } from '@/types';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
}) => {
  const { user } = useApp();
  const location = useLocation();

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={<ShieldAlert className="h-6 w-6 text-[var(--primary)]" />}
          title="Role access restricted"
          description={`You are signed in as ${user.role}. This workspace requires ${allowedRoles.join(
            ' or '
          )} permissions.`}
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link to="/login">
                <Button>Switch Account</Button>
              </Link>
              <Link to="/">
                <Button variant="secondary">Back to Home</Button>
              </Link>
            </div>
          }
        />
      </div>
    );
  }

  return <>{children}</>;
};
