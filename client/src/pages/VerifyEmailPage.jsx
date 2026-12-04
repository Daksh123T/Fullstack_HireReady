import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { resendVerificationEmail, verifyEmailToken } from '../services/api';
import { useToast } from '../context/ToastContext';
import { Spinner } from '../components/Spinner';

const GMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;

export default function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const token = searchParams.get('token') || '';
  const hasAttemptedRef = useRef(false);

  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('');

  const [resendEmail, setResendEmail] = useState('');
  const [resending, setResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  useEffect(() => {
    if (resendCooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (hasAttemptedRef.current) return;
    hasAttemptedRef.current = true;

    const confirm = async () => {
      if (!token.trim()) {
        setStatus('error');
        setMessage('Confirmation token is missing from the link.');
        return;
      }

      try {
        const res = await verifyEmailToken(token);
        setStatus('success');
        setMessage(res?.message || 'Email confirmed! Your account is now active.');
      } catch (err) {
        setStatus('error');
        setMessage(
          err?.response?.data?.message ||
            'Invalid or expired confirmation link. Please request a new one.'
        );
      }
    };

    confirm();
  }, [token]);

  const handleResend = async (e) => {
    e.preventDefault();
    const trimmed = resendEmail.trim();
    if (!GMAIL_REGEX.test(trimmed)) {
      showToast('Only a valid @gmail.com ID is allowed', 'error');
      return;
    }

    setResending(true);
    try {
      const res = await resendVerificationEmail(trimmed);
      showToast(res?.message || 'Confirmation email resent!', 'success');
      setResendCooldown(60);
    } catch (err) {
      const retryAfter = err?.response?.data?.retryAfterSeconds;
      if (retryAfter) setResendCooldown(retryAfter);
      showToast(
        err?.response?.data?.message || 'Could not resend confirmation email.',
        'error'
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F8F2] text-[#20251F] flex flex-col items-center justify-center p-4">
      <div className="mb-8 flex items-center gap-3">
        <span
          className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#173D2B] text-[#F8F8F2]"
          aria-hidden="true"
        >
          <svg viewBox="0 0 22 24" className="h-4 w-4 fill-current">
            <path d="M11 1.3c-2.1 0-3.95 1.2-4.75 2.95C3.95 4.55 2.3 6.25 2.3 8.35c0 2.3 1.9 4.2 4.3 4.2h8.8c2.4 0 4.3-1.9 4.3-4.2 0-2.1-1.65-3.8-4-4.1C14.95 2.5 13.1 1.3 11 1.3Z" />
            <path d="M9.6 12.55h2.8v4.2c1.35.3 2.45 1.15 3.15 2.4-1.35.4-2.4.15-3.15-.4v4.15H9.6v-4.15c-.75.55-1.8.8-3.15.4.7-1.25 1.8-2.1 3.15-2.4v-4.2Z" />
          </svg>
        </span>
        <span className="font-editorial text-2xl font-light text-[#173D2B]">
          HireReady
        </span>
      </div>

      <div className="w-full max-w-md rounded-none border border-[#B9CBAA] bg-[#FFFFFF] p-8 text-center animate-page-enter">
        {status === 'loading' && (
          <div className="py-10 flex flex-col items-center gap-4">
            <Spinner size="lg" />
            <h1 className="font-editorial text-3xl font-light text-[#173D2B]">
              Confirming your email...
            </h1>
            <p className="text-sm font-light text-[#777C75]">
              Please wait while we verify your confirmation link.
            </p>
          </div>
        )}

        {status === 'success' && (
          <div className="py-4 space-y-5">
            <div className="mx-auto flex h-14 w-14 items-center justify-center border border-[#173D2B] bg-[#F8F8F2] text-[#173D2B]">
              <CheckCircle2 className="h-7 w-7" />
            </div>
            <h1 className="font-editorial text-3xl font-light text-[#173D2B]">
              Email confirmed
            </h1>
            <p className="text-sm font-light text-[#777C75]">{message}</p>
            <button
              type="button"
              onClick={() => navigate('/login', { replace: true })}
              className="btn-pill mt-2 w-full bg-[#173D2B] px-6 py-3.5 text-sm font-normal text-[#FFFFFF] hover:bg-[#557B45] cursor-pointer"
            >
              Sign In
            </button>
          </div>
        )}

        {status === 'error' && (
          <div className="py-2 space-y-6">
            <div className="mx-auto flex h-14 w-14 items-center justify-center border border-[#173D2B] bg-[#F8F8F2] text-[#173D2B]">
              <AlertCircle className="h-7 w-7" />
            </div>
            <div>
              <h1 className="font-editorial text-3xl font-light text-[#173D2B]">
                Verification failed
              </h1>
              <p className="mt-2 text-sm font-light text-[#20251F]">{message}</p>
            </div>

            <form
              onSubmit={handleResend}
              className="space-y-3 border border-[#B9CBAA]/70 bg-[#F8F8F2] p-4 text-left"
            >
              <label
                htmlFor="resend-email"
                className="block text-[11px] font-medium uppercase tracking-[0.14em] text-[#777C75]"
              >
                Resend confirmation link
              </label>
              <input
                id="resend-email"
                type="email"
                value={resendEmail}
                onChange={(e) => setResendEmail(e.target.value)}
                placeholder="yourname@gmail.com"
                className="w-full rounded-none border border-[#B9CBAA] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#20251F] focus:border-[#173D2B] focus:outline-none"
              />
              <button
                type="submit"
                disabled={resending || resendCooldown > 0}
                className="btn-pill flex w-full items-center justify-center gap-2 bg-[#173D2B] px-5 py-2.5 text-sm font-normal text-[#FFFFFF] hover:bg-[#557B45] disabled:cursor-not-allowed disabled:bg-[#777C75] cursor-pointer"
              >
                {resending ? (
                  <Spinner size="sm" className="border-white/30 border-t-white" />
                ) : (
                  <RefreshCw className="h-4 w-4" />
                )}
                <span>
                  {resendCooldown > 0
                    ? `Resend (${resendCooldown}s)`
                    : 'Resend confirmation email'}
                </span>
              </button>
            </form>

            <Link
              to="/login"
              className="inline-block text-xs font-medium uppercase tracking-[0.14em] text-[#173D2B] underline underline-offset-4 hover:text-[#557B45]"
            >
              Back to login
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
