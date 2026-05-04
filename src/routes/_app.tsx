import { createFileRoute, Outlet, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { AppShell } from "@/components/layout/AppShell";
import { WaitingApproval } from "@/components/auth/WaitingApproval";
import { Logo } from "@/components/layout/Logo";
import { useAppVersion } from "@/hooks/useAppVersion";

export const Route = createFileRoute("/_app")({
  component: AppLayout,
});

function AppLayout() {
  const { loading, session, profile, isApproved, signOut } = useAuth();
  const navigate = useNavigate();
  useAppVersion();

  useEffect(() => {
    if (!loading && !session) {
      navigate({ to: "/login" });
    }
  }, [loading, session, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-bg-soft">
        <Logo size={64} />
      </div>
    );
  }

  if (!session) return null;

  // Sessão existe mas perfil não carregou (erro de RLS, rede, etc.)
  if (!profile) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-bg-soft px-6 text-center gap-4">
        <Logo size={64} />
        <p className="text-text-light max-w-sm">
          Não foi possível carregar seu perfil. Tente sair e entrar novamente.
        </p>
        <button
          onClick={async () => {
            await signOut();
            navigate({ to: "/login" });
          }}
          className="px-4 py-2 bg-primary text-primary-foreground rounded-lg font-medium"
        >
          Sair
        </button>
      </div>
    );
  }

  if (!isApproved) {
    return <WaitingApproval rejected={profile?.status_aprovacao === "rejeitado"} />;
  }

  return (
    <AppShell>
      <Outlet />
    </AppShell>
  );
}
