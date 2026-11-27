import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'motion/react';
import { Check, Eye, EyeOff, Lock } from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { useAppStore } from '../../store/useAppStore';

export const ResetPasswordPage: React.FC = () => {
  const navigate = useNavigate();
  const addToast = useAppStore((s) => s.addToast);

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const strength = useMemo(() => {
    let score = 0;
    if (password.length >= 8) score++;
    if (/[A-Z]/.test(password)) score++;
    if (/[0-9]/.test(password)) score++;
    if (/[^A-Za-z0-9]/.test(password)) score++;
    return score;
  }, [password]);

  const strengthLabel = ['Too weak', 'Weak', 'Fair', 'Strong', 'Excellent'][strength];
  const strengthColor = ['#8B8A94', '#FF5C6C', '#FFB020', '#5CA8FF', '#3DDC97'][strength];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (strength < 3) {
      setError('Please choose a stronger password (at least 8 chars, uppercase, number, symbol).');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setError('');
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      addToast({
        title: 'Password Updated',
        description: 'You can now sign in with your new credentials.',
        variant: 'success',
      });
      navigate('/login');
    }, 550);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg)] text-[var(--text)]">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md space-y-6"
      >
        <div className="flex justify-center">
          <BrandLogo size="md" />
        </div>

        <Card padding="lg">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <h1 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
                Create new password
              </h1>
              <p className="mt-1.5 text-sm text-[var(--muted)]">
                Choose a strong password to protect your administrative account.
              </p>
            </div>

            {error && (
              <div className="p-3 rounded-[10px] bg-[#FF5C6C]/12 border border-[#FF5C6C]/30 text-xs text-[#FF5C6C]">
                {error}
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                New Password
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={show ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter strong password"
                  className="w-full h-11 pl-10 pr-11 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[#F5A623] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShow((s) => !s)}
                  aria-label="Toggle visibility"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--muted)] cursor-pointer"
                >
                  {show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Password Strength Meter */}
              <div className="mt-3 space-y-2">
                <div className="grid grid-cols-4 gap-1.5">
                  {[1, 2, 3, 4].map((seg) => (
                    <div
                      key={seg}
                      className="h-1.5 rounded-full transition-colors duration-200"
                      style={{
                        backgroundColor: seg <= strength ? strengthColor : 'var(--border)',
                      }}
                    />
                  ))}
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[var(--muted)]">Strength</span>
                  <span style={{ color: strengthColor }} className="font-medium">
                    {password ? strengthLabel : 'Enter password'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 pt-1 text-[11px] text-[var(--muted)]">
                  {[
                    { ok: password.length >= 8, label: '8+ characters' },
                    { ok: /[A-Z]/.test(password), label: 'Uppercase letter' },
                    { ok: /[0-9]/.test(password), label: 'Number' },
                    { ok: /[^A-Za-z0-9]/.test(password), label: 'Special character' },
                  ].map((rule) => (
                    <div key={rule.label} className="flex items-center gap-1.5">
                      <Check
                        className={`w-3 h-3 ${rule.ok ? 'text-[#3DDC97]' : 'text-[var(--muted)]/40'}`}
                      />
                      <span className={rule.ok ? 'text-[var(--text)]' : ''}>{rule.label}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                Confirm New Password
              </label>
              <input
                type={show ? 'text' : 'password'}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                placeholder="Re-enter password"
                className="w-full h-11 px-4 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[#F5A623] focus:outline-none"
              />
            </div>

            <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
              Update Password
            </Button>

            <div className="text-center">
              <Link to="/login" className="text-xs text-[var(--muted)] hover:text-[#F5A623]">
                Return to Sign In
              </Link>
            </div>
          </form>
        </Card>
      </motion.div>
    </div>
  );
};
