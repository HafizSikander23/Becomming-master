import React, { useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';

/** Restores JWT session on first load before protected routes render. */
export const SessionBootstrap: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const authReady = useAppStore((s) => s.authReady);
  const hydrateSession = useAppStore((s) => s.hydrateSession);

  useEffect(() => {
    void hydrateSession();
  }, [hydrateSession]);

  if (!authReady) {
    return (
      <div className="h-full w-full flex items-center justify-center bg-[var(--bg)] text-[var(--muted)] text-sm">
        Restoring session…
      </div>
    );
  }

  return <>{children}</>;
};
