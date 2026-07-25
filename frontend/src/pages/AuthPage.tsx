import { useState } from "react";
import { Mark }     from "../components/Navigation";

export function AuthPage({ onBack }: { onBack: () => void }) {
  const [signup, setSignup] = useState(false);

  return (
    <div className="auth-page">
      {/* Left visual panel */}
      <div className="auth-visual">
        <div className="auth-brand">
          <Mark /> COINLATTICE
        </div>
        <div>
          <p>THE EXCHANGE<br />FOR <em>DECISIVE</em><br />TRADERS.</p>
          <span>Built around quick execution, clear balances, and your next move.</span>
        </div>
        <small>© 2026 Coinlattice · Spot markets</small>
      </div>

      {/* Right auth card */}
      <div className="auth-card-wrap">
        <button className="back-button" onClick={onBack}>← Back to terminal</button>
        <div className="auth-card">
          <small>{signup ? "CREATE AN ACCOUNT" : "WELCOME BACK"}</small>
          <h1>{signup ? "Start trading." : "Sign in to trade."}</h1>
          <p>{signup
            ? "Create an account to access Coinlattice."
            : "Enter your account details to continue."
          }</p>

          {signup && (
            <label>
              Name
              <input placeholder="Your display name" />
            </label>
          )}
          <label>
            Email address
            <input type="email" placeholder="you@example.com" />
          </label>
          <label>
            Password
            <input type="password" placeholder="••••••••" />
          </label>
          {!signup && <a href="#reset">Forgot password?</a>}

          <button className="auth-submit">
            {signup ? "Create account" : "Sign in"} <span>→</span>
          </button>

          <div className="auth-switch">
            {signup ? "Already have an account?" : "New to Coinlattice?"}
            {" "}
            <button onClick={() => setSignup(!signup)}>
              {signup ? "Sign in" : "Create one"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}