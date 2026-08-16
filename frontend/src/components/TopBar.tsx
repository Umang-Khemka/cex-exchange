import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Menu, Plus } from "lucide-react";
import { wsClient } from "../lib/websocket";
import type { WSState } from "../types";

export function Topbar({ onToggle }: { onToggle: () => void }) {
  const navigate = useNavigate();
  const [wsState, setWsState] = useState<WSState>(wsClient.getState());

  useEffect(() => {
    const unsub = wsClient.onStatus((state) => {
      setWsState(state);
    });
    return () => {
      unsub();
    };
  }, []);

  return (
    <header className="flex items-center justify-between h-11 px-3.5 bg-surface border-b border-hairline flex-shrink-0 z-20 select-none">
      {/* Left side: Mobile toggle & Unified HUD Pills */}
      <div className="flex items-center gap-2">
        <button
          onClick={onToggle}
          className="md:hidden flex items-center justify-center w-7 h-7 text-fog hover:text-bone hover:bg-surface-raised transition-colors focus-visible:ring-1 focus-visible:ring-signal rounded"
          aria-label="Toggle navigation menu"
        >
          <Menu size={15} />
        </button>

        {/* Live Measured WS Latency Pill */}
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-void border border-hairline rounded text-[11px] font-tabular text-fog">
          <span className="w-1.5 h-1.5 rounded-full bg-signal animate-pulse" />
          <span className="uppercase text-[10px] text-fog">WS</span>
          <span className="text-bone font-medium">{wsState.latencyMs}ms</span>
        </div>

        {/* SIMULATED Fallback Pill: persistent when in fallback simulation */}
        {wsState.isSimulated && (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-void border border-hairline rounded text-[11px] font-tabular text-fog">
            <span className="w-1.5 h-1.5 rounded-full bg-signal" />
            <span className="uppercase text-[10px] tracking-wider text-fog font-medium">SIMULATED</span>
          </div>
        )}
      </div>

      {/* Right side: Unified RAM Status Pill & Deposit Action */}
      <div className="flex items-center gap-2">
        <div className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 bg-void border border-hairline rounded text-[11px] font-tabular text-fog">
          <span className="w-1.5 h-1.5 rounded-full bg-signal" />
          <span className="uppercase text-[10px] tracking-wider text-fog font-medium">RAM ENGINE READY</span>
        </div>

        <button
          onClick={() => navigate("/wallet")}
          className="flex items-center gap-1.5 px-3 py-1 bg-signal hover:bg-signal-hover text-bone text-xs font-medium rounded transition-colors focus-visible:ring-1 focus-visible:ring-signal"
        >
          <Plus size={13} />
          <span>Deposit</span>
        </button>
      </div>
    </header>
  );
}