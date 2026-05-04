import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Plus,
  Pencil,
  Trash2,
  Search,
  Settings,
  X,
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
  DashboardFinanceiro,
  type Transacao,
} from "@/components/financeiro/DashboardFinanceiro";

export const Route = createFileRoute("/_app/admin/financeiro")({
  component: AdminFinanceiroPage,
});

type Categoria = {
  id: string;
  nome: string;
  tipo: "entrada" | "saida" | string;
  cor: string | null;
  descricao: string | null;
};

type Aba = "lancamentos" | "relatorios" | "categorias";
type EtapaForm = "tipo" | "dados";

function formatBRL(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function AdminFinanceiroPage() {
  const { isAdmin, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [aba, setAba] = useState<Aba>("lancamentos");

  const {
    data: transacoes = [],
    isLoading: loadingT,
  } = useQuery<Transacao[]>({
    queryKey: ["admin-financeiro", "transacoes"],
    enabled: isAdmin,
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("transacoes")
        .select("*, categorias_financeiro(nome, cor)")
        .order("data", { ascending: false });
      if (error) {
        console.error("[AdminFinanceiro] ERROR transacoes:", error);
        toast.error("Erro ao carregar lançamentos");
        throw error;
      }
      console.log("[AdminFinanceiro] transacoes:", data?.length);
      return (data as unknown as Transacao[]) ?? [];
    },
  });

  const {
    data: categorias = [],
    isLoading: loadingC,
  } = useQuery<Categoria[]>({
    queryKey: ["admin-financeiro", "categorias"],
    enabled: isAdmin,
    staleTime: 2 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("categorias_financeiro")
        .select("*")
        .order("tipo")
        .order("nome");
      if (error) {
        console.error("[AdminFinanceiro] ERROR categorias:", error);
        toast.error("Erro ao carregar categorias");
        throw error;
      }
      return (data as Categoria[]) ?? [];
    },
  });

  const carregarTransacoes = () => {
    qc.invalidateQueries({ queryKey: ["admin-financeiro", "transacoes"] });
    qc.invalidateQueries({ queryKey: ["financeiro"] });
  };
  const carregarCategorias = () => {
    qc.invalidateQueries({ queryKey: ["admin-financeiro", "categorias"] });
  };

  useEffect(() => {
    if (!authLoading && !isAdmin) {
      toast.error("Acesso restrito a administradores");
      navigate({ to: "/" });
    }
  }, [authLoading, isAdmin, navigate]);

  if (authLoading || !isAdmin) {
    return (
      <div className="p-4 pt-20 pb-24">
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-soft p-4 pt-20 pb-24 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex items-center gap-3 mb-4">
        <button
          onClick={() => navigate({ to: "/admin" })}
          className="p-2 rounded-lg text-muted-foreground hover:text-foreground hover:bg-background transition-all active:scale-95"
          aria-label="Voltar"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h1 className="text-xl font-bold text-primary">Gestão Financeira</h1>
      </div>

      {/* Tabs principais */}
      <div className="flex gap-2 mb-2">
        <button
          onClick={() => setAba("lancamentos")}
          className={`flex-1 py-3 rounded-xl font-medium text-sm transition-all ${
            aba === "lancamentos"
              ? "bg-primary text-primary-foreground shadow-md"
              : "bg-background text-muted-foreground hover:bg-muted"
          }`}
        >
          📋 Lançamentos
        </button>
        <button
          onClick={() => setAba("relatorios")}
          className={`flex-1 py-3 rounded-xl font-medium text-sm transition-all ${
            aba === "relatorios"
              ? "bg-primary text-primary-foreground shadow-md"
              : "bg-background text-muted-foreground hover:bg-muted"
          }`}
        >
          📊 Relatórios
        </button>
      </div>

      {/* Link secundário Categorias */}
      <button
        onClick={() => setAba("categorias")}
        className={`flex items-center justify-center gap-1 w-full py-2 mb-5 text-xs transition-colors ${
          aba === "categorias"
            ? "text-primary font-medium"
            : "text-muted-foreground hover:text-foreground"
        }`}
      >
        <Settings className="w-3.5 h-3.5" />
        Gerenciar Categorias
      </button>

      {aba === "lancamentos" && (
        <AbaLancamentos
          transacoes={transacoes}
          loading={loadingT}
          categorias={categorias}
          onChanged={carregarTransacoes}
        />
      )}
      {aba === "relatorios" &&
        (loadingT ? (
          <div className="space-y-3">
            <Skeleton className="h-24" />
            <Skeleton className="h-48" />
            <Skeleton className="h-64" />
          </div>
        ) : transacoes.length === 0 ? (
          <div className="bg-background rounded-xl shadow-sm p-10 text-center">
            <p className="text-sm text-foreground font-medium">
              Nenhum dado financeiro ainda
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Crie lançamentos na aba Lançamentos.
            </p>
          </div>
        ) : (
          <DashboardFinanceiro transacoes={transacoes} />
        ))}
      {aba === "categorias" && (
        <AbaCategorias
          categorias={categorias}
          loading={loadingC}
          onChanged={carregarCategorias}
        />
      )}
    </div>
  );
}

// ====================== ABA LANÇAMENTOS ======================
function AbaLancamentos({
  transacoes,
  loading,
  categorias,
  onChanged,
}: {
  transacoes: Transacao[];
  loading: boolean;
  categorias: Categoria[];
  onChanged: () => void;
}) {
  const [search, setSearch] = useState("");
  const [filtroTipo, setFiltroTipo] = useState<"todos" | "entrada" | "saida">("todos");

  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState<Transacao | null>(null);
  const [etapa, setEtapa] = useState<EtapaForm>("tipo");
  const [salvando, setSalvando] = useState(false);

  const [tipo, setTipo] = useState<"entrada" | "saida">("entrada");
  const [valor, setValor] = useState("");
  const [categoriaId, setCategoriaId] = useState("");
  const [data, setData] = useState(() => new Date().toISOString().slice(0, 10));
  const [observacao, setObservacao] = useState("");

  const reset = () => {
    setTipo("entrada");
    setValor("");
    setCategoriaId("");
    setData(new Date().toISOString().slice(0, 10));
    setObservacao("");
  };

  const abrirNovo = () => {
    setEditando(null);
    reset();
    setEtapa("tipo");
    setAberto(true);
  };

  const abrirEdicao = (t: Transacao) => {
    setEditando(t);
    setTipo((t.tipo as "entrada" | "saida") ?? "entrada");
    
    setValor(String(t.valor));
    setCategoriaId(t.categoria_id ?? "");
    setData(t.data);
    setObservacao(t.observacao ?? "");
    setEtapa("dados");
    setAberto(true);
  };

  const fechar = () => {
    setAberto(false);
    setEditando(null);
  };

  const salvar = async () => {
    if (!valor || Number(valor) <= 0 || !categoriaId || !data) {
      toast.error("Preencha todos os campos obrigatórios");
      return;
    }
    setSalvando(true);
    try {
      // descricao é NOT NULL no banco; preenchemos automaticamente com o nome da categoria
      const catNome = categorias.find((c) => c.id === categoriaId)?.nome ?? "Lançamento";
      const payload = {
        descricao: editando?.descricao?.trim() || catNome,
        valor: Number(valor),
        tipo,
        categoria_id: categoriaId,
        data,
        observacao: observacao.trim() || null,
      };
      if (editando) {
        const { error } = await supabase
          .from("transacoes")
          .update(payload)
          .eq("id", editando.id);
        if (error) throw error;
        toast.success("Lançamento atualizado!");
      } else {
        const { error } = await supabase.from("transacoes").insert(payload);
        if (error) throw error;
        toast.success("Lançamento criado!");
      }
      fechar();
      onChanged();
    } catch (e) {
      console.error("[AdminFinanceiro] ERROR salvar:", e);
      toast.error("Erro ao salvar lançamento");
    } finally {
      setSalvando(false);
    }
  };

  const excluir = async (t: Transacao) => {
    if (!window.confirm(`Excluir "${t.descricao}"?\n\nEsta ação não pode ser desfeita.`)) return;
    try {
      const { error } = await supabase.from("transacoes").delete().eq("id", t.id);
      if (error) throw error;
      toast.success("Lançamento excluído");
      onChanged();
    } catch (e) {
      console.error("[AdminFinanceiro] ERROR excluir:", e);
      toast.error("Erro ao excluir");
    }
  };

  const filtradas = useMemo(() => {
    const s = search.trim().toLowerCase();
    return transacoes.filter((t) => {
      if (filtroTipo !== "todos" && t.tipo !== filtroTipo) return false;
      if (s) {
        const hay = `${t.descricao} ${t.observacao ?? ""} ${t.categorias_financeiro?.nome ?? ""}`.toLowerCase();
        if (!hay.includes(s)) return false;
      }
      return true;
    });
  }, [transacoes, search, filtroTipo]);

  const dataFutura = data && new Date(data + "T00:00:00") > new Date();

  return (
    <div className="space-y-4">
      {/* Busca */}
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar lançamento..."
          className="pl-9"
        />
      </div>

      {/* Filtros */}
      <div className="flex gap-2 overflow-x-auto">
        {(
          [
            { key: "todos", label: "Todos", active: "bg-foreground text-background" },
            { key: "entrada", label: "💰 Entradas", active: "bg-green-600 text-white" },
            { key: "saida", label: "📤 Saídas", active: "bg-red-600 text-white" },
          ] as const
        ).map((opt) => (
          <button
            key={opt.key}
            onClick={() => setFiltroTipo(opt.key as typeof filtroTipo)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all ${
              filtroTipo === opt.key ? opt.active : "bg-background text-muted-foreground hover:bg-muted"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Lista */}
      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-20 w-full" />
          ))}
        </div>
      ) : filtradas.length === 0 ? (
        <div className="bg-background rounded-xl shadow-sm p-10 text-center">
          <p className="text-sm text-foreground font-medium">
            {search || filtroTipo !== "todos"
              ? "Nenhum lançamento encontrado"
              : "Nenhum lançamento ainda"}
          </p>
          {!search && filtroTipo === "todos" && (
            <p className="text-xs text-muted-foreground mt-1">Clique em + para criar o primeiro</p>
          )}
        </div>
      ) : (
        <div className="space-y-2">
          {filtradas.map((t) => {
            const dataObj = new Date(t.data + "T00:00:00");
            const dataStr = dataObj.toLocaleDateString("pt-BR", {
              day: "2-digit",
              month: "2-digit",
            });
            const cor = t.categorias_financeiro?.cor || "#9ca3af";
            return (
              <div
                key={t.id}
                className="bg-background rounded-xl shadow-sm p-3 border border-gray-100/80 hover:shadow-md transition-all"
              >
                <div className="flex items-start justify-between gap-3 mb-1">
                  <div className="flex items-center gap-2 flex-wrap min-w-0">
                    <span className="text-xs text-muted-foreground font-medium">{dataStr}</span>
                    <span
                      className="text-xs font-medium flex items-center gap-1"
                      style={{ color: cor }}
                    >
                      <span className="text-base leading-none">●</span>
                      {t.categorias_financeiro?.nome ?? "Sem categoria"}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className={`text-sm font-bold whitespace-nowrap ${
                        t.tipo === "entrada" ? "text-green-600" : "text-red-600"
                      }`}
                    >
                      {t.tipo === "entrada" ? "+" : "-"}
                      {formatBRL(Number(t.valor))}
                    </span>
                    <button
                      onClick={() => abrirEdicao(t)}
                      className="text-muted-foreground/60 hover:text-blue-500 transition-colors p-1"
                      aria-label="Editar"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      onClick={() => excluir(t)}
                      className="text-muted-foreground/60 hover:text-red-500 transition-colors p-1"
                      aria-label="Excluir"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-foreground font-medium">{t.descricao}</p>
                {t.observacao && (
                  <p className="text-xs text-muted-foreground mt-0.5">{t.observacao}</p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* FAB */}
      <button
        onClick={abrirNovo}
        className="fixed bottom-24 right-4 w-14 h-14 bg-primary text-primary-foreground rounded-full shadow-lg z-40 flex items-center justify-center hover:shadow-xl hover:scale-105 active:scale-95 transition-all"
        aria-label="Novo lançamento"
      >
        <Plus className="w-6 h-6" />
      </button>

      {/* Modal */}
      <Dialog open={aberto} onOpenChange={(o) => !o && fechar()}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editando ? "Editar Lançamento" : "Novo Lançamento"}
            </DialogTitle>
          </DialogHeader>

          {etapa === "tipo" && !editando ? (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground text-center">
                Selecione o tipo de lançamento
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => {
                    setTipo("entrada");
                    setEtapa("dados");
                  }}
                  className="flex flex-col items-center gap-2 p-6 bg-gradient-to-br from-green-50 to-green-100 rounded-2xl border-2 border-green-200 hover:border-green-400 hover:shadow-lg transition-all"
                >
                  <span className="text-4xl">💰</span>
                  <span className="font-semibold text-green-800">Entrada</span>
                  <span className="text-xs text-green-700">Dízimos, ofertas...</span>
                </button>
                <button
                  onClick={() => {
                    setTipo("saida");
                    setEtapa("dados");
                  }}
                  className="flex flex-col items-center gap-2 p-6 bg-gradient-to-br from-red-50 to-red-100 rounded-2xl border-2 border-red-200 hover:border-red-400 hover:shadow-lg transition-all"
                >
                  <span className="text-4xl">📤</span>
                  <span className="font-semibold text-red-800">Saída</span>
                  <span className="text-xs text-red-700">Despesas, contas...</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Indicador de tipo */}
              <div className="flex items-center justify-between p-2 rounded-lg bg-bg-soft">
                <span
                  className={`text-sm font-semibold ${
                    tipo === "entrada" ? "text-green-700" : "text-red-700"
                  }`}
                >
                  {tipo === "entrada" ? "💰 Entrada" : "📤 Saída"}
                </span>
                {!editando && (
                  <button
                    onClick={() => setEtapa("tipo")}
                    className="text-xs text-blue-500 hover:underline"
                  >
                    Alterar tipo
                  </button>
                )}
              </div>


              <div>
                <Label>Valor (R$) *</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0"
                  value={valor}
                  onChange={(e) => setValor(e.target.value)}
                  placeholder="0,00"
                />
              </div>

              <div>
                <Label>Categoria *</Label>
                <select
                  value={categoriaId}
                  onChange={(e) => setCategoriaId(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm mt-1.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <option value="">Selecione...</option>
                  {categorias
                    .filter((c) => c.tipo === tipo)
                    .map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.nome}
                      </option>
                    ))}
                </select>
              </div>

              <div>
                <Label>Data *</Label>
                <Input type="date" value={data} onChange={(e) => setData(e.target.value)} />
                {dataFutura && (
                  <p className="text-xs text-amber-600 mt-1">
                    ⚠️ Data futura — lançamento como previsão
                  </p>
                )}
              </div>

              <div>
                <Label>Observação (opcional)</Label>
                <Textarea
                  value={observacao}
                  onChange={(e) => setObservacao(e.target.value)}
                  placeholder="Detalhes adicionais..."
                  rows={2}
                  maxLength={300}
                />
              </div>

              <Button
                onClick={salvar}
                disabled={
                  salvando ||
                  !valor ||
                  Number(valor) <= 0 ||
                  !categoriaId ||
                  !data
                }
                className="w-full active:scale-[0.98]"
              >
                {salvando
                  ? "Salvando..."
                  : editando
                  ? "💾 Salvar Alterações"
                  : "💾 Salvar Lançamento"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// ====================== ABA CATEGORIAS ======================
function AbaCategorias({
  categorias,
  loading,
  onChanged,
}: {
  categorias: Categoria[];
  loading: boolean;
  onChanged: () => void;
}) {
  const [aberto, setAberto] = useState(false);
  const [editando, setEditando] = useState<Categoria | null>(null);
  const [salvando, setSalvando] = useState(false);

  const [nome, setNome] = useState("");
  const [tipo, setTipo] = useState<"entrada" | "saida">("entrada");
  const [cor, setCor] = useState("#10B981");
  const [descricao, setDescricao] = useState("");

  const abrirNova = () => {
    setEditando(null);
    setNome("");
    setTipo("entrada");
    setCor("#10B981");
    setDescricao("");
    setAberto(true);
  };

  const abrirEdicao = (c: Categoria) => {
    setEditando(c);
    setNome(c.nome);
    setTipo((c.tipo as "entrada" | "saida") ?? "entrada");
    setCor(c.cor ?? "#6B7280");
    setDescricao(c.descricao ?? "");
    setAberto(true);
  };

  const salvar = async () => {
    if (!nome.trim()) {
      toast.error("Nome é obrigatório");
      return;
    }
    setSalvando(true);
    try {
      const payload = {
        nome: nome.trim(),
        tipo,
        cor,
        descricao: descricao.trim() || null,
      };
      if (editando) {
        const { error } = await supabase
          .from("categorias_financeiro")
          .update(payload)
          .eq("id", editando.id);
        if (error) throw error;
        toast.success("Categoria atualizada!");
      } else {
        const { error } = await supabase.from("categorias_financeiro").insert(payload);
        if (error) throw error;
        toast.success("Categoria criada!");
      }
      setAberto(false);
      setEditando(null);
      onChanged();
    } catch (e) {
      console.error("[AdminFinanceiro] ERROR salvar categoria:", e);
      toast.error("Erro ao salvar categoria");
    } finally {
      setSalvando(false);
    }
  };

  const excluir = async (c: Categoria) => {
    if (
      !window.confirm(
        `Excluir "${c.nome}"?\n\nLançamentos desta categoria ficarão sem categoria.`,
      )
    )
      return;
    try {
      const { error } = await supabase
        .from("categorias_financeiro")
        .delete()
        .eq("id", c.id);
      if (error) throw error;
      toast.success("Categoria excluída");
      onChanged();
    } catch (e) {
      console.error("[AdminFinanceiro] ERROR excluir categoria:", e);
      toast.error("Erro ao excluir categoria");
    }
  };

  if (loading) {
    return (
      <div className="space-y-2">
        <Skeleton className="h-16" />
        <Skeleton className="h-16" />
      </div>
    );
  }

  const entradas = categorias.filter((c) => c.tipo === "entrada");
  const saidas = categorias.filter((c) => c.tipo === "saida");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-foreground">🏷️ Categorias</h3>
        <button
          onClick={abrirNova}
          className="text-xs text-primary font-medium hover:underline"
        >
          + Nova
        </button>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Entradas
        </p>
        {entradas.length === 0 ? (
          <p className="text-xs text-muted-foreground bg-background rounded-xl p-3">
            Nenhuma categoria de entrada
          </p>
        ) : (
          entradas.map((c) => <CategoriaItem key={c.id} c={c} onEdit={abrirEdicao} onDel={excluir} />)
        )}
      </div>

      <div className="space-y-2">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
          Saídas
        </p>
        {saidas.length === 0 ? (
          <p className="text-xs text-muted-foreground bg-background rounded-xl p-3">
            Nenhuma categoria de saída
          </p>
        ) : (
          saidas.map((c) => <CategoriaItem key={c.id} c={c} onEdit={abrirEdicao} onDel={excluir} />)
        )}
      </div>

      <Dialog open={aberto} onOpenChange={(o) => !o && setAberto(false)}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editando ? "Editar Categoria" : "Nova Categoria"}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Nome *</Label>
              <Input
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Dízimos"
                maxLength={60}
              />
            </div>
            <div>
              <Label>Tipo *</Label>
              <div className="flex gap-2 mt-1.5">
                <button
                  type="button"
                  onClick={() => setTipo("entrada")}
                  className={`flex-1 py-2.5 rounded-lg font-medium text-sm transition-all ${
                    tipo === "entrada"
                      ? "bg-green-500 text-white shadow-sm"
                      : "bg-bg-soft text-muted-foreground hover:bg-muted"
                  }`}
                >
                  💰 Entrada
                </button>
                <button
                  type="button"
                  onClick={() => setTipo("saida")}
                  className={`flex-1 py-2.5 rounded-lg font-medium text-sm transition-all ${
                    tipo === "saida"
                      ? "bg-red-500 text-white shadow-sm"
                      : "bg-bg-soft text-muted-foreground hover:bg-muted"
                  }`}
                >
                  📤 Saída
                </button>
              </div>
            </div>
            <div>
              <Label>Cor</Label>
              <div className="flex items-center gap-3 mt-1.5">
                <input
                  type="color"
                  value={cor}
                  onChange={(e) => setCor(e.target.value)}
                  className="w-12 h-10 rounded-lg border border-border cursor-pointer"
                />
                <span className="text-sm text-muted-foreground font-mono">{cor}</span>
              </div>
            </div>
            <div>
              <Label>Descrição (opcional)</Label>
              <Textarea
                value={descricao}
                onChange={(e) => setDescricao(e.target.value)}
                placeholder="Breve descrição"
                rows={2}
                maxLength={200}
              />
            </div>
            <Button onClick={salvar} disabled={!nome.trim() || salvando} className="w-full">
              {salvando ? "Salvando..." : editando ? "Salvar Alterações" : "Criar Categoria"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function CategoriaItem({
  c,
  onEdit,
  onDel,
}: {
  c: Categoria;
  onEdit: (c: Categoria) => void;
  onDel: (c: Categoria) => void;
}) {
  return (
    <div className="bg-background rounded-xl p-3 shadow-sm flex items-center justify-between border border-gray-100/80">
      <div className="flex items-center gap-2 min-w-0">
        <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: c.cor ?? "#6B7280" }} />
        <span className="text-sm text-foreground truncate">{c.nome}</span>
      </div>
      <div className="flex gap-2 shrink-0">
        <button
          onClick={() => onEdit(c)}
          className="text-blue-500 text-xs hover:underline"
        >
          Editar
        </button>
        <button
          onClick={() => onDel(c)}
          className="text-red-500 text-xs hover:underline"
        >
          Excluir
        </button>
      </div>
    </div>
  );
}
