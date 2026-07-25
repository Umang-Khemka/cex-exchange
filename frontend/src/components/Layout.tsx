import { useState } from "react";
import { Outlet }   from "react-router-dom";
import { Sidebar }  from "./Sidebar";
import { Topbar }   from "./TopBar";

export function Layout() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex h-screen overflow-hidden bg-zinc-950">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(c => !c)} />
      <div className="flex flex-col flex-1 overflow-hidden min-w-0">
        <Topbar onToggle={() => setCollapsed(c => !c)} />
        <main className="flex-1 overflow-y-auto overflow-x-hidden">
          <Outlet />
        </main>
      </div>
    </div>
  );
}