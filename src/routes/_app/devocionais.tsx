import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Plus, Sun, Trash2, Pencil } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/_app/devocionais")({
  component: DevocionaisPage,
});

type Devocional = {
  id: string;
  titulo: string;
  data: string;
  texto: string;
  autor_id: string | null;
  users?: { nome: string } | null;
};

function formatDate(d: string) {
  try {
    const [y, m, day] = d.split("-");
    return `${day}/${m}/${y}`;
  } catch {
    return d;
  }
}

function DevocionaisPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { isAdmin, profile } = useAuth();
  const [aberto, setAberto] = useState<Devocional | null>(null);
  const [editor, setEditor] = useState<{ id?: string; titulo: string; data: string; texto: string } | null>(null);
  const [salvando, setSalvando] = useState(false);

  const { data: devocionais = [], isLoading } = useQuery<Devocional[]>({
    queryKey: ["devocionais"],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("devocionais")
        .select("id, titulo, data, texto, autor_id, users:autor_id(nome)")
        .order("data", { ascending: false });
      if (error) throw error;
      return (data as unknown as Devocional[]) ?? [];
    },
  });

  const salvar = async () => {
    if (!editor || !editor.titulo.trim() || !editor.texto.trim()) {
      toast.error("Preencha título e texto");
      return;
    }
    setSalvando(true);
    try {
      if (editor.id) {
        const { error } = await supabase
          .from("devocionais")
          .update({ titulo: editor.titulo, data: editor.data, texto: editor.texto })
          .eq("id", editor.id);
        if (error) throw error;
        toast.success("Devocional atualizado!");
      } else {
        const { error } = await supabase.from("devocionais").insert({
          titulo: editor.titulo,
          data: editor.data,
          texto: editor.texto,
          autor_id: profile?.id ?? null,
        });
        if (error) throw error;
        toast.success("Devocional publicado!");
      }
      qc.invalidateQueries({ queryKey: ["devocionais"] });
      setEditor(null);
    } catch (e) {
      console.error("[Devocionais]", e);
      toast.error("Erro ao salvar");
    } finally {
      setSalvando(false);
    }
  };

  const remover = async (id: string) => {
    if (!confirm("Remover este devocional?")) return;
    const { error } = await supabase.from("devocionais").delete().eq("id", id);
    if (error) {
      toast.error("Erro ao remover");
      return;
    }
    toast.success("Removido");
    qc.invalidateQueries({ queryKey: ["devocionais"] });
  };

  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="min-h-screen bg-bg-soft p-4 pt-20 pb-24">
      <div className="flex items-center gap-3 mb-6">
        <button
          onClick={() => navigate({ to: "/" })}
          className="p-2 rounded-lg hover:bg-background transition-all active:scale-95"
          aria-label="Voltar"
        >
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </button>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-primary">Devocional Diário</h1>
          <p className="text-sm text-muted-foreground">Reflexões para o dia</p>
        </div>
        {isAdmin && (
          <Button size="sm" onClick={() => setEditor({ titulo: "", data: today, texto: "" })}>
            <Plus className="w-4 h-4 mr-1" /> Novo
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : devocionais.length === 0 ? (
        <div className="bg-background rounded-xl shadow-sm p-8 text-center">
          <Sun className="w-12 h-12 text-primary/40 mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">Nenhum devocional publicado ainda</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {devocionais.map((d) => (
            <li
              key={d.id}
              className="bg-background rounded-xl shadow-sm p-4 hover:shadow-md transition-all"
            >
              <button onClick={() => setAberto(d)} className="text-left w-full">
                <span className="inline-block bg-primary/10 text-primary text-[11px] font-bold rounded-md px-2 py-0.5 mb-2">
                  {formatDate(d.data)}
                </span>
                <p className="font-semibold text-foreground">{d.titulo}</p>
                <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{d.texto}</p>
                {d.users?.nome && (
                  <p className="text-[11px] text-muted-foreground mt-2">por {d.users.nome}</p>
                )}
              </button>
              {isAdmin && (
                <div className="flex gap-2 mt-3 pt-3 border-t border-border">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditor({ id: d.id, titulo: d.titulo, data: d.data, texto: d.texto })}
                  >
                    <Pencil className="w-3 h-3 mr-1" /> Editar
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => remover(d.id)}>
                    <Trash2 className="w-3 h-3 mr-1 text-red-600" /> Remover
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!aberto} onOpenChange={(o) => !o && setAberto(null)}>
        <DialogContent className="max-w-md max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{aberto?.titulo}</DialogTitle>
          </DialogHeader>
          {aberto && (
            <>
              <p className="text-xs text-muted-foreground">{formatDate(aberto.data)}</p>
              <p className="text-sm whitespace-pre-wrap text-foreground mt-2">{aberto.texto}</p>
            </>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={!!editor} onOpenChange={(o) => !o && setEditor(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editor?.id ? "Editar Devocional" : "Novo Devocional"}</DialogTitle>
          </DialogHeader>
          {editor && (
            <div className="space-y-3">
              <div>
                <Label>Título</Label>
                <Input
                  value={editor.titulo}
                  onChange={(e) => setEditor({ ...editor, titulo: e.target.value })}
                />
              </div>
              <div>
                <Label>Data</Label>
                <Input
                  type="date"
                  value={editor.data}
                  onChange={(e) => setEditor({ ...editor, data: e.target.value })}
                />
              </div>
              <div>
                <Label>Texto</Label>
                <Textarea
                  rows={10}
                  value={editor.texto}
                  onChange={(e) => setEditor({ ...editor, texto: e.target.value })}
                />
              </div>
              <Button onClick={salvar} disabled={salvando} className="w-full">
                {salvando ? "Salvando..." : "Publicar"}
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
