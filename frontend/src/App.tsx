import { BrowserRouter, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { Layout }       from "./components/Layout";
import { TradePage }    from "./pages/TradePage";
import { MarketsPage }  from "./pages/MarketPage";
import { WalletPage }   from "./pages/WalletPage";
import { HistoryPage }  from "./pages/HistoryPage";
import { AuthPage }     from "./pages/AuthPage";

function AppRoutes() {
  const navigate = useNavigate(); // ✅ now inside Router context
  return (
    <Routes>
      <Route path="/auth" element={<AuthPage onBack={() => navigate("/trade")} />} />
      <Route element={<Layout />}>
        <Route index element={<Navigate to="/trade" replace />} />
        <Route path="/trade"   element={<TradePage />} />
        <Route path="/markets" element={<MarketsPage />} />
        <Route path="/wallet"  element={<WalletPage />} />
        <Route path="/history" element={<HistoryPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/trade" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}