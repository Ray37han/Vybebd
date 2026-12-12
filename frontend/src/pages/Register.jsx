import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LuArrowLeft } from 'react-icons/lu';
import { authAPI } from '../api';
import { useAuthStore } from '../store';
import SEOHead from '../components/SEOHead';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import RegistrationCrosshair from '../components/ui/RegistrationCrosshair';
import movies2Img from '../components/images/MOVIES 2.webp';
import toast from 'react-hot-toast';

export default function Register() {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({ name: '', email: '', password: '', phone: '' });
  const [verificationCode, setVerificationCode] = useState('');
  const [expiresAt, setExpiresAt] = useState(null);
  const [timeLeft, setTimeLeft] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!expiresAt) return;
    const timer = setInterval(() => {
      const diff = new Date(expiresAt).getTime() - Date.now();
      if (diff > 0) {
        const m = Math.floor((diff % 3600000) / 60000);
        const s = Math.floor((diff % 60000) / 1000);
        setTimeLeft(`${m}:${String(s).padStart(2, '0')}`);
      } else {
        setTimeLeft('Expired');
        clearInterval(timer);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await authAPI.register(formData);
      toast.success(data.message || 'Verification code sent to your email');
      setStep(2);
      setExpiresAt(data.expiresAt);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyEmail = async (e) => {
    e.preventDefault();
    if (verificationCode.length !== 6) {
      toast.error('Enter the 6-digit code');
      return;
    }
    setLoading(true);
    try {
      const res = await authAPI.verifyEmail({
        email: formData.email,
        code: verificationCode,
      });
      login(res.data.data, res.data.token);
      toast.success('Account verified. Welcome to VYBE.');
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Invalid or expired code');
      setVerificationCode('');
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setLoading(true);
    try {
      const res = await authAPI.resendVerification({ email: formData.email });
      toast.success('New verification code sent');
      setExpiresAt(res.data.expiresAt);
      setVerificationCode('');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to resend code');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <SEOHead
        title="Create Account | VYBE Bangladesh"
        description="Create your VYBE collector account for order history and saved addresses."
        canonicalPath="/register"
        noIndex
      />

      <div className="min-h-[85vh] bg-canvas text-ink border-b border-grid flex items-stretch">
        <div className="max-w-rail mx-auto w-full border-x border-subtle grid grid-cols-1 lg:grid-cols-12">
          <div className="hidden lg:flex lg:col-span-6 p-12 bg-surface border-r border-subtle flex-col justify-between relative">
            <RegistrationCrosshair position="top-left" accent />
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-2">
                NEW COLLECTOR REGISTRATION
              </p>
              <h2 className="font-display text-4xl font-bold tracking-tight">
                Track Editions, Custom Requests &amp; Saved Frames.
              </h2>
            </div>

            <div className="max-w-sm border-[10px] border-ink bg-canvas p-3 shadow-frame">
              <img
                src={movies2Img}
                alt="Cinema archive wall art"
                className="w-full aspect-[4/5] object-cover"
              />
            </div>

            <p className="font-mono text-xs text-ink-muted">
              300 GSM archival prints delivered across 64 districts.
            </p>
          </div>

          <div className="lg:col-span-6 p-6 sm:p-12 flex items-center justify-center">
            <div className="w-full max-w-md space-y-6">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-1">
                  {step === 1 ? 'STEP 01 · PROFILE' : 'STEP 02 · EMAIL VERIFICATION'}
                </p>
                <h1 className="font-display text-3xl font-bold tracking-tight">
                  {step === 1 ? 'Create Account' : 'Verify Your Email'}
                </h1>
              </div>

              {step === 1 ? (
                <form onSubmit={handleRegister} className="space-y-4">
                  <Input
                    label="Full Name"
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Tahmid Rahman"
                    autoComplete="name"
                  />
                  <Input
                    label="Email Address"
                    type="email"
                    required
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder="you@example.com"
                    autoComplete="email"
                  />
                  <Input
                    label="Phone Number (BD)"
                    type="tel"
                    required
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="01XXXXXXXXX"
                    inputMode="numeric"
                  />
                  <Input
                    label="Password"
                    type="password"
                    required
                    minLength={6}
                    value={formData.password}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    placeholder="Minimum 6 characters"
                    autoComplete="new-password"
                  />

                  <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
                    Create Account
                  </Button>

                  <p className="text-sm text-ink-secondary text-center pt-2">
                    Already registered?{' '}
                    <Link to="/login" className="font-semibold text-vermilion hover:underline">
                      Sign in
                    </Link>
                  </p>
                </form>
              ) : (
                <form onSubmit={handleVerifyEmail} className="space-y-4">
                  <p className="text-sm text-ink-secondary">
                    We sent a 6-digit verification code to{' '}
                    <strong className="text-ink">{formData.email}</strong>.
                    {timeLeft && (
                      <span className="block font-mono text-xs text-vermilion mt-1">
                        Expires in: {timeLeft}
                      </span>
                    )}
                  </p>

                  <Input
                    label="6-Digit Verification Code"
                    type="text"
                    required
                    maxLength={6}
                    inputMode="numeric"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ''))}
                    placeholder="000000"
                    className="font-mono text-center tracking-[0.4em] text-lg"
                  />

                  <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
                    Verify &amp; Continue
                  </Button>

                  <div className="flex items-center justify-between pt-2">
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="min-h-[44px] font-mono text-xs uppercase tracking-wider text-ink-secondary hover:text-ink inline-flex items-center gap-1 cursor-pointer"
                    >
                      <LuArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Edit Info</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResendCode}
                      disabled={loading}
                      className="min-h-[44px] font-mono text-xs uppercase tracking-wider text-vermilion hover:underline cursor-pointer"
                    >
                      Resend Code
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
