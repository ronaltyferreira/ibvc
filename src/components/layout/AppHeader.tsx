import { Settings } from "lucide-react";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Logo } from "./Logo";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";

export function AppHeader() {
  const { isAdmin, profile } = useAuth();
  const navigate = useNavigate();
  const [badge, setBadge] = useState(0);

  useEffect(() => {
    if (!isAdmin) return;
    let alive = true;
    const fetchBadges = async () => {
      try {
        const [u, s] = await Promise.all([
          supabase.from("users").select("*", { count: "exact", head: true }).eq("status_aprovacao", "pendente"),
          supabase.from("solicitacoes").select("*", { count: "exact", head: true }).eq("status", "pendente"),
        ]);
        if (!alive) return;
        setBadge((u.count ?? 0) + (s.count ?? 0));
      } catch (e) {
        console.error("[AppHeader-Badge]", e);
      }
    };
    fetchBadges();
    const id = setInterval(fetchBadges, 30000);
    return () => { alive = false; clearInterval(id); };
  }, [isAdmin]);

  console.log("[AppHeader]", "admin:", profile?.tipo === "admin", "badge:", badge);

  return (
    <header className="fixed top-0 inset-x-0 h-16 bg-background/80 backdrop-blur-md border-b border-border/50 shadow-sm z-50 flex items-center justify-between px-4">
      <Logo size={44} />
      {isAdmin && (
        <button
          onClick={() => navigate({ to: "/admin" })}
          aria-label="Painel administrativo"
          title="Painel Administrativo"
          className="relative p-2 rounded-lg hover:bg-bg-soft transition-all duration-200 hover:-translate-y-0.5 active:scale-95 cursor-pointer"
        >
          <Settings className="h-6 w-6 text-foreground" />
          {badge > 0 && (
            <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
              {badge > 9 ? "9+" : badge}
            </span>
          )}
        </button>
      )}
    </header>
  );
}
