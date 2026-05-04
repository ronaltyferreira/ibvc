import { useEffect, useState } from "react";
import { Link, useLocation } from "@tanstack/react-router";
import { Home, Megaphone, Users, Layers, Banknote, UserCircle, type LucideIcon } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

type Tab = { to: string; label: string; icon: LucideIcon; key: string };

const TABS: Tab[] = [
  { to: "/", label: "Início", icon: Home, key: "home" },
  { to: "/avisos", label: "Avisos", icon: Megaphone, key: "avisos" },
  { to: "/membros", label: "Membros", icon: Users, key: "membros" },
  { to: "/grupos", label: "Grupos", icon: Layers, key: "grupos" },
  { to: "/financeiro", label: "Finanças", icon: Banknote, key: "financeiro" },
  { to: "/perfil", label: "Perfil", icon: UserCircle, key: "perfil" },
];

export function BottomTabBar() {
  const { pathname } = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    const fetchUnreadCount = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const [{ count: total }, { data: lidos }] = await Promise.all([
          supabase.from("avisos_gerais").select("*", { count: "exact", head: true }),
          supabase
            .from("leituras_avisos")
            .select("aviso_id")
            .eq("user_id", user.id)
            .eq("lido", true),
        ]);

        const naoLidos = Math.max(0, (total ?? 0) - (lidos?.length ?? 0));
        setUnreadCount(naoLidos);
        console.log("[BottomTab] naoLidos:", naoLidos);
      } catch (e) {
        console.error("[BottomTab] erro badge:", e);
      }
    };

    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 30000);
    return () => clearInterval(interval);
  }, [pathname]);

  return (
    <nav className="fixed bottom-0 inset-x-0 bg-background border-t border-border shadow-lg z-50 pb-safe">
      <ul className="flex items-stretch justify-around h-16 pt-2">
        {TABS.map((tab) => {
          const active =
            tab.to === "/" ? pathname === "/" : pathname.startsWith(tab.to);
          const Icon = tab.icon;
          const showBadge = tab.key === "avisos" && unreadCount > 0;
          return (
            <li key={tab.to} className="flex-1">
              <Link
                to={tab.to}
                className={`flex flex-col items-center justify-center gap-0.5 h-full transition-colors duration-200 ${
                  active ? "text-primary" : "text-muted-foreground"
                }`}
              >
                <div className="relative">
                  <Icon className="h-5 w-5" strokeWidth={active ? 2.4 : 2} />
                  {showBadge && (
                    <span className="absolute -top-1 -right-2 bg-red-500 text-white text-[10px] font-bold rounded-full min-w-[16px] h-4 px-1 flex items-center justify-center leading-none">
                      {unreadCount > 9 ? "9+" : unreadCount}
                    </span>
                  )}
                </div>
                <span className="text-[10px] font-medium">{tab.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
