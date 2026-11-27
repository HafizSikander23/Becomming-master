import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAppStore } from '../store/useAppStore';
import type { ModuleKey } from '../types';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredModule?: ModuleKey;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiredModule,
}) => {
  const currentUser = useAppStore((s) => s.currentUser);
  const can = useAppStore((s) => s.can);
  const location = useLocation();
  const navigate = useNavigate();

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredModule && !can(requiredModule, 'view')) {
    return (
      <div className="max-w-lg mx-auto py-16">
        <Card className="text-center py-10">
          <div className="w-14 h-14 rounded-2xl bg-[#FF5C6C]/12 text-[#FF5C6C] mx-auto flex items-center justify-center mb-4">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
            Access Restricted
          </h2>
          <p className="mt-2 text-sm text-[var(--muted)] leading-relaxed">
            Your current role (<strong>{currentUser.roleLabel}</strong>) does not have permission to
            view this module. Switch roles or contact a Super Admin to update the permission matrix.
          </p>
          <div className="mt-6 flex justify-center gap-3">
            <Button variant="primary" onClick={() => navigate('/')}>
              Return to Dashboard
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return <>{children}</>;
};
