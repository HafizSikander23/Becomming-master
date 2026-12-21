import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AuthShell } from '../../components/auth/AuthShell';
import { AuthChoice } from '../../components/auth/AuthChoice';

export const SignupChooserPage: React.FC = () => {
  const location = useLocation();
  const patientTo = `/patient/signup${location.search}`;

  return (
    <AuthShell
      title="Start with the account that fits."
      description="Patients buy treatments. Affiliates open a storefront and keep the markup on every sale."
      footer="Admin accounts are created by Becoming. Patients and affiliates can sign up here."
      aside={
        <ul className="space-y-3 pt-2 text-sm text-[#D8D2C8]">
          <li className="flex gap-3">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F5A623]" />
            A patient account is required before checkout.
          </li>
          <li className="flex gap-3">
            <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F5A623]" />
            Affiliate signup includes the setup fee, then admin review.
          </li>
        </ul>
      }
    >
      <div className="space-y-7">
        <div>
          <h2
            className="text-[2.15rem] leading-none text-[var(--text)]"
            style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400 }}
          >
            Create an account
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
            Already registered?{' '}
            <Link to={`/login${location.search}`} className="font-medium text-[#B8741A] hover:underline">
              Sign in
            </Link>
          </p>
        </div>
        <AuthChoice patientTo={patientTo} heading="Choose the account you need." />
      </div>
    </AuthShell>
  );
};
