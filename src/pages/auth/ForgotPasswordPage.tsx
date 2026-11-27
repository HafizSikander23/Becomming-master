import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowLeft, CheckCircle2, Mail } from 'lucide-react';
import { BrandLogo } from '../../components/BrandLogo';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.includes('@')) {
      setError('Please enter a valid work email address.');
      return;
    }
    setError('');
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setSubmitted(true);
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
          {!submitted ? (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <h1 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
                  Reset your password
                </h1>
                <p className="mt-1.5 text-sm text-[var(--muted)]">
                  Enter your BECOMING email and we will send a secure single-use recovery link.
                </p>
              </div>

              {error && <p className="text-xs text-[#FF5C6C]">{error}</p>}

              <div>
                <label className="block text-xs font-medium text-[var(--muted)] mb-1.5">
                  Work Email
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="victoria@becominghealth.io"
                    className="w-full h-11 pl-10 pr-4 rounded-[10px] bg-[var(--elevated)] border border-[var(--border)] text-sm text-[var(--text)] focus:border-[#F5A623] focus:outline-none"
                  />
                </div>
              </div>

              <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
                Send Recovery Link
              </Button>

              <div className="text-center">
                <Link
                  to="/login"
                  className="inline-flex items-center gap-1.5 text-xs text-[var(--muted)] hover:text-[#F5A623]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to Sign In
                </Link>
              </div>
            </form>
          ) : (
            <div className="text-center space-y-4 py-2">
              <div className="w-12 h-12 rounded-2xl bg-[#3DDC97]/14 text-[#3DDC97] mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <h1 className="font-serif-display text-2xl font-semibold text-[var(--text)]">
                Check your inbox
              </h1>
              <p className="text-sm text-[var(--muted)] leading-relaxed">
                We dispatched a secure recovery link to{' '}
                <strong className="text-[var(--text)]">{email}</strong>. The link expires in 15
                minutes.
              </p>
              <div className="pt-2 space-y-2.5">
                <Link to="/reset-password" className="block">
                  <Button variant="primary" size="md" className="w-full">
                    Open Recovery Link (Demo)
                  </Button>
                </Link>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="text-xs text-[var(--muted)] hover:text-[#F5A623] cursor-pointer"
                >
                  Try a different email address
                </button>
              </div>
            </div>
          )}
        </Card>
      </motion.div>
    </div>
  );
};
