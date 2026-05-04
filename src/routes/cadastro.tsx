import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card } from "@/components/ui/card";
import { Logo } from "@/components/layout/Logo";

export const Route = createFileRoute("/cadastro")({
  component: CadastroPage,
});

const schema = z
  .object({
    nome: z.string().trim().min(2, "Nome muito curto").max(100),
    email: z.string().trim().email("Email inválido").max(255),
    password: z.string().min(6, "Mínimo 6 caracteres").max(100),
    confirm: z.string(),
    telefone: z.string().trim().max(20).optional().or(z.literal("")),
    data_nascimento: z.string().optional().or(z.literal("")),
    endereco: z.string().trim().max(200).optional().or(z.literal("")),
    estado_civil: z.string().optional().or(z.literal("")),
  })
  .refine((d) => d.password === d.confirm, {
    message: "Senhas não conferem",
    path: ["confirm"],
  });

function maskPhone(value: string) {
  const v = value.replace(/\D/g, "").slice(0, 11);
  if (v.length <= 10) {
    return v.replace(/(\d{2})(\d{0,4})(\d{0,4}).*/, (_m, a, b, c) =>
      [a && `(${a})`, b && ` ${b}`, c && `-${c}`].filter(Boolean).join("")
    );
  }
  return v.replace(/(\d{2})(\d{5})(\d{0,4}).*/, "($1) $2-$3");
}

function CadastroPage() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    nome: "",
    email: "",
    password: "",
    confirm: "",
    telefone: "",
    data_nascimento: "",
    endereco: "",
    estado_civil: "",
  });
  const [loading, setLoading] = useState(false);

  const update = (k: keyof typeof form, v: string) =>
    setForm((f) => ({ ...f, [k]: v }));

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const parsed = schema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0].message);
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.signUp({
        email: parsed.data.email,
        password: parsed.data.password,
        options: {
          emailRedirectTo: window.location.origin,
          data: {
            nome: parsed.data.nome,
            telefone: parsed.data.telefone || "",
            data_nascimento: parsed.data.data_nascimento || "",
            endereco: parsed.data.endereco || "",
            estado_civil: parsed.data.estado_civil || "",
          },
        },
      });
      if (error) throw error;
      // Sign out so they don't slip into the app before approval
      await supabase.auth.signOut();
      toast.success("Cadastro realizado! Aguarde aprovação da liderança.");
      navigate({ to: "/login" });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erro no cadastro");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6 py-10 bg-bg-soft">
      <div className="mb-6">
        <Logo size={64} />
      </div>
      <Card className="w-full max-w-sm p-6 shadow-sm">
        <h1 className="text-xl font-bold text-primary mb-1">Criar conta</h1>
        <p className="text-sm text-text-light mb-6">
          Preencha seus dados para se cadastrar
        </p>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="nome">Nome completo</Label>
            <Input
              id="nome"
              value={form.nome}
              onChange={(e) => update("nome", e.target.value)}
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="password">Senha</Label>
              <Input
                id="password"
                type="password"
                value={form.password}
                onChange={(e) => update("password", e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="confirm">Confirmar</Label>
              <Input
                id="confirm"
                type="password"
                value={form.confirm}
                onChange={(e) => update("confirm", e.target.value)}
                required
              />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="telefone">Telefone</Label>
            <Input
              id="telefone"
              type="tel"
              placeholder="(00) 00000-0000"
              value={form.telefone}
              onChange={(e) => update("telefone", maskPhone(e.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="data_nascimento">Data de nascimento</Label>
            <Input
              id="data_nascimento"
              type="date"
              value={form.data_nascimento}
              onChange={(e) => update("data_nascimento", e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="endereco">Endereço</Label>
            <Input
              id="endereco"
              placeholder="Rua, número, bairro, cidade"
              value={form.endereco}
              onChange={(e) => update("endereco", e.target.value)}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="estado_civil">Estado Civil</Label>
            <select
              id="estado_civil"
              value={form.estado_civil}
              onChange={(e) => update("estado_civil", e.target.value)}
              className="w-full p-3 bg-background border border-input rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Selecione...</option>
              <option value="solteiro">Solteiro(a)</option>
              <option value="casado">Casado(a)</option>
              <option value="divorciado">Divorciado(a)</option>
              <option value="viuvo">Viúvo(a)</option>
            </select>
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? "Cadastrando..." : "Cadastrar"}
          </Button>
        </form>
        <div className="mt-4 text-center text-sm text-text-light">
          <Link to="/login">
            Já tem conta? <span className="text-primary font-medium">Entrar</span>
          </Link>
        </div>
      </Card>
    </div>
  );
}
