import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ACCOUNT_PAGES } from "./lib/accountPages";
import { AccountPage } from "./pages/AccountPage";
import { AuthPage } from "./pages/AuthPage";
import { Workspace } from "./pages/Workspace";
import { useAccountStore } from "./store/accountStore";
import { useAuthStore } from "./store/authStore";
import { useMarketStore } from "./store/marketStore";
import { useUiStore } from "./store/uiStore";

const REFRESH_MS = 30_000;

export default function App() {
  const userId = useAuthStore((s) => s.user?.id);
  const lastSymbol = useUiStore((s) => s.symbol);

  // Markets are public and load for everyone; the session is restored alongside.
  useEffect(() => {
    useAuthStore.getState().checkAuth();
    useMarketStore.getState().loadMarkets();
    const timer = setInterval(() => {
      if (document.hidden) return;
      useMarketStore.getState().loadTickers();
      useAccountStore.getState().refresh();
    }, REFRESH_MS);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    const { refresh, clear } = useAccountStore.getState();
    if (userId) refresh();
    return clear;
  }, [userId]);

  return (
    <BrowserRouter>
      <Routes>
        <Route path="/trade/:symbol" element={<Workspace />} />
        {ACCOUNT_PAGES.map(({ id, path }) => (
          <Route key={id} path={path} element={<AccountPage key={id} tab={id} />} />
        ))}
        <Route path="/login" element={<AuthPage key="login" mode="login" />} />
        <Route path="/register" element={<AuthPage key="register" mode="register" />} />
        <Route path="*" element={<Navigate to={`/trade/${lastSymbol}`} replace />} />
      </Routes>
    </BrowserRouter>
  );
}
