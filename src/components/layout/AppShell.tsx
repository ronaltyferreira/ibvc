import type { ReactNode } from "react";
import { AppHeader } from "./AppHeader";
import { BottomTabBar } from "./BottomTabBar";

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-bg-soft">
      <AppHeader />
      <main className="pt-20 pb-24 px-4 max-w-2xl mx-auto">{children}</main>
      <BottomTabBar />
    </div>
  );
}
