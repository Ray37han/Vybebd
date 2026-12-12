import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LuArrowLeft, LuShield } from 'react-icons/lu';
import { FcGoogle } from 'react-icons/fc';
import { authAPI } from '../api';
import { useAuthStore } from '../store';
import { signInWithGoogle } from '../firebase';
import SEOHead from '../components/SEOHead';
import Input from '../components/ui/Input';
import Button from '../components/ui/Button';
import RegistrationCrosshair from '../components/ui/RegistrationCrosshair';
import roomAnimeImg from '../components/images/room-anime.webp';
import toast from 'react-hot-toast';

export default function Login() {
  const navigate = useNavigate();
  const login = useAuthStore((state) => state.login);

  const [step, setStep] = useState(1); // 1: login, 2: reset code
  const [formData, setFormData] = useState({ email: '', password: '' });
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

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await authAPI.login(formData);
      login(data.data, data.token);
      toast.success('Signed in');
      navigate('/');
    } catch (error) {
      const errData = error.response?.data;
      if (errData?.emailNotVerified) {
        toast.error(`${errData.message}. Please verify your email.`);
      } else {
        toast.error(errData?.message || 'Sign in failed');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!formData.email) {
      toast.error('Enter your email address first');
      return;
    }
    setLoading(true);
    try {
      const res = await authAPI.forgotPassword({ email: formData.email });
      toast.success(res.data.message || 'Reset code sent to your email');
      setStep(2);
      setExpiresAt(res.data.expiresAt);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to send reset code');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyResetCode = async (e) => {
    e.preventDefault();
    if (verificationCode.length !== 6) {
      toast.error('Enter the 6-digit code');
      return;
    }
    setLoading(true);
    try {
      const res = await authAPI.resetPasswordWithEmail({
        email: formData.email,
        code: verificationCode,
      });
      login(res.data.data, res.data.token);
      toast.success(
        res.data.shouldChangePassword
          ? 'Signed in. Please update your password in Account.'
          : 'Signed in'
      );
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.message || 'Invalid or expired code');
      setVerificationCode('');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const { idToken } = await signInWithGoogle();
      const { data } = await authAPI.googleLogin({ idToken });
      login(data.data, data.token);
      toast.success('Signed in with Google');
      navigate('/');
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || 'Google sign-in failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <SEOHead
        title="Sign In | VYBE Bangladesh"
        description="Sign in to your VYBE account to view orders and saved addresses."
        canonicalPath="/login"
        noIndex
      />

      <div className="min-h-[85vh] bg-canvas text-ink border-b border-grid flex items-stretch">
        <div className="max-w-rail mx-auto w-full border-x border-subtle grid grid-cols-1 lg:grid-cols-12">
          {/* Left Editorial Showcase */}
          <div className="hidden lg:flex lg:col-span-6 p-12 bg-surface border-r border-subtle flex-col justify-between relative">
            <RegistrationCrosshair position="top-left" accent />
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-2">
                VYBE COLLECTOR PORTAL
              </p>
              <h2 className="font-display text-4xl font-bold tracking-tight">
                Curated Archival Prints for Modern Spaces.
              </h2>
            </div>

            <div className="max-w-sm border-[10px] border-ink bg-canvas p-3 shadow-frame">
              <img
                src={roomAnimeImg}
                alt="VYBE gallery room exhibition"
                className="w-full aspect-[4/5] object-cover"
              />
            </div>

            <p className="font-mono text-xs text-ink-muted flex items-center gap-2">
              <LuShield className="w-4 h-4 text-vermilion" aria-hidden="true" />
              <span>Express checkout works without an account.</span>
            </p>
          </div>

          {/* Right Form Column */}
          <div className="lg:col-span-6 p-6 sm:p-12 flex items-center justify-center">
            <div className="w-full max-w-md space-y-6">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion mb-1">
                  {step === 1 ? 'AUTHENTICATION · STEP 01' : 'RECOVERY · STEP 02'}
                </p>
                <h1 className="font-display text-3xl font-bold tracking-tight">
                  {step === 1 ? 'Sign In to VYBE' : 'Verify Reset Code'}
                </h1>
              </div>

              {step === 1 ? (
                <>
                  <form onSubmit={handleLogin} className="space-y-4">
                    <Input
                      label="Email Address"
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="collector@vybebd.store"
                      autoComplete="email"
                    />
                    <Input
                      label="Password"
                      type="password"
                      required
                      minLength={6}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder="••••••••"
                      autoComplete="current-password"
                    />

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={handleForgotPassword}
                        className="font-mono text-xs text-ink-secondary hover:text-vermilion underline cursor-pointer"
                      >
                        Forgot password? Send email code
                      </button>
                    </div>

                    <Button type="submit" variant="primary" size="lg" loading={loading} className="w-full">
                      Sign In
                    </Button>
                  </form>

                  <div className="relative flex items-center py-2">
                    <div className="flex-grow border-t border-subtle" />
                    <span className="px-3 font-mono text-[11px] uppercase tracking-widest text-ink-muted">
                      Or
                    </span>
                    <div className="flex-grow border-t border-subtle" />
                  </div>

                  <Button
                    type="button"
                    variant="secondary"
                    size="lg"
                    disabled={loading}
                    onClick={handleGoogleLogin}
                    className="w-full"
                  >
                    <FcGoogle className="w-5 h-5" aria-hidden="true" />
                    <span>Continue with Google</span>
                  </Button>

                  <p className="text-sm text-ink-secondary text-center pt-2">
                    New collector?{' '}
                    <Link to="/register" className="font-semibold text-vermilion hover:underline">
                      Create an account
                    </Link>
                  </p>
                </>
              ) : (
                <form onSubmit={handleVerifyResetCode} className="space-y-4">
                  <p className="text-sm text-ink-secondary">
                    Enter the 6-digit code sent to <strong className="text-ink">{formData.email}</strong>.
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
                    Verify &amp; Sign In
                  </Button>

                  <button
                    type="button"
                    onClick={() => {
                      setStep(1);
                      setVerificationCode('');
                    }}
                    className="w-full min-h-[44px] font-mono text-xs uppercase tracking-wider text-ink-secondary hover:text-ink inline-flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <LuArrowLeft className="w-4 h-4" aria-hidden="true" />
                    <span>Back to Sign In</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
