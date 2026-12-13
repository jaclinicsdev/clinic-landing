/**
 * Gráficos do painel do parceiro. HTML e CSS puros, montados no servidor: sem biblioteca e sem
 * JavaScript no navegador. O detalhe aparece no hover e no foco do teclado, e tudo o que ele mostra
 * também está na tabela de vendas logo abaixo.
 */

type Situacao = "em_vigor" | "pausada" | "encerrou";

export interface VendaGrafico {
  clinica: string;
  situacao: Situacao;
  desde: string;
}

const FUSO = "America/Sao_Paulo";
const MESES = 12;

/** "2026-11" no fuso de Brasília. */
function chaveMes(data: Date) {
  const partes = new Intl.DateTimeFormat("en-CA", { year: "numeric", month: "2-digit", timeZone: FUSO }).formatToParts(data);
  const ano = partes.find((parte) => parte.type === "year")?.value ?? "";
  const mes = partes.find((parte) => parte.type === "month")?.value ?? "";
  return `${ano}-${mes}`;
}

const NOMES_MES = ["Jan", "Fev", "Mar", "Abr", "Mai", "Jun", "Jul", "Ago", "Set", "Out", "Nov", "Dez"];

interface Mes {
  chave: string;
  mes: string;
  ano: string;
  clinicas: string[];
}

/** Os últimos 12 meses até o mês de `agora`, com as clínicas que fizeram o primeiro pagamento em cada um. */
export function vendasPorMes(vendas: VendaGrafico[], agora: Date): Mes[] {
  const [anoAtual, mesAtual] = chaveMes(agora).split("-").map(Number);
  const meses: Mes[] = [];
  for (let volta = MESES - 1; volta >= 0; volta -= 1) {
    const total = anoAtual * 12 + (mesAtual - 1) - volta;
    const ano = Math.floor(total / 12);
    const mes = total % 12;
    meses.push({ chave: `${ano}-${String(mes + 1).padStart(2, "0")}`, mes: NOMES_MES[mes], ano: String(ano), clinicas: [] });
  }
  const porChave = new Map(meses.map((mes) => [mes.chave, mes]));
  for (const venda of vendas) {
    porChave.get(chaveMes(new Date(venda.desde)))?.clinicas.push(venda.clinica);
  }
  return meses;
}

/** Topo do eixo e marcas redondas: 0/1/2/3, 0/2/4…, 0/5/10…. */
function escala(maximo: number) {
  if (maximo <= 0) return { topo: 1, marcas: [0, 1] };
  const passo = maximo <= 4 ? 1 : maximo <= 8 ? 2 : maximo <= 20 ? 5 : Math.ceil(maximo / 4 / 10) * 10;
  const topo = Math.ceil(maximo / passo) * passo;
  const marcas: number[] = [];
  for (let valor = 0; valor <= topo; valor += passo) marcas.push(valor);
  return { topo, marcas };
}

function clinicasTexto(quantidade: number) {
  return quantidade === 1 ? "1 clínica" : `${quantidade.toLocaleString("pt-BR")} clínicas`;
}

/** Posição do balão: nas pontas ele encosta na borda, para não sair da tela no celular. */
function lado(indice: number, total: number) {
  if (indice < 2) return "left-0";
  if (indice > total - 3) return "right-0";
  return "left-1/2 -translate-x-1/2";
}

export function GraficoVendasPorMes({ vendas, agora }: { vendas: VendaGrafico[]; agora: Date }) {
  const meses = vendasPorMes(vendas, agora);
  const contagens = meses.map((mes) => mes.clinicas.length);
  const maior = Math.max(...contagens);
  const { topo, marcas } = escala(maior);
  const noPeriodo = contagens.reduce((soma, valor) => soma + valor, 0);
  const indicePico = contagens.lastIndexOf(maior);
  const ultimo = meses.length - 1;

  return (
    <article className="min-w-0 rounded-2xl border border-ja-line bg-ja-card p-4 sm:p-5 lg:col-span-2">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="font-semibold">Vendas por mês</h2>
          <p className="mt-1 text-sm text-ja-muted">Clínicas que fizeram o primeiro pagamento com o seu cupom.</p>
        </div>
        <p className="text-sm text-ja-muted">
          <strong className="text-base font-semibold text-ja-ink">{noPeriodo.toLocaleString("pt-BR")}</strong> nos últimos 12 meses
        </p>
      </div>

      <div className="mt-4 flex gap-2">
        {/* Eixo: números redondos, discretos. */}
        <div className="relative mt-5 h-40 w-5 shrink-0 text-right text-[11px] tabular-nums text-ja-muted sm:h-48" aria-hidden>
          {marcas.map((valor) => (
            <span key={valor} className="absolute right-0 translate-y-1/2" style={{ bottom: `${(valor / topo) * 100}%` }}>
              {valor}
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          {/* mt-5: folga para o número em cima da barra mais alta. */}
          <div className="relative mt-5 h-40 sm:h-48">
            {marcas.map((valor) => (
              <div
                key={valor}
                className="absolute inset-x-0 border-t border-ja-line"
                style={{ bottom: `${(valor / topo) * 100}%` }}
                aria-hidden
              />
            ))}
            <ol className="relative flex h-full items-end" aria-label="Vendas por mês nos últimos 12 meses">
              {meses.map((mes, indice) => {
                const quantidade = mes.clinicas.length;
                const rotulo = quantidade > 0 && (indice === indicePico || indice === ultimo);
                const nomes = mes.clinicas.slice(0, 4);
                return (
                  <li
                    key={mes.chave}
                    tabIndex={0}
                    aria-label={`${mes.mes} ${mes.ano}: ${clinicasTexto(quantidade)}`}
                    className="group relative flex h-full min-w-0 flex-1 flex-col items-center justify-end outline-none"
                  >
                    {/* Faixa de hover: o mês inteiro é o alvo, não só a barra. */}
                    <span className="absolute inset-x-0.5 inset-y-0 rounded-md group-hover:bg-ja-subtle group-focus-visible:bg-ja-subtle group-focus-visible:ring-2 group-focus-visible:ring-ja-teal" aria-hidden />
                    {quantidade > 0 ? (
                      <span
                        className="relative w-3/5 max-w-6 rounded-t bg-ja-teal transition-colors group-hover:bg-ja-teal-hover"
                        style={{ height: `${(quantidade / topo) * 100}%` }}
                        aria-hidden
                      >
                        {rotulo ? (
                          <span className="absolute bottom-full left-1/2 mb-1 -translate-x-1/2 text-xs font-semibold tabular-nums text-ja-ink">
                            {quantidade}
                          </span>
                        ) : null}
                      </span>
                    ) : null}

                    <span
                      role="tooltip"
                      className={`pointer-events-none absolute bottom-full z-10 mb-2 hidden w-max max-w-48 rounded-lg border border-ja-line bg-ja-card px-3 py-2 text-left shadow-lg group-hover:block group-focus-visible:block ${lado(indice, meses.length)}`}
                    >
                      <span className="block text-sm font-semibold tabular-nums text-ja-ink">{clinicasTexto(quantidade)}</span>
                      <span className="block text-xs text-ja-muted">
                        {mes.mes} {mes.ano}
                      </span>
                      {nomes.length > 0 ? (
                        <span className="mt-1 block text-xs text-ja-muted">
                          {nomes.join(", ")}
                          {quantidade > nomes.length ? ` e mais ${quantidade - nomes.length}` : ""}
                        </span>
                      ) : null}
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>

          <ol className="mt-2 flex text-[11px] text-ja-muted" aria-hidden>
            {meses.map((mes, indice) => {
              /* No celular, um mês sim e outro não; o último (o atual) sempre aparece. */
              const someNoCelular = (ultimo - indice) % 2 === 1;
              /* O ano vai embaixo do primeiro mês visível e de cada janeiro. */
              const anoNoComputador = indice === 0 || mes.mes === "Jan";
              const anoNoCelular = !someNoCelular && (indice === ultimo % 2 || mes.mes === "Jan");
              const classeAno =
                anoNoCelular && anoNoComputador ? "" : anoNoCelular ? "sm:invisible" : anoNoComputador ? "invisible sm:visible" : "invisible";
              return (
                <li key={mes.chave} className={`min-w-0 flex-1 whitespace-nowrap text-center leading-tight ${someNoCelular ? "invisible sm:visible" : ""}`}>
                  {mes.mes}
                  <span className={`block ${classeAno}`}>{mes.ano}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </article>
  );
}

const SITUACOES: { chave: Situacao; nome: string; cor: string; texto: string }[] = [
  { chave: "em_vigor", nome: "Em vigor", cor: "bg-[#059669] dark:bg-[#10b981]", texto: "text-white dark:text-[#0b1520]" },
  { chave: "pausada", nome: "Pausadas", cor: "bg-[#d97706] dark:bg-[#e08e0b]", texto: "text-[#1a2a2e] dark:text-[#0b1520]" },
  { chave: "encerrou", nome: "Encerradas", cor: "bg-[#7c8a9e] dark:bg-[#8193a8]", texto: "text-white dark:text-[#0b1520]" },
];

function parcela(valor: number, total: number) {
  return `${Math.round((valor / total) * 100)}%`;
}

export function GraficoSituacao({ emVigor, pausadas, encerradas }: { emVigor: number; pausadas: number; encerradas: number }) {
  const valores: Record<Situacao, number> = { em_vigor: emVigor, pausada: pausadas, encerrou: encerradas };
  const total = emVigor + pausadas + encerradas;
  const partes = SITUACOES.filter((situacao) => valores[situacao.chave] > 0);

  return (
    <article className="flex min-w-0 flex-col rounded-2xl border border-ja-line bg-ja-card p-4 sm:p-5">
      <h2 className="font-semibold">Quem segue com você</h2>
      <p className="mt-4 text-5xl font-bold tracking-tight text-ja-ink">{total > 0 ? parcela(emVigor, total) : "—"}</p>
      <p className="mt-1 text-sm text-ja-muted">das clínicas que assinaram seguem em vigor</p>

      <div className="mt-auto pt-6">
        <div
          className="flex h-7 gap-0.5"
          role="group"
          aria-label={partes.map((parte) => `${parte.nome}: ${valores[parte.chave]} (${parcela(valores[parte.chave], total)})`).join(", ")}
        >
          {partes.map((parte, indice) => {
            const valor = valores[parte.chave];
            const fracao = valor / total;
            return (
              <div
                key={parte.chave}
                tabIndex={0}
                aria-label={`${parte.nome}: ${clinicasTexto(valor)}, ${parcela(valor, total)}`}
                className={`group relative flex min-w-1 items-center rounded px-2 outline-none transition-opacity hover:opacity-85 focus-visible:ring-2 focus-visible:ring-ja-teal focus-visible:ring-offset-2 focus-visible:ring-offset-ja-card ${parte.cor}`}
                style={{ flexGrow: valor, flexBasis: 0 }}
              >
                {fracao >= 0.16 ? (
                  <span className={`text-xs font-semibold tabular-nums ${parte.texto}`} aria-hidden>
                    {parcela(valor, total)}
                  </span>
                ) : null}
                <span
                  role="tooltip"
                  className={`pointer-events-none absolute bottom-full z-10 mb-2 hidden w-max rounded-lg border border-ja-line bg-ja-card px-3 py-2 shadow-lg group-hover:block group-focus-visible:block ${
                    indice === partes.length - 1 && partes.length > 1 ? "right-0" : "left-0"
                  }`}
                >
                  <span className="block text-sm font-semibold tabular-nums text-ja-ink">
                    {clinicasTexto(valor)} · {parcela(valor, total)}
                  </span>
                  <span className="block text-xs text-ja-muted">{parte.nome}</span>
                </span>
              </div>
            );
          })}
        </div>

        <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ja-muted">
          {SITUACOES.filter((situacao) => situacao.chave !== "pausada" || pausadas > 0).map((situacao) => (
            <li key={situacao.chave} className="flex items-center gap-1.5">
              <span className={`size-2.5 rounded-sm ${situacao.cor}`} aria-hidden />
              {situacao.nome}
              <strong className="font-semibold tabular-nums text-ja-ink">{valores[situacao.chave]}</strong>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
