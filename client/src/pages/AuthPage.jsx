import { useState } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Moon,
  Sun,
  UserRound,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const getErrorMessage = (error) => {
  if (error.response?.data?.message) return error.response.data.message;
  if (!error.response) {
    return 'Cannot reach the Life OS server. Make sure the API is running, then try again.';
  }
  return 'Something went wrong. Please try again.';
};

export default function AuthPage() {
  const { login, register } = useAuth();
  const { darkMode, toggleTheme } = useTheme();
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const isRegistering = mode === 'register';

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isRegistering) {
        await register({ name, email, password });
      } else {
        await login({ email, password });
      }
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  };

  const changeMode = () => {
    setMode(isRegistering ? 'login' : 'register');
    setPasswordVisible(false);
    setError('');
  };

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#F5F2EB] px-4 py-12 text-[#18181B] dark:bg-[#121212] dark:text-[#F5F2EB]">
      <div className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-[#E8E2D6]/60 blur-3xl dark:bg-[#27231C]/60" />
      <div className="pointer-events-none absolute -bottom-28 -right-20 h-96 w-96 rounded-full bg-[#E4E9DE]/70 blur-3xl dark:bg-[#1D2921]/50" />

      <button
        type="button"
        onClick={toggleTheme}
        aria-label="Toggle theme"
        className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-full border border-[#E8E4DC] bg-white/80 text-[#52525B] transition hover:bg-white dark:border-[#2E2E2E] dark:bg-[#1E1E1E] dark:text-[#F5F2EB]"
      >
        {darkMode ? <Sun size={17} /> : <Moon size={17} />}
      </button>

      <section className="relative w-full max-w-[440px] rounded-[28px] border border-[#E8E4DC] bg-[#FFFEFC]/95 p-7 shadow-[0_24px_80px_rgba(54,48,38,0.12)] dark:border-[#2E2E2E] dark:bg-[#1A1A1A]/95 sm:p-10">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#18181B] text-[#F5F2EB] dark:bg-[#F5F2EB] dark:text-[#18181B]">
            <div className="grid grid-cols-2 gap-[3px]">
              <span className="h-1.5 w-1.5 rounded-[2px] bg-current" />
              <span className="h-1.5 w-1.5 rounded-[2px] bg-current" />
              <span className="h-1.5 w-1.5 rounded-[2px] bg-current" />
              <span className="h-1.5 w-1.5 rounded-full bg-current opacity-60" />
            </div>
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight">Life OS</p>
            <p className="text-xs text-[#71717A] dark:text-[#A1A1AA]">A little more in rhythm</p>
          </div>
        </div>

        <p className="mb-2 text-xs font-semibold uppercase tracking-[0.18em] text-[#8A806F] dark:text-[#B7A98F]">
          {isRegistering ? 'Your personal space' : 'Welcome back'}
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          {isRegistering ? 'Create your account' : 'Sign in to Life OS'}
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#71717A] dark:text-[#A1A1AA]">
          {isRegistering
            ? 'Start with a calm, private space for your days, plans, and finances.'
            : 'Your plans and notes are waiting right where you left them.'}
        </p>

        <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
          {isRegistering && (
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-[#52525B] dark:text-[#D4D4D8]">
                Your name
              </span>
              <span className="flex items-center gap-3 rounded-xl border border-[#E8E4DC] bg-white px-3.5 focus-within:border-[#A8A092] dark:border-[#363636] dark:bg-[#202020] dark:focus-within:border-[#77716A]">
                <UserRound size={16} className="shrink-0 text-[#8A806F]" />
                <input
                  autoComplete="name"
                  required
                  maxLength={80}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="How should we address you?"
                  className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#A1A1AA]"
                />
              </span>
            </label>
          )}

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[#52525B] dark:text-[#D4D4D8]">
              Email address
            </span>
            <span className="flex items-center gap-3 rounded-xl border border-[#E8E4DC] bg-white px-3.5 focus-within:border-[#A8A092] dark:border-[#363636] dark:bg-[#202020] dark:focus-within:border-[#77716A]">
              <Mail size={16} className="shrink-0 text-[#8A806F]" />
              <input
                type="email"
                autoComplete="email"
                required
                maxLength={254}
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#A1A1AA]"
              />
            </span>
          </label>

          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-[#52525B] dark:text-[#D4D4D8]">
              Password
            </span>
            <span className="flex items-center gap-3 rounded-xl border border-[#E8E4DC] bg-white px-3.5 focus-within:border-[#A8A092] dark:border-[#363636] dark:bg-[#202020] dark:focus-within:border-[#77716A]">
              <LockKeyhole size={16} className="shrink-0 text-[#8A806F]" />
              <input
                type={passwordVisible ? 'text' : 'password'}
                autoComplete={isRegistering ? 'new-password' : 'current-password'}
                required
                minLength={8}
                maxLength={72}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={isRegistering ? 'At least 8 characters' : 'Your password'}
                className="h-12 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#A1A1AA]"
              />
              <button
                type="button"
                onClick={() => setPasswordVisible((visible) => !visible)}
                aria-label={passwordVisible ? 'Hide password' : 'Show password'}
                aria-pressed={passwordVisible}
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#71717A] transition hover:bg-[#F5F2EB] hover:text-[#18181B] dark:text-[#A1A1AA] dark:hover:bg-[#2A2A2A] dark:hover:text-white"
              >
                {passwordVisible ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </span>
          </label>

          {error && (
            <p role="alert" className="rounded-xl bg-red-50 px-3.5 py-3 text-sm text-red-700 dark:bg-red-950/40 dark:text-red-300">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#18181B] text-sm font-semibold text-white transition hover:bg-[#303036] disabled:cursor-not-allowed disabled:opacity-65 dark:bg-[#F5F2EB] dark:text-[#18181B] dark:hover:bg-white"
          >
            {submitting ? (
              <>
                <LoaderCircle size={16} className="animate-spin" />
                {isRegistering ? 'Creating account...' : 'Signing in...'}
              </>
            ) : (
              <>
                {isRegistering ? 'Create account' : 'Sign in'}
                <ArrowRight size={16} />
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-[#71717A] dark:text-[#A1A1AA]">
          {isRegistering ? 'Already have an account?' : 'New to Life OS?'}{' '}
          <button
            type="button"
            onClick={changeMode}
            className="font-semibold text-[#18181B] underline decoration-[#B8B1A5] underline-offset-4 hover:decoration-current dark:text-[#F5F2EB]"
          >
            {isRegistering ? 'Sign in' : 'Create an account'}
          </button>
        </p>
        <p className="mt-7 border-t border-[#EEEAE3] pt-5 text-center text-[11px] leading-5 text-[#8A8A90] dark:border-[#303030] dark:text-[#85858B]">
          Your account keeps your Life OS data private and separate from everyone else.
        </p>
      </section>
    </main>
  );
}
