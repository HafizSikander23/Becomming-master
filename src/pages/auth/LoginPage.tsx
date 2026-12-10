import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { Button } from '../../components/ui/Button';
import { useAppStore } from '../../store/useAppStore';
import { DEMO_USERS } from '../../data/mockData';
import type { RoleId } from '../../types';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const login = useAppStore((s) => s.login);
  const loginAsRole = useAppStore((s) => s.loginAsRole);

  const [email, setEmail] = useState('admin@becoming.local');
  const [password, setPassword] = useState('Admin123!');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid BECOMING corporate email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setLoading(true);
    try {
      const res = await login(email, password, remember);
      if (!res.ok) {
        setError(res.error || 'Authentication failed.');
      } else {
        const portal = useAppStore.getState().currentUser?.portal;
        navigate(portal === 'affiliate' ? '/affiliate' : '/dashboard', { replace: true });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleQuickRole = (role: RoleId) => {
    loginAsRole(role);
    navigate('/dashboard', { replace: true });
  };

  return (
    <div className="h-full overflow-y-auto grid lg:grid-cols-12 bg-[var(--bg)] text-[var(--text)]">
      {/* Left Brand Panel with Animated Gold Wave Background */}
      <div className="relative lg:col-span-6 xl:col-span-7 hidden lg:flex flex-col justify-between p-12 bg-[#0B0B10] text-[#F5F1E8] overflow-hidden border-r border-[#2A2A35]">
        {/* Animated Gold Wave SVGs */}
        <svg
          className="absolute inset-0 w-full h-full pointer-events-none opacity-65"
          viewBox="0 0 900 900"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="waveGold1" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFD27A" stopOpacity="0.45" />
              <stop offset="50%" stopColor="#F5A623" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#B8741A" stopOpacity="0.04" />
            </linearGradient>
            <radialGradient id="goldOrb" cx="30%" cy="35%" r="55%">
              <stop offset="0%" stopColor="#F5A623" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#0B0B10" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="900" height="900" fill="url(#goldOrb)" />
          <motion.path
            d="M -100 540 C 120 420, 320 640, 560 490 C 740 380, 860 520, 1020 420"
            stroke="url(#waveGold1)"
            strokeWidth="2.5"
            fill="none"
            animate={{
              d: [
                'M -100 540 C 120 420, 320 640, 560 490 C 740 380, 860 520, 1020 420',
                'M -100 510 C 140 600, 340 430, 580 530 C 760 610, 860 450, 1020 470',
                'M -100 540 C 120 420, 320 640, 560 490 C 740 380, 860 520, 1020 420',
              ],
            }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.path
            d="M -100 610 C 160 510, 380 710, 620 560 C 780 460, 880 590, 1040 500"
            stroke="url(#waveGold1)"
            strokeWidth="1.6"
            fill="none"
            animate={{
              d: [
                'M -100 610 C 160 510, 380 710, 620 560 C 780 460, 880 590, 1040 500',
                'M -100 640 C 190 710, 400 520, 640 620 C 800 680, 880 530, 1040 560',
                'M -100 610 C 160 510, 380 710, 620 560 C 780 460, 880 590, 1040 500',
              ],
            }}
            transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.path
            d="M -80 680 C 180 600, 410 780, 660 640 C 820 550, 900 660, 1060 580"
            stroke="url(#waveGold1)"
            strokeWidth="1"
            fill="none"
            animate={{
              d: [
                'M -80 680 C 180 600, 410 780, 660 640 C 820 550, 900 660, 1060 580',
                'M -80 700 C 210 760, 430 600, 680 690 C 830 740, 910 610, 1060 640',
                'M -80 680 C 180 600, 410 780, 660 640 C 820 550, 900 660, 1060 580',
              ],
            }}
            transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          />
        </svg>

        <div className="relative z-10">
          <BrandLogo size="lg" />
        </div>

        <div className="relative z-10 max-w-xl space-y-6">
          <h1 className="text-4xl xl:text-5xl font-semibold leading-[1.15] text-[#F5F1E8]">
            Precision clinical operations for modern longevity.
          </h1>
          <p className="text-base text-[#9B98A3] leading-relaxed">
            Orchestrate 50-state telehealth patients, B2B executive wellness cohorts, custom
            compounding pharmacy routing, and live fulfillment telemetry from one unified portal.
          </p>

          <div className="grid grid-cols-3 gap-6 pt-4 border-t border-[#2A2A35]">
            <div>
              <div className="text-2xl font-semibold text-gold-gradient tabular-nums">
                48 States
              </div>
              <div className="mt-1 text-xs text-[#9B98A3]">Active pharmacy licensing</div>
            </div>
            <div>
              <div className="text-2xl font-semibold text-gold-gradient tabular-nums">
                15.8 hrs
              </div>
              <div className="mt-1 text-xs text-[#9B98A3]">Avg fulfillment speed</div>
            </div>
            <div>
              <div className="text-2xl font-semibold text-gold-gradient tabular-nums">
                98.1%
              </div>
              <div className="mt-1 text-xs text-[#9B98A3]">Cold-chain SLA accuracy</div>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2 text-xs text-[#9B98A3]">
          <ShieldCheck className="w-4 h-4 text-[#F5A623]" />
          <span>HIPAA-aligned administrative workspace · Encrypted session audit logging</span>
        </div>
      </div>

      {/* Right Sign-In Form */}
      <div className="lg:col-span-6 xl:col-span-5 flex flex-col justify-center px-6 py-10 sm:px-12 lg:px-14">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-md mx-auto space-y-7"
        >
          <div className="lg:hidden">
            <BrandLogo size="md" />
          </div>

          <div>
            <h2 className="text-3xl font-semibold text-[var(--text)]">
              Sign in to Master Portal
            </h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Enter your BECOMING administrative credentials to continue.
            </p>
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg bg-[#FF5C6C]/12 border border-[#FF5C6C]/30 px-4 py-3 flex items-start gap-2.5 text-sm text-[#FF5C6C]"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                Work Email
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@becominghealth.io"
                  className="w-full h-11 pl-10 pr-4 rounded-lg bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none transition-colors"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-medium text-[var(--muted)]">Password</label>
                <Link
                  to="/forgot-password"
                  className="text-xs font-medium text-[#F5A623] hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full h-11 pl-10 pr-11 rounded-lg bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[var(--accent)] focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((s) => !s)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--muted)] hover:text-[var(--text)] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between pt-1">
              <label className="inline-flex items-center gap-2 text-xs text-[var(--muted)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={remember}
                  onChange={(e) => setRemember(e.target.checked)}
                  className="w-4 h-4 rounded accent-[var(--accent)]"
                />
                <span>Remember this workstation for 30 days</span>
              </label>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={loading}
              rightIcon={<ArrowRight className="w-4 h-4" />}
              className="w-full"
            >
              Access Master Portal
            </Button>
          </form>

          {/* Demo Role Switcher */}
          <div className="pt-5 border-t border-[var(--border)]">
            <div className="text-xs font-medium text-[var(--muted)] mb-3">
              Demo roles (mock data only — use API login above for live providers):
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {DEMO_USERS.map((u) => (
                <button
                  key={u.role}
                  type="button"
                  onClick={() => handleQuickRole(u.role)}
                  className="p-3 rounded-lg bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--border)] text-left transition-all cursor-pointer group"
                >
                  <div className="text-xs font-semibold text-[var(--text)] group-hover:text-[var(--text)] transition-colors">
                    {u.roleLabel}
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--muted)] truncate">{u.name}</div>
                </button>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};
