import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./TopBar";

export function Layout() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex h-screen w-screen overflow-hidden bg-void text-bone">
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed((c) => !c)} />
      <div className="flex flex-col flex-1 overflow-hidden min-w-0">
        <Topbar onToggle={() => setCollapsed((c) => !c)} />
        <main className="flex-1 overflow-hidden flex flex-col min-h-0 bg-void">
          <Outlet />
        </main>
      </div>
    </div>
  );
}