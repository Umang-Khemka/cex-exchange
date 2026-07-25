import { useNavigate }           from "react-router-dom";
import { Menu, Bell, Plus, Circle } from "lucide-react";

export function Topbar({ onToggle }: { onToggle: () => void }) {
  const navigate = useNavigate();

  return (
    <header className="flex items-center justify-between h-12 px-4 bg-zinc-900 border-b border-zinc-800 flex-shrink-0">
      <div className="flex items-center gap-3">
        <button
          onClick={onToggle}
          className="md:hidden flex items-center justify-center w-8 h-8 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors"
          aria-label="Toggle menu"
        >
          <Menu size={16} />
        </button>
        <div className="flex items-center gap-1.5 text-xs text-zinc-500">
          <Circle size={5} className="text-emerald-400 fill-emerald-400" />
          <span>Systems nominal</span>
          <span className="text-zinc-700">·</span>
          <span className="font-mono">UTC 05:12:08</span>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button className="flex items-center justify-center w-8 h-8 rounded text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800 transition-colors">
          <Bell size={15} />
        </button>
        <button
          onClick={() => navigate("/wallet")}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-500 hover:bg-indigo-600 text-white text-xs font-semibold rounded-md transition-colors"
        >
          <Plus size={13} />
          Deposit
        </button>
      </div>
    </header>
  );
}