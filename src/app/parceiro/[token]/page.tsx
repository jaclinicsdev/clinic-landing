import type { Metadata } from "next";

import { MolduraAssinatura } from "@/components/assinatura/moldura";
import { reais, urlApi } from "@/lib/planos-publicos";

import { GraficoSituacao, GraficoVendasPorMes } from "./graficos";

/** O link é secreto: fora do Google e sem vazar o endereço para outros sites. */
export const metadata: Metadata = {
  title: "Painel do parceiro | J.A. Clinics",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type Situacao = "em_vigor" | "pausada" | "encerrou";

interface Venda {
  clinica: string;
  situacao: Situacao;
  desde: string;
  mensal: number;
  comissao: number | null;
}

interface Relatorio {
  codigo: string;
  parceiro: string | null;
  descontoPercentual: number;
  comissaoPercentual: number | null;
  cupomAtivo: boolean;
  vendas: number;
  emVigor: number;
  pausadas: number;
  encerradas: number;
  mensalEmVigor: number;
  comissaoMensal: number | null;
  clinicas: Venda[];
  geradoEm: string;
}

type Resultado = { ok: true; relatorio: Relatorio } | { ok: false; mensagem: string };

const SITUACAO: Record<Situacao, { texto: string; classe: string }> = {
  em_vigor: { texto: "Em vigor", classe: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200" },
  pausada: { texto: "Pausada", classe: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200" },
  encerrou: { texto: "Encerrou", classe: "bg-ja-subtle text-ja-muted" },
};

async function buscarRelatorio(token: string): Promise<Resultado> {
  const url = urlApi(`/parceiros/${encodeURIComponent(token)}`);
  if (!url) return { ok: false, mensagem: "O endereço da API não está configurado." };
  try {
    const resposta = await fetch(url, { cache: "no-store" });
    const corpo = (await resposta.json().catch(() => null)) as (Relatorio & { message?: string }) | null;
    if (!resposta.ok || !corpo) {
      return { ok: false, mensagem: corpo?.message || "Não foi possível carregar as vendas agora. Tente de novo em instantes." };
    }
    return { ok: true, relatorio: corpo };
  } catch {
    return { ok: false, mensagem: "Não foi possível carregar as vendas agora. Tente de novo em instantes." };
  }
}

function porcentagem(valor: number) {
  return `${valor.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}%`;
}

/** "nov. de 2026" → "Nov 2026". */
function mesAno(iso: string) {
  const partes = new Intl.DateTimeFormat("pt-BR", { month: "short", year: "numeric", timeZone: "America/Sao_Paulo" }).formatToParts(
    new Date(iso),
  );
  const mes = (partes.find((parte) => parte.type === "month")?.value ?? "").replace(".", "");
  const ano = partes.find((parte) => parte.type === "year")?.value ?? "";
  return `${mes.charAt(0).toUpperCase()}${mes.slice(1)} ${ano}`.trim();
}

function dataHora(iso: string) {
  return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "America/Sao_Paulo" }).format(
    new Date(iso),
  );
}

function Cartao({
  titulo,
  valor,
  detalhe,
  destaque = false,
  largo = false,
}: {
  titulo: string;
  valor: string;
  detalhe: string;
  destaque?: boolean;
  /** Ocupa a linha inteira no celular. */
  largo?: boolean;
}) {
  return (
    <article
      className={`rounded-2xl border p-4 sm:p-5 ${largo ? "col-span-2 lg:col-span-1" : ""} ${
        destaque ? "border-ja-teal bg-ja-teal text-white" : "border-ja-line bg-ja-card"
      }`}
    >
      <p className={`text-[11px] font-semibold uppercase tracking-[0.14em] ${destaque ? "text-white/80" : "text-ja-muted"}`}>
        {titulo}
      </p>
      <p className="mt-2 text-xl font-bold tracking-tight tabular-nums sm:text-2xl">{valor}</p>
      <p className={`mt-1 text-xs ${destaque ? "text-white/80" : "text-ja-muted"}`}>{detalhe}</p>
    </article>
  );
}

export default async function PainelParceiro({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const resultado = await buscarRelatorio(token);

  if (!resultado.ok) {
    return (
      <MolduraAssinatura>
        <div className="rounded-2xl border border-ja-line bg-ja-card p-6 sm:p-8">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ja-teal">Painel do parceiro</p>
          <h1 className="mt-2 text-2xl font-bold tracking-tight">Não deu para abrir este painel</h1>
          <p className="mt-3 text-sm text-ja-muted">{resultado.mensagem}</p>
        </div>
      </MolduraAssinatura>
    );
  }

  const r = resultado.relatorio;
  const temComissao = r.comissaoPercentual !== null && r.comissaoMensal !== null;

  return (
    <MolduraAssinatura larga>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ja-teal">Painel do parceiro</p>
          <h1 className="mt-1 text-3xl font-bold tracking-tight">{r.parceiro ? `Olá, ${r.parceiro}` : "Suas vendas"}</h1>
          <p className="mt-2 max-w-2xl text-sm text-ja-muted">
            Clínicas que assinaram a J.A. Clinics com o seu cupom. O cupom dá {porcentagem(r.descontoPercentual)} de desconto na
            assinatura.
          </p>
        </div>
        <div className="rounded-xl border border-dashed border-ja-teal px-4 py-2 text-center">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-ja-muted">Seu cupom</p>
          <p className="font-mono text-lg font-bold tracking-wider text-ja-teal">{r.codigo}</p>
        </div>
      </div>

      {!r.cupomAtivo ? (
        <p className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-900/30 dark:text-amber-100">
          Este cupom não aceita assinaturas novas no momento. As vendas que estão em vigor continuam contando.
        </p>
      ) : null}

      <section className={`mt-6 grid grid-cols-2 gap-3 ${temComissao ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        <Cartao titulo="Vendas" valor={r.vendas.toLocaleString("pt-BR")} detalhe="Clínicas que já pagaram com o cupom" />
        <Cartao
          titulo="Em vigor"
          valor={r.emVigor.toLocaleString("pt-BR")}
          detalhe={r.pausadas > 0 ? `${r.pausadas} pausada(s) · ${r.encerradas} encerrada(s)` : `${r.encerradas} encerrada(s)`}
        />
        <Cartao
          titulo="Mensalidade em vigor"
          valor={reais(r.mensalEmVigor)}
          detalhe="O que essas clínicas pagam por mês"
          largo={!temComissao}
        />
        {temComissao ? (
          <Cartao
            titulo="Sua comissão no mês"
            valor={reais(r.comissaoMensal ?? 0)}
            detalhe={`${porcentagem(r.comissaoPercentual ?? 0)} da mensalidade em vigor`}
            destaque
          />
        ) : null}
      </section>

      {r.vendas > 0 ? (
        <section className="mt-6 grid gap-3 lg:grid-cols-3" aria-label="Gráficos">
          <GraficoVendasPorMes vendas={r.clinicas} agora={new Date(r.geradoEm)} />
          <GraficoSituacao emVigor={r.emVigor} pausadas={r.pausadas} encerradas={r.encerradas} />
        </section>
      ) : null}

      <section className="mt-6 overflow-hidden rounded-2xl border border-ja-line bg-ja-card">
        <div className="border-b border-ja-line px-5 py-4">
          <h2 className="font-semibold">Vendas</h2>
          <p className="mt-1 text-sm text-ja-muted">
            Por privacidade, cada clínica aparece só com as iniciais do nome.
          </p>
        </div>
        {r.clinicas.length === 0 ? (
          <p className="px-5 py-8 text-sm text-ja-muted">
            Nenhuma clínica assinou com o seu cupom ainda. Assim que a primeira pagar, ela aparece aqui.
          </p>
        ) : (
          <>
          {/* Celular: cartões, para a comissão aparecer sem rolar para o lado. */}
          <ul className="divide-y divide-ja-line sm:hidden">
            {r.clinicas.map((venda, indice) => {
              const situacao = SITUACAO[venda.situacao];
              const emVigor = venda.situacao === "em_vigor";
              return (
                <li key={`${venda.desde}-${indice}`} className="px-5 py-3 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <span className="font-medium">{venda.clinica}</span>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium ${situacao.classe}`}>
                      {situacao.texto}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-3 text-xs text-ja-muted">
                    <span>Desde {mesAno(venda.desde)}</span>
                    {emVigor ? (
                      <span className="tabular-nums">
                        {reais(venda.mensal)}/mês
                        {temComissao ? (
                          <>
                            {" · "}
                            <strong className="font-semibold text-ja-ink">{reais(venda.comissao ?? 0)}</strong>
                          </>
                        ) : null}
                      </span>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
          <div className="hidden overflow-x-auto sm:block">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="bg-ja-surface text-ja-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Clínica</th>
                  <th className="px-5 py-3 font-medium">Desde</th>
                  <th className="px-5 py-3 font-medium">Situação</th>
                  <th className="px-5 py-3 text-right font-medium">Mensalidade</th>
                  {temComissao ? <th className="px-5 py-3 text-right font-medium">Comissão</th> : null}
                </tr>
              </thead>
              <tbody>
                {r.clinicas.map((venda, indice) => {
                  const situacao = SITUACAO[venda.situacao];
                  const emVigor = venda.situacao === "em_vigor";
                  return (
                    <tr key={`${venda.desde}-${indice}`} className="border-t border-ja-line">
                      <td className="px-5 py-3 font-medium">{venda.clinica}</td>
                      <td className="px-5 py-3">{mesAno(venda.desde)}</td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${situacao.classe}`}>
                          {situacao.texto}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums">{emVigor ? reais(venda.mensal) : "—"}</td>
                      {temComissao ? (
                        <td className="px-5 py-3 text-right tabular-nums">{emVigor ? reais(venda.comissao ?? 0) : "—"}</td>
                      ) : null}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </section>

      <div className="mt-6 space-y-1 text-xs text-ja-muted">
        <p>
          <strong className="font-semibold">Em vigor</strong> é a clínica que segue pagando com o seu cupom. Plano anual entra
          dividido por 12. Pausada é a cobrança no cartão suspensa; encerrou é quem cancelou ou trocou de cupom.
        </p>
        {temComissao ? (
          <p>A comissão é uma prévia do mês. O valor do repasse é confirmado pela J.A. Clinics.</p>
        ) : null}
        <p>Atualizado em {dataHora(r.geradoEm)}. Este link é pessoal: não compartilhe.</p>
      </div>
    </MolduraAssinatura>
  );
}
