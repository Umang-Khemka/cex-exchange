import { NavLink, useNavigate }    from "react-router-dom";
import {
  BarChart2, Globe, Wallet, Clock,
  HelpCircle, ChevronLeft, ChevronRight,
  ShieldCheck, LogOut,
} from "lucide-react";
import { cn } from "../lib/utils";

// Coinlattice geometric mark
export function Mark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      className={cn("w-6 h-6", className)}
      aria-hidden="true"
    >
      <path d="M7 10 16 5l9 5v12l-9 5-9-5Z" />
      <path d="m7 10 9 5 9-5M16 15v12M7 22l9-5 9 5" />
      {[
        [7,10],[16,5],[25,10],[7,22],[16,27],[25,22],[16,15],
      ].map(([cx,cy]) => (
        <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="1.6" fill="currentColor" stroke="none" />
      ))}
    </svg>
  );
}

const navLinks = [
  { to: "/trade",   icon: BarChart2, label: "Trade"   },
  { to: "/markets", icon: Globe,     label: "Markets" },
  { to: "/wallet",  icon: Wallet,    label: "Wallet"  },
  { to: "/history", icon: Clock,     label: "History" },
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
        "flex flex-col flex-shrink-0 bg-zinc-900 border-r border-zinc-800 transition-all duration-200 overflow-hidden",
        collapsed ? "w-14" : "w-56"
      )}
    >
      {/* Brand */}
      <div className="flex items-center justify-between h-14 px-3 border-b border-zinc-800 flex-shrink-0">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <Mark className="text-indigo-400 flex-shrink-0" />
          {!collapsed && (
            <span className="text-[11px] font-bold tracking-widest text-zinc-100 whitespace-nowrap">
              COINLATTICE
            </span>
          )}
        </div>
        <button
          onClick={onToggle}
          className="flex items-center justify-center w-6 h-6 rounded text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800 transition-colors flex-shrink-0"
          aria-label="Toggle sidebar"
        >
          {collapsed
            ? <ChevronRight size={13} />
            : <ChevronLeft  size={13} />
          }
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-2 flex flex-col gap-0.5 overflow-hidden">
        {navLinks.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              cn(
                "flex items-center gap-3 px-2.5 py-2 rounded-md text-sm font-medium transition-colors whitespace-nowrap overflow-hidden",
                isActive
                  ? "bg-indigo-500/10 text-indigo-400"
                  : "text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800"
              )
            }
          >
            <Icon size={17} className="flex-shrink-0" />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Bottom */}
      <div className="p-2 border-t border-zinc-800 flex flex-col gap-0.5">
        <button className="flex items-center gap-3 px-2.5 py-2 rounded-md text-sm text-zinc-500 hover:text-zinc-300 hover:bg-zinc-800 transition-colors whitespace-nowrap overflow-hidden">
          <HelpCircle size={17} className="flex-shrink-0" />
          {!collapsed && <span>Help centre</span>}
        </button>

        <div className="h-px bg-zinc-800 my-1" />

        <button
          onClick={() => navigate("/auth")}
          className="flex items-center gap-2.5 px-2.5 py-2 rounded-md hover:bg-zinc-800 transition-colors overflow-hidden group"
        >
          <div className="w-7 h-7 rounded-full bg-indigo-500/10 border border-indigo-500/30 flex items-center justify-center flex-shrink-0">
            <ShieldCheck size={13} className="text-indigo-400" />
          </div>
          {!collapsed && (
            <>
              <div className="flex flex-col flex-1 text-left overflow-hidden">
                <span className="text-xs font-semibold text-zinc-200 truncate">umangk</span>
                <span className="text-[10px] text-emerald-400">Verified</span>
              </div>
              <LogOut size={13} className="text-zinc-600 group-hover:text-zinc-400 flex-shrink-0 transition-colors" />
            </>
          )}
        </button>
      </div>
    </aside>
  );
}