import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus, Users, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/_app/grupos")({
  component: GruposPage,
});

type Grupo = {
  id: string;
  nome: string;
  descricao: string | null;
  membros_count: number;
  lideres: string[];
};

type MembroBasic = { id: string; nome: string };

type MembroGrupo = {
  user_id: string;
  e_lider: boolean | null;
  users: { nome: string; telefone: string | null; foto_url: string | null } | null;
};

function iniciais(nome: string) {
  return nome.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

function GruposPage() {
  const { isAdmin, user } = useAuth();
  const qc = useQueryClient();
  const [sel, setSel] = useState<Grupo | null>(null);
  const [selMembros, setSelMembros] = useState<MembroGrupo[]>([]);
  const [creating, setCreating] = useState(false);

  // Editar grupo
  const [editing, setEditing] = useState<Grupo | null>(null);
  const [editNome, setEditNome] = useState("");
  const [editDesc, setEditDesc] = useState("");

  // Adicionar membros
  const [adding, setAdding] = useState(false);
  const [disponiveis, setDisponiveis] = useState<MembroBasic[]>([]);
  const [selAdd, setSelAdd] = useState<Set<string>>(new Set());
  const [buscaAdd, setBuscaAdd] = useState("");

  // Líder do grupo aberto pode gerenciar membros (não-líderes) do próprio grupo;
  // Admin gerencia tudo.
  const souLiderDoGrupoAberto = useMemo(
    () => !!user && selMembros.some((m) => m.user_id === user.id && m.e_lider),
    [user, selMembros],
  );
  const podeGerenciar = isAdmin || souLiderDoGrupoAberto;

  const { data: grupos = [], isLoading: loading } = useQuery<Grupo[]>({
    queryKey: ["grupos", "lista"],
    staleTime: 2 * 60_000,
    queryFn: async () => {
      const { data: gs, error } = await supabase
        .from("grupos")
        .select("id, nome, descricao, membros_grupos(user_id, e_lider, users!inner(nome))")
        .order("nome");
      if (error) {
        console.log("[GruposPage] erro:", error);
        toast.error("Erro ao carregar grupos");
        throw error;
      }
      return (gs ?? []).map((g: {
        id: string;
        nome: string;
        descricao: string | null;
        membros_grupos: Array<{ user_id: string; e_lider: boolean | null; users: { nome: string } | null }> | null;
      }) => {
        const ms = g.membros_grupos ?? [];
        const lideres = ms.filter((m) => m.e_lider).map((m) => m.users?.nome).filter(Boolean) as string[];
        return {
          id: g.id,
          nome: g.nome,
          descricao: g.descricao,
          membros_count: ms.length,
          lideres,
        };
      });
    },
  });

  const load = () => {
    qc.invalidateQueries({ queryKey: ["grupos"] });
  };

  const loadMembrosGrupo = async (grupoId: string) => {
    const { data } = await supabase
      .from("membros_grupos")
      .select("user_id, e_lider, users!inner(nome, telefone, foto_url)")
      .eq("grupo_id", grupoId);
    setSelMembros(((data ?? []) as unknown) as MembroGrupo[]);
  };

  const openGrupo = async (g: Grupo) => {
    setSel(g);
    await loadMembrosGrupo(g.id);
  };

  const handleTornarLider = async (uid: string) => {
    if (!sel) return;
    const { error } = await supabase
      .from("membros_grupos")
      .update({ e_lider: true })
      .eq("user_id", uid)
      .eq("grupo_id", sel.id);
    if (error) { console.error("[GrupoLider]", error); toast.error("Erro ao definir líder"); return; }
    toast.success("Líder definido!");
    console.log("[GrupoLider]", "lider:", uid, "grupo:", sel.nome);
    await loadMembrosGrupo(sel.id);
    load();
  };

  const handleRemoverLideranca = async (uid: string) => {
    if (!sel) return;
    const { error } = await supabase
      .from("membros_grupos")
      .update({ e_lider: false })
      .eq("user_id", uid)
      .eq("grupo_id", sel.id);
    if (error) { console.error("[GrupoLider]", error); toast.error("Erro ao remover liderança"); return; }
    toast.success("Liderança removida!");
    await loadMembrosGrupo(sel.id);
    load();
  };

  const handleRemoverMembro = async (uid: string) => {
    if (!sel) return;
    if (!window.confirm("Remover este membro do grupo?")) return;
    const { error } = await supabase
      .from("membros_grupos")
      .delete()
      .eq("user_id", uid)
      .eq("grupo_id", sel.id);
    if (error) { console.error("[GrupoMembro]", error); toast.error("Erro ao remover membro"); return; }
    toast.success("Membro removido!");
    await loadMembrosGrupo(sel.id);
    load();
  };

  const openEditarGrupo = (g: Grupo) => {
    setEditing(g);
    setEditNome(g.nome);
    setEditDesc(g.descricao ?? "");
  };

  const handleSalvarGrupo = async () => {
    if (!editing || !editNome.trim()) return;
    const { error } = await supabase
      .from("grupos")
      .update({ nome: editNome.trim(), descricao: editDesc.trim() || null })
      .eq("id", editing.id);
    if (error) { console.error("[GrupoEdit]", error); toast.error("Erro ao salvar grupo"); return; }
    toast.success("Grupo atualizado!");
    setEditing(null);
    load();
    if (sel?.id === editing.id) setSel({ ...sel, nome: editNome.trim(), descricao: editDesc.trim() || null });
  };

  const openAdicionarMembros = async () => {
    if (!sel) return;
    setAdding(true);
    setSelAdd(new Set());
    setBuscaAdd("");
    const { data } = await supabase
      .from("users")
      .select("id, nome")
      .eq("status_aprovacao", "aprovado")
      .order("nome");
    const idsNoGrupo = new Set(selMembros.map((m) => m.user_id));
    setDisponiveis(((data ?? []) as MembroBasic[]).filter((m) => !idsNoGrupo.has(m.id)));
  };

  const handleAdicionarMembros = async () => {
    if (!sel || selAdd.size === 0) return;
    const rows = Array.from(selAdd).map((uid) => ({
      user_id: uid, grupo_id: sel.id, e_lider: false,
    }));
    const { error } = await supabase.from("membros_grupos").insert(rows);
    if (error) { console.error("[GrupoAdd]", error); toast.error("Erro ao adicionar"); return; }
    toast.success(`${selAdd.size} membro(s) adicionado(s)!`);
    setAdding(false);
    await loadMembrosGrupo(sel.id);
    load();
  };

  const disponiveisFiltrados = useMemo(() => {
    const q = buscaAdd.trim().toLowerCase();
    if (!q) return disponiveis;
    return disponiveis.filter((m) => m.nome.toLowerCase().includes(q));
  }, [buscaAdd, disponiveis]);

  return (
    <div className="space-y-4 relative">
      <h1 className="text-2xl font-bold text-primary">Grupos</h1>

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }).map((_, i) => (
            <Skeleton key={i} className="h-24 w-full" />
          ))}
        </div>
      ) : grupos.length === 0 ? (
        <p className="text-gray-400 italic text-center py-10">Nenhum grupo cadastrado</p>
      ) : (
        <ul className="space-y-3">
          {grupos.map((g) => (
            <li
              key={g.id}
              onClick={() => openGrupo(g)}
              className="bg-white rounded-xl shadow-sm p-4 cursor-pointer active:bg-gray-50"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="text-lg font-bold text-primary">{g.nome}</p>
                  <div className="flex items-center gap-1 text-sm text-gray-500 mt-1">
                    <Users className="h-4 w-4" />
                    <span>{g.membros_count} {g.membros_count === 1 ? "membro" : "membros"}</span>
                  </div>
                  {g.lideres.length > 0 && (
                    <p className="text-xs text-primary font-medium mt-1">
                      Líder: {g.lideres.join(", ")}
                    </p>
                  )}
                </div>
                {isAdmin && (
                  <button
                    onClick={(e) => { e.stopPropagation(); openEditarGrupo(g); }}
                    className="text-gray-400 hover:text-primary transition p-1 cursor-pointer"
                    title="Editar grupo"
                    aria-label="Editar grupo"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {isAdmin && (
        <button
          onClick={() => setCreating(true)}
          className="fixed bottom-24 right-4 w-14 h-14 bg-primary text-primary-foreground rounded-full shadow-lg flex items-center justify-center z-40 cursor-pointer"
          aria-label="Criar grupo"
        >
          <Plus className="h-6 w-6" />
        </button>
      )}

      {/* Modal membros do grupo */}
      <Dialog open={!!sel} onOpenChange={(o) => { if (!o) { setSel(null); setSelMembros([]); } }}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          {sel && (
            <>
              <DialogHeader>
                <DialogTitle className="text-primary">{sel.nome}</DialogTitle>
              </DialogHeader>
              {sel.descricao && (
                <p className="text-sm text-gray-600 -mt-1">{sel.descricao}</p>
              )}
              {selMembros.length === 0 ? (
                <p className="text-gray-400 italic text-center py-4">Nenhum membro</p>
              ) : (
                <ul className="space-y-2 max-h-80 overflow-y-auto">
                  {selMembros.map((m) => (
                    <li key={m.user_id} className="flex items-center gap-2 bg-bg-soft rounded-lg p-2">
                      {m.users?.foto_url ? (
                        <img
                          src={m.users.foto_url}
                          alt={m.users?.nome ?? ""}
                          loading="lazy"
                          className="h-10 w-10 rounded-full object-cover shrink-0"
                        />
                      ) : (
                        <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0">
                          {iniciais(m.users?.nome ?? "?")}
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground truncate text-sm">{m.users?.nome}</p>
                        {m.users?.telefone && (
                          <p className="text-xs text-gray-500 truncate">{m.users.telefone}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {m.e_lider ? (
                          <>
                            <span className="text-[10px] bg-secondary/10 text-secondary px-2 py-1 rounded-full font-medium">
                              👑 Líder
                            </span>
                            {isAdmin && (
                              <button
                                onClick={() => handleRemoverLideranca(m.user_id)}
                                className="text-[10px] bg-orange-50 text-orange-600 px-2 py-1 rounded-lg hover:bg-orange-100 transition cursor-pointer"
                              >
                                Remover
                              </button>
                            )}
                          </>
                        ) : (
                          isAdmin && (
                            <button
                              onClick={() => handleTornarLider(m.user_id)}
                              className="text-[10px] bg-secondary/10 text-secondary px-2 py-1 rounded-lg hover:bg-secondary/20 transition cursor-pointer"
                            >
                              👑 Tornar Líder
                            </button>
                          )
                        )}
                        {podeGerenciar && !m.e_lider && (
                          <button
                            onClick={() => handleRemoverMembro(m.user_id)}
                            className="text-gray-400 hover:text-red-500 transition p-1 cursor-pointer"
                            title="Remover do grupo"
                            aria-label="Remover do grupo"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
              {podeGerenciar && (
                <button
                  onClick={openAdicionarMembros}
                  className="w-full py-2.5 border-2 border-dashed border-primary/30 rounded-xl text-primary text-sm font-medium hover:border-primary/60 hover:bg-primary/5 transition mt-2 cursor-pointer"
                >
                  + Adicionar Membros
                </button>
              )}
              <Button variant="outline" className="w-full mt-2" onClick={() => setSel(null)}>
                Fechar
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Modal editar grupo */}
      <Dialog open={!!editing} onOpenChange={(o) => { if (!o) setEditing(null); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-primary">Editar Grupo</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Nome do Grupo</Label>
              <Input value={editNome} onChange={(e) => setEditNome(e.target.value)} />
            </div>
            <div>
              <Label>Descrição</Label>
              <Textarea value={editDesc} onChange={(e) => setEditDesc(e.target.value)} rows={3} />
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <Button variant="outline" onClick={() => setEditing(null)}>Cancelar</Button>
              <Button onClick={handleSalvarGrupo} disabled={!editNome.trim()}>Salvar</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal adicionar membros */}
      <Dialog open={adding} onOpenChange={(o) => { if (!o) setAdding(false); }}>
        <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-primary">Adicionar Membros</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input placeholder="Buscar..." value={buscaAdd} onChange={(e) => setBuscaAdd(e.target.value)} />
            <div className="border rounded-lg max-h-64 overflow-y-auto divide-y">
              {disponiveisFiltrados.length === 0 ? (
                <p className="text-xs text-gray-400 p-3 text-center">Nenhum membro disponível</p>
              ) : disponiveisFiltrados.map((m) => {
                const checked = selAdd.has(m.id);
                return (
                  <label key={m.id} className="flex items-center gap-2 p-2 cursor-pointer hover:bg-bg-soft">
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => {
                        setSelAdd((s) => {
                          const n = new Set(s);
                          if (n.has(m.id)) n.delete(m.id); else n.add(m.id);
                          return n;
                        });
                      }}
                    />
                    <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">
                      {iniciais(m.nome)}
                    </div>
                    <span className="text-sm">{m.nome}</span>
                  </label>
                );
              })}
            </div>
            <Button onClick={handleAdicionarMembros} disabled={selAdd.size === 0} className="w-full">
              Adicionar {selAdd.size > 0 ? `(${selAdd.size})` : ""}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Modal criar grupo */}
      <CreateGrupoDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={() => { setCreating(false); load(); }}
      />
    </div>
  );
}

function CreateGrupoDialog({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const [nome, setNome] = useState("");
  const [descricao, setDescricao] = useState("");
  const [busca, setBusca] = useState("");
  const [membros, setMembros] = useState<MembroBasic[]>([]);
  const [selecionados, setSelecionados] = useState<Set<string>>(new Set());
  const [lideres, setLideres] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setNome(""); setDescricao(""); setBusca(""); setSelecionados(new Set()); setLideres(new Set());
    supabase
      .from("users")
      .select("id, nome")
      .eq("status_aprovacao", "aprovado")
      .order("nome")
      .then(({ data, error }) => {
        if (error) { console.log("[CreateGrupo] erro:", error); return; }
        setMembros((data ?? []) as MembroBasic[]);
      });
  }, [open]);

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return membros;
    return membros.filter((m) => m.nome.toLowerCase().includes(q));
  }, [busca, membros]);

  const toggleSel = (id: string) => {
    setSelecionados((s) => {
      const n = new Set(s);
      if (n.has(id)) { n.delete(id); setLideres((l) => { const nl = new Set(l); nl.delete(id); return nl; }); }
      else n.add(id);
      return n;
    });
  };

  const toggleLider = (id: string) => {
    setLideres((l) => {
      const n = new Set(l);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  };

  const criar = async () => {
    if (!nome.trim()) { toast.error("Informe o nome do grupo"); return; }
    setSaving(true);
    const { data: g, error } = await supabase
      .from("grupos")
      .insert({ nome: nome.trim(), descricao: descricao.trim() || null })
      .select("id")
      .single();
    if (error || !g) {
      console.log("[CreateGrupo] insert erro:", error);
      toast.error(error?.message ?? "Erro ao criar grupo");
      setSaving(false);
      return;
    }
    if (selecionados.size > 0) {
      const rows = Array.from(selecionados).map((uid) => ({
        grupo_id: g.id,
        user_id: uid,
        e_lider: lideres.has(uid),
      }));
      const { error: e2 } = await supabase.from("membros_grupos").insert(rows);
      if (e2) {
        console.log("[CreateGrupo] membros erro:", e2);
        toast.error("Grupo criado, mas erro ao adicionar membros");
        setSaving(false);
        onCreated();
        return;
      }
    }
    toast.success("Grupo criado com sucesso!");
    setSaving(false);
    onCreated();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-primary">Criar Grupo</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Nome do Grupo</Label>
            <Input value={nome} onChange={(e) => setNome(e.target.value)} />
          </div>
          <div>
            <Label>Descrição</Label>
            <Textarea value={descricao} onChange={(e) => setDescricao(e.target.value)} rows={2} />
          </div>
          <div>
            <Label>Membros</Label>
            <Input
              placeholder="Buscar membros..."
              value={busca}
              onChange={(e) => setBusca(e.target.value)}
              className="mb-2"
            />
            <div className="border rounded-lg max-h-48 overflow-y-auto divide-y">
              {filtrados.map((m) => {
                const checked = selecionados.has(m.id);
                return (
                  <div key={m.id} className="flex items-center gap-2 p-2">
                    <Checkbox checked={checked} onCheckedChange={() => toggleSel(m.id)} />
                    <span className="flex-1 text-sm">{m.nome}</span>
                    {checked && (
                      <label className="flex items-center gap-1 text-xs text-primary">
                        <Checkbox
                          checked={lideres.has(m.id)}
                          onCheckedChange={() => toggleLider(m.id)}
                        />
                        Líder
                      </label>
                    )}
                  </div>
                );
              })}
              {filtrados.length === 0 && (
                <p className="text-xs text-gray-400 p-2 text-center">Nenhum membro</p>
              )}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button onClick={criar} disabled={saving}>{saving ? "Criando..." : "Criar Grupo"}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
