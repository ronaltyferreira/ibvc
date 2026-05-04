import { Logo } from "@/components/layout/Logo";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useNavigate } from "@tanstack/react-router";

export function WaitingApproval({ rejected = false }: { rejected?: boolean }) {
  const { signOut } = useAuth();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    await signOut();
    navigate({ to: "/login" });
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-bg-soft text-center">
      <div className="mb-8 scale-125">
        <Logo size={72} />
      </div>
      <h1 className="text-2xl font-bold text-primary mb-3">
        {rejected ? "Cadastro não aprovado" : "Aguardando aprovação"}
      </h1>
      <p className="text-text-light max-w-sm mb-8">
        {rejected
          ? "Seu cadastro foi rejeitado. Entre em contato com a liderança da igreja."
          : "Seu cadastro está aguardando aprovação da liderança. Você receberá uma notificação quando for liberado."}
      </p>
      <Button onClick={handleSignOut} variant="outline">
        Sair
      </Button>
    </div>
  );
}
