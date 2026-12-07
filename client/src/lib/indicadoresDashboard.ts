/**
 * Indicadores da Visão geral do Dashboard PCP.
 *
 * Cada linha de ordem no banco é UMA BOCA: uma OP lançada em 6 bocas tem 6
 * linhas. Por isso os indicadores contam OPs distintas e informam as bocas à
 * parte.
 */

export interface LinhaDeOrdem {
  op: string | number;
  status: string;
  metros?: number | string | null;
  dataEntrega?: unknown;
  updatedAt?: unknown;
  createdAt?: unknown;
}

/**
 * Datas "de calendário" (entrada, saída, entrega) são gravadas como meia-noite
 * em UTC. Convertidas para o horário do Brasil elas voltam um dia. Aqui só o
 * dia é usado, sem fuso.
 */
export function diaDoBanco(valor: unknown): string {
  if (!valor) return '';
  const texto = valor instanceof Date ? valor.toISOString() : String(valor);
  return /^\d{4}-\d{2}-\d{2}/.test(texto) ? texto.slice(0, 10) : '';
}

/** Dia local (AAAA-MM-DD) de um instante, por exemplo o momento da conclusão. */
export function diaLocalDoInstante(valor: unknown): string {
  if (!valor) return '';
  const d = valor instanceof Date ? valor : new Date(String(valor));
  if (isNaN(d.getTime())) return '';
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

const ENCERRADOS = ['CONCLUÍDO', 'FINALIZADO', 'CANCELADA'];
const metros = (lista: LinhaDeOrdem[]) => lista.reduce((soma, o) => soma + (Number(o.metros) || 0), 0);
const ops = (lista: LinhaDeOrdem[]) => new Set(lista.map(o => String(o.op)));

/**
 * @param ordens linhas atuais do sistema (todas as não removidas, de qualquer status)
 * @param historico linhas concluídas no período escolhido
 */
export function calcularIndicadores(ordens: LinhaDeOrdem[], historico: LinhaDeOrdem[]) {
  const comStatus = (s: string) => ordens.filter(o => o.status === s);
  // Em andamento = ainda vai produzir (concluídas e canceladas ficam de fora)
  const emAndamento = ordens.filter(o => !ENCERRADOS.includes(o.status));
  const linhasEmProducao = comStatus('EM PRODUÇÃO');
  const linhasAguardando = comStatus('AGUARDANDO');
  const linhasPausadas = comStatus('PAUSADO');
  // Canceladas ficam na lista de ordens (o histórico do servidor só traz concluídas)
  const linhasCanceladas = comStatus('CANCELADA');

  // Uma OP só conta como finalizada quando não resta nenhuma boca dela em andamento
  const opsEmAndamento = ops(emAndamento);
  const opsNoHistorico = ops(historico);
  const opsFinalizadas = Array.from(opsNoHistorico).filter(op => !opsEmAndamento.has(op));
  const totalDeOps = new Set([...Array.from(opsEmAndamento), ...Array.from(opsNoHistorico)]).size;

  // Pontualidade por OP: no prazo quando TODAS as bocas terminaram até o dia da entrega
  let noPrazo = 0;
  let atrasadas = 0;
  for (const op of opsFinalizadas) {
    const bocas = historico.filter(o => String(o.op) === op && diaDoBanco(o.dataEntrega));
    if (bocas.length === 0) continue; // sem data de entrega não entra na conta
    const todasNoPrazo = bocas.every(o => diaLocalDoInstante(o.updatedAt || o.createdAt) <= diaDoBanco(o.dataEntrega));
    if (todasNoPrazo) noPrazo++; else atrasadas++;
  }
  const comPrazo = noPrazo + atrasadas;

  const metrosNaFila = metros(emAndamento);
  const metrosConcluidos = metros(historico);

  return {
    total: totalDeOps,
    concluidas: opsFinalizadas.length,
    emProducao: ops(linhasEmProducao).size, bocasEmProducao: linhasEmProducao.length,
    aguardando: ops(linhasAguardando).size, bocasAguardando: linhasAguardando.length,
    pausadas: ops(linhasPausadas).size, bocasPausadas: linhasPausadas.length,
    canceladas: ops(linhasCanceladas).size,
    totalMetros: metrosNaFila + metrosConcluidos,
    metrosNaFila,
    metrosConcluidos,
    taxaEntrega: totalDeOps > 0 ? Math.round((opsFinalizadas.length / totalDeOps) * 100) : 0,
    taxaPontualidade: comPrazo > 0 ? Math.round((noPrazo / comPrazo) * 100) : 0,
    comPrazo,
    concluidasNoPrazo: noPrazo,
    concluidasAtrasadas: atrasadas,
    emAndamento,
  };
}
