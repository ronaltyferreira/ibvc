import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Logo } from "@/components/layout/Logo";

export const Route = createFileRoute("/login")({
  component: LoginPage,
});

const schema = z.object({
  email: z.string().trim().email("Email inválido").max(255),
  password: z.string().min(1, "Digite sua senha").max(100),
});

function LoginPage() {
  const navigate = useNavigate();
  const { session, loading: authLoading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!authLoading && session) navigate({ to: "/" });
  }, [authLoading, session, navigate]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    console.log("[LoginPage]", "email:", email, "loading:", loading);
    const parsed = schema.safeParse({ email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword(parsed.data);
      if (error) {
        console.log("[LoginPage] erro:", error.message);
        toast.error(error.message);
        setLoading(false);
        return;
      }
      if (!data.user) throw new Error("Falha no login");

      const { data: profile } = await supabase
        .from("users")
        .select("status_aprovacao, tipo")
        .eq("id", data.user.id)
        .maybeSingle();

      const status = profile?.status_aprovacao;
      console.log("[LoginPage] status:", status, "tipo:", profile?.tipo);

      if (status === "rejeitado") {
        toast.error("Cadastro rejeitado. Contate a liderança.");
        await supabase.auth.signOut();
        setLoading(false);
        return;
      }
      if (status === "pendente") {
        toast.warning("Aguardando aprovação da liderança.");
        await supabase.auth.signOut();
        setLoading(false);
        navigate({ to: "/aguardando" });
        return;
      }
      toast.success("Bem-vindo(a)!");
      navigate({ to: "/" });
    } catch (err) {
      console.log("[LoginPage] catch:", err);
      toast.error(err instanceof Error ? err.message : "Erro no login");
      setLoading(false);
    }
  };

  const handleRecover = async () => {
    if (!email) {
      toast.error("Digite seu email primeiro");
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    });
    if (error) toast.error(error.message);
    else toast.success("Email de recuperação enviado!");
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 bg-bg-soft">
      <div className="mb-8">
        <Logo size={96} />
      </div>
      <Card className="w-full max-w-sm p-6 rounded-xl shadow-sm border border-gray-100/80">
        <h1 className="text-xl font-bold text-primary mb-1">Entrar</h1>
        <p className="text-sm text-text-light mb-6">Acesse sua conta IBVC</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="password">Senha</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Entrando..." : "Entrar"}
          </Button>
        </form>
        <div className="mt-4 flex flex-col items-center gap-2 text-sm">
          <button
            type="button"
            onClick={handleRecover}
            className="text-primary hover:underline"
          >
            Esqueceu a senha?
          </button>
          <Link to="/cadastro" className="text-text-light">
            Não tem conta? <span className="text-primary font-medium">Cadastre-se</span>
          </Link>
        </div>
      </Card>
    </div>
  );
}
