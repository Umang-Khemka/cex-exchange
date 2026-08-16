import { NavLink, useNavigate } from "react-router-dom";
import {
  BarChart2,
  Globe,
  Wallet,
  Clock,
  ChevronLeft,
  ChevronRight,
  Shield,
  Zap,
} from "lucide-react";
import { cn } from "../lib/utils";

// CEX Geometric Terminal Mark
export function Mark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={cn("w-5 h-5", className)}
      aria-hidden="true"
    >
      <path d="M4 6h16M4 12h16M4 18h10" />
      <circle cx="18" cy="18" r="2" fill="#7C5CFF" stroke="#7C5CFF" />
    </svg>
  );
}

const navLinks = [
  { to: "/trade", icon: BarChart2, label: "Trade" },
  { to: "/markets", icon: Globe, label: "Markets" },
  { to: "/wallet", icon: Wallet, label: "Wallet" },
  { to: "/history", icon: Clock, label: "History" },
];

export function Sidebar({
  collapsed,
  onToggle,
}: {
  collapsed: boolean;
  onToggle: () => void;
}) {
  const navigate = useNavigate();

  return (
    <aside
      className={cn(
        "flex flex-col flex-shrink-0 bg-surface border-r border-hairline transition-all duration-200 select-none z-30",
        collapsed ? "w-14" : "w-52"
      )}
    >
      {/* Brand Header */}
      <div className="flex items-center justify-between h-11 px-3 border-b border-hairline flex-shrink-0">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <Mark className="text-signal flex-shrink-0" />
          {!collapsed && (
            <span className="font-display font-bold text-xs tracking-wider text-bone whitespace-nowrap">
              CEX TRADE
            </span>
          )}
        </div>
        <button
          onClick={onToggle}
          className="flex items-center justify-center w-6 h-6 text-fog hover:text-bone hover:bg-surface-raised transition-colors flex-shrink-0 rounded focus-visible:ring-1 focus-visible:ring-signal"
          aria-label="Toggle sidebar collapse"
        >
          {collapsed ? <ChevronRight size={13} /> : <ChevronLeft size={13} />}
        </button>
      </div>

      {/* Navigation Links */}
      <nav className="flex-1 p-2 flex flex-col gap-1 overflow-hidden" aria-label="Main Navigation">
        {navLinks.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 px-2.5 py-2 text-xs font-medium rounded transition-colors whitespace-nowrap overflow-hidden focus-visible:ring-1 focus-visible:ring-signal",
                isActive
                  ? "bg-signal-muted text-bone border-l-2 border-signal font-semibold"
                  : "text-fog hover:text-bone hover:bg-surface-raised border-l-2 border-transparent"
              )
            }
          >
            <Icon size={16} className="flex-shrink-0" />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Bottom User / Engine Status */}
      <div className="p-2 border-t border-hairline flex flex-col gap-1">
        {!collapsed && (
          <div className="px-2 py-1.5 bg-void border border-hairline rounded mb-1">
            <div className="flex items-center gap-1.5 text-[10px] font-tabular text-fog">
              <Zap size={11} className="text-signal" />
              <span>RAM-FIRST MATCHING</span>
            </div>
            <div className="text-[10px] font-tabular text-fog mt-0.5">Sub-10ms Order Loop</div>
          </div>
        )}

        <button
          onClick={() => navigate("/auth")}
          className="flex items-center gap-2.5 px-2 py-1.5 rounded hover:bg-surface-raised transition-colors overflow-hidden group focus-visible:ring-1 focus-visible:ring-signal"
        >
          <div className="w-6 h-6 rounded bg-signal-muted border border-signal/30 flex items-center justify-center flex-shrink-0">
            <Shield size={12} className="text-signal" />
          </div>
          {!collapsed && (
            <div className="flex flex-col flex-1 text-left overflow-hidden">
              <span className="text-xs font-medium text-bone truncate">trader_01</span>
              <span className="text-[10px] text-fog font-tabular">Connected</span>
            </div>
          )}
        </button>
      </div>
    </aside>
  );
}