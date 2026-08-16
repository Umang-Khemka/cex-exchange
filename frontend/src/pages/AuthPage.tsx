import { useState, useEffect } from "react";
import { ArrowLeft, Zap } from "lucide-react";
import { Mark } from "../components/Sidebar";
import { useAuthStore } from "../store/authStore";

export function AuthPage({ onBack }: { onBack: () => void }) {
  const [isSignUp, setIsSignUp] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const { login, register, status, error, clearError } = useAuthStore();
  const isSubmitting = status === "checking";

  useEffect(() => {
    if (status === "authenticated") onBack();
  }, [status, onBack]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSignUp) {
      await register({ username, email, password });
    } else {
      await login({ email, password });
    }
  };

  const switchMode = (signUp: boolean) => {
    setIsSignUp(signUp);
    clearError();
  };

  return (
    <div className="min-h-screen w-full bg-void text-bone flex flex-col justify-between p-6 select-none">
      {/* ── Top Bar ── */}
      <div className="flex items-center justify-between max-w-5xl mx-auto w-full">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs text-fog hover:text-bone transition-colors focus-visible:ring-1 focus-visible:ring-signal p-1 rounded"
        >
          <ArrowLeft size={14} />
          <span>Back to Terminal</span>
        </button>

        <div className="flex items-center gap-2">
          <Mark className="text-signal" />
          <span className="font-display font-bold text-sm tracking-wider text-bone">
            CEX TRADE
          </span>
        </div>
      </div>

      {/* ── Center Card ── */}
      <div className="w-full max-w-sm mx-auto my-auto flex flex-col gap-6">
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 px-2 py-0.5 bg-signal-muted border border-signal/20 rounded text-[10px] font-tabular text-bone mb-3">
            <Zap size={11} className="text-signal" />
            <span>SUB-10MS RAM MATCHING</span>
          </div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-bone">
            {isSignUp ? "Create an Account" : "Welcome Back"}
          </h1>
          <p className="text-xs text-fog mt-1">
            {isSignUp
              ? "Access high-performance spot order execution"
              : "Sign in to your trading terminal"}
          </p>
        </div>

        <div className="bg-surface border border-hairline p-6 flex flex-col gap-4 rounded">
          {/* Tabs */}
          <div className="grid grid-cols-2 p-0.5 bg-void border border-hairline rounded">
            <button
              type="button"
              onClick={() => switchMode(false)}
              className={`py-1.5 text-xs font-medium rounded transition-colors ${
                !isSignUp ? "bg-surface-raised text-bone font-semibold" : "text-fog hover:text-bone"
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => switchMode(true)}
              className={`py-1.5 text-xs font-medium rounded transition-colors ${
                isSignUp ? "bg-surface-raised text-bone font-semibold" : "text-fog hover:text-bone"
              }`}
            >
              Register
            </button>
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
            {/* Username — register only, per controller: login is email-based */}
            {isSignUp && (
              <div className="flex flex-col gap-1">
                <label className="text-[10px] font-medium tracking-wider text-fog">USERNAME</label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="trader_01"
                  className="bg-void border border-hairline rounded px-3 py-2 text-xs font-tabular text-bone outline-none focus:border-signal transition-colors"
                />
              </div>
            )}

            {/* Email — required on both sign-in and register */}
            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-medium tracking-wider text-fog">EMAIL</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="trader@cex.trade"
                className="bg-void border border-hairline rounded px-3 py-2 text-xs font-tabular text-bone outline-none focus:border-signal transition-colors"
              />
            </div>

            <div className="flex flex-col gap-1">
              <label className="text-[10px] font-medium tracking-wider text-fog">PASSWORD</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="bg-void border border-hairline rounded px-3 py-2 text-xs font-tabular text-bone outline-none focus:border-signal transition-colors"
              />
            </div>

            {error && (
              <div className="text-[11px] font-tabular text-ask bg-ask/10 border border-ask/20 p-2 rounded text-center">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 bg-signal hover:bg-signal-hover disabled:opacity-50 disabled:cursor-not-allowed text-bone text-xs font-bold tracking-wider rounded transition-colors mt-1 focus-visible:ring-1 focus-visible:ring-signal"
            >
              {isSubmitting ? "AUTHENTICATING..." : isSignUp ? "CREATE ACCOUNT" : "SIGN IN TO TERMINAL"}
            </button>
          </form>
        </div>
      </div>

      {/* ── Footer ── */}
      <div className="text-center text-[11px] font-tabular text-fog/60 max-w-5xl mx-auto w-full">
        CEX Trade · RAM-first spot exchange architecture · Sub-10ms latency
      </div>
    </div>
  );
}