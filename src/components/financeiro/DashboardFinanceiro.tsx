import { useMemo, useState } from "react";

export type Transacao = {
  id: string;
  descricao: string;
  valor: number | string;
  tipo: "entrada" | "saida" | string;
  categoria_id: string | null;
  data: string;
  observacao: string | null;
  categorias_financeiro: { nome: string; cor: string | null } | null;
};

const MESES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

function formatBRL(v: number) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

type CatAgg = { nome: string; cor: string; valor: number };

function agruparPorCategoria(transacoes: Transacao[], tipo: "entrada" | "saida"): CatAgg[] {
  const mapa = new Map<string, CatAgg>();
  transacoes
    .filter((t) => t.tipo === tipo)
    .forEach((t) => {
      const nome = t.categorias_financeiro?.nome || "Sem categoria";
      const cor = t.categorias_financeiro?.cor || "#9ca3af";
      const valor = Number(t.valor) || 0;
      if (mapa.has(nome)) {
        mapa.get(nome)!.valor += valor;
      } else {
        mapa.set(nome, { nome, cor, valor });
      }
    });
  let resultados = Array.from(mapa.values())
    .filter((i) => i.valor > 0)
    .sort((a, b) => b.valor - a.valor);
  if (resultados.length > 5) {
    const top5 = resultados.slice(0, 5);
    const outros = resultados.slice(5);
    const totalOutros = outros.reduce((acc, i) => acc + i.valor, 0);
    resultados = [...top5, { nome: "Outros", cor: "#9ca3af", valor: totalOutros }];
  }
  return resultados;
}

function calcularFatias(dados: CatAgg[], total: number) {
  let offset = 0;
  const C = 2 * Math.PI * 40; // ~251.327
  return dados.map((item) => {
    const percentual = total > 0 ? item.valor / total : 0;
    const comprimento = percentual * C;
    const fatia = { ...item, percentual, offset: -offset, comprimento, dasharray: `${comprimento} ${C - comprimento}` };
    offset += comprimento;
    return fatia;
  });
}

