import { createFileRoute } from "@tanstack/react-router";
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Banknote } from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { Skeleton } from "@/components/ui/skeleton";
import { DashboardFinanceiro, type Transacao } from "@/components/financeiro/DashboardFinanceiro";

export const Route = createFileRoute("/_app/financeiro")({
  component: FinanceiroPage,
});

function FinanceiroPage() {
  const { data: transacoes = [], isLoading } = useQuery<Transacao[]>({
    queryKey: ["financeiro", "transacoes"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("transacoes")
        .select("*, categorias_financeiro(nome, cor)")
        .order("data", { ascending: false });
      if (error) {
        console.error("[Financeiro] ERROR:", error);
        toast.error("Erro ao carregar dados financeiros");
        throw error;
      }
      console.log("[Financeiro] transacoes carregadas:", data?.length);
      return (data as unknown as Transacao[]) ?? [];
    },
    staleTime: 30_000,
  });

  const vazio = useMemo(() => !isLoading && transacoes.length === 0, [isLoading, transacoes]);

  return (
    <div className="min-h-screen bg-bg-soft p-4 pt-20 pb-24 animate-in fade-in duration-300">
      <div className="flex items-center gap-2 mb-1">
        <Banknote className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold text-primary">Financeiro</h1>
      </div>
      <p className="text-sm text-muted-foreground mb-6">
        Acompanhe as finanças da igreja
      </p>

      {isLoading ? (
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
          <Skeleton className="h-48 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      ) : vazio ? (
        <div className="bg-background rounded-xl shadow-sm p-10 text-center">
          <Banknote className="w-12 h-12 text-muted-foreground/40 mx-auto mb-3" />
          <p className="text-sm font-medium text-foreground">
            Nenhum dado financeiro ainda
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Quando houver lançamentos, eles aparecerão aqui.
          </p>
        </div>
      ) : (
        <DashboardFinanceiro transacoes={transacoes} />
      )}
    </div>
  );
}
