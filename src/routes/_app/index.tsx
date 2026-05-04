import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { BookOpen, BookMarked, Sun } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";

export const Route = createFileRoute("/_app/")({
  component: HomePage,
});

type Versiculo = { texto: string; referencia: string };
type Evento = { id: string; titulo: string; data: string; hora: string | null };
type Aviso = {
  id: string;
  titulo: string;
  mensagem: string;
  created_at: string | null;
  users: { nome: string } | null;
};

const FALLBACK: Versiculo = {
  texto: "Vivendo a profundidade do amor de Deus",
  referencia: "",
};

function formatDate(d: string) {
  const [y, m, day] = d.split("-");
  return `${day}/${m}`;
}
function formatDateTime(iso: string) {
  const d = new Date(iso);
  return d.toLocaleDateString("pt-BR") + " " + d.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
}

function HomePage() {
  const navigate = useNavigate();
  const [versiculo] = useState<Versiculo>(FALLBACK);
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const today = new Date().toISOString().split("T")[0];
    console.log("[HomePage] carregando dados, today:", today);

    Promise.all([
      supabase.from("versiculos").select("texto, referencia").eq("data", today).maybeSingle(),
      supabase.from("eventos").select("id, titulo, data, hora").gte("data", today).order("data").limit(3),
      supabase
        .from("avisos_gerais")
        .select("id, titulo, mensagem, created_at, users:autor_id(nome)")
        .order("created_at", { ascending: false })
        .limit(3),
    ])
      .then(([_v, ev, av]) => {
        if (ev.data) setEventos(ev.data as Evento[]);
        if (av.data) setAvisos(av.data as unknown as Aviso[]);
        console.log("[HomePage] dados ok", { eventos: ev.data?.length, avisos: av.data?.length });
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-4">
      {/* Versículo do dia */}
      <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 text-center shadow-sm">
        <p className="text-lg italic text-primary font-medium">"{versiculo.texto}"</p>
        {versiculo.referencia && (
          <p className="text-sm text-primary font-bold mt-2">{versiculo.referencia}</p>
        )}
      </div>

      {/* Atalhos */}
      <div className="grid grid-cols-3 gap-3">
        <button
          onClick={() => navigate({ to: "/sermoes" })}
          className="bg-white rounded-xl shadow-sm p-3 cursor-pointer hover:shadow-md transition-all hover:-translate-y-0.5 flex flex-col items-center gap-2 text-center"
        >
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-primary" />
          </div>
          <p className="text-[11px] font-semibold text-foreground leading-tight">Sermões</p>
        </button>
        <button
          onClick={() => navigate({ to: "/estudos" })}
          className="bg-white rounded-xl shadow-sm p-3 cursor-pointer hover:shadow-md transition-all hover:-translate-y-0.5 flex flex-col items-center gap-2 text-center"
        >
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <BookMarked className="w-5 h-5 text-primary" />
          </div>
          <p className="text-[11px] font-semibold text-foreground leading-tight">Estudos Bíblicos</p>
        </button>
        <button
          onClick={() => navigate({ to: "/devocionais" })}
          className="bg-white rounded-xl shadow-sm p-3 cursor-pointer hover:shadow-md transition-all hover:-translate-y-0.5 flex flex-col items-center gap-2 text-center"
        >
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
            <Sun className="w-5 h-5 text-primary" />
          </div>
          <p className="text-[11px] font-semibold text-foreground leading-tight">Devocional</p>
        </button>
      </div>

      {/* Próximos eventos */}
      <div className="bg-white rounded-xl shadow-sm p-4">
        <h2 className="text-lg font-bold text-primary mb-3">📅 Próximos Eventos</h2>
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : eventos.length === 0 ? (
          <p className="text-gray-400 italic text-center py-4">Nenhum evento agendado</p>
        ) : (
          <ul className="space-y-3">
            {eventos.map((ev) => (
              <li key={ev.id} className="flex items-center gap-3">
                <span className="bg-primary/10 text-primary font-bold text-xs rounded-md px-2 py-1 min-w-[48px] text-center">
                  {formatDate(ev.data)}
                </span>
                {ev.hora && <span className="text-xs text-gray-500">{ev.hora.slice(0, 5)}</span>}
                <span className="text-sm text-foreground flex-1 truncate">{ev.titulo}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Últimos avisos */}
      <div className="bg-white rounded-xl shadow-sm p-4">
        <h2 className="text-lg font-bold text-primary mb-3">📢 Últimos Avisos</h2>
        {loading ? (
          <div className="space-y-2">
            <Skeleton className="h-16 w-full" />
            <Skeleton className="h-16 w-full" />
          </div>
        ) : avisos.length === 0 ? (
          <p className="text-gray-400 italic text-center py-4">Nenhum aviso ainda</p>
        ) : (
          <ul className="space-y-3">
            {avisos.map((a) => (
              <li
                key={a.id}
                onClick={() => navigate({ to: "/avisos" })}
                className="cursor-pointer border-b border-gray-100 pb-2 last:border-0"
              >
                <p className="font-semibold text-foreground truncate">{a.titulo}</p>
                <p className="text-xs text-gray-500 line-clamp-2">{a.mensagem}</p>
                {a.created_at && (
                  <p className="text-[10px] text-gray-400 mt-1">{formatDateTime(a.created_at)}</p>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
