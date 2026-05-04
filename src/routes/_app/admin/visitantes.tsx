import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Plus, Pencil, Trash2, Search, UserPlus } from "lucide-react";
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

export const Route = createFileRoute("/_app/admin/visitantes")({
  component: AdminVisitantesPage,
});

type Visitante = {
  id: string;
  nome: string;
  telefone: string | null;
  data_visita: string;
  observacoes: string | null;
  indicado_por_id: string | null;
  registrado_por_id: string | null;
  created_at: string | null;
};

type Editor = {
  id?: string;
  nome: string;
  telefone: string;
  data_visita: string;
  observacoes: string;
};

function formatDate(d: string) {
  try {
    const [y, m, day] = d.split("-");
    return `${day}/${m}/${y}`;
  } catch {
    return d;
  }
}

function AdminVisitantesPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { isAdmin, loading, profile } = useAuth();
  const [search, setSearch] = useState("");
  const [editor, setEditor] = useState<Editor | null>(null);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    if (!loading && !isAdmin) {
      toast.error("Acesso restrito a administradores");
      navigate({ to: "/" });
    }
  }, [loading, isAdmin, navigate]);

  const { data: visitantes = [], isLoading } = useQuery<Visitante[]>({
    queryKey: ["admin", "visitantes"],
    enabled: isAdmin,
    staleTime: 30_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("visitantes")
        .select("id, nome, telefone, data_visita, observacoes, indicado_por_id, registrado_por_id, created_at")
        .order("data_visita", { ascending: false });
      if (error) throw error;
      return (data as Visitante[]) ?? [];
    },
  });

  const filtrados = useMemo(
    () => visitantes.filter((v) => v.nome.toLowerCase().includes(search.toLowerCase())),
    [visitantes, search],
  );

  const today = new Date().toISOString().split("T")[0];

  const novo = () =>
    setEditor({ nome: "", telefone: "", data_visita: today, observacoes: "" });

  const editar = (v: Visitante) =>
    setEditor({
      id: v.id,
      nome: v.nome,
      telefone: v.telefone ?? "",
      data_visita: v.data_visita,
      observacoes: v.observacoes ?? "",
    });

  const salvar = async () => {
    if (!editor || !editor.nome.trim()) {
      toast.error("Informe o nome do visitante");
      return;
    }
    setSalvando(true);
    try {
      if (editor.id) {
        const { error } = await supabase
          .from("visitantes")
          .update({
            nome: editor.nome,
            telefone: editor.telefone || null,
            data_visita: editor.data_visita,
            observacoes: editor.observacoes || null,
          })
          .eq("id", editor.id);
        if (error) throw error;
        toast.success("Visitante atualizado!");
      } else {
        const { error } = await supabase.from("visitantes").insert({
          nome: editor.nome,
          telefone: editor.telefone || null,
          data_visita: editor.data_visita,
          observacoes: editor.observacoes || null,
          registrado_por_id: profile?.id ?? null,
        });
        if (error) throw error;
        toast.success("Visitante registrado!");
      }
      qc.invalidateQueries({ queryKey: ["admin", "visitantes"] });
      setEditor(null);
    } catch (e) {
      console.error("[Visitantes]", e);
      toast.error("Erro ao salvar");
    } finally {
      setSalvando(false);
    }
  };

  const remover = async (id: string) => {
    if (!confirm("Remover este visitante?")) return;
    const { error } = await supabase.from("visitantes").delete().eq("id", id);
    if (error) {
      toast.error("Erro ao remover");
      return;
    }
    toast.success("Removido");
    qc.invalidateQueries({ queryKey: ["admin", "visitantes"] });
  };

  if (loading || !isAdmin) {
    return (
      <div className="p-4 pt-20 pb-24">
        <Skeleton className="h-8 w-48 mb-4" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg-soft p-4 pt-20 pb-24 animate-in fade-in duration-300">
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => navigate({ to: "/admin" })}
          className="p-2 rounded-lg hover:bg-background transition-all active:scale-95"
          aria-label="Voltar"
        >
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-primary">Visitantes</h1>
          <p className="text-sm text-muted-foreground">{visitantes.length} registrados</p>
        </div>
        <Button size="sm" onClick={novo}>
          <Plus className="w-4 h-4 mr-1" /> Novo
        </Button>
      </div>

      <div className="relative mb-4">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar visitante..."
          className="pl-10 bg-background"
        />
      </div>

      {isLoading ? (
        <Skeleton className="h-32 w-full" />
      ) : filtrados.length === 0 ? (
        <div className="bg-background rounded-xl shadow-sm p-8 text-center">
          <UserPlus className="w-12 h-12 text-primary/40 mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">Nenhum visitante registrado</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {filtrados.map((v) => (
            <li key={v.id} className="bg-background rounded-xl shadow-sm p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-foreground truncate">{v.nome}</p>
                  {v.telefone && (
                    <p className="text-xs text-muted-foreground">{v.telefone}</p>
                  )}
                  <p className="text-[11px] text-muted-foreground mt-1">
                    Visitou em {formatDate(v.data_visita)}
                  </p>
                  {v.observacoes && (
                    <p className="text-xs text-foreground mt-2 line-clamp-2">{v.observacoes}</p>
                  )}
                </div>
              </div>
              <div className="flex gap-2 mt-3 pt-3 border-t border-border">
                <Button size="sm" variant="outline" onClick={() => editar(v)}>
                  <Pencil className="w-3 h-3 mr-1" /> Editar
                </Button>
                <Button size="sm" variant="outline" onClick={() => remover(v.id)}>
                  <Trash2 className="w-3 h-3 mr-1 text-red-600" /> Remover
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!editor} onOpenChange={(o) => !o && setEditor(null)}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editor?.id ? "Editar Visitante" : "Novo Visitante"}</DialogTitle>
          </DialogHeader>
          {editor && (
            <div className="space-y-3">
              <div>
                <Label>Nome *</Label>
                <Input
                  value={editor.nome}
                  onChange={(e) => setEditor({ ...editor, nome: e.target.value })}
                />
              </div>
              <div>
                <Label>Telefone</Label>
                <Input
                  value={editor.telefone}
                  onChange={(e) => setEditor({ ...editor, telefone: e.target.value })}
                  placeholder="(00) 00000-0000"
                />
              </div>
              <div>
                <Label>Data da visita</Label>
                <Input
                  type="date"
                  value={editor.data_visita}
                  onChange={(e) => setEditor({ ...editor, data_visita: e.target.value })}
                />
              </div>
              <div>
                <Label>Observações</Label>
                <Textarea
                  rows={4}
                  value={editor.observacoes}
                  onChange={(e) => setEditor({ ...editor, observacoes: e.target.value })}
                  placeholder="Quem trouxe, interesses, contato futuro..."
                />
              </div>
              <Button onClick={salvar} disabled={salvando} className="w-full">
                {salvando ? "Salvando..." : "Salvar"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
