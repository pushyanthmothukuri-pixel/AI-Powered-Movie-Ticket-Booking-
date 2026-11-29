import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  Smartphone,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {
  AuthUser,
  googleAuthApi,
  loginEmailApi,
  registerEmailApi,
  requestOtpApi,
  setStoredToken,
  verifyOtpApi,
} from '../services/api';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface OtpLoginViewProps {
  onSuccess: (authUser: AuthUser) => void;
}

const LOGIN_POSTERS = [
  '/posters/action.jpg',
  '/posters/animation.jpg',
  '/posters/thriller.jpg',
  '/posters/scifi.jpg',
  '/posters/drama.jpg',
  '/posters/crime.jpg',
  '/posters/horror.jpg',
  '/posters/history.jpg',
];

const COUNTRY_CODES = [
  { code: '+91', label: 'IN +91' },
  { code: '+1', label: 'US +1' },
  { code: '+44', label: 'UK +44' },
  { code: '+971', label: 'AE +971' },
];

const PRESET_GOOGLE_ACCOUNTS = [
  { name: 'Pushyanth Mothukuri', email: 'pushyanthmothukuri@gmail.com' },
  { name: 'Jeremy Soul', email: 'jeremy.soul@gmail.com' },
];

function createSixDigitOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

export const OtpLoginView: React.FC<OtpLoginViewProps> = ({ onSuccess }) => {
  const [authTab, setAuthTab] = useState<'mobile' | 'email'>('mobile');

  // Mobile OTP State
  const [step, setStep] = useState<'phone' | 'otp' | 'verified'>('phone');
  const [countryCode, setCountryCode] = useState('+91');
  const [phone, setPhone] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [otpDigits, setOtpDigits] = useState<string[]>([
    '',
    '',
    '',
    '',
    '',
    '',
  ]);
  const [resendSeconds, setResendSeconds] = useState(0);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Email & Password State
  const [emailMode, setEmailMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Google Modal State
  const [googlePickerOpen, setGooglePickerOpen] = useState(false);
  const [customGoogleEmail, setCustomGoogleEmail] = useState('');
  const [customGoogleName, setCustomGoogleName] = useState('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [verifiedName, setVerifiedName] = useState('');

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setInterval(() => {
      setResendSeconds((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendSeconds]);

  const cleanDigits = phone.replace(/\D/g, '');
  const fullPhone = `${countryCode} ${cleanDigits}`;

  const completeLogin = (token: string | null, user: AuthUser) => {
    if (token) setStoredToken(token);
    setVerifiedName(user.displayName);
    setStep('verified');
    setTimeout(() => {
      onSuccess(user);
    }, 650);
  };

  // --- Mobile OTP Handlers ---
  const handleSendOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (cleanDigits.length < 8) {
      setError('Please enter a valid mobile number (at least 8 digits).');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await requestOtpApi(fullPhone);
      setGeneratedOtp(res.demoOtp);
    } catch {
      // Fallback if FastAPI server isn't started yet
      setGeneratedOtp(createSixDigitOtp());
    } finally {
      setLoading(false);
    }
    setOtpDigits(['', '', '', '', '', '']);
    setResendSeconds(30);
    setStep('otp');
    setTimeout(() => inputRefs.current[0]?.focus(), 140);
  };

  const handleResend = () => {
    if (resendSeconds > 0) return;
    void handleSendOtp();
  };

  const verifyOtpCode = async (entered: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await verifyOtpApi(fullPhone, entered);
      completeLogin(res.token, res.user);
      return;
    } catch (err) {
      // If backend is unreachable vs real invalid OTP
      const msg = err instanceof Error ? err.message : '';
      if (msg.toLowerCase().includes('invalid otp')) {
        setError('Invalid OTP code. Check the generated SMS code above.');
        setLoading(false);
        return;
      }
      if (entered === generatedOtp) {
        completeLogin(null, {
          userKey: `phone:${fullPhone}`,
          authProvider: 'phone_otp',
          phone: fullPhone,
          displayName: 'Jeremy Soul',
          preferredFormat: 'IMAX 2D',
        });
      } else {
        setError('Invalid OTP code. Check the generated SMS code above.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleDigitChange = (index: number, value: string) => {
    const digit = value.replace(/\D/g, '').slice(-1);
    const next = [...otpDigits];
    next[index] = digit;
    setOtpDigits(next);
    setError('');

    if (digit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    const joined = next.join('');
    if (joined.length === 6) {
      void verifyOtpCode(joined);
    }
  };

  const handleDigitKeyDown = (
    index: number,
    e: React.KeyboardEvent<HTMLInputElement>
  ) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePasteOtp = (e: React.ClipboardEvent) => {
    const pasted = e.clipboardData
      .getData('text')
      .replace(/\D/g, '')
      .slice(0, 6);
    if (pasted.length === 6) {
      e.preventDefault();
      setOtpDigits(pasted.split(''));
      void verifyOtpCode(pasted);
    }
  };

  const handleAutoFillDemo = () => {
    if (!generatedOtp) return;
    setOtpDigits(generatedOtp.split(''));
    void verifyOtpCode(generatedOtp);
  };

  // --- Email & Password Handlers ---
  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail.includes('@') || !trimmedEmail.includes('.')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (emailMode === 'register' && !fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const res =
        emailMode === 'register'
          ? await registerEmailApi(trimmedEmail, password, fullName.trim())
          : await loginEmailApi(trimmedEmail, password);
      completeLogin(res.token, res.user);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Authentication failed.';
      // If backend isn't running, still allow local demo email login fallback
      if (message.includes('Failed to fetch') || message.includes('502') || message.includes('504')) {
        const derivedName =
          fullName.trim() ||
          trimmedEmail
            .split('@')[0]
            .replace(/[._-]/g, ' ')
            .replace(/\b\w/g, (c) => c.toUpperCase());
        completeLogin(null, {
          userKey: `email:${trimmedEmail}`,
          authProvider: 'email',
          email: trimmedEmail,
          displayName: derivedName,
          preferredFormat: 'IMAX 2D',
        });
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  // --- Google Account Sign-In Handler ---
  const handleGoogleSelect = async (gEmail: string, gName: string) => {
    const cleanEmail = gEmail.trim().toLowerCase();
    const cleanName =
      gName.trim() ||
      cleanEmail
        .split('@')[0]
        .replace(/[._-]/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

    if (!cleanEmail.includes('@')) {
      setError('Enter a valid Google email address.');
      return;
    }

    setLoading(true);
    setError('');
    setGooglePickerOpen(false);
    try {
      const res = await googleAuthApi(cleanEmail, cleanName);
      completeLogin(res.token, res.user);
    } catch {
      completeLogin(null, {
        userKey: `google:${cleanEmail}`,
        authProvider: 'google',
        email: cleanEmail,
        displayName: cleanName,
        preferredFormat: 'IMAX 2D',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleButtonClick = async () => {
    setError('');
    // Show instant Google account chooser backed by FastAPI + optional Supabase OAuth
    setGooglePickerOpen(true);
  };

  const handleSupabaseRealOAuth = async () => {
    if (!isSupabaseConfigured || !supabase) return;
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin },
    });
  };

  return (
    <div className="relative flex h-screen w-screen flex-col items-center justify-center overflow-hidden bg-[#060609] px-5 text-[#f3f3f6]">
      {/* Rich Panoramic Film-Strip Poster Backdrop */}
      <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <motion.div
          animate={{ x: ['-1.5%', '1.5%', '-1.5%'] }}
          transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute -inset-x-10 inset-y-0 flex items-center justify-center gap-3 px-4"
        >
          {LOGIN_POSTERS.map((src, idx) => (
            <motion.div
              key={src}
              initial={{ opacity: 0, y: idx % 2 === 0 ? -24 : 24 }}
              animate={{
                opacity: 0.48,
                y: idx % 2 === 0 ? -16 : 16,
              }}
              transition={{
                duration: 1.1,
                delay: idx * 0.06,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="h-[78vh] flex-1 min-w-[90px] overflow-hidden rounded-[4px] border border-white/[0.08] shadow-[0_25px_70px_rgba(0,0,0,0.85)]"
            >
              <img
                src={src}
                alt=""
                className="h-full w-full object-cover brightness-[0.82] saturate-[1.08] scale-105"
              />
            </motion.div>
          ))}
        </motion.div>

        <motion.div
          animate={{ opacity: [0.6, 0.85, 0.6], scale: [1, 1.05, 1] }}
          transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 58% 54% at 50% 48%, rgba(229, 9, 20, 0.24), rgba(79, 124, 255, 0.14) 44%, rgba(6, 6, 9, 0.94) 80%)',
          }}
        />

        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(6,6,9,0.84) 0%, rgba(6,6,9,0.46) 48%, rgba(6,6,9,0.92) 100%)',
          }}
        />

        <div className="hidden lg:block absolute inset-y-0 left-[242px] w-px bg-white/[0.06]" />
        <div className="hidden xl:block absolute inset-y-0 right-[210px] w-px bg-white/[0.055]" />
        <div className="cine-grain absolute inset-0 opacity-50" />
      </div>

      {/* Simulated SMS Notification Pill showing the generated OTP */}
      <AnimatePresence>
        {authTab === 'mobile' && step === 'otp' && generatedOtp && (
          <motion.div
            initial={{ opacity: 0, y: -18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -14 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="fixed top-5 z-30 flex items-center gap-3 rounded-full border border-[#d4a853]/35 bg-[#121218]/95 px-4 py-2 shadow-[0_14px_40px_rgba(0,0,0,0.75)] backdrop-blur-xl"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#d4a853]/15 text-[#d4a853]">
              <KeyRound className="h-3.5 w-3.5" />
            </span>
            <p className="text-xs text-white/80">
              CINE GO SMS OTP:{' '}
              <span className="font-mono text-sm font-bold tracking-[0.2em] text-[#d4a853]">
                {generatedOtp}
              </span>
            </p>
            <button
              type="button"
              onClick={handleAutoFillDemo}
              className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-white hover:bg-white/20 transition-colors cursor-pointer"
            >
              Auto-Fill
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Auth Card with Subtle Edge-Lit Cinema Halo */}
      <motion.div
        initial={{ opacity: 0, y: 24, scale: 0.96 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, scale: 1.03 }}
        transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
        className="relative z-10 w-full max-w-[450px]"
      >
        <div
          aria-hidden="true"
          className="cine-edge-halo pointer-events-none absolute -inset-[2px] rounded-[20px] opacity-40 blur-[14px]"
        />
        <div className="cine-edge-halo relative rounded-[18px] p-[1.5px] shadow-[0_32px_95px_rgba(0,0,0,0.92)]">
          <div className="w-full rounded-[17px] bg-[#0b0b10]/92 p-7 sm:p-8 backdrop-blur-2xl">
            {/* Brand Header */}
            <div className="flex flex-col items-center text-center">
              <span className="font-display text-6xl leading-none tracking-[0.16em] text-[#e50914] drop-shadow-[0_0_26px_rgba(229,9,20,0.45)]">
                CINE GO
              </span>
              <p className="mt-2 flex items-center gap-1.5 text-xs uppercase tracking-[0.22em] text-white/55">
                <Sparkles className="h-3.5 w-3.5 text-[#d4a853]" />
                AI Cinema Discovery &amp; Booking
              </p>
            </div>

            {step !== 'verified' && (
              /* Auth Mode Switcher: Mobile OTP | Email & Password */
              <div className="mt-5 grid grid-cols-2 rounded-lg border border-white/10 bg-[#14141d] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('mobile');
                    setError('');
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold uppercase tracking-[0.14em] transition-all cursor-pointer ${
                    authTab === 'mobile'
                      ? 'bg-[#e50914] text-white shadow-md'
                      : 'text-white/55 hover:text-white'
                  }`}
                >
                  <Smartphone className="h-3.5 w-3.5" />
                  <span>Mobile OTP</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthTab('email');
                    setError('');
                  }}
                  className={`flex items-center justify-center gap-1.5 rounded-md py-2 text-xs font-semibold uppercase tracking-[0.14em] transition-all cursor-pointer ${
                    authTab === 'email'
                      ? 'bg-[#e50914] text-white shadow-md'
                      : 'text-white/55 hover:text-white'
                  }`}
                >
                  <Mail className="h-3.5 w-3.5" />
                  <span>Email</span>
                </button>
              </div>
            )}

            <div className="my-5 h-px w-full bg-white/[0.07]" />

            <AnimatePresence mode="wait">
              {step === 'verified' ? (
                <motion.div
                  key="verified-step"
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="flex flex-col items-center py-6 text-center"
                >
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-400">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <h2 className="mt-3 text-lg font-medium tracking-wide text-white">
                    Welcome, {verifiedName}
                  </h2>
                  <p className="mt-1 text-xs text-white/50">
                    Session verified · Entering CINE GO discovery stage...
                  </p>
                </motion.div>
              ) : authTab === 'mobile' ? (
                step === 'phone' ? (
                  <motion.form
                    key="phone-step"
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 12 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    onSubmit={handleSendOtp}
                    className="space-y-4"
                  >
                    <div>
                      <h1 className="text-xl font-medium tracking-wide text-white">
                        Sign in with Mobile
                      </h1>
                      <p className="mt-1 text-[13.5px] text-white/55">
                        Enter your mobile number to receive a 6-digit OTP.
                      </p>
                    </div>

                    <div>
                      <label className="block text-[11.5px] uppercase tracking-[0.18em] text-white/50">
                        Mobile Number
                      </label>
                      <div className="mt-2 flex items-center gap-2">
                        <select
                          value={countryCode}
                          onChange={(e) => setCountryCode(e.target.value)}
                          className="rounded-lg border border-white/12 bg-[#14141b] px-3 py-3 text-[13.5px] font-medium text-white/90 focus:border-[#e50914] focus:outline-none cursor-pointer"
                        >
                          {COUNTRY_CODES.map((c) => (
                            <option
                              key={c.code}
                              value={c.code}
                              className="bg-[#121218]"
                            >
                              {c.label}
                            </option>
                          ))}
                        </select>

                        <div className="relative flex-1">
                          <Smartphone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                          <input
                            type="tel"
                            inputMode="numeric"
                            autoFocus
                            value={phone}
                            onChange={(e) => {
                              setPhone(e.target.value);
                              setError('');
                            }}
                            placeholder="98765 43210"
                            className="w-full rounded-lg border border-white/12 bg-[#14141b] py-3 pl-9 pr-3.5 text-[15px] tracking-wider text-white placeholder:text-white/25 focus:border-[#e50914] focus:outline-none"
                          />
                        </div>
                      </div>
                    </div>

                    {error && (
                      <p className="text-[13px] text-[#ff5c65]">{error}</p>
                    )}

                    <button
                      type="submit"
                      disabled={loading}
                      className="group flex w-full items-center justify-center gap-2 rounded-lg bg-[#e50914] py-3 text-[13px] font-semibold uppercase tracking-[0.18em] text-white shadow-[0_10px_28px_rgba(229,9,20,0.4)] hover:bg-[#f6121d] disabled:opacity-50 transition-all cursor-pointer"
                    >
                      {loading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <span>Generate OTP</span>
                          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                        </>
                      )}
                    </button>
                  </motion.form>
                ) : (
                  <motion.div
                    key="otp-step"
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -14 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                    className="space-y-4"
                  >
                    <div>
                      <h1 className="text-xl font-medium tracking-wide text-white">
                        Verify Passcode
                      </h1>
                      <p className="mt-1 text-[13.5px] text-white/55">
                        Sent 6-digit OTP to{' '}
                        <span className="text-white/90 font-medium">
                          {fullPhone}
                        </span>
                      </p>
                    </div>

                    <div
                      onPaste={handlePasteOtp}
                      className="grid grid-cols-6 gap-2 pt-1"
                    >
                      {otpDigits.map((digit, idx) => (
                        <input
                          key={idx}
                          ref={(el) => {
                            inputRefs.current[idx] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          maxLength={1}
                          value={digit}
                          onChange={(e) =>
                            handleDigitChange(idx, e.target.value)
                          }
                          onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                          className="h-12 w-full rounded-lg border border-white/15 bg-[#14141b] text-center font-mono text-lg font-semibold text-white focus:border-[#e50914] focus:bg-[#1a1a24] focus:outline-none transition-colors"
                          aria-label={`OTP digit ${idx + 1}`}
                        />
                      ))}
                    </div>

                    {error && (
                      <p className="text-[13px] text-[#ff5c65]">{error}</p>
                    )}

                    <button
                      type="button"
                      onClick={() => void verifyOtpCode(otpDigits.join(''))}
                      disabled={otpDigits.join('').length < 6 || loading}
                      className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#e50914] py-3 text-[13px] font-semibold uppercase tracking-[0.18em] text-white shadow-[0_10px_28px_rgba(229,9,20,0.4)] hover:bg-[#f6121d] disabled:opacity-35 disabled:cursor-not-allowed transition-all cursor-pointer"
                    >
                      {loading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <>
                          <ShieldCheck className="h-4 w-4" />
                          <span>Verify &amp; Enter CINE GO</span>
                        </>
                      )}
                    </button>

                    <div className="flex items-center justify-between pt-1 text-xs text-white/50">
                      <button
                        type="button"
                        onClick={() => {
                          setStep('phone');
                          setError('');
                        }}
                        className="hover:text-white transition-colors cursor-pointer"
                      >
                        Change Number
                      </button>

                      <button
                        type="button"
                        disabled={resendSeconds > 0}
                        onClick={handleResend}
                        className="inline-flex items-center gap-1 hover:text-white disabled:opacity-45 transition-colors cursor-pointer"
                      >
                        <RefreshCw className="h-3 w-3" />
                        <span>
                          {resendSeconds > 0
                            ? `Resend in ${resendSeconds}s`
                            : 'Resend OTP'}
                        </span>
                      </button>
                    </div>
                  </motion.div>
                )
              ) : (
                /* Email & Password Login / Register */
                <motion.form
                  key="email-step"
                  initial={{ opacity: 0, x: 12 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -12 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  onSubmit={handleEmailSubmit}
                  className="space-y-3.5"
                >
                  <div className="flex items-baseline justify-between">
                    <h1 className="text-xl font-medium tracking-wide text-white">
                      {emailMode === 'login'
                        ? 'Sign in with Email'
                        : 'Create Email Account'}
                    </h1>
                    <button
                      type="button"
                      onClick={() => {
                        setEmailMode((m) =>
                          m === 'login' ? 'register' : 'login'
                        );
                        setError('');
                      }}
                      className="text-xs font-medium text-[#d4a853] hover:underline cursor-pointer"
                    >
                      {emailMode === 'login'
                        ? 'New? Create Account'
                        : 'Have account? Sign In'}
                    </button>
                  </div>

                  {emailMode === 'register' && (
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => {
                          setFullName(e.target.value);
                          setError('');
                        }}
                        placeholder="Full Name"
                        className="w-full rounded-lg border border-white/12 bg-[#14141b] py-3 pl-9 pr-3.5 text-[14.5px] text-white placeholder:text-white/30 focus:border-[#e50914] focus:outline-none"
                      />
                    </div>
                  )}

                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        setError('');
                      }}
                      placeholder="name@example.com"
                      className="w-full rounded-lg border border-white/12 bg-[#14141b] py-3 pl-9 pr-3.5 text-[14.5px] text-white placeholder:text-white/30 focus:border-[#e50914] focus:outline-none"
                    />
                  </div>

                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setError('');
                      }}
                      placeholder="Password (min 6 chars)"
                      className="w-full rounded-lg border border-white/12 bg-[#14141b] py-3 pl-9 pr-10 text-[14.5px] text-white placeholder:text-white/30 focus:border-[#e50914] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/45 hover:text-white cursor-pointer"
                      aria-label="Toggle password visibility"
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  {error && (
                    <p className="text-[13px] text-[#ff5c65]">{error}</p>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="group flex w-full items-center justify-center gap-2 rounded-lg bg-[#e50914] py-3 text-[13px] font-semibold uppercase tracking-[0.18em] text-white shadow-[0_10px_28px_rgba(229,9,20,0.4)] hover:bg-[#f6121d] disabled:opacity-50 transition-all cursor-pointer"
                  >
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <>
                        <span>
                          {emailMode === 'login'
                            ? 'Sign In with Email'
                            : 'Create Account'}
                        </span>
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </>
                    )}
                  </button>
                </motion.form>
              )}
            </AnimatePresence>

            {/* Google Account Sign-In Divider & Button */}
            {step !== 'verified' && (
              <>
                <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-white/35">
                  <span className="h-px flex-1 bg-white/10" />
                  <span>or</span>
                  <span className="h-px flex-1 bg-white/10" />
                </div>

                <button
                  type="button"
                  disabled={loading}
                  onClick={handleGoogleButtonClick}
                  className="flex w-full items-center justify-center gap-2.5 rounded-lg border border-white/15 bg-white/[0.04] py-3 text-[13.5px] font-medium text-white/90 hover:border-white/30 hover:bg-white/[0.08] transition-all cursor-pointer"
                >
                  {/* Crisp Google G SVG */}
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#EA4335"
                      d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.7-2.6C16.9 3.3 14.7 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
                    />
                    <path
                      fill="#4285F4"
                      d="M21.2 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.4-1.1 2.5-2.3 3.3l3.6 2.8c2.1-1.9 2.4-4.8 2.4-8.4z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M6 14.3c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L2.4 6.9C1.5 8.4 1 10.1 1 12s.5 3.6 1.4 5.1L6 14.3z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 21.6c2.7 0 5-.9 6.6-2.4l-3.6-2.8c-.9.6-2.1 1-3 1-2.6 0-4.8-1.7-5.6-4.1l-3.6 2.8c1.6 3.2 4.9 5.5 9.2 5.5z"
                    />
                  </svg>
                  <span>Continue with Google</span>
                </button>
              </>
            )}
          </div>
        </div>
      </motion.div>

      {/* Google Account Chooser Modal */}
      <AnimatePresence>
        {googlePickerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setGooglePickerOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-xl"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm rounded-2xl border border-white/15 bg-[#101017] p-6 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div>
                  <h3 className="text-base font-semibold text-white">
                    Choose a Google Account
                  </h3>
                  <p className="text-xs text-white/50">
                    Sign in seamlessly to CINE GO
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setGooglePickerOpen(false)}
                  className="rounded-full p-1 text-white/50 hover:text-white cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="mt-4 space-y-2">
                {PRESET_GOOGLE_ACCOUNTS.map((acc) => (
                  <button
                    key={acc.email}
                    type="button"
                    onClick={() => void handleGoogleSelect(acc.email, acc.name)}
                    className="flex w-full items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-left hover:border-white/25 hover:bg-white/[0.07] transition-all cursor-pointer"
                  >
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#e50914]/85 text-xs font-bold text-white">
                      {acc.name
                        .split(' ')
                        .map((n) => n[0])
                        .join('')
                        .slice(0, 2)}
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-white">
                        {acc.name}
                      </p>
                      <p className="truncate text-xs text-white/50">
                        {acc.email}
                      </p>
                    </div>
                  </button>
                ))}
              </div>

              {/* Or enter any Google Gmail address */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void handleGoogleSelect(customGoogleEmail, customGoogleName);
                }}
                className="mt-4 space-y-2.5 border-t border-white/10 pt-4"
              >
                <p className="text-[11px] uppercase tracking-[0.16em] text-white/45">
                  Or use another Google email
                </p>
                <input
                  type="text"
                  value={customGoogleName}
                  onChange={(e) => setCustomGoogleName(e.target.value)}
                  placeholder="Your Name"
                  className="w-full rounded-lg border border-white/12 bg-[#161620] px-3 py-2 text-xs text-white placeholder:text-white/30 focus:border-[#e50914] focus:outline-none"
                />
                <input
                  type="email"
                  required
                  value={customGoogleEmail}
                  onChange={(e) => setCustomGoogleEmail(e.target.value)}
                  placeholder="yourname@gmail.com"
                  className="w-full rounded-lg border border-white/12 bg-[#161620] px-3 py-2 text-xs text-white placeholder:text-white/30 focus:border-[#e50914] focus:outline-none"
                />
                <button
                  type="submit"
                  className="w-full rounded-lg bg-[#e50914] py-2 text-xs font-semibold uppercase tracking-[0.16em] text-white hover:bg-[#f6121d] cursor-pointer"
                >
                  Continue with Google Email
                </button>
              </form>

              {isSupabaseConfigured && supabase && (
                <button
                  type="button"
                  onClick={() => void handleSupabaseRealOAuth()}
                  className="mt-3 w-full text-center text-[11px] text-white/45 hover:text-white/80 underline cursor-pointer"
                >
                  Use Live Supabase Google OAuth Redirect
                </button>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
