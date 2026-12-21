import React from 'react';
import { Link } from 'react-router-dom';
import { BrandLogo } from '../BrandLogo';

interface AuthShellProps {
  title: string;
  description: string;
  aside?: React.ReactNode;
  footer?: string;
  wide?: boolean;
  children: React.ReactNode;
}

export const AuthShell: React.FC<AuthShellProps> = ({
  title,
  description,
  aside,
  footer = 'Patients, affiliates, and admin use this same sign-in.',
  wide = false,
  children,
}) => {
  return (
    <div className="h-full overflow-y-auto bg-[var(--bg)] text-[var(--text)]">
      <div className="grid min-h-full lg:grid-cols-[minmax(320px,0.92fr)_minmax(0,1.08fr)]">
        <aside className="relative hidden overflow-hidden bg-[#12110F] text-[#F6F1E8] lg:flex lg:flex-col lg:justify-between lg:px-12 lg:py-12 xl:px-16">
          <div
            className="pointer-events-none absolute inset-0"
            aria-hidden="true"
            style={{
              background:
                'radial-gradient(ellipse 70% 50% at 18% 12%, rgba(245,166,35,0.16), transparent 58%), radial-gradient(ellipse 50% 40% at 88% 88%, rgba(184,116,26,0.12), transparent 55%)',
            }}
          />
          <svg
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[42%] w-full opacity-70"
            viewBox="0 0 640 280"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M-20 168 C 90 118, 170 214, 280 156 C 390 98, 470 188, 660 132"
              fill="none"
              stroke="#F5A623"
              strokeOpacity="0.35"
              strokeWidth="1.4"
            />
            <path
              d="M-20 206 C 110 162, 190 246, 310 190 C 430 134, 510 214, 660 168"
              fill="none"
              stroke="#FFD27A"
              strokeOpacity="0.22"
              strokeWidth="1.1"
            />
          </svg>

          <div className="relative z-10">
            <Link to="/" className="inline-flex">
              <BrandLogo size="lg" caption="Portal" />
            </Link>
          </div>

          <div className="relative z-10 max-w-md space-y-5">
            <h1
              className="text-[2.75rem] leading-[1.05] text-[#F6F1E8] xl:text-5xl"
              style={{ fontFamily: "'Instrument Serif', Georgia, serif", fontWeight: 400 }}
            >
              {title}
            </h1>
            <p className="max-w-sm text-[15px] leading-relaxed text-[#B7B1A8]">{description}</p>
            {aside}
          </div>

          <p className="relative z-10 text-xs text-[#8E887F]">{footer}</p>
        </aside>

        <main className="flex items-start justify-center px-5 py-8 sm:px-10 lg:items-center lg:py-12">
          <div className={`w-full ${wide ? 'max-w-[560px]' : 'max-w-[440px]'}`}>
            <div className="mb-8 flex items-center justify-between lg:hidden">
              <Link to="/">
                <BrandLogo size="md" />
              </Link>
              <Link to="/" className="text-sm text-[var(--muted)] hover:text-[var(--text)]">
                Back to site
              </Link>
            </div>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
};

export const authInputClass =
  'h-12 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 text-sm text-[var(--text)] outline-none transition-[border-color,box-shadow] placeholder:text-[var(--muted)] hover:border-[color-mix(in_srgb,var(--border)_40%,var(--muted))] focus:border-[var(--accent)] focus:shadow-[0_0_0_3px_rgba(245,166,35,0.18)]';
