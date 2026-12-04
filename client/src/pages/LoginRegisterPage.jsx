import { useEffect, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { GoogleLogin, useGoogleOAuth } from '@react-oauth/google';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  MailCheck,
  RefreshCw,
} from 'lucide-react';
import ethosPhoto from '../assets/sylva/card-ethos.jpg';
import grovePhoto from '../assets/sylva/card-ecostove.jpg';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { resendVerificationEmail } from '../services/api';
import { Spinner } from '../components/Spinner';
import SylvaHero from '../components/SylvaHero';

const GMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;

const PASSWORD_RULES = [
  { id: 'length', label: '8+ characters', test: (pw) => pw.length >= 8 },
  { id: 'upper', label: 'Uppercase (A–Z)', test: (pw) => /[A-Z]/.test(pw) },
  { id: 'lower', label: 'Lowercase (a–z)', test: (pw) => /[a-z]/.test(pw) },
  { id: 'number', label: 'Number (0–9)', test: (pw) => /[0-9]/.test(pw) },
  { id: 'special', label: 'Special character', test: (pw) => /[^A-Za-z0-9]/.test(pw) },
];

export default function LoginRegisterPage() {
  const { isAuthenticated, login, loginWithGoogle, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const { clientId: contextGoogleClientId } = useGoogleOAuth();

  const googleClientId = (
    import.meta.env.VITE_GOOGLE_CLIENT_ID ||
    contextGoogleClientId ||
    ''
  ).trim();
  const hasGoogleClientId = Boolean(
    googleClientId && !googleClientId.startsWith('your_google_client_id')
  );

  const emailInputRef = useRef(null);
  const authSectionRef = useRef(null);
  const journeyRef = useRef(null);

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [emailTouched, setEmailTouched] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [backendError, setBackendError] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const [pendingVerificationEmail, setPendingVerificationEmail] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const trimmedEmail = email.trim();
  const isEmailValid = GMAIL_REGEX.test(trimmedEmail);
  const showEmailError =
    (emailTouched || trimmedEmail.length > 0) && trimmedEmail.length > 0 && !isEmailValid;

  const passwordChecks = useMemo(
    () =>
      PASSWORD_RULES.map((rule) => ({
        ...rule,
        met: rule.test(password),
      })),
    [password]
  );

  if (isAuthenticated && localStorage.getItem('hireready_token')) {
    return <Navigate to="/selection" replace />;
  }

  const allPasswordRulesMet = passwordChecks.every((r) => r.met);
  const isNameValid = !isRegister || name.trim().length >= 2;
  const canSubmit = isEmailValid && allPasswordRulesMet && isNameValid && !loading;
  const isUnverifiedError = backendError.toLowerCase().includes('confirm your email');

  const handleToggleMode = () => {
    setIsRegister((prev) => !prev);
    setBackendError('');
  };

  const handleFillDemo = () => {
    setIsRegister(false);
    setEmail('demo@gmail.com');
    setPassword('Demo@1234');
    setEmailTouched(true);
    setBackendError('');
  };

  const handleStartPracticingClick = () => {
    authSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    setTimeout(() => {
      emailInputRef.current?.focus();
    }, 350);
  };

  const handleExploreJourneyClick = () => {
    journeyRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleResendEmail = async (targetEmail) => {
    if (!targetEmail || resending || resendCooldown > 0) return;
    setResending(true);
    try {
      const data = await resendVerificationEmail(targetEmail);
      showToast(data.message || 'Confirmation email resent!', 'success');
      setResendCooldown(60);
    } catch (err) {
      const retryAfter = err?.response?.data?.retryAfterSeconds;
      if (retryAfter) setResendCooldown(retryAfter);
      showToast(
        err?.response?.data?.message || 'Failed to resend confirmation email.',
        'error'
      );
    } finally {
      setResending(false);
    }
  };

  const handleBackToLogin = () => {
    setPendingVerificationEmail('');
    setIsRegister(false);
    setBackendError('');
    setPassword('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setEmailTouched(true);
    setBackendError('');

    if (!isEmailValid) {
      setBackendError('Only a valid @gmail.com ID is allowed');
      showToast('Only a valid @gmail.com ID is allowed', 'error');
      return;
    }

    if (!allPasswordRulesMet) return;

    setLoading(true);
    try {
      if (isRegister) {
        const res = await register({
          name: name.trim(),
          email: trimmedEmail,
          password,
        });
        setPendingVerificationEmail(trimmedEmail.toLowerCase());
        setResendCooldown(60);
        showToast(
          res?.message || 'Check your mail to confirm your account',
          'success'
        );
      } else {
        await login({ email: trimmedEmail, password });
        showToast('Signed in successfully!', 'success');
        navigate('/selection', { replace: true });
      }
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Authentication failed. Please try again.';
      setBackendError(msg);
      showToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse) => {
    const credential = credentialResponse?.credential;
    setBackendError('');

    if (!credential) {
      const msg = 'Google sign-in did not complete. Please try again.';
      setBackendError(msg);
      showToast(msg, 'error');
      return;
    }

    setGoogleLoading(true);
    try {
      await loginWithGoogle(credential);
      showToast('Signed in successfully!', 'success');
      navigate('/selection', { replace: true });
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Google sign-in was rejected. Please try again.';
      setBackendError(msg);
      showToast(msg, 'error');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleGoogleError = () => {
    const msg = 'Google sign-in was cancelled or closed. Please try again.';
    setBackendError(msg);
    showToast(msg, 'error');
  };

  return (
    <div className="min-h-screen bg-[#F8F8F2] text-[#20251F]">
      {/* Section 1: Verified SylvaHero Living Green Experience */}
      <SylvaHero
        variant="living-green"
        headingFont="newsreader"
        bodyFont="lexend"
        headingWeight="300"
        bodyWeight="300"
        primaryColor="#ffffff"
        headingSize={63}
        bodySize={16.5}
        headingLetterSpacing={-0.006}
        isRegister={isRegister}
        onToggleAuthMode={() => {
          setPendingVerificationEmail('');
          setIsRegister((prev) => !prev);
          setBackendError('');
          handleStartPracticingClick();
        }}
        onStartPracticing={handleStartPracticingClick}
        onExploreJourney={handleExploreJourneyClick}
      >
        {/* Right Translucent Editorial Portal inside the Living Green Hero */}
        <div
          ref={authSectionRef}
          id="auth-panel"
          className="animate-editorial-delay rounded-none border border-[#B9CBAA]/55 bg-[#F8F8F2]/94 p-7 sm:p-8 text-[#20251F] backdrop-blur-md"
        >
          {pendingVerificationEmail ? (
            <div>
              <div className="flex h-11 w-11 items-center justify-center border border-[#173D2B] bg-[#FFFFFF] text-[#173D2B]">
                <MailCheck className="h-5 w-5" />
              </div>

              <h2 className="mt-6 font-editorial text-3xl font-light tracking-[-0.015em] text-[#173D2B]">
                Check your mail
              </h2>

              <p className="mt-3 inline-block rounded-full border border-[#557B45]/45 bg-[#FFFFFF] px-3.5 py-1 font-mono-num text-xs text-[#173D2B]">
                {pendingVerificationEmail}
              </p>

              <p className="mt-4 text-sm font-light leading-relaxed text-[#777C75]">
                We sent a confirmation link. Open your email and click Confirm to
                activate your account.
              </p>

              <div className="mt-7 space-y-3">
                <button
                  type="button"
                  disabled={resending || resendCooldown > 0}
                  onClick={() => handleResendEmail(pendingVerificationEmail)}
                  className="btn-pill flex w-full items-center justify-center gap-2 bg-[#173D2B] px-6 py-3 text-sm font-normal text-[#FFFFFF] hover:bg-[#557B45] disabled:cursor-not-allowed disabled:bg-[#777C75]/55 cursor-pointer"
                >
                  {resending ? (
                    <>
                      <Spinner size="sm" className="border-white/30 border-t-white" />
                      <span>Sending...</span>
                    </>
                  ) : (
                    <>
                      <RefreshCw className="h-4 w-4" />
                      <span>
                        {resendCooldown > 0
                          ? `Resend email (${resendCooldown}s)`
                          : 'Resend email'}
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleBackToLogin}
                  className="btn-pill inline-flex w-full items-center justify-center gap-2 border border-[#173D2B] bg-[#FFFFFF] px-5 py-2.5 text-sm font-normal text-[#173D2B] hover:bg-[#173D2B] hover:text-[#FFFFFF] cursor-pointer"
                >
                  <ArrowLeft className="h-4 w-4" />
                  <span>Back to login</span>
                </button>
              </div>
            </div>
          ) : (
            <div>
              <div className="flex items-baseline justify-between border-b border-[#B9CBAA]/60 pb-4">
                <div>
                  <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-[#557B45]">
                    {isRegister ? 'Candidate Registration' : 'Candidate Portal'}
                  </p>
                  <h2 className="mt-1 font-editorial text-3xl font-light tracking-[-0.015em] text-[#173D2B]">
                    {isRegister ? 'Create your account' : 'Sign in to HireReady'}
                  </h2>
                </div>
                <span className="font-mono-num text-xs text-[#777C75]">@gmail.com</span>
              </div>

              {backendError && (
                <div
                  role="alert"
                  className="mt-5 border border-[#173D2B] bg-[#173D2B] px-4 py-3 text-xs font-normal text-[#FFFFFF] space-y-2.5"
                >
                  <div className="flex items-start gap-2.5">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-[#B9CBAA]" />
                    <span>{backendError}</span>
                  </div>

                  {isUnverifiedError && isEmailValid && (
                    <button
                      type="button"
                      disabled={resending || resendCooldown > 0}
                      onClick={() => handleResendEmail(trimmedEmail)}
                      className="btn-pill inline-flex items-center gap-1.5 border border-[#B9CBAA] bg-transparent px-3.5 py-1.5 text-[11px] font-medium text-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#173D2B] disabled:opacity-60 cursor-pointer"
                    >
                      {resending ? (
                        <Spinner size="sm" />
                      ) : (
                        <RefreshCw className="h-3 w-3" />
                      )}
                      <span>
                        {resendCooldown > 0
                          ? `Resend confirmation email (${resendCooldown}s)`
                          : 'Resend confirmation email'}
                      </span>
                    </button>
                  )}
                </div>
              )}

              <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
                {isRegister && (
                  <div>
                    <label
                      htmlFor="name"
                      className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[#777C75] mb-1.5"
                    >
                      Full Name
                    </label>
                    <input
                      id="name"
                      type="text"
                      value={name}
                      onChange={(e) => {
                        setName(e.target.value);
                        setBackendError('');
                      }}
                      placeholder="Daksh Thakur"
                      required
                      className="w-full rounded-none border border-[#B9CBAA] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-normal text-[#20251F] placeholder:text-[#777C75]/65 focus:border-[#173D2B] focus:outline-none transition-colors"
                    />
                  </div>
                )}

                <div>
                  <label
                    htmlFor="email"
                    className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[#777C75] mb-1.5"
                  >
                    Gmail ID
                  </label>
                  <input
                    ref={emailInputRef}
                    id="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onBlur={() => setEmailTouched(true)}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      setBackendError('');
                    }}
                    placeholder="yourname@gmail.com"
                    className={`w-full rounded-none border bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-normal text-[#20251F] placeholder:text-[#777C75]/65 focus:outline-none transition-colors ${
                      showEmailError
                        ? 'border-[#173D2B]'
                        : 'border-[#B9CBAA] focus:border-[#173D2B]'
                    }`}
                  />
                  {showEmailError && (
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-[#173D2B]">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      Only a valid @gmail.com ID is allowed
                    </p>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[#777C75] mb-1.5"
                  >
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete={isRegister ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        setBackendError('');
                      }}
                      placeholder="Enter password"
                      className="w-full rounded-none border border-[#B9CBAA] bg-[#FFFFFF] py-2.5 pl-3.5 pr-10 text-sm font-normal text-[#20251F] placeholder:text-[#777C75]/65 focus:border-[#173D2B] focus:outline-none transition-colors"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#777C75] hover:text-[#173D2B] cursor-pointer"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  {/* Living Green Password Requirement Checklist */}
                  <div className="mt-3 border border-[#B9CBAA]/60 bg-[#FFFFFF]/80 p-3">
                    <p className="text-[10px] font-medium uppercase tracking-[0.14em] text-[#777C75] mb-2">
                      Password Requirements
                    </p>
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                      {passwordChecks.map((rule) => (
                        <li
                          key={rule.id}
                          className={`flex items-center gap-1.5 text-xs transition-colors ${
                            rule.met
                              ? 'font-medium text-[#173D2B]'
                              : 'font-light text-[#777C75]'
                          }`}
                        >
                          <span
                            className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border ${
                              rule.met
                                ? 'border-[#173D2B] bg-[#557B45] text-[#FFFFFF]'
                                : 'border-[#B9CBAA] bg-[#FFFFFF]'
                            }`}
                          >
                            {rule.met && <Check className="h-2.5 w-2.5 stroke-[3]" />}
                          </span>
                          <span>{rule.label}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={!canSubmit || googleLoading}
                  className="btn-pill mt-2 flex w-full items-center justify-center gap-2 bg-[#173D2B] px-6 py-3 text-sm font-normal text-[#FFFFFF] hover:bg-[#557B45] disabled:cursor-not-allowed disabled:bg-[#777C75]/50 cursor-pointer"
                >
                  {loading ? (
                    <>
                      <Spinner size="sm" className="border-white/30 border-t-white" />
                      <span>{isRegister ? 'Creating account...' : 'Signing in...'}</span>
                    </>
                  ) : (
                    <>
                      <span>{isRegister ? 'Create Account' : 'Sign In'}</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </form>

              {/* "or" Divider + Continue with Google */}
              <div className="my-4 flex items-center gap-3">
                <div className="h-px flex-1 bg-[#B9CBAA]/70" />
                <span className="text-[11px] font-normal uppercase tracking-[0.16em] text-[#777C75]">
                  or
                </span>
                <div className="h-px flex-1 bg-[#B9CBAA]/70" />
              </div>

              <div className="flex flex-col items-center">
                {googleLoading ? (
                  <div className="btn-pill flex w-full items-center justify-center gap-2 border border-[#B9CBAA] bg-[#FFFFFF] px-5 py-2.5 text-sm font-normal text-[#173D2B]">
                    <Spinner size="sm" />
                    <span>Signing in with Google...</span>
                  </div>
                ) : hasGoogleClientId ? (
                  <div className="flex w-full justify-center overflow-hidden rounded-full">
                    <GoogleLogin
                      onSuccess={handleGoogleSuccess}
                      onError={handleGoogleError}
                      text="continue_with"
                      shape="pill"
                      theme="outline"
                      size="large"
                      logo_alignment="center"
                      width="340"
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const msg =
                        'Google sign-in is not configured yet. Add VITE_GOOGLE_CLIENT_ID to client/.env.';
                      setBackendError(msg);
                      showToast(msg, 'error');
                    }}
                    className="btn-pill flex w-full items-center justify-center gap-2.5 border border-[#B9CBAA] bg-[#FFFFFF] px-5 py-2.5 text-sm font-normal text-[#20251F] hover:border-[#173D2B] hover:bg-[#F8F8F2] cursor-pointer"
                  >
                    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        fill="#4285F4"
                        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                      />
                      <path
                        fill="#34A853"
                        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                      />
                      <path
                        fill="#FBBC05"
                        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                      />
                      <path
                        fill="#EA4335"
                        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                      />
                    </svg>
                    <span>Continue with Google</span>
                  </button>
                )}
              </div>

              {!isRegister && (
                <div className="mt-4 flex items-center justify-between border border-[#B9CBAA]/60 bg-[#FFFFFF]/70 px-3.5 py-2.5 text-xs">
                  <span className="text-[#777C75]">
                    Demo:{' '}
                    <span className="font-mono-num text-[#173D2B]">demo@gmail.com</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleFillDemo}
                    className="font-medium text-[#173D2B] underline underline-offset-4 hover:text-[#557B45] cursor-pointer"
                  >
                    Autofill
                  </button>
                </div>
              )}

              <div className="mt-5 border-t border-[#B9CBAA]/60 pt-4 text-center">
                <button
                  type="button"
                  onClick={handleToggleMode}
                  className="text-xs font-medium uppercase tracking-[0.14em] text-[#173D2B] hover:text-[#557B45] transition-colors cursor-pointer"
                >
                  {isRegister
                    ? 'Already registered? Sign in'
                    : 'Not registered? Create an account'}
                </button>
              </div>
            </div>
          )}
        </div>
      </SylvaHero>

      {/* Section 2: Warm Ivory Editorial Placement Journey Overview */}
      <section
        ref={journeyRef}
        className="mx-auto max-w-[1200px] px-5 py-20 sm:px-8 sm:py-28"
      >
        <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 items-center border-b border-[#B9CBAA]/70 pb-16">
          <div className="lg:col-span-6 space-y-6">
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-[#557B45]">
              Placement Journey
            </p>
            <h2 className="font-editorial text-[40px] sm:text-[56px] font-light leading-[1.06] tracking-[-0.02em] text-[#173D2B]">
              Calm focus before the real interview room.
            </h2>
            <p className="max-w-lg text-base font-light leading-relaxed text-[#777C75]">
              HireReady mirrors campus recruitment end-to-end: timed Quantitative and
              Logical screening, Core CS technical rounds, and an interactive HR vocal
              interview with readiness diagnostics.
            </p>
            <button
              type="button"
              onClick={handleStartPracticingClick}
              className="btn-pill inline-flex items-center gap-2.5 bg-[#173D2B] px-7 py-3 text-sm font-normal text-[#FFFFFF] hover:bg-[#557B45] cursor-pointer"
            >
              <span>Start Practicing</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <figure className="border border-[#B9CBAA]/70 bg-[#FFFFFF] p-3">
              <img
                src={ethosPhoto}
                alt="Moss grown over stone in natural forest light"
                className="h-56 w-full object-cover"
              />
              <figcaption className="mt-3 flex items-baseline justify-between px-1 text-xs">
                <span className="font-editorial text-lg text-[#173D2B]">
                  Steady discipline
                </span>
                <span className="font-mono-num text-[11px] text-[#777C75]">01 / ETHOS</span>
              </figcaption>
            </figure>

            <figure className="border border-[#B9CBAA]/70 bg-[#FFFFFF] p-3 sm:mt-8">
              <img
                src={grovePhoto}
                alt="Misty forest boulders covered in living moss"
                className="h-56 w-full object-cover"
              />
              <figcaption className="mt-3 flex items-baseline justify-between px-1 text-xs">
                <span className="font-editorial text-lg text-[#173D2B]">
                  Measured growth
                </span>
                <span className="font-mono-num text-[11px] text-[#777C75]">02 / CRAFT</span>
              </figcaption>
            </figure>
          </div>
        </div>

        {/* Three Editorial Placement Round Previews */}
        <div className="grid grid-cols-1 md:grid-cols-3 border-b border-[#B9CBAA]/70">
          {[
            {
              num: '01',
              title: 'Aptitude',
              topics: 'Quantitative • Logical • Verbal',
              desc: 'Timed screening rounds engineered to sharpen accuracy, pacing, and decision clarity under pressure.',
            },
            {
              num: '02',
              title: 'Technical',
              topics: 'DBMS • OS • DSA • OOP',
              desc: 'Core computer science concepts paired with structured short-answer prompts and topic precision.',
            },
            {
              num: '03',
              title: 'HR Interview',
              topics: 'Written & Voice Delivery',
              desc: 'Articulate your Tell Me About Yourself narrative with live speech recognition, WPM, filler, and pause metrics.',
            },
          ].map((stage, idx) => (
            <div
              key={stage.num}
              className={`py-10 md:px-7 ${
                idx > 0
                  ? 'border-t border-[#B9CBAA]/70 md:border-t-0 md:border-l'
                  : 'md:pl-0'
              }`}
            >
              <span className="font-mono-num text-xs text-[#557B45]">{stage.num}</span>
              <h3 className="mt-3 font-editorial text-3xl font-light text-[#173D2B]">
                {stage.title}
              </h3>
              <p className="mt-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-[#777C75]">
                {stage.topics}
              </p>
              <p className="mt-3 text-sm font-light leading-relaxed text-[#20251F]/80">
                {stage.desc}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
