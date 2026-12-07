/**
 * Alertas de entrega próxima, mostrados no rodapé da folha impressa da
 * programação de cada tear.
 *
 * Entra no alerta toda ordem ainda não encerrada cuja entrega é hoje, amanhã
 * ou em até 2 dias. Ordens já atrasadas também entram, porque são ainda mais
 * urgentes. Várias bocas da mesma OP viram um aviso só.
 */

export interface OrdemParaAlerta {
  op: string | number;
  cliente?: string | null;
  referencia?: string | null;
  status?: string | null;
  /** AAAA-MM-DD (pode vir com hora depois; só o dia é usado) */
  dataEntrega?: string | null;
  numeroBoca?: number | null;
  metros?: number | null;
}

export interface AlertaDeEntrega {
  op: string;
  cliente: string;
  referencia: string;
  /** AAAA-MM-DD */
  dataEntrega: string;
  /** Dias de calendário até a entrega: 0 = hoje, 1 = amanhã, negativo = atrasada. */
  dias: number;
  bocas: number[];
  metros: number;
  texto: string;
}

export const DIAS_DE_ALERTA = 2;
const ENCERRADAS = ["CONCLUÍDO", "FINALIZADO", "CANCELADA"];

const paraUtc = (iso: string) => {
  const [a, m, d] = iso.split("-").map(Number);
  return Date.UTC(a, m - 1, d);
};
const dataBr = (iso: string) => iso.split("-").reverse().join("/");

export function hojeIsoLocal(agora: Date = new Date()): string {
  return `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, "0")}-${String(agora.getDate()).padStart(2, "0")}`;
}

export function textoDoAlerta(a: Pick<AlertaDeEntrega, "op" | "cliente" | "dataEntrega" | "dias">): string {
  const quem = `a OP ${a.op} do cliente ${a.cliente}`;
  const dia = dataBr(a.dataEntrega);
  if (a.dias < 0) {
    const atraso = Math.abs(a.dias);
    return `ATRASADA: ${quem} tinha entrega em ${dia}, há ${atraso} ${atraso === 1 ? "dia" : "dias"}.`;
  }
  if (a.dias === 0) return `PRIORIDADE: ${quem} tem entrega HOJE, ${dia}.`;
  if (a.dias === 1) return `PRIORIDADE: ${quem} tem entrega AMANHÃ, ${dia} (em 1 dia).`;
  return `PRIORIDADE: ${quem} tem entrega em ${dia}, em ${a.dias} dias.`;
}

/**
 * ALERTAS DE MONTAGEM: olham o INÍCIO DA PRODUÇÃO, não a entrega.
 * Se a produção começa hoje, amanhã ou em até 2 dias (ou já deveria ter
 * começado) e a montagem ainda não foi concluída, o tear precisa ser montado logo.
 */
export interface AlertaDeInicio extends Omit<AlertaDeEntrega, "dataEntrega"> {
  /** AAAA-MM-DD do início da produção */
  dataInicio: string;
}

export function textoDoAlertaDeInicio(a: Pick<AlertaDeInicio, "op" | "cliente" | "dataInicio" | "dias">): string {
  const quem = `a OP ${a.op} do cliente ${a.cliente}`;
  const dia = dataBr(a.dataInicio);
  if (a.dias < 0) {
    const atraso = Math.abs(a.dias);
    return `MONTAGEM ATRASADA: ${quem} devia ter iniciado a produção em ${dia}, há ${atraso} ${atraso === 1 ? "dia" : "dias"}.`;
  }
  if (a.dias === 0) return `MONTAR JÁ: ${quem} inicia a produção HOJE, ${dia}.`;
  if (a.dias === 1) return `MONTAR LOGO: ${quem} inicia a produção AMANHÃ, ${dia} (em 1 dia).`;
  return `MONTAR LOGO: ${quem} inicia a produção em ${dia}, em ${a.dias} dias.`;
}

export function alertasDeInicio(
  montagens: (Omit<OrdemParaAlerta, "dataEntrega"> & { dataInicio?: string | null })[],
  hojeIso: string = hojeIsoLocal(),
  limiteDias: number = DIAS_DE_ALERTA
): AlertaDeInicio[] {
  return alertasDeEntrega(
    montagens.map(m => ({ ...m, dataEntrega: m.dataInicio })),
    hojeIso,
    limiteDias
  ).map(({ dataEntrega, ...resto }) => {
    const alerta = { ...resto, dataInicio: dataEntrega };
    return { ...alerta, texto: textoDoAlertaDeInicio(alerta) };
  });
}

export function alertasDeEntrega(
  ordens: OrdemParaAlerta[],
  hojeIso: string = hojeIsoLocal(),
  limiteDias: number = DIAS_DE_ALERTA
): AlertaDeEntrega[] {
  const grupos = new Map<string, AlertaDeEntrega>();

  for (const o of ordens) {
    if (ENCERRADAS.includes(String(o.status || ""))) continue;
    const entrega = String(o.dataEntrega || "").slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(entrega)) continue;
    const dias = Math.round((paraUtc(entrega) - paraUtc(hojeIso)) / 86400000);
    if (dias > limiteDias) continue;

    const cliente = (o.cliente || "").trim() || "sem cliente";
    const chave = `${o.op}|${cliente.toLowerCase()}|${entrega}`;
    const grupo = grupos.get(chave) || {
      op: String(o.op), cliente, referencia: (o.referencia || "").trim(), dataEntrega: entrega,
      dias, bocas: [], metros: 0, texto: "",
    };
    if (o.numeroBoca && !grupo.bocas.includes(o.numeroBoca)) grupo.bocas.push(o.numeroBoca);
    grupo.metros += Number(o.metros) || 0;
    grupos.set(chave, grupo);
  }

  return Array.from(grupos.values())
    .map(g => ({ ...g, bocas: g.bocas.sort((a, b) => a - b), texto: textoDoAlerta(g) }))
    // Mais urgente primeiro: atrasadas, hoje, amanhã, em 2 dias
    .sort((a, b) => a.dias - b.dias || a.op.localeCompare(b.op, "pt-BR", { numeric: true }));
}
