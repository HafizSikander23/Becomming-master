import React from 'react';
import { Link } from 'react-router-dom';

interface AuthChoiceProps {
  patientTo: string;
  affiliateTo?: string;
  heading?: string;
}

export const AuthChoice: React.FC<AuthChoiceProps> = ({
  patientTo,
  affiliateTo = '/affiliate/signup',
  heading = 'New here? Choose how you want to join.',
}) => {
  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-[var(--text)]">{heading}</p>
      <div className="grid gap-3">
        <Link
          to={patientTo}
          className="group rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-4 transition-colors hover:border-[var(--accent)]"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[var(--text)]">Patient account</div>
              <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                Create an account to buy treatments and track orders.
              </p>
            </div>
            <span className="mt-0.5 shrink-0 whitespace-nowrap text-sm font-medium text-[#B8741A] group-hover:underline">
              Sign up
            </span>
          </div>
        </Link>
        <Link
          to={affiliateTo}
          className="group rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-4 py-4 transition-colors hover:border-[var(--accent)]"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[var(--text)]">Affiliate account</div>
              <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                Open a storefront, set sell prices, and keep the markup.
              </p>
            </div>
            <span className="mt-0.5 shrink-0 whitespace-nowrap text-sm font-medium text-[#B8741A] group-hover:underline">
              Sign up
            </span>
          </div>
        </Link>
      </div>
    </div>
  );
};

export const AuthRoleSwitch: React.FC<{
  active: 'patient' | 'affiliate';
  patientTo: string;
  affiliateTo?: string;
}> = ({ active, patientTo, affiliateTo = '/affiliate/signup' }) => {
  return (
    <div className="grid grid-cols-2 rounded-full border border-[var(--border)] bg-[var(--elevated)] p-1">
      <Link
        to={patientTo}
        className={`rounded-full px-3 py-2 text-center text-sm font-medium ${
          active === 'patient'
            ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
            : 'text-[var(--muted)] hover:text-[var(--text)]'
        }`}
      >
        Patient
      </Link>
      <Link
        to={affiliateTo}
        className={`rounded-full px-3 py-2 text-center text-sm font-medium ${
          active === 'affiliate'
            ? 'bg-[var(--surface)] text-[var(--text)] shadow-sm'
            : 'text-[var(--muted)] hover:text-[var(--text)]'
        }`}
      >
        Affiliate
      </Link>
    </div>
  );
};
