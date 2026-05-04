import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronRight, Mail, Phone, MapPin, Heart, Calendar, Clock, Check, X } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export const Route = createFileRoute("/_app/membros")({
  component: MembrosPage,
});

type Membro = {
  id: string;
  nome: string;
  email: string;
  telefone: string | null;
  foto_url: string | null;
  tipo: string | null;
  estado_civil: string | null;
  endereco: string | null;
  data_nascimento: string | null;
};

type Pendente = {
  id: string;
  nome: string;
  email: string;
  telefone: string | null;
  created_at: string | null;
};

function iniciais(nome: string) {
  return nome.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

function MembrosPage() {
  const { isAdmin } = useAuth();
  const qc = useQueryClient();
  const [mostrandoPendentes, setMostrandoPendentes] = useState(false);
  const [busca, setBusca] = useState("");
  const [sel, setSel] = useState<Membro | null>(null);
  const [editing, setEditing] = useState(false);

  const { data: membros = [], isLoading: loadingMembros } = useQuery<Membro[]>({
    queryKey: ["membros", "aprovados"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("users")
        .select("id, nome, email, telefone, foto_url, tipo, estado_civil, endereco, data_nascimento")
        .eq("status_aprovacao", "aprovado")
        .order("nome");
      if (error) {
        console.log("[MembrosPage] erro:", error);
        toast.error("Erro ao carregar membros");
        throw error;
      }
      return (data ?? []) as Membro[];
    },
    staleTime: 2 * 60_000,
  });

  const { data: pendentes = [] } = useQuery<Pendente[]>({
    queryKey: ["membros", "pendentes"],
    enabled: isAdmin,
    queryFn: async () => {
      const { data } = await supabase
        .from("users")
        .select("id, nome, email, telefone, created_at")
        .eq("status_aprovacao", "pendente")
        .order("created_at", { ascending: false });
      return (data ?? []) as Pendente[];
    },
    staleTime: 30_000,
  });

  const loading = loadingMembros;
  const reload = () => {
    qc.invalidateQueries({ queryKey: ["membros"] });
  };

  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    if (!q) return membros;
    return membros.filter(
      (m) => m.nome.toLowerCase().includes(q) || (m.telefone ?? "").includes(q),
    );
  }, [busca, membros]);

  const aprovarPendente = async (p: Pendente) => {
    const { error } = await supabase.from("users").update({ status_aprovacao: "aprovado" }).eq("id", p.id);
    if (error) { toast.error(error.message); return; }
    toast.success(`${p.nome} aprovado!`);
    reload();
  };

  const recusarPendente = async (p: Pendente) => {
    const { error } = await supabase.from("users").update({ status_aprovacao: "rejeitado" }).eq("id", p.id);
    if (error) { toast.error(error.message); return; }
    toast.success(`${p.nome} recusado!`);
    reload();
  };

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold text-primary">Membros</h1>

      {isAdmin && (
        <button
          onClick={() => setMostrandoPendentes((v) => !v)}
          className={`text-sm font-medium px-3 py-1.5 rounded-lg inline-flex items-center gap-1 ${
            mostrandoPendentes ? "bg-secondary text-secondary-foreground" : "bg-secondary/10 text-secondary"
          }`}
        >
          <Clock className="h-4 w-4" />
          {mostrandoPendentes ? "Voltar aos membros" : `Pendentes (${pendentes.length})`}
        </button>
      )}

      {!mostrandoPendentes && (
        <Input
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="🔍 Buscar membros..."
          className="w-full p-3 bg-gray-100 rounded-xl border-0"
        />
      )}

      {loading ? (
        <div className="space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : mostrandoPendentes ? (
        pendentes.length === 0 ? (
          <p className="text-gray-400 italic text-center py-8">Nenhum membro pendente</p>
        ) : (
          <ul className="space-y-2">
            {pendentes.map((p) => (
              <li key={p.id} className="bg-white rounded-xl shadow-sm p-3">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-full bg-secondary/10 flex items-center justify-center text-secondary font-bold">
                    {iniciais(p.nome)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-foreground truncate">{p.nome}</p>
                    <p className="text-xs text-gray-500 truncate">{p.email}</p>
                    {p.telefone && <p className="text-xs text-gray-500 truncate">{p.telefone}</p>}
                    {p.created_at && (
                      <p className="text-[10px] text-gray-400">
                        {new Date(p.created_at).toLocaleDateString("pt-BR")}
                      </p>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-3">
                  <Button size="sm" onClick={() => aprovarPendente(p)} className="bg-green-600 hover:bg-green-700">
                    <Check className="h-4 w-4 mr-1" /> Aprovar
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => recusarPendente(p)} className="text-red-600 border-red-200 hover:bg-red-50">
                    <X className="h-4 w-4 mr-1" /> Recusar
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        )
      ) : filtrados.length === 0 ? (
        <p className="text-gray-400 italic text-center py-8">Nenhum membro encontrado</p>
      ) : (
        <ul className="space-y-2">
          {filtrados.map((m) => (
            <li
              key={m.id}
              onClick={() => setSel(m)}
              className="bg-white rounded-xl shadow-sm p-3 flex items-center gap-3 cursor-pointer active:bg-gray-50 transition-colors"
            >
              {m.foto_url ? (
                <img
                  src={m.foto_url}
                  alt={m.nome}
                  loading="lazy"
                  className="h-12 w-12 rounded-full object-cover shrink-0"
                  onError={(e) => {
                    const target = e.currentTarget;
                    target.style.display = "none";
                    const parent = target.parentElement;
                    if (parent && !parent.querySelector(".avatar-fallback")) {
                      const div = document.createElement("div");
                      div.className =
                        "avatar-fallback h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold shrink-0";
                      div.textContent = iniciais(m.nome);
                      parent.insertBefore(div, target);
                    }
                  }}
                />
              ) : (
                <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold shrink-0">
                  {iniciais(m.nome)}
                </div>
              )}
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-foreground truncate">{m.nome}</p>
                <p className="text-xs text-gray-500 truncate">{isAdmin ? (m.email) : (m.telefone || "---")}</p>
              </div>
              <ChevronRight className="h-5 w-5 text-gray-300" />
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!sel} onOpenChange={(o) => { if (!o) { setSel(null); setEditing(false); } }}>
        <DialogContent className="max-w-md">
          {sel && !editing && (
            <>
              <DialogHeader>
                <DialogTitle className="text-primary">{sel.nome}</DialogTitle>
              </DialogHeader>
              <div className="flex flex-col items-center -mt-2 mb-3">
                {sel.foto_url ? (
                  <img
                    src={sel.foto_url}
                    alt={sel.nome}
                    className="h-20 w-20 rounded-full object-cover"
                  />
                ) : (
                  <div className="h-20 w-20 rounded-full bg-primary/10 flex items-center justify-center text-primary text-2xl font-bold">
                    {iniciais(sel.nome)}
                  </div>
                )}
                <span className="mt-2 text-xs uppercase tracking-wide text-gray-500">{sel.tipo}</span>
              </div>
              <div className="space-y-2 text-sm">
                {sel.telefone && <Row icon={<Phone className="h-4 w-4" />} label={sel.telefone} />}
                {sel.data_nascimento && (
                  <Row icon={<Calendar className="h-4 w-4" />} label={new Date(sel.data_nascimento).toLocaleDateString("pt-BR")} />
                )}
                {isAdmin && (
                  <>
                    <Row icon={<Mail className="h-4 w-4" />} label={sel.email} />
                    {sel.estado_civil && <Row icon={<Heart className="h-4 w-4" />} label={sel.estado_civil} />}
                    {sel.endereco && <Row icon={<MapPin className="h-4 w-4" />} label={sel.endereco} />}
                  </>
                )}
              </div>
              {isAdmin && (
                <>
                  <div className="mt-4 bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-800">
                    <p className="font-semibold mb-1">💡 Gerenciar Liderança</p>
                    <p>A liderança agora é definida por grupo. Vá em <strong>Grupos</strong> → toque no grupo → defina ou remova líderes.</p>
                  </div>
                  <div className="mt-3">
                    <Button variant="outline" className="w-full" onClick={() => setEditing(true)}>Editar dados</Button>
                  </div>
                </>
              )}
            </>
          )}
          {sel && editing && (
            <EditForm
              membro={sel}
              onCancel={() => setEditing(false)}
              onSaved={(updated) => {
                setSel(updated);
                setEditing(false);
                reload();
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Row({ icon, label }: { icon: React.ReactNode; label: string }) {
  return (
    <div className="flex items-center gap-3 text-text-light">
      {icon}
      <span className="break-words">{label}</span>
    </div>
  );
}

function EditForm({
  membro,
  onCancel,
  onSaved,
}: {
  membro: Membro;
  onCancel: () => void;
  onSaved: (m: Membro) => void;
}) {
  const [form, setForm] = useState(membro);
  const [saving, setSaving] = useState(false);

  const upd = (k: keyof Membro, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    setSaving(true);
    const { error } = await supabase
      .from("users")
      .update({
        nome: form.nome,
        telefone: form.telefone,
        endereco: form.endereco,
        estado_civil: form.estado_civil,
      })
      .eq("id", form.id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Atualizado");
    onSaved(form);
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Editar {membro.nome}</DialogTitle>
      </DialogHeader>
      <div className="space-y-3">
        <div><Label>Nome</Label><Input value={form.nome} onChange={(e) => upd("nome", e.target.value)} /></div>
        <div><Label>Telefone</Label><Input value={form.telefone ?? ""} onChange={(e) => upd("telefone", e.target.value)} /></div>
        <div><Label>Estado civil</Label><Input value={form.estado_civil ?? ""} onChange={(e) => upd("estado_civil", e.target.value)} /></div>
        <div><Label>Endereço</Label><Input value={form.endereco ?? ""} onChange={(e) => upd("endereco", e.target.value)} /></div>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="outline" onClick={onCancel}>Cancelar</Button>
          <Button onClick={save} disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
        </div>
      </div>
    </>
  );
}
