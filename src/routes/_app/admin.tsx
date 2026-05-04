import { createFileRoute, useNavigate, Outlet, useLocation } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Users,
  UserCheck,
  Megaphone,
  ClipboardList,
  ArrowLeft,
  ChevronRight,
  Search,
  Save,
  Check,
  CalendarDays,
  TrendingUp,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/_app/admin")({
  component: AdminPage,
});

type Aba = null | "aprovar" | "gerenciar" | "avisar" | "solicitacoes" | "eventos";

function iniciais(nome: string) {
  return nome
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

function formatDate(d: string | null | undefined) {
  if (!d) return "";
  try {
    return new Date(d).toLocaleDateString("pt-BR");
  } catch {
    return "";
  }
}

function AdminPage() {
  const { isAdmin, loading, profile } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isChildRoute = location.pathname !== "/admin" && location.pathname !== "/admin/";
  const [abaAtiva, setAbaAtiva] = useState<Aba>(null);

  const { data: badges } = useQuery({
    queryKey: ["admin", "badges"],
    enabled: isAdmin,
    staleTime: 30_000,
    refetchInterval: 30_000,
    queryFn: async () => {
      const [u, s] = await Promise.all([
        supabase.from("users").select("*", { count: "exact", head: true }).eq("status_aprovacao", "pendente"),
        supabase.from("solicitacoes").select("*", { count: "exact", head: true }).eq("status", "pendente"),
      ]);
      return { pendCadastros: u.count ?? 0, pendSolicitacoes: s.count ?? 0 };
    },
  });
  const pendCadastros = badges?.pendCadastros ?? 0;
  const pendSolicitacoes = badges?.pendSolicitacoes ?? 0;

  useEffect(() => {
    if (!loading && !isAdmin) {
      console.log("[AdminPage]", "acesso negado, tipo:", profile?.tipo);
      toast.error("Acesso restrito a administradores");
      navigate({ to: "/" });
    }
  }, [loading, isAdmin, profile, navigate]);

  if (loading || !isAdmin) {
    return (
      <div className="p-4 pt-20 pb-24">
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  if (isChildRoute) {
    return <Outlet />;
  }

  const cards: { id: Exclude<Aba, null>; label: string; icon: typeof Users; color: string; badge?: number }[] = [
    { id: "eventos", label: "Criar Eventos", icon: CalendarDays, color: "text-pink-600 bg-pink-50" },
    { id: "aprovar", label: "Aprovar Cadastros", icon: UserCheck, color: "text-green-600 bg-green-50", badge: pendCadastros },
    { id: "gerenciar", label: "Gerenciar Membros", icon: Users, color: "text-blue-600 bg-blue-50" },
    { id: "avisar", label: "Criar Aviso Geral", icon: Megaphone, color: "text-orange-600 bg-orange-50" },
    { id: "solicitacoes", label: "Ver Solicitações", icon: ClipboardList, color: "text-purple-600 bg-purple-50", badge: pendSolicitacoes },
  ];

  const externos: { label: string; icon: typeof Users; color: string; to: "/admin/financeiro" | "/admin/visitantes" }[] = [
    { label: "Gestão Financeira", icon: TrendingUp, color: "text-emerald-600 bg-emerald-50", to: "/admin/financeiro" },
    { label: "Visitantes", icon: UserPlus, color: "text-rose-600 bg-rose-50", to: "/admin/visitantes" },
  ];

  return (
    <div className="min-h-screen bg-bg-soft p-4 pt-20 pb-24 animate-in fade-in duration-300">
      <div className="flex items-center gap-3 mb-6">
        {abaAtiva ? (
          <button
            onClick={() => setAbaAtiva(null)}
            className="p-2 rounded-lg hover:bg-background transition-all hover:-translate-y-0.5 active:scale-95"
            aria-label="Voltar ao menu"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
        ) : (
          <button
            onClick={() => navigate({ to: "/" })}
            className="p-2 rounded-lg hover:bg-background transition-all hover:-translate-y-0.5 active:scale-95"
            aria-label="Voltar"
          >
            <ArrowLeft className="w-5 h-5 text-foreground" />
          </button>
        )}
        <div>
          <h1 className="text-xl font-bold text-primary">Painel Admin</h1>
          <p className="text-sm text-muted-foreground">Gerencie sua igreja</p>
        </div>
      </div>

      {!abaAtiva && (
        <div className="grid grid-cols-2 gap-3">
          {cards.map((c) => {
            const Icon = c.icon;
            return (
              <button
                key={c.id}
                onClick={() => setAbaAtiva(c.id)}
                className="relative bg-background rounded-xl shadow-sm p-4 flex flex-col items-start gap-3 transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 active:scale-95 text-left cursor-pointer"
              >
                {c.badge && c.badge > 0 ? (
                  <span className="absolute top-2 right-2 min-w-[20px] h-5 px-1.5 bg-red-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center">
                    {c.badge > 9 ? "9+" : c.badge}
                  </span>
                ) : null}
                <div className={`p-3 rounded-lg ${c.color}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <div className="flex items-center justify-between w-full">
                  <span className="font-semibold text-sm text-foreground">{c.label}</span>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </div>
              </button>
            );
          })}
          {externos.map((c) => {
            const Icon = c.icon;
            return (
              <button
                key={c.to}
                onClick={() => navigate({ to: c.to })}
                className="relative bg-background rounded-xl shadow-sm p-4 flex flex-col items-start gap-3 transition-all duration-200 hover:shadow-md hover:-translate-y-0.5 active:scale-95 text-left cursor-pointer"
              >
                <div className={`p-3 rounded-lg ${c.color}`}>
                  <Icon className="w-6 h-6" />
                </div>
                <div className="flex items-center justify-between w-full">
                  <span className="font-semibold text-sm text-foreground">{c.label}</span>
                  <ChevronRight className="w-4 h-4 text-muted-foreground" />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {abaAtiva === "aprovar" && <AprovarCadastros />}
      {abaAtiva === "gerenciar" && <GerenciarMembros />}
      {abaAtiva === "avisar" && <CriarAvisoGeral autorId={profile?.id ?? ""} />}
      {abaAtiva === "solicitacoes" && <VerSolicitacoes />}
      {abaAtiva === "eventos" && <CriarEvento />}
    </div>
  );
}

// ============ APROVAR CADASTROS ============
type Pendente = {
  id: string;
  nome: string;
  email: string;
  telefone: string | null;
  created_at: string | null;
};

function AprovarCadastros() {
  const qc = useQueryClient();
  const { data: pendentes = [], isLoading: loading } = useQuery<Pendente[]>({
    queryKey: ["admin", "pendentes"],
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("users")
        .select("id, nome, email, telefone, created_at")
        .eq("status_aprovacao", "pendente")
        .order("created_at", { ascending: false });
      if (error) {
        console.error("[AdminAprovar]", error);
        toast.error("Erro ao carregar pendentes");
        throw error;
      }
      return (data as Pendente[]) ?? [];
    },
  });

  const acao = async (u: Pendente, novo: "aprovado" | "rejeitado") => {
    try {
      const { error } = await supabase
        .from("users")
        .update({ status_aprovacao: novo })
        .eq("id", u.id);
      if (error) throw error;
      qc.setQueryData<Pendente[]>(["admin", "pendentes"], (prev) =>
        (prev ?? []).filter((p) => p.id !== u.id),
      );
      qc.invalidateQueries({ queryKey: ["admin", "badges"] });
      qc.invalidateQueries({ queryKey: ["membros"] });
      console.log("[AdminAprovar]", novo, ":", u.email);
      toast.success(novo === "aprovado" ? `${u.nome} aprovado!` : `${u.nome} recusado.`);
    } catch (e) {
      console.error("[AdminAprovar]", e);
      toast.error("Erro ao atualizar status");
    }
  };

  if (loading) return <Skeleton className="h-32 w-full" />;

  return (
    <div className="animate-in fade-in duration-300">
      <div className="flex items-center gap-2 mb-4">
        <h2 className="text-lg font-bold text-foreground">Cadastros Pendentes</h2>
        <span className="bg-secondary/10 text-secondary text-sm rounded-full px-3 py-1">
          {pendentes.length}
        </span>
      </div>

      {pendentes.length === 0 ? (
        <div className="bg-background rounded-xl shadow-sm p-8 text-center">
          <Check className="w-12 h-12 text-green-500 mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">Nenhum cadastro pendente</p>
        </div>
      ) : (
        pendentes.map((u) => (
          <div
            key={u.id}
            className="bg-background rounded-xl shadow-sm p-4 mb-3 transition-all hover:shadow-md"
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center font-semibold text-primary">
                {iniciais(u.nome)}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold truncate">{u.nome}</p>
                <p className="text-sm text-muted-foreground truncate">{u.email}</p>
                {u.telefone && (
                  <p className="text-sm text-muted-foreground">{u.telefone}</p>
                )}
                <p className="text-xs text-muted-foreground mt-1">
                  Cadastrado em {formatDate(u.created_at)}
                </p>
              </div>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => acao(u, "aprovado")}
                className="flex-1 bg-green-500 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-green-600 transition-all active:scale-95"
              >
                Aprovar
              </button>
              <button
                onClick={() => acao(u, "rejeitado")}
                className="flex-1 bg-red-100 text-red-600 px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-200 transition-all active:scale-95"
              >
                Recusar
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}

// ============ GERENCIAR MEMBROS ============
type Membro = {
  id: string;
  nome: string;
  email: string;
  telefone: string | null;
  endereco: string | null;
  estado_civil: string | null;
  tipo: string | null;
};

function GerenciarMembros() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [editando, setEditando] = useState<Membro | null>(null);
  const [salvando, setSalvando] = useState(false);

  const { data: membros = [], isLoading: loading } = useQuery<Membro[]>({
    queryKey: ["admin", "membros"],
    staleTime: 2 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("users")
        .select("id, nome, email, telefone, endereco, estado_civil, tipo")
        .eq("status_aprovacao", "aprovado")
        .order("nome", { ascending: true });
      if (error) {
        console.error("[AdminGerenciar]", error);
        toast.error("Erro ao carregar membros");
        throw error;
      }
      return (data as Membro[]) ?? [];
    },
  });

  const filtrados = useMemo(
    () => membros.filter((m) => m.nome?.toLowerCase().includes(search.toLowerCase())),
    [membros, search]
  );

  const salvar = async () => {
    if (!editando) return;
    setSalvando(true);
    try {
      const { error } = await supabase
        .from("users")
        .update({
          nome: editando.nome,
          telefone: editando.telefone,
          endereco: editando.endereco,
          estado_civil: editando.estado_civil,
          tipo: editando.tipo,
        })
        .eq("id", editando.id);
      if (error) throw error;
      qc.setQueryData<Membro[]>(["admin", "membros"], (prev) =>
        (prev ?? []).map((m) => (m.id === editando.id ? editando : m)),
      );
      qc.invalidateQueries({ queryKey: ["membros"] });
      toast.success(`Dados de ${editando.nome} atualizados!`);
      console.log("[AdminGerenciar]", "atualizado:", editando.email);
      setEditando(null);
    } catch (e) {
      console.error("[AdminGerenciar]", e);
      toast.error("Erro ao salvar alterações");
    } finally {
      setSalvando(false);
    }
  };

  const tipoBadge = (tipo: string | null) => {
    if (tipo === "admin") return "bg-purple-100 text-purple-700";
    if (tipo === "lider") return "bg-secondary/10 text-secondary";
    return "bg-blue-100 text-blue-700";
  };

  if (loading) return <Skeleton className="h-32 w-full" />;

  return (
    <div className="animate-in fade-in duration-300">
      <h2 className="text-lg font-bold text-foreground mb-4">Gerenciar Membros</h2>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar membros por nome..."
          className="pl-10 bg-background"
        />
      </div>

      {filtrados.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">Nenhum membro encontrado</p>
      ) : (
        filtrados.map((m) => (
          <div
            key={m.id}
            className="bg-background rounded-xl shadow-sm p-4 mb-3 flex items-center gap-3 transition-all hover:shadow-md"
          >
            <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center font-semibold text-primary">
              {iniciais(m.nome)}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-semibold truncate">{m.nome}</p>
                <span className={`text-xs px-2 py-0.5 rounded-full ${tipoBadge(m.tipo)}`}>
                  {m.tipo ?? "membro"}
                </span>
              </div>
              <p className="text-sm text-muted-foreground truncate">{m.email}</p>
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setEditando({ ...m })}
              className="active:scale-95"
            >
              Editar
            </Button>
          </div>
        ))
      )}

      <Dialog open={!!editando} onOpenChange={(o) => !o && setEditando(null)}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Editar Membro</DialogTitle>
          </DialogHeader>
          {editando && (
            <div className="space-y-3">
              <div>
                <Label>Nome</Label>
                <Input
                  value={editando.nome ?? ""}
                  onChange={(e) => setEditando({ ...editando, nome: e.target.value })}
                />
              </div>
              <div>
                <Label>Email</Label>
                <Input value={editando.email} disabled />
              </div>
              <div>
                <Label>Telefone</Label>
                <Input
                  value={editando.telefone ?? ""}
                  onChange={(e) => setEditando({ ...editando, telefone: e.target.value })}
                />
              </div>
              <div>
                <Label>Endereço</Label>
                <Input
                  value={editando.endereco ?? ""}
                  onChange={(e) => setEditando({ ...editando, endereco: e.target.value })}
                />
              </div>
              <div>
                <Label>Estado Civil</Label>
                <Select
                  value={editando.estado_civil ?? ""}
                  onValueChange={(v) => setEditando({ ...editando, estado_civil: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="solteiro">Solteiro(a)</SelectItem>
                    <SelectItem value="casado">Casado(a)</SelectItem>
                    <SelectItem value="divorciado">Divorciado(a)</SelectItem>
                    <SelectItem value="viuvo">Viúvo(a)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Tipo</Label>
                <Select
                  value={editando.tipo ?? "membro"}
                  onValueChange={(v) => setEditando({ ...editando, tipo: v })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="membro">Membro</SelectItem>
                    <SelectItem value="lider">Líder</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button onClick={salvar} disabled={salvando} className="w-full active:scale-95">
                <Save className="w-4 h-4 mr-2" />
                {salvando ? "Salvando..." : "Salvar Alterações"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ============ CRIAR AVISO GERAL ============
function CriarAvisoGeral({ autorId }: { autorId: string }) {
  const [titulo, setTitulo] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [enviando, setEnviando] = useState(false);

  const valido = titulo.trim() !== "" && mensagem.trim().length >= 10;

  const enviar = async () => {
    if (!valido) {
      toast.error("Preencha o título e uma mensagem com pelo menos 10 caracteres");
      return;
    }
    setEnviando(true);
    try {
      const { error } = await supabase.from("avisos_gerais").insert({
        titulo: titulo.trim(),
        mensagem: mensagem.trim(),
        autor_id: autorId,
      });
      if (error) throw error;
      console.log("[AdminAviso]", "aviso criado:", titulo);
      toast.success("Aviso enviado com sucesso!");
      setTitulo("");
      setMensagem("");
    } catch (e) {
      console.error("[AdminAviso]", e);
      toast.error("Erro ao enviar aviso");
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="animate-in fade-in duration-300">
      <h2 className="text-lg font-bold text-foreground mb-4">Criar Aviso Geral</h2>

      <div className="bg-background rounded-xl shadow-sm p-6 space-y-4">
        <div>
          <Label>Título do Aviso</Label>
          <Input
            value={titulo}
            onChange={(e) => setTitulo(e.target.value)}
            placeholder="Ex: Culto de Domingo"
          />
        </div>
        <div>
          <Label>Mensagem</Label>
          <Textarea
            value={mensagem}
            onChange={(e) => setMensagem(e.target.value)}
            rows={5}
            placeholder="Digite a mensagem do aviso..."
          />
          <p className="text-xs text-muted-foreground mt-1">
            {mensagem.length} caracteres (mínimo 10)
          </p>
        </div>
        <Button
          onClick={enviar}
          disabled={!valido || enviando}
          className="w-full bg-primary text-primary-foreground py-3 rounded-xl font-medium active:scale-95"
        >
          <Megaphone className="w-4 h-4 mr-2" />
          {enviando ? "Enviando..." : "Enviar Aviso para Todos os Membros"}
        </Button>
      </div>

      {(titulo || mensagem) && (
        <div className="mt-4">
          <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wide">Preview</p>
          <div className="bg-muted/40 rounded-lg p-4">
            <p className="font-bold">{titulo || "Título do aviso"}</p>
            <p className="text-sm mt-1 whitespace-pre-wrap">
              {mensagem || "Mensagem do aviso..."}
            </p>
            <p className="text-xs text-muted-foreground mt-3">— Admin</p>
          </div>
        </div>
      )}
    </div>
  );
}

// ============ VER SOLICITAÇÕES ============
type Solicitacao = {
  id: string;
  tipo: string;
  descricao: string;
  status: string | null;
  created_at: string | null;
  user_id: string | null;
  users: { nome: string; email: string } | null;
};

function VerSolicitacoes() {
  const [items, setItems] = useState<Solicitacao[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [aba, setAba] = useState<"pendentes" | "atendidas">("pendentes");

  const load = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("solicitacoes")
        .select("id, tipo, descricao, status, created_at, user_id, users!inner(nome, email)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      setItems((data as unknown as Solicitacao[]) ?? []);
    } catch (e) {
      console.error("[AdminSolicitacoes]", e);
      toast.error("Erro ao carregar solicitações");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const stats = useMemo(() => {
    return {
      pendente: items.filter((s) => s.status === "pendente").length,
      // "atendidas" = qualquer status diferente de pendente (aprovado/recusado/atendida)
      atendidas: items.filter((s) => s.status && s.status !== "pendente").length,
    };
  }, [items]);

  const filtrados = useMemo(() => {
    const q = search.toLowerCase();
    return items
      .filter((s) =>
        aba === "pendentes"
          ? s.status === "pendente"
          : s.status && s.status !== "pendente",
      )
      .filter(
        (s) =>
          !q ||
          s.tipo.toLowerCase().includes(q) ||
          s.users?.nome?.toLowerCase().includes(q),
      );
  }, [items, search, aba]);

  const marcarAtendida = async (s: Solicitacao) => {
    try {
      const { error } = await supabase
        .from("solicitacoes")
        .update({ status: "aprovado" })
        .eq("id", s.id);
      if (error) throw error;
      setItems((prev) => prev.map((i) => (i.id === s.id ? { ...i, status: "aprovado" } : i)));
      console.log("[AdminSolicitacoes] atendida:", s.id);
      toast.success("Solicitação marcada como atendida!");
    } catch (e) {
      console.error("[AdminSolicitacoes]", e);
      toast.error("Erro ao atualizar solicitação");
    }
  };

  if (loading) return <Skeleton className="h-32 w-full" />;

  return (
    <div className="animate-in fade-in duration-300">
      <h2 className="text-lg font-bold text-foreground mb-4">Solicitações</h2>

      {/* Tabs Pendentes / Atendidas */}
      <div className="flex gap-2 mb-4">
        <button
          onClick={() => setAba("pendentes")}
          className={`flex-1 py-3 rounded-xl font-medium text-sm transition-all ${
            aba === "pendentes"
              ? "bg-primary text-primary-foreground shadow-md"
              : "bg-background text-muted-foreground hover:bg-muted"
          }`}
        >
          ⏳ Pendentes {stats.pendente > 0 && `(${stats.pendente})`}
        </button>
        <button
          onClick={() => setAba("atendidas")}
          className={`flex-1 py-3 rounded-xl font-medium text-sm transition-all ${
            aba === "atendidas"
              ? "bg-primary text-primary-foreground shadow-md"
              : "bg-background text-muted-foreground hover:bg-muted"
          }`}
        >
          ✅ Atendidas {stats.atendidas > 0 && `(${stats.atendidas})`}
        </button>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por tipo ou nome..."
          className="pl-10 bg-background"
        />
      </div>

      {filtrados.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-8">
          {aba === "pendentes" ? "Nenhuma solicitação pendente" : "Nenhuma solicitação atendida"}
        </p>
      ) : (
        filtrados.map((s) => (
          <div
            key={s.id}
            className="bg-background rounded-xl shadow-sm p-4 mb-3 transition-all hover:shadow-md"
          >
            <div className="flex items-start justify-between gap-2 mb-2">
              <div className="min-w-0">
                <p className="font-semibold truncate">{s.users?.nome ?? "—"}</p>
                <span className="bg-primary/10 text-primary text-xs px-2 py-0.5 rounded-full inline-block mt-1">
                  {s.tipo}
                </span>
              </div>
              <span
                className={`text-xs px-2 py-0.5 rounded-full ${
                  s.status === "pendente"
                    ? "bg-yellow-100 text-yellow-700"
                    : "bg-green-100 text-green-700"
                }`}
              >
                {s.status === "pendente" ? "Pendente" : "Atendida"}
              </span>
            </div>
            <p className="text-sm text-foreground/80 mt-2 whitespace-pre-wrap">{s.descricao}</p>
            <p className="text-xs text-muted-foreground mt-2">{formatDate(s.created_at)}</p>
            {s.status === "pendente" && (
              <div className="flex gap-2 mt-3">
                <button
                  onClick={() => marcarAtendida(s)}
                  className="flex-1 bg-green-500 text-white px-3 py-2 rounded-lg text-sm font-medium hover:bg-green-600 transition-all active:scale-95 inline-flex items-center justify-center gap-1"
                >
                  <Check className="w-4 h-4" /> Marcar como Atendida
                </button>
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}

// ============ CRIAR EVENTO ============
function CriarEvento() {
  const [titulo, setTitulo] = useState("");
  const [data, setData] = useState("");
  const [hora, setHora] = useState("");
  const [saving, setSaving] = useState(false);

  const criar = async () => {
    if (!titulo.trim() || !data) {
      toast.error("Preencha título e data");
      return;
    }
    setSaving(true);
    try {
      const { error } = await supabase.from("eventos").insert({
        titulo: titulo.trim(),
        data,
        hora: hora || null,
      });
      if (error) throw error;
      console.log("[AdminEvento]", "criado:", titulo);
      toast.success("Evento criado com sucesso!");
      setTitulo(""); setData(""); setHora("");
    } catch (e) {
      console.error("[AdminEvento]", e);
      toast.error("Erro ao criar evento");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="animate-in fade-in duration-300">
      <h2 className="text-lg font-bold text-foreground mb-4">📅 Criar Evento</h2>
      <div className="bg-background rounded-xl shadow-sm p-6 space-y-4">
        <div>
          <Label>Título do Evento *</Label>
          <Input value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex: Culto de Domingo" />
        </div>
        <div>
          <Label>Data *</Label>
          <Input type="date" value={data} onChange={(e) => setData(e.target.value)} />
        </div>
        <div>
          <Label>Horário</Label>
          <Input type="time" value={hora} onChange={(e) => setHora(e.target.value)} />
        </div>
        <Button onClick={criar} disabled={saving} className="w-full active:scale-95">
          {saving ? "Criando..." : "Criar Evento"}
        </Button>
      </div>
    </div>
  );
}
