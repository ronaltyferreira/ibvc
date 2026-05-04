import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Plus, BookMarked, Trash2, Pencil } from "lucide-react";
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

export const Route = createFileRoute("/_app/estudos")({
  component: EstudosPage,
});

type Estudo = {
  id: string;
  titulo: string;
  texto: string;
  autor_id: string | null;
  created_at: string | null;
  users?: { nome: string } | null;
};

function EstudosPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { isAdmin, profile } = useAuth();
  const [aberto, setAberto] = useState<Estudo | null>(null);
  const [editor, setEditor] = useState<{ id?: string; titulo: string; texto: string } | null>(null);
  const [salvando, setSalvando] = useState(false);

  const { data: estudos = [], isLoading } = useQuery<Estudo[]>({
    queryKey: ["estudos_biblicos"],
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("estudos_biblicos")
        .select("id, titulo, texto, autor_id, created_at, users:autor_id(nome)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data as unknown as Estudo[]) ?? [];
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
          .from("estudos_biblicos")
          .update({ titulo: editor.titulo, texto: editor.texto })
          .eq("id", editor.id);
        if (error) throw error;
        toast.success("Estudo atualizado!");
      } else {
        const { error } = await supabase.from("estudos_biblicos").insert({
          titulo: editor.titulo,
          texto: editor.texto,
          autor_id: profile?.id ?? null,
        });
        if (error) throw error;
        toast.success("Estudo publicado!");
      }
      qc.invalidateQueries({ queryKey: ["estudos_biblicos"] });
      setEditor(null);
    } catch (e) {
      console.error("[Estudos]", e);
      toast.error("Erro ao salvar");
    } finally {
      setSalvando(false);
    }
  };

  const remover = async (id: string) => {
    if (!confirm("Remover este estudo?")) return;
    const { error } = await supabase.from("estudos_biblicos").delete().eq("id", id);
    if (error) {
      toast.error("Erro ao remover");
      return;
    }
    toast.success("Removido");
    qc.invalidateQueries({ queryKey: ["estudos_biblicos"] });
  };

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
          <h1 className="text-xl font-bold text-primary">Estudos Bíblicos</h1>
          <p className="text-sm text-muted-foreground">Aprofunde-se na Palavra</p>
        </div>
        {isAdmin && (
          <Button size="sm" onClick={() => setEditor({ titulo: "", texto: "" })}>
            <Plus className="w-4 h-4 mr-1" /> Novo
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : estudos.length === 0 ? (
        <div className="bg-background rounded-xl shadow-sm p-8 text-center">
          <BookMarked className="w-12 h-12 text-primary/40 mx-auto mb-2" />
          <p className="text-sm text-muted-foreground">Nenhum estudo publicado ainda</p>
        </div>
      ) : (
        <ul className="space-y-3">
          {estudos.map((e) => (
            <li
              key={e.id}
              className="bg-background rounded-xl shadow-sm p-4 hover:shadow-md transition-all"
            >
              <button onClick={() => setAberto(e)} className="text-left w-full">
                <p className="font-semibold text-foreground">{e.titulo}</p>
                <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{e.texto}</p>
                {e.users?.nome && (
                  <p className="text-[11px] text-muted-foreground mt-2">por {e.users.nome}</p>
                )}
              </button>
              {isAdmin && (
                <div className="flex gap-2 mt-3 pt-3 border-t border-border">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setEditor({ id: e.id, titulo: e.titulo, texto: e.texto })}
                  >
                    <Pencil className="w-3 h-3 mr-1" /> Editar
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => remover(e.id)}>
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
          <p className="text-sm whitespace-pre-wrap text-foreground">{aberto?.texto}</p>
        </DialogContent>
      </Dialog>

      <Dialog open={!!editor} onOpenChange={(o) => !o && setEditor(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{editor?.id ? "Editar Estudo" : "Novo Estudo"}</DialogTitle>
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