export function DashboardFinanceiro({ transacoes }: { transacoes: Transacao[] }) {
  const hoje = useMemo(() => new Date(), []);
  // Lista dos últimos 6 meses (do mais recente ao mais antigo) para o seletor
  const mesesDisponiveis = useMemo(
    () =>
      Array.from({ length: 6 }, (_, i) => {
        const d = new Date(hoje.getFullYear(), hoje.getMonth() - i, 1);
        return {
          key: `${d.getFullYear()}-${d.getMonth()}`,
          mes: d.getMonth(),
          ano: d.getFullYear(),
          label: `${MESES[d.getMonth()]}/${String(d.getFullYear()).slice(-2)}`,
        };
      }),
    [hoje],
  );
  const [mesSelKey, setMesSelKey] = useState(mesesDisponiveis[0].key);
  const mesSel = mesesDisponiveis.find((m) => m.key === mesSelKey) ?? mesesDisponiveis[0];

  const dados = useMemo(() => {
    const mesAtual = hoje.getMonth();
    const anoAtual = hoje.getFullYear();

    const transacoesMes = transacoes.filter((t) => {
      const d = new Date(t.data);
      return d.getMonth() === mesAtual && d.getFullYear() === anoAtual;
    });
    const entradasMes = transacoesMes.filter((t) => t.tipo === "entrada").reduce((a, t) => a + Number(t.valor), 0);
    const saidasMes = transacoesMes.filter((t) => t.tipo === "saida").reduce((a, t) => a + Number(t.valor), 0);
    const saldoMes = entradasMes - saidasMes;
    const totalCaixa = transacoes.reduce(
      (acc, t) => (t.tipo === "entrada" ? acc + Number(t.valor) : acc - Number(t.valor)),
      0,
    );

    const ultimosMeses = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(hoje.getFullYear(), hoje.getMonth() - (5 - i), 1);
      return {
        label: `${MESES[d.getMonth()]}/${String(d.getFullYear()).slice(-2)}`,
        mes: d.getMonth(),
        ano: d.getFullYear(),
        entradas: 0,
        saidas: 0,
        saldo: 0,
        percentual: 0,
      };
    });
    transacoes.forEach((t) => {
      const d = new Date(t.data);
      const enc = ultimosMeses.find((m) => m.mes === d.getMonth() && m.ano === d.getFullYear());
      if (enc) {
        const v = Number(t.valor);
        if (t.tipo === "entrada") enc.entradas += v;
        else enc.saidas += v;
        enc.saldo = enc.entradas - enc.saidas;
      }
    });
    const maxAbs = Math.max(...ultimosMeses.map((m) => Math.abs(m.saldo)), 1);
    ultimosMeses.forEach((m) => {
      m.percentual = (Math.abs(m.saldo) / maxAbs) * 100;
    });

    // Pizzas: filtra apenas pelo mês/ano selecionado
    const transacoesMesSel = transacoes.filter((t) => {
      const d = new Date(t.data);
      return d.getMonth() === mesSel.mes && d.getFullYear() === mesSel.ano;
    });
    const entradasAgrupadas = agruparPorCategoria(transacoesMesSel, "entrada");
    const saidasAgrupadas = agruparPorCategoria(transacoesMesSel, "saida");
    const totalEntradasPeriodo = entradasAgrupadas.reduce((a, i) => a + i.valor, 0);
    const totalSaidasPeriodo = saidasAgrupadas.reduce((a, i) => a + i.valor, 0);

    return {
      entradasMes,
      saidasMes,
      saldoMes,
      totalCaixa,
      ultimosMeses,
      entradasAgrupadas,
      saidasAgrupadas,
      totalEntradasPeriodo,
      totalSaidasPeriodo,
    };
  }, [transacoes, hoje, mesSel]);

  const semBarras = dados.ultimosMeses.every((m) => m.saldo === 0);

  return (
    <div className="space-y-6">
      {/* Cards mensais */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-gradient-to-br from-green-50 to-emerald-100 rounded-xl p-4 shadow-sm border border-green-100">
          <p className="text-xs text-green-700 font-medium">💰 Entradas (mês)</p>
          <p className="text-2xl font-bold text-green-800 mt-1">{formatBRL(dados.entradasMes)}</p>
        </div>
        <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-xl p-4 shadow-sm border border-red-100">
          <p className="text-xs text-red-700 font-medium">📤 Saídas (mês)</p>
          <p className="text-2xl font-bold text-red-800 mt-1">{formatBRL(dados.saidasMes)}</p>
        </div>
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 shadow-sm border border-blue-100">
          <p className="text-xs text-blue-700 font-medium">📊 Saldo do Mês</p>
          <p className={`text-2xl font-bold mt-1 ${dados.saldoMes >= 0 ? "text-blue-800" : "text-red-800"}`}>
            {dados.saldoMes >= 0 ? "" : "-"}
            {formatBRL(Math.abs(dados.saldoMes))}
          </p>
          <p className={`text-xs mt-1 ${dados.saldoMes >= 0 ? "text-green-600" : "text-red-600"}`}>
            {dados.saldoMes >= 0 ? "✅ Superavitário" : "⚠️ Déficit"}
          </p>
        </div>
      </div>

      {/* Total em caixa */}
      <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 shadow-sm border border-purple-100">
        <p className="text-xs text-purple-700 font-medium">🏦 Total em Caixa (geral)</p>
        <p className={`text-2xl font-bold mt-1 ${dados.totalCaixa >= 0 ? "text-purple-800" : "text-red-800"}`}>
          {dados.totalCaixa >= 0 ? "" : "-"}
          {formatBRL(Math.abs(dados.totalCaixa))}
        </p>
        <p className="text-xs text-purple-600 mt-1">Saldo acumulado de todas as transações</p>
      </div>

      {/* Barras 6 meses */}
      <div className="bg-background rounded-xl shadow-sm p-4 border border-gray-100/80">
        <h3 className="font-semibold text-foreground mb-4">📊 Últimos 6 meses</h3>
        {semBarras ? (
          <p className="text-muted-foreground text-sm text-center py-8">
            Nenhum dado financeiro nos últimos 6 meses
          </p>
        ) : (
          <div className="space-y-3">
            {dados.ultimosMeses.map((mes) => (
              <div key={mes.label} className="flex items-center gap-3">
                <span className="text-xs text-muted-foreground w-14 font-medium">{mes.label}</span>
                <div className="flex-1 bg-bg-soft rounded-full h-5 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-1000 ${
                      mes.saldo >= 0
                        ? "bg-gradient-to-r from-green-400 to-green-500"
                        : "bg-gradient-to-r from-red-400 to-red-500"
                    }`}
                    style={{
                      width: `${mes.percentual}%`,
                      minWidth: mes.saldo !== 0 ? "4px" : "0",
                    }}
                  />
                </div>
                <span
                  className={`text-xs font-medium w-24 text-right ${
                    mes.saldo >= 0 ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {mes.saldo >= 0 ? "+" : ""}
                  {formatBRL(mes.saldo)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pizzas — filtradas pelo mês selecionado */}
      <div className="bg-background rounded-xl shadow-sm p-4 border border-gray-100/80">
        <div className="flex items-center justify-between flex-wrap gap-2 mb-4">
          <h3 className="font-semibold text-foreground">🥧 Por categoria</h3>
          <div className="flex items-center gap-2">
            <label className="text-xs text-muted-foreground">Mês:</label>
            <select
              value={mesSelKey}
              onChange={(e) => setMesSelKey(e.target.value)}
              className="h-8 rounded-md border border-input bg-background px-2 text-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {mesesDisponiveis.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <PizzaCard
            titulo="Entradas"
            dados={dados.entradasAgrupadas}
            total={dados.totalEntradasPeriodo}
            vazioMsg="Nenhuma entrada no mês"
          />
          <PizzaCard
            titulo="Saídas"
            dados={dados.saidasAgrupadas}
            total={dados.totalSaidasPeriodo}
            vazioMsg="Nenhuma saída no mês"
          />
        </div>
      </div>
    </div>
  );
}

function PizzaCard({
  titulo,
  dados,
  total,
  vazioMsg,
}: {
  titulo: string;
  dados: CatAgg[];
  total: number;
  vazioMsg: string;
}) {
  const fatias = calcularFatias(dados, total);
  return (
    <div className="bg-background rounded-xl shadow-sm p-4 border border-gray-100/80">
      <h3 className="font-semibold text-foreground mb-4">{titulo}</h3>
      {dados.length === 0 ? (
        <p className="text-muted-foreground text-sm text-center py-8">{vazioMsg}</p>
      ) : (
        <>
          <svg viewBox="0 0 100 100" className="w-32 h-32 mx-auto mb-4">
            {fatias.map((f, i) => (
              <circle
                key={i}
                cx="50"
                cy="50"
                r="40"
                fill="transparent"
                stroke={f.cor}
                strokeWidth="20"
                strokeDasharray={f.dasharray}
                strokeDashoffset={f.offset}
                transform="rotate(-90 50 50)"
              >
                <title>
                  {f.nome}: {formatBRL(f.valor)} ({(f.percentual * 100).toFixed(1)}%)
                </title>
              </circle>
            ))}
            <circle cx="50" cy="50" r="25" fill="white" />
          </svg>
          <div className="space-y-2">
            {dados.map((cat) => (
              <div key={cat.nome} className="flex items-center justify-between text-sm gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: cat.cor }} />
                  <span className="text-foreground truncate">{cat.nome}</span>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-medium text-foreground">{formatBRL(cat.valor)}</span>
                  <span className="text-muted-foreground text-xs ml-1">
                    ({total > 0 ? ((cat.valor / total) * 100).toFixed(1) : "0"}%)
                  </span>
                </div>
              </div>
            ))}
            <div className="border-t border-border pt-2 flex justify-between text-sm font-semibold text-foreground">
              <span>Total</span>
              <span>{formatBRL(total)}</span>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
