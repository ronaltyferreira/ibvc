import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Camera, LogOut, Pencil, Send } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { compressImage } from "@/lib/image-compress";
import { useAuth } from "@/contexts/AuthContext";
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
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_app/perfil")({
  component: PerfilPage,
});

const TIPOS_SOLIC = [
  "Pedido de Oração",
  "Aconselhamento",
  "Visita Pastoral",
  "Ajuda Financeira / Assistência Social",
  "Culto/Momento de Agradecimento",
];

const ESTADOS_CIVIS = ["Solteiro(a)", "Casado(a)", "Divorciado(a)", "Viúvo(a)"];

type FullProfile = {
  id: string;
  nome: string;
  email: string;
  telefone: string | null;
  data_nascimento: string | null;
  endereco: string | null;
  estado_civil: string | null;
  foto_url: string | null;
  tipo: string | null;
};

type GrupoBadge = { grupo_id: string; e_lider: boolean | null; nome: string };

type Solicitacao = {
  id: string;
  tipo: string;
  descricao: string;
  status: string | null;
  created_at: string | null;
};

function iniciais(nome: string) {
  return nome.split(" ").filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
}

function PerfilPage() {
  const { user, signOut, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [prof, setProf] = useState<FullProfile | null>(null);
  const [grupos, setGrupos] = useState<GrupoBadge[]>([]);
  const [solics, setSolics] = useState<Solicitacao[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [solicOpen, setSolicOpen] = useState(false);

  const load = async () => {
    if (!user) return;
    setLoading(true);
    const [{ data: p }, { data: g }, { data: s }] = await Promise.all([
      supabase
        .from("users")
        .select("id, nome, email, telefone, data_nascimento, endereco, estado_civil, foto_url, tipo")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("membros_grupos")
        .select("grupo_id, e_lider, grupos!inner(nome)")
        .eq("user_id", user.id),
      supabase
        .from("solicitacoes")
        .select("id, tipo, descricao, status, created_at")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false }),
    ]);
    setProf((p as FullProfile) ?? null);
    setGrupos(
      ((g ?? []) as Array<{ grupo_id: string; e_lider: boolean | null; grupos: { nome: string } | null }>)
        .map((r) => ({ grupo_id: r.grupo_id, e_lider: r.e_lider, nome: r.grupos?.nome ?? "?" })),
    );
    setSolics(((s ?? []) as Solicitacao[]));
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [user?.id]);

  const handleSignOut = async () => {
    if (!window.confirm("Tem certeza que deseja sair?")) return;
    await signOut();
    navigate({ to: "/login" });
  };

  if (loading || !prof) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-24 w-24 rounded-full mx-auto" />
        <Skeleton className="h-6 w-40 mx-auto" />
        <Skeleton className="h-32 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <div className="w-24 h-24 rounded-full bg-primary/20 mx-auto flex items-center justify-center overflow-hidden">
          {prof.foto_url ? (
            <img src={prof.foto_url} alt={prof.nome} className="w-full h-full object-cover" />
          ) : (
            <span className="text-3xl text-primary font-bold">{iniciais(prof.nome)}</span>
          )}
        </div>
        <h1 className="text-2xl font-bold text-foreground text-center mt-4">{prof.nome}</h1>
        <p className="text-sm text-gray-500 text-center">{prof.email}</p>
        {prof.telefone && (
          <p className="text-sm text-gray-500 text-center mb-2">{prof.telefone}</p>
        )}
      </div>

      <Button onClick={() => setEditing(true)} className="w-full">
        <Pencil className="h-4 w-4 mr-2" /> Editar Meus Dados
      </Button>

      <section>
        <h2 className="text-lg font-bold text-primary mb-3 mt-2">📋 Meus Grupos</h2>
        {grupos.length === 0 ? (
          <p className="text-gray-400 italic">Você não está em nenhum grupo</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {grupos.map((g) => (
              <span
                key={g.grupo_id}
                className="bg-primary/10 text-primary text-sm px-3 py-1 rounded-full inline-flex items-center"
              >
                {g.nome}
                {g.e_lider && (
                  <span className="bg-secondary/10 text-secondary text-xs ml-1 px-1.5 py-0.5 rounded-full">
                    Líder
                  </span>
                )}
              </span>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="text-lg font-bold text-primary mb-3 mt-2">📝 Fazer Solicitação</h2>
        <Button
          onClick={() => setSolicOpen(true)}
          variant="outline"
          className="w-full border-2 border-primary/30 text-primary"
        >
          <Send className="h-4 w-4 mr-2" /> Nova Solicitação
        </Button>
      </section>

      <section>
        <h2 className="text-lg font-bold text-primary mb-3 mt-2">📄 Minhas Solicitações</h2>
        {solics.length === 0 ? (
          <p className="text-gray-400 italic text-center py-6">Nenhuma solicitação enviada</p>
        ) : (
          <ul className="space-y-3">
            {solics.map((s) => (
              <li key={s.id} className="bg-white rounded-xl shadow-sm p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="bg-primary/10 text-primary text-xs font-medium px-2 py-0.5 rounded-full">
                    {s.tipo}
                  </span>
                  <StatusBadge status={s.status ?? "pendente"} />
                </div>
                <p className="text-sm text-foreground mt-2">{s.descricao}</p>
                {s.created_at && (
                  <p className="text-xs text-gray-400 mt-1">
                    {new Date(s.created_at).toLocaleString("pt-BR")}
                  </p>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <Button
        onClick={handleSignOut}
        variant="outline"
        className="w-full bg-red-50 border-red-200 text-red-600 hover:bg-red-100 hover:text-red-700 mt-4"
      >
        <LogOut className="h-4 w-4 mr-2" /> Sair
      </Button>

      <EditProfileDialog
        open={editing}
        prof={prof}
        onClose={() => setEditing(false)}
        onSaved={async () => {
          setEditing(false);
          await refreshProfile();
          load();
        }}
      />

      <NovaSolicDialog
        open={solicOpen}
        userId={user?.id ?? ""}
        onClose={() => setSolicOpen(false)}
        onSaved={() => {
          setSolicOpen(false);
          load();
        }}
      />
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    pendente: "bg-yellow-100 text-yellow-700",
    aprovado: "bg-green-100 text-green-700",
    aprovada: "bg-green-100 text-green-700",
    recusado: "bg-red-100 text-red-700",
    rejeitado: "bg-red-100 text-red-700",
  };
  const cls = map[status] ?? "bg-gray-100 text-gray-700";
  return <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${cls}`}>{status}</span>;
}

function EditProfileDialog({
  open,
  prof,
  onClose,
  onSaved,
}: {
  open: boolean;
  prof: FullProfile;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState(prof);
  const [saving, setSaving] = useState(false);
  const [previewFoto, setPreviewFoto] = useState<string | null>(prof.foto_url);
  const [uploadingFoto, setUploadingFoto] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setForm(prof);
      setPreviewFoto(prof.foto_url);
      setUploadError(null);
    }
  }, [open, prof]);

  const upd = <K extends keyof FullProfile>(k: K, v: FullProfile[K]) =>
    setForm((f) => ({ ...f, [k]: v }));

  const save = async () => {
    setSaving(true);
    const { error } = await supabase
      .from("users")
      .update({
        nome: form.nome,
        telefone: form.telefone,
        data_nascimento: form.data_nascimento,
        endereco: form.endereco,
        estado_civil: form.estado_civil,
      })
      .eq("id", form.id);
    setSaving(false);
    if (error) { toast.error(error.message); return; }
    toast.success("Dados atualizados!");
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-primary">Editar Dados</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          {/* Foto de perfil */}
          <div className="flex flex-col items-center mb-2">
            <div className="relative">
              {previewFoto ? (
                <img
                  src={previewFoto}
                  alt="Foto"
                  className="w-24 h-24 rounded-full object-cover border-4 border-primary/20"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-primary/20 flex items-center justify-center border-4 border-primary/20">
                  <Camera className="w-8 h-8 text-primary/50" />
                </div>
              )}
              <label className="absolute bottom-0 right-0 w-8 h-8 bg-primary text-primary-foreground rounded-full flex items-center justify-center cursor-pointer shadow-lg hover:bg-primary/90 transition-all">
                <Camera className="w-4 h-4" />
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={async (e) => {
                    const input = e.target;
                    const file = input.files?.[0];
                    if (!file) return;

                    if (!file.type.startsWith("image/")) {
                      toast.error("Selecione apenas imagens");
                      input.value = "";
                      return;
                    }
                    if (file.size > 10 * 1024 * 1024) {
                      toast.error("A foto deve ter no máximo 10MB");
                      input.value = "";
                      return;
                    }

                    setUploadingFoto(true);
                    setUploadError(null);
                    try {
                      // 1) Comprime para 200x200 JPEG (avatar leve, ~5-15KB)
                      const compressed = await compressImage(file, 200, 200, 0.7);
                      console.log(
                        "[UploadFoto] original:", (file.size / 1024).toFixed(1) + "KB",
                        "| comprimida:", (compressed.size / 1024).toFixed(1) + "KB",
                      );

                      // 2) Preview local com a imagem comprimida
                      setPreviewFoto(URL.createObjectURL(compressed));

                      // 3) Upload no bucket "avatares" — path DEVE começar com user.id
                      //    para satisfazer a RLS policy de INSERT (storage.objects).
                      const fileName = `${form.id}/avatar-${Date.now()}.jpg`;
                      const { error: upErr } = await supabase.storage
                        .from("avatares")
                        .upload(fileName, compressed, {
                          upsert: true,
                          contentType: "image/jpeg",
                          cacheControl: "3600",
                        });
                      if (upErr) throw upErr;

                      const { data: { publicUrl } } = supabase.storage
                        .from("avatares")
                        .getPublicUrl(fileName);

                      // 4) Atualiza users.foto_url (cache-bust com timestamp)
                      const finalUrl = `${publicUrl}?t=${Date.now()}`;
                      const { error: updErr } = await supabase
                        .from("users")
                        .update({ foto_url: finalUrl })
                        .eq("id", form.id);
                      if (updErr) throw updErr;

                      setForm((f) => ({ ...f, foto_url: finalUrl }));
                      setPreviewFoto(finalUrl);
                      toast.success("Foto atualizada!");
                    } catch (error) {
                      const err = error as { message?: string };
                      console.error("[Perfil] erro foto:", error);
                      const msg = err.message ?? "";
                      let friendly = "";
                      if (msg.includes("policy") || msg.includes("row-level") || msg.includes("permission")) {
                        friendly = "Erro de permissão. Faça logout e login novamente.";
                      } else if (msg.includes("bucket") || msg.includes("not found")) {
                        friendly = "Bucket de armazenamento não encontrado.";
                      } else if (msg.includes("Failed to fetch") || msg.includes("NetworkError")) {
                        friendly = "Erro de rede. Verifique sua conexão.";
                      } else {
                        friendly = "Erro ao atualizar foto: " + (msg || "desconhecido");
                      }
                      setUploadError(friendly);
                      toast.error(friendly);
                      setPreviewFoto(prof.foto_url);
                    } finally {
                      setUploadingFoto(false);
                      input.value = "";
                    }
                  }}
                />
              </label>
            </div>
            <p className="text-xs text-gray-400 mt-2">
              {uploadingFoto ? "Enviando..." : "Clique na câmera para alterar"}
            </p>
            {uploadError && (
              <p className="text-xs text-red-600 text-center mt-1 max-w-xs">{uploadError}</p>
            )}
          </div>
          <div><Label>Nome</Label><Input value={form.nome} onChange={(e) => upd("nome", e.target.value)} /></div>
          <div><Label>Email</Label><Input value={form.email} disabled /></div>
          <div><Label>Telefone</Label><Input value={form.telefone ?? ""} onChange={(e) => upd("telefone", e.target.value)} /></div>
          <div>
            <Label>Data de Nascimento</Label>
            <Input
              type="date"
              value={form.data_nascimento ?? ""}
              onChange={(e) => upd("data_nascimento", e.target.value || null)}
            />
          </div>
          <div><Label>Endereço</Label><Input value={form.endereco ?? ""} onChange={(e) => upd("endereco", e.target.value)} /></div>
          <div>
            <Label>Estado Civil</Label>
            <Select value={form.estado_civil ?? ""} onValueChange={(v) => upd("estado_civil", v)}>
              <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
              <SelectContent>
                {ESTADOS_CIVIS.map((ec) => <SelectItem key={ec} value={ec}>{ec}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button onClick={save} disabled={saving}>{saving ? "Salvando..." : "Salvar"}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function NovaSolicDialog({
  open,
  userId,
  onClose,
  onSaved,
}: {
  open: boolean;
  userId: string;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [tipo, setTipo] = useState<string>("");
  const [descricao, setDescricao] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (open) { setTipo(""); setDescricao(""); } }, [open]);

  const enviar = async () => {
    if (!tipo) { toast.error("Selecione o tipo"); return; }
    if (descricao.trim().length < 10) { toast.error("Descrição precisa ter ao menos 10 caracteres"); return; }
    setSaving(true);
    const { error } = await supabase
      .from("solicitacoes")
      .insert({ user_id: userId, tipo, descricao: descricao.trim() });
    setSaving(false);
    if (error) {
      console.log("[NovaSolic] erro:", error);
      toast.error(error.message);
      return;
    }
    toast.success("Solicitação enviada com sucesso! A liderança irá analisar.");
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="text-primary">Nova Solicitação</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <Label>Tipo</Label>
            <Select value={tipo} onValueChange={setTipo}>
              <SelectTrigger><SelectValue placeholder="Selecione..." /></SelectTrigger>
              <SelectContent>
                {TIPOS_SOLIC.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Descrição</Label>
            <Textarea
              rows={4}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Descreva sua solicitação (mín. 10 caracteres)"
            />
          </div>
          <div className="grid grid-cols-2 gap-2 pt-2">
            <Button variant="outline" onClick={onClose}>Cancelar</Button>
            <Button onClick={enviar} disabled={saving}>{saving ? "Enviando..." : "Enviar Solicitação"}</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
