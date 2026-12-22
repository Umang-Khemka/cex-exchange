import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff } from "lucide-react";
import { sampleBars } from "../lib/sampleBars";
import type { AuthLinkState } from "../lib/useAuthLink";
import { useAuthStore } from "../store/authStore";
import { useUiStore } from "../store/uiStore";

export function AuthPage({ mode }: { mode: "login" | "register" }) {
  const isRegister = mode === "register";
  const { status, login, register, clearExpired } = useAuthStore();
  const notify = useUiStore((s) => s.notify);
  const state = useLocation().state as AuthLinkState | null;
  const back = state?.from ?? "/";

  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    document.title = `${isRegister ? "Create account" : "Log in"} · CEX Trade`;
    clearExpired();
  }, [isRegister, clearExpired]);

  if (status === "authenticated") return <Navigate to={back} replace />;

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    const username = String(form.get("username") ?? "").trim();

    setBusy(true);
    setError(null);
    const problem = isRegister
      ? await register({ email, password, username })
      : await login({ email, password });
    setBusy(false);
    if (problem) setError(problem);
    else if (isRegister) notify("Account created. You have $1,500 in test funds.");
  };

  return (
    <div className="grid h-dvh overflow-y-auto bg-panel lg:grid-cols-[minmax(440px,2fr)_3fr]">
      <div className="flex min-h-full flex-col px-6 py-5 sm:px-10">
        <Link to={back} className="btn btn-ghost -ml-3 self-start text-dim hover:text-ink">
          <ArrowLeft size={16} /> {back.startsWith("/trade") || back === "/" ? "Back to chart" : "Back"}
        </Link>

        <main className="m-auto w-full max-w-[360px] py-10">
          <h1 className="text-[28px] leading-tight font-semibold tracking-tight">
            {isRegister ? "Create your account" : "Log in to CEX Trade"}
          </h1>
          <p className="mt-2 text-[15px] text-dim">
            {state?.note ?? (isRegister ? "You start with $1,500 in test funds." : "You stay logged in for 7 days.")}
          </p>

          <form onSubmit={submit} className="mt-8 flex flex-col gap-5 text-[15px]">
            {isRegister && (
              <label className="flex flex-col gap-2">
                Username
                <span className="field h-11"><input name="username" required autoComplete="username" autoFocus /></span>
              </label>
            )}
            <label className="flex flex-col gap-2">
              Email
              <span className="field h-11">
                <input name="email" type="email" required autoComplete="email" autoFocus={!isRegister} />
              </span>
            </label>
            <div className="flex flex-col gap-2">
              <label htmlFor="password">Password</label>
              <span className="field h-11 pr-1">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  required
                  minLength={6}
                  autoComplete={isRegister ? "new-password" : "current-password"}
                  aria-describedby={isRegister ? "password-hint" : undefined}
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  onClick={() => setShowPassword((v) => !v)}
                  className="btn w-9 px-0 text-dim hover:text-ink"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
              {isRegister && <p id="password-hint" className="text-[13px] text-dim">At least 6 characters</p>}
            </div>

            {error && <p role="alert" className="text-down">{error}</p>}

            <button type="submit" disabled={busy} className="btn btn-solid h-11 font-semibold">
              {isRegister ? "Create account" : "Log in"}
            </button>
          </form>

          <p className="mt-6 text-[15px] text-dim">
            {isRegister ? "Already have an account?" : "New here?"}{" "}
            <Link
              to={isRegister ? "/login" : "/register"}
              state={state}
              replace
              className="font-medium text-ink underline underline-offset-4"
            >
              {isRegister ? "Log in" : "Create an account"}
            </Link>
          </p>
        </main>
      </div>

      <CandleBackdrop />
    </div>
  );
}

const BARS = sampleBars("sol", "4h", 34);
const HIGH = Math.max(...BARS.map((b) => b.high));
const LOW = Math.min(...BARS.map((b) => b.low));
const y = (price: number) => 6 + ((HIGH - price) / (HIGH - LOW)) * 88;

/** Decoration only: oversized candles with no prices, so it can't be read as market data. */
function CandleBackdrop() {
  return (
    <div aria-hidden="true" className="sticky top-0 h-dvh py-3 pr-3 max-lg:hidden">
      <svg viewBox={`0 0 ${BARS.length * 4} 100`} preserveAspectRatio="none" className="h-full w-full rounded-xl bg-base">
        {BARS.map((b, i) => (
          <g key={b.time} className={b.close >= b.open ? "fill-up" : "fill-down"}>
            <rect x={i * 4 + 1.9} width={0.2} y={y(b.high)} height={y(b.low) - y(b.high)} />
            <rect
              x={i * 4 + 0.6}
              width={2.8}
              y={y(Math.max(b.open, b.close))}
              height={Math.max(0.5, Math.abs(y(b.open) - y(b.close)))}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
