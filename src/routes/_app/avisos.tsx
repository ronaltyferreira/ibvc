import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Plus } from "lucide-react";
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export const Route = createFileRoute("/_app/avisos")({
  component: AvisosPage,
});

type AvisoGeral = {
  id: string;
  titulo: string;
  mensagem: string;
  created_at: string | null;
  users: { nome: string } | null;
};
type AvisoGrupo = AvisoGeral & {
  grupo_id: string | null;
  grupos: { nome: string } | null;
};
type Grupo = { id: string; nome: string; e_lider: boolean };

function fmt(iso: string | null) {
  if (!iso) return "";
  const d = new Date(iso);
  return d.toLocaleDateString("pt-BR") + " " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function AvisosPage() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const [tab, setTab] = useState<"gerais" | "grupos">("gerais");
  const [fabOpen, setFabOpen] = useState(false);

  const { data: avisosData, isLoading: loadingAvisos } = useQuery({
    queryKey: ["avisos", "page", user?.id],
    enabled: !!user,
    staleTime: 30_000,
    queryFn: async () => {
      console.log("[AvisosPage] carregando...");
      const [gerais, leituras, membros] = await Promise.all([
        supabase
          .from("avisos_gerais")
          .select("id, titulo, mensagem, created_at, users:autor_id(nome)")
          .order("created_at", { ascending: false }),
        supabase.from("leituras_avisos").select("aviso_id").eq("user_id", user!.id).eq("lido", true),
        supabase
          .from("membros_grupos")
          .select("grupo_id, e_lider, grupos:grupo_id(id, nome)")
          .eq("user_id", user!.id),
      ]);

      const avisosGerais = (gerais.data ?? []) as unknown as AvisoGeral[];
      const lidos = new Set((leituras.data ?? []).map((l) => l.aviso_id));
      const meusGrupos: Grupo[] = (membros.data ?? [])
        .map((m) => {
          const g = m.grupos as { id: string; nome: string } | null;
          return g ? { id: g.id, nome: g.nome, e_lider: !!m.e_lider } : null;
        })
        .filter((g): g is Grupo => g !== null);

      let avisosGrupos: AvisoGrupo[] = [];
      if (meusGrupos.length > 0) {
        const ids = meusGrupos.map((g) => g.id);
        const ag = await supabase
          .from("avisos_grupos")
          .select("id, titulo, mensagem, created_at, grupo_id, users:autor_id(nome), grupos:grupo_id(nome)")
          .in("grupo_id", ids)
          .order("created_at", { ascending: false });
        avisosGrupos = (ag.data ?? []) as unknown as AvisoGrupo[];
      }

      return { avisosGerais, avisosGrupos, meusGrupos, lidos };
    },
  });

  const avisosGerais = avisosData?.avisosGerais ?? [];
  const avisosGrupos = avisosData?.avisosGrupos ?? [];
  const meusGrupos = avisosData?.meusGrupos ?? [];
  const [lidosLocal, setLidosLocal] = useState<Set<string>>(new Set());
  const lidos = useMemo(() => {
    const base = avisosData?.lidos ?? new Set<string>();
    if (lidosLocal.size === 0) return base;
    const merged = new Set(base);
    lidosLocal.forEach((id) => merged.add(id));
    return merged;
  }, [avisosData, lidosLocal]);
  const loading = loadingAvisos;
  const ehLider = useMemo(() => meusGrupos.some((g) => g.e_lider), [meusGrupos]);

  const reload = () => {
    qc.invalidateQueries({ queryKey: ["avisos"] });
  };

  const marcarLido = async (avisoId: string) => {
    if (!user || lidos.has(avisoId)) return;
    setLidosLocal((prev: Set<string>) => new Set(prev).add(avisoId));
    await supabase
      .from("leituras_avisos")
      .upsert({ user_id: user.id, aviso_id: avisoId, lido: true });
  };

  const naoLidos = avisosGerais.filter((a) => !lidos.has(a.id)).length;

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-primary">Avisos</h1>

      {/* Tabs */}
      <div className="flex bg-gray-100 rounded-lg p-1">
        {(["gerais", "grupos"] as const).map((t) => {
          const active = tab === t;
          const label = t === "gerais" ? "Avisos Gerais" : "Meus Grupos";
          return (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-sm font-medium rounded-md transition ${
                active ? "bg-white text-primary shadow-sm" : "text-gray-600"
              }`}
            >
              {label}
              {t === "gerais" && naoLidos > 0 && (
                <span className="bg-secondary text-white text-xs rounded-full px-1.5 min-w-[20px] text-center">
                  {naoLidos}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : tab === "gerais" ? (
        avisosGerais.length === 0 ? (
          <p className="text-gray-400 italic text-center py-8">Nenhum aviso geral</p>
        ) : (
          <ul className="space-y-3">
            {avisosGerais.map((a) => {
              const lido = lidos.has(a.id);
              return (
                <li
                  key={a.id}
                  onClick={() => marcarLido(a.id)}
                  className="bg-white rounded-xl shadow-sm p-4 cursor-pointer relative"
                >
                  {!lido && (
                    <span className="absolute top-3 right-3 h-2.5 w-2.5 bg-secondary rounded-full" />
                  )}
                  <h3 className="font-bold text-foreground pr-6">{a.titulo}</h3>
                  <p className="text-sm text-gray-700 mt-1">{a.mensagem}</p>
                  <div className="flex justify-between mt-2 text-[11px] text-gray-400">
                    <span>{a.users?.nome ?? "—"}</span>
                    <span>{fmt(a.created_at)}</span>
                  </div>
                </li>
              );
            })}
          </ul>
        )
      ) : meusGrupos.length === 0 ? (
        <p className="text-gray-400 italic text-center py-8">Você não está em nenhum grupo</p>
      ) : avisosGrupos.length === 0 ? (
        <p className="text-gray-400 italic text-center py-8">Nenhum aviso nos seus grupos</p>
      ) : (
        <ul className="space-y-3">
          {avisosGrupos.map((a) => (
            <li key={a.id} className="bg-white rounded-xl shadow-sm p-4">
              <span className="inline-block bg-primary text-white text-[10px] font-bold rounded-full px-2 py-0.5 mb-2">
                {a.grupos?.nome ?? "Grupo"}
              </span>
              <h3 className="font-bold text-foreground">{a.titulo}</h3>
              <p className="text-sm text-gray-700 mt-1">{a.mensagem}</p>
              <div className="flex justify-between mt-2 text-[11px] text-gray-400">
                <span>{a.users?.nome ?? "—"}</span>
                <span>{fmt(a.created_at)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* FAB para líderes */}
      {tab === "grupos" && ehLider && (
        <button
          onClick={() => setFabOpen(true)}
          aria-label="Novo aviso"
          className="fixed bottom-24 right-4 bg-primary text-white rounded-full w-14 h-14 flex items-center justify-center shadow-lg active:scale-95 transition"
        >
          <Plus className="h-6 w-6" />
        </button>
      )}

      <NovoAvisoModal
        open={fabOpen}
        onOpenChange={setFabOpen}
        grupos={meusGrupos.filter((g) => g.e_lider)}
        autorId={user?.id ?? ""}
        onCreated={reload}
      />
    </div>
  );
}

function NovoAvisoModal({
  open,
  onOpenChange,
  grupos,
  autorId,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  grupos: Grupo[];
  autorId: string;
  onCreated: () => void;
}) {
  const [grupoId, setGrupoId] = useState("");
  const [titulo, setTitulo] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    if (!grupoId || !titulo.trim() || !mensagem.trim()) {
      toast.error("Preencha todos os campos");
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("avisos_grupos").insert({
      grupo_id: grupoId,
      titulo: titulo.trim(),
      mensagem: mensagem.trim(),
      autor_id: autorId,
    });
    setSaving(false);
    if (error) {
      console.log("[AvisosPage] erro insert:", error);
      toast.error(error.message);
      return;
    }
    toast.success("Aviso publicado!");
    setTitulo("");
    setMensagem("");
    setGrupoId("");
    onOpenChange(false);
    onCreated();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Novo aviso de grupo</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Grupo</Label>
            <Select value={grupoId} onValueChange={setGrupoId}>
              <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
              <SelectContent>
                {grupos.map((g) => (
                  <SelectItem key={g.id} value={g.id}>{g.nome}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Título</Label>
            <Input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={120} />
          </div>
          <div>
            <Label>Mensagem</Label>
            <Textarea value={mensagem} onChange={(e) => setMensagem(e.target.value)} rows={4} />
          </div>
          <Button onClick={submit} disabled={saving} className="w-full">
            {saving ? "Enviando..." : "Enviar"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
