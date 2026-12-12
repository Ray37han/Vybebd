import { useState, useRef, useEffect, memo } from 'react';
import { LuShield, LuRefreshCw, LuX } from 'react-icons/lu';
import Button from './ui/Button';

function OTPVerification({
  phoneNumber,
  onVerify,
  onResend,
  onCancel,
  isVerifying = false,
  error = '',
}) {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [resendCooldown, setResendCooldown] = useState(60);
  const inputRefs = useRef([]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  useEffect(() => {
    const code = otp.join('');
    if (code.length === 6 && !isVerifying) {
      onVerify?.(code);
    }
  }, [otp, isVerifying, onVerify]);

  const handlePaste = (text) => {
    const digits = text.replace(/\D/g, '').slice(0, 6).split('');
    if (!digits.length) return;
    const next = ['', '', '', '', '', ''];
    digits.forEach((d, idx) => {
      next[idx] = d;
    });
    setOtp(next);
    const focusIdx = Math.min(digits.length, 5);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleChange = (idx, value) => {
    if (!/^\d*$/.test(value)) return;
    if (value.length > 1) {
      handlePaste(value);
      return;
    }
    const next = [...otp];
    next[idx] = value;
    setOtp(next);
    if (value && idx < 5) inputRefs.current[idx + 1]?.focus();
  };

  const handleKeyDown = (idx, e) => {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  return (
    <div className="border border-grid bg-canvas p-6 space-y-5">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-widest text-vermilion flex items-center gap-1.5">
            <LuShield className="w-3.5 h-3.5" aria-hidden="true" />
            <span>OTP VERIFICATION</span>
          </p>
          <p className="text-sm text-ink-secondary mt-1">
            Enter the 6-digit code sent to <strong className="text-ink font-mono">{phoneNumber}</strong>
          </p>
        </div>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel verification"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center text-ink-muted hover:text-ink cursor-pointer"
          >
            <LuX className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="grid grid-cols-6 gap-2">
        {otp.map((digit, idx) => (
          <input
            key={idx}
            ref={(el) => (inputRefs.current[idx] = el)}
            type="text"
            inputMode="numeric"
            maxLength={1}
            value={digit}
            aria-label={`OTP digit ${idx + 1}`}
            onChange={(e) => handleChange(idx, e.target.value)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            className="h-12 text-center font-mono text-lg font-bold border border-grid bg-surface text-ink rounded-control focus:border-vermilion"
          />
        ))}
      </div>

      {error && (
        <p role="alert" className="text-xs text-status-danger font-medium">
          {error}
        </p>
      )}

      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          disabled={resendCooldown > 0}
          onClick={() => {
            setResendCooldown(60);
            onResend?.();
          }}
          className="min-h-[44px] font-mono text-xs uppercase tracking-wider text-ink-secondary hover:text-ink disabled:opacity-45 inline-flex items-center gap-1.5 cursor-pointer"
        >
          <LuRefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Code'}</span>
        </button>

        <Button
          variant="primary"
          loading={isVerifying}
          disabled={otp.join('').length !== 6}
          onClick={() => onVerify?.(otp.join(''))}
        >
          Verify OTP
        </Button>
      </div>
    </div>
  );
}

export default memo(OTPVerification);
