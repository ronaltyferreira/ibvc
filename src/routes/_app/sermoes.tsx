import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { BookOpen, Plus, X, Search, Calendar, User, Image as ImageIcon, Loader2, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_app/sermoes")({
  component: SermoesPage,
});

type Sermao = {
  id: string;
  titulo: string;
  pregador: string;
  data: string;
  descricao: string | null;
  imagem_url: string | null;
  livro: string | null;
  capitulo_inicio: number | null;
  versiculo_inicio: number | null;
};

function fmtData(iso: string) {
  const d = new Date(iso + "T00:00:00");
  return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
}

function SermoesPage() {
  const { user, isAdmin } = useAuth();
  const [sermoes, setSermoes] = useState<Sermao[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [mostrarForm, setMostrarForm] = useState(false);
  const [editando, setEditando] = useState<Sermao | null>(null);
  const [detalhe, setDetalhe] = useState<Sermao | null>(null);

  const [novoTitulo, setNovoTitulo] = useState("");
  const [novoPregador, setNovoPregador] = useState("");
  const [novaData, setNovaData] = useState("");
  const [novaDescricao, setNovaDescricao] = useState("");
  const [novoImagemFile, setNovoImagemFile] = useState<File | null>(null);
  const [novoImagemPreview, setNovoImagemPreview] = useState<string | null>(null);
  const [novoLivro, setNovoLivro] = useState("");
  const [novoCap, setNovoCap] = useState("");
  const [novoVer, setNovoVer] = useState("");
  const [salvando, setSalvando] = useState(false);

  const loadSermoes = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from("sermoes")
        .select("id, titulo, pregador, data, descricao, imagem_url, livro, capitulo_inicio, versiculo_inicio")
        .order("data", { ascending: false });
      if (error) throw error;
      setSermoes((data ?? []) as Sermao[]);
    } catch (error) {
      console.error("[Sermoes]", error);
      toast.error("Erro ao carregar sermões");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadSermoes(); }, []);

  const filtered = useMemo(() => {
    const t = search.toLowerCase().trim();
    if (!t) return sermoes;
    return sermoes.filter(
      (s) =>
        s.titulo.toLowerCase().includes(t) ||
        s.pregador.toLowerCase().includes(t) ||
        (s.livro?.toLowerCase().includes(t) ?? false),
    );
  }, [search, sermoes]);

  const resetForm = () => {
    setNovoTitulo(""); setNovoPregador(""); setNovaData("");
    setNovaDescricao(""); setNovoImagemFile(null); setNovoImagemPreview(null);
    setNovoLivro(""); setNovoCap(""); setNovoVer(""); setEditando(null);
  };

  const abrirEdicao = (s: Sermao) => {
    setEditando(s);
    setNovoTitulo(s.titulo);
    setNovoPregador(s.pregador);
    setNovaData(s.data);
    setNovaDescricao(s.descricao ?? "");
    setNovoImagemPreview(s.imagem_url);
    setNovoImagemFile(null);
    setNovoLivro(s.livro ?? "");
    setNovoCap(s.capitulo_inicio?.toString() ?? "");
    setNovoVer(s.versiculo_inicio?.toString() ?? "");
    setDetalhe(null);
    setMostrarForm(true);
  };

  const handleSalvar = async () => {
    if (!novoTitulo.trim() || !novoPregador.trim() || !novaData) {
      toast.error("Preencha título, pregador e data");
      return;
    }
    if (!user) return;
    setSalvando(true);
    try {
      let imagem_url: string | null = editando?.imagem_url ?? null;
      if (novoImagemFile) {
        const fileExt = novoImagemFile.name.split(".").pop();
        const fileName = `sermao-${Date.now()}.${fileExt}`;
        const { error: upErr } = await supabase.storage.from("sermoes").upload(fileName, novoImagemFile);
        if (upErr) throw upErr;
        const { data: { publicUrl } } = supabase.storage.from("sermoes").getPublicUrl(fileName);
        imagem_url = publicUrl;
      } else if (novoImagemPreview === null) {
        imagem_url = null;
      }

      const payload = {
        titulo: novoTitulo.trim(),
        pregador: novoPregador.trim(),
        data: novaData,
        descricao: novaDescricao.trim() || null,
        imagem_url,
        livro: novoLivro.trim() || null,
        capitulo_inicio: novoCap ? parseInt(novoCap) : null,
        versiculo_inicio: novoVer ? parseInt(novoVer) : null,
      };

      if (editando) {
        const { error } = await supabase.from("sermoes").update(payload).eq("id", editando.id);
        if (error) throw error;
        toast.success("Sermão atualizado!");
      } else {
        const { error } = await supabase.from("sermoes").insert({ ...payload, autor_id: user.id });
        if (error) throw error;
        toast.success("Sermão cadastrado!");
      }
      setMostrarForm(false);
      resetForm();
      await loadSermoes();
    } catch (error) {
      console.error("[Sermoes] salvar erro:", error);
      toast.error("Erro ao salvar sermão");
    } finally {
      setSalvando(false);
    }
  };

  const handleExcluir = async (id: string) => {
    if (!confirm("Excluir este sermão?")) return;
    try {
      const { error } = await supabase.from("sermoes").delete().eq("id", id);
      if (error) throw error;
      toast.success("Sermão excluído");
      setDetalhe(null);
      await loadSermoes();
    } catch (e) {
      console.error("[Sermoes] excluir:", e);
      toast.error("Erro ao excluir");
    }
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-gray-900 tracking-tight">📖 Biblioteca de Sermões</h1>
        <p className="text-sm text-gray-500">Edificando vidas através da Palavra</p>
      </div>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          placeholder="Buscar por título, pregador, livro..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100/80 p-8 text-center">
          <BookOpen className="w-12 h-12 mx-auto text-gray-300 mb-3" />
          <p className="text-gray-500 font-medium">
            {search ? "Nenhum sermão encontrado" : "Nenhum sermão cadastrado"}
          </p>
          <p className="text-xs text-gray-400 mt-1">
            {search ? "Tente outro termo" : "Em breve novos sermões serão adicionados"}
          </p>
        </div>
      ) : (
        <ul className="space-y-3">
          {filtered.map((s) => (
            <li
              key={s.id}
              onClick={() => setDetalhe(s)}
              className="bg-white rounded-xl shadow-sm border border-gray-100/80 overflow-hidden cursor-pointer transition-shadow duration-200 hover:shadow-md"
            >
              {s.imagem_url && (
                <div className="w-full bg-gray-50 flex items-center justify-center" style={{ aspectRatio: "16/9" }}>
                  <img
                    src={s.imagem_url}
                    alt={s.titulo}
                    loading="lazy"
                    className="w-full h-full object-contain"
                    onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
                  />
                </div>
              )}
              <div className="p-4">
                <div className="flex items-center gap-2 text-xs text-gray-500 mb-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {fmtData(s.data)}
                  {s.livro && (
                    <span className="ml-auto bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
                      {s.livro} {s.capitulo_inicio ?? ""}{s.versiculo_inicio ? `:${s.versiculo_inicio}` : ""}
                    </span>
                  )}
                </div>
                <h3 className="font-semibold text-gray-900 tracking-tight">{s.titulo}</h3>
                <div className="flex items-center gap-1.5 text-sm text-gray-600 mt-1">
                  <User className="w-3.5 h-3.5" />
                  {s.pregador}
                </div>
                {s.descricao && (
                  <p className="text-sm text-gray-600 mt-2 line-clamp-2">{s.descricao}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      {isAdmin && (
        <button
          onClick={() => { resetForm(); setMostrarForm(true); }}
          aria-label="Novo sermão"
          className="fixed bottom-24 right-4 w-14 h-14 bg-primary text-primary-foreground rounded-full shadow-lg flex items-center justify-center z-40 hover:bg-primary/90 hover:-translate-y-0.5 hover:shadow-xl transition-all duration-200 active:translate-y-0 cursor-pointer"
        >
          <Plus className="w-6 h-6" />
        </button>
      )}

      {/* Modal Detalhe */}
      {detalhe && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => setDetalhe(null)}
        >
          <div
            className="bg-white w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white/90 backdrop-blur-md border-b border-gray-100 flex items-center justify-between px-5 py-3 z-10">
              <h2 className="text-base font-semibold text-gray-900 truncate pr-2">{detalhe.titulo}</h2>
              <div className="flex items-center gap-1">
                {isAdmin && (
                  <>
                    <button
                      onClick={() => abrirEdicao(detalhe)}
                      className="p-2 rounded-lg hover:bg-gray-100 text-gray-600 transition cursor-pointer"
                      aria-label="Editar"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleExcluir(detalhe.id)}
                      className="p-2 rounded-lg hover:bg-red-50 text-red-600 transition cursor-pointer"
                      aria-label="Excluir"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
                <button
                  onClick={() => setDetalhe(null)}
                  className="p-2 rounded-lg hover:bg-gray-100 text-gray-500 transition cursor-pointer"
                  aria-label="Fechar"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {detalhe.imagem_url && (
              <div className="w-full bg-gray-50 flex items-center justify-center">
                <img
                  src={detalhe.imagem_url}
                  alt={detalhe.titulo}
                  className="w-full h-auto max-h-[60vh] object-contain"
                />
              </div>
            )}

            <div className="p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <Calendar className="w-3.5 h-3.5" />
                {fmtData(detalhe.data)}
                {detalhe.livro && (
                  <span className="ml-auto bg-primary/10 text-primary px-2 py-0.5 rounded-full font-medium">
                    {detalhe.livro} {detalhe.capitulo_inicio ?? ""}{detalhe.versiculo_inicio ? `:${detalhe.versiculo_inicio}` : ""}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1.5 text-sm text-gray-700 font-medium">
                <User className="w-4 h-4 text-gray-400" />
                {detalhe.pregador}
              </div>
              {detalhe.descricao && (
                <p className="text-sm text-gray-700 whitespace-pre-wrap leading-relaxed">{detalhe.descricao}</p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal Form (criar/editar) */}
      {mostrarForm && (
        <div
          className="fixed inset-0 bg-black/60 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          onClick={() => { setMostrarForm(false); resetForm(); }}
        >
          <div
            className="bg-white w-full sm:max-w-md max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl p-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900 tracking-tight">
                {editando ? "Editar Sermão" : "Novo Sermão"}
              </h2>
              <button
                onClick={() => { setMostrarForm(false); resetForm(); }}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
                aria-label="Fechar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium text-gray-700">Título *</label>
                <input
                  className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm mt-1 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  value={novoTitulo}
                  onChange={(e) => setNovoTitulo(e.target.value)}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700">Pregador *</label>
                <input
                  className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm mt-1 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  value={novoPregador}
                  onChange={(e) => setNovoPregador(e.target.value)}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700">Data *</label>
                <input
                  type="date"
                  className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm mt-1 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  value={novaData}
                  onChange={(e) => setNovaData(e.target.value)}
                />
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700">Imagem (opcional)</label>
                <div
                  className="mt-1 border-2 border-dashed border-gray-200 rounded-xl p-4 text-center cursor-pointer hover:border-primary/50 transition"
                  onClick={() => document.getElementById("img-sermao")?.click()}
                >
                  {novoImagemPreview ? (
                    <div className="relative inline-block">
                      <img src={novoImagemPreview} alt="Preview" className="max-h-40 rounded-lg object-contain" />
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setNovoImagemPreview(null);
                          setNovoImagemFile(null);
                        }}
                        className="absolute top-1 right-1 bg-red-500 text-white rounded-full w-6 h-6 flex items-center justify-center"
                        aria-label="Remover imagem"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ) : (
                    <div>
                      <ImageIcon className="w-8 h-8 mx-auto text-gray-400 mb-1" />
                      <p className="text-sm text-gray-600">Clique para adicionar imagem</p>
                      <p className="text-[10px] text-gray-400">PNG, JPG ou WEBP (máx 5MB)</p>
                    </div>
                  )}
                  <input
                    id="img-sermao"
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      if (file.size > 5 * 1024 * 1024) {
                        toast.error("Imagem muito grande. Máx 5MB");
                        return;
                      }
                      setNovoImagemFile(file);
                      const reader = new FileReader();
                      reader.onload = (ev) => setNovoImagemPreview(ev.target?.result as string);
                      reader.readAsDataURL(file);
                    }}
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-gray-700">Descrição (opcional)</label>
                <textarea
                  rows={3}
                  className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm mt-1 resize-none focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  value={novaDescricao}
                  onChange={(e) => setNovaDescricao(e.target.value)}
                />
              </div>

              <div className="border-t pt-3">
                <p className="text-sm font-medium text-gray-700 mb-2">📖 Referência Bíblica (opcional)</p>
                <div className="grid grid-cols-3 gap-2">
                  <input
                    placeholder="Livro"
                    className="col-span-2 p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                    value={novoLivro}
                    onChange={(e) => setNovoLivro(e.target.value)}
                  />
                  <input
                    type="number"
                    placeholder="Cap."
                    className="p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                    value={novoCap}
                    onChange={(e) => setNovoCap(e.target.value)}
                  />
                </div>
                <input
                  type="number"
                  placeholder="Versículo"
                  className="w-full p-3 bg-gray-50 border border-gray-200 rounded-lg text-sm mt-2 focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all"
                  value={novoVer}
                  onChange={(e) => setNovoVer(e.target.value)}
                />
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => { setMostrarForm(false); resetForm(); }}
                  className="flex-1 py-3 border border-gray-200 rounded-lg text-gray-600 font-medium hover:bg-gray-50 transition cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleSalvar}
                  disabled={salvando}
                  className="flex-1 py-3 bg-primary text-primary-foreground rounded-lg font-medium disabled:opacity-50 hover:bg-primary/90 hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 active:translate-y-0 cursor-pointer flex items-center justify-center gap-2"
                >
                  {salvando ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Salvando...</>
                  ) : (
                    editando ? "Salvar alterações" : "Salvar Sermão"
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
