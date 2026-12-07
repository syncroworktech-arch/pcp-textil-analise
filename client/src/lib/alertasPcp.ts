/**
 * Motor de alertas do PCP OS.
 *
 * Olha as ordens, as paradas e os teares e devolve uma lista curta, já em
 * ordem de importância, do que o PCP precisa saber AGORA: o que aconteceu,
 * por que importa e o que fazer. Função pura (sem tela, sem banco), para
 * poder ser testada com datas fixas.
 *
 * Regras:
 *  - Ordem atrasada, entrega hoje, amanhã ou em 2 dias.
 *  - Ordem programada para terminar DEPOIS da entrega (vai atrasar se nada mudar).
 *  - Ordem que já deveria ter começado e segue aguardando.
 *  - Ordem que passou do final programado e não foi concluída.
 *  - Ordem pausada com entrega chegando.
 *  - Tear parado: quanto tempo, e quais entregas urgentes ele está segurando.
 *  - Tear que parou várias vezes no dia.
 *  - Tear sem nenhuma programação.
 *  - Ordem sem data de entrega (o sistema não consegue vigiar o prazo).
 *
 * Cada OP gera no máximo UM alerta (o motivo mais grave), com os demais
 * motivos listados como observações, para não inundar o PCP.
 */

export type NivelAlerta = "critico" | "atencao" | "info";

export type TipoAlerta =
  | "ATRASADA" | "ENTREGA_HOJE" | "ENTREGA_AMANHA" | "ENTREGA_2_DIAS"
  | "RISCO_PRAZO" | "NAO_INICIADA" | "FINAL_VENCIDO" | "PAUSADA" | "SEM_DATA"
  | "TEAR_PARADO" | "PARADAS_REPETIDAS" | "TEAR_LIVRE";

export interface OrdemDoAlerta {
  id: string | number;
  op: string | number;
  cliente?: string | null;
  referencia?: string | null;
  status?: string | null;
  metros?: number | null;
  maquinaId?: number | null;
  numeroBoca?: number | null;
  /** AAAA-MM-DD: início programado */
  dataEntrada?: string | null;
  /** AAAA-MM-DD: final programado */
  dataSaida?: string | null;
  /** AAAA-MM-DD */
  dataEntrega?: string | null;
}

export interface ParadaDoAlerta {
  id: number;
  maquinaId: number;
  motivo?: string | null;
  inicio: string | Date;
  fim?: string | Date | null;
}

export interface MaquinaDoAlerta {
  id: number;
  nome: string;
  ativa?: boolean | null;
}

export interface AlertaPcp {
  /** Identidade do assunto (não muda ao longo dos dias). */
  id: string;
  /** Chave de "dispensar": muda com o dia e com a gravidade, então o aviso volta se piorar ou no dia seguinte. */
  chave: string;
  nivel: NivelAlerta;
  tipo: TipoAlerta;
  titulo: string;
  mensagem: string;
  /** O que o PCP pode fazer a respeito. */
  acao: string;
  /** Outros problemas da mesma ordem / do mesmo tear. */
  observacoes: string[];
  /** Tela onde se resolve. */
  rota: string;
  op?: string;
  cliente?: string;
  maquinaNome?: string;
  /** Quantos itens o aviso junta (ex.: vários teares livres num aviso só). */
  quantidade?: number;
  /** Menor = mais urgente (dentro do mesmo nível). */
  urgencia: number;
}

const ENCERRADAS = ["CONCLUÍDO", "FINALIZADO", "CANCELADA"];
const PESO: Record<NivelAlerta, number> = { critico: 0, atencao: 1, info: 2 };

const dia = (v: unknown) => {
  const t = String(v || "").slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(t) ? t : "";
};
const utc = (iso: string) => { const [a, m, d] = iso.split("-").map(Number); return Date.UTC(a, m - 1, d); };
const diasEntre = (de: string, ate: string) => Math.round((utc(ate) - utc(de)) / 86400000);
const br = (iso: string) => iso.split("-").reverse().join("/");
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`;
const isoDoAparelho = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export function duracao(minutos: number): string {
  if (minutos < 60) return `${minutos} min`;
  const h = Math.floor(minutos / 60), m = minutos % 60;
  return m ? `${h}h${String(m).padStart(2, "0")}` : `${h}h`;
}

interface GrupoOp {
  op: string; cliente: string; referencia: string;
  linhas: OrdemDoAlerta[]; metros: number;
  entrega: string; inicio: string; final: string;
  onde: string; maquinas: number[];
}

function agruparPorOp(ordens: OrdemDoAlerta[], nomeDoTear: (id?: number | null) => string): GrupoOp[] {
  const grupos = new Map<string, GrupoOp>();
  for (const o of ordens) {
    if (ENCERRADAS.includes(String(o.status || ""))) continue;
    if (!(Number(o.metros) > 0)) continue;
    const cliente = (o.cliente || "").trim() || "sem cliente";
    const chave = `${o.op}|${cliente.toLowerCase()}`;
    const g = grupos.get(chave) || { op: String(o.op), cliente, referencia: (o.referencia || "").trim(), linhas: [], metros: 0, entrega: "", inicio: "", final: "", onde: "", maquinas: [] };
    g.linhas.push(o);
    g.metros += Number(o.metros) || 0;
    const e = dia(o.dataEntrega), i = dia(o.dataEntrada), f = dia(o.dataSaida);
    if (e && (!g.entrega || e < g.entrega)) g.entrega = e;   // a entrega mais próxima manda
    if (i && (!g.inicio || i < g.inicio)) g.inicio = i;      // o primeiro início
    if (f && f > g.final) g.final = f;                       // o último final
    if (o.maquinaId && !g.maquinas.includes(o.maquinaId)) g.maquinas.push(o.maquinaId);
    grupos.set(chave, g);
  }
  for (const g of Array.from(grupos.values())) {
    const porTear = new Map<string, number[]>();
    for (const l of g.linhas) {
      const nome = nomeDoTear(l.maquinaId);
      const bocas = porTear.get(nome) || [];
      if (l.numeroBoca && !bocas.includes(l.numeroBoca)) bocas.push(l.numeroBoca);
      porTear.set(nome, bocas);
    }
    g.onde = Array.from(porTear.entries())
      .map(([nome, bocas]) => bocas.length ? `${nome} (${bocas.length > 1 ? "bocas" : "boca"} ${bocas.sort((a, b) => a - b).join(", ")})` : nome)
      .join(" e ");
  }
  return Array.from(grupos.values());
}

function alertaDaOrdem(g: GrupoOp, hoje: string): AlertaPcp | null {
  const quem = `OP ${g.op} (${g.cliente})`;
  const carga = `${g.metros} m em ${g.onde}`;
  const todasAguardando = g.linhas.every(l => l.status === "AGUARDANDO");
  const algumaPausada = g.linhas.some(l => l.status === "PAUSADO");
  const emProducao = g.linhas.some(l => l.status === "EM PRODUÇÃO");
  const diasEntrega = g.entrega ? diasEntre(hoje, g.entrega) : null;
  const estouro = g.entrega && g.final ? diasEntre(g.entrega, g.final) : 0; // final programado depois da entrega

  // Cada motivo encontrado; o primeiro (mais grave) vira o alerta, o resto vira observação
  const motivos: { tipo: TipoAlerta; nivel: NivelAlerta; titulo: string; mensagem: string; acao: string; urgencia: number }[] = [];

  if (diasEntrega !== null && diasEntrega < 0) {
    const atraso = -diasEntrega;
    motivos.push({
      tipo: "ATRASADA", nivel: "critico", urgencia: diasEntrega,
      titulo: `Atrasada há ${plural(atraso, "dia", "dias")}`,
      mensagem: `${quem} tinha entrega em ${br(g.entrega)}. Ainda faltam ${carga}.`,
      acao: emProducao ? "Mantenha rodando sem trocar a ordem e avise o cliente da nova data." : "Coloque na frente da fila do tear e avise o cliente da nova data.",
    });
  } else if (diasEntrega === 0) {
    motivos.push({
      tipo: "ENTREGA_HOJE", nivel: "critico", urgencia: 0,
      titulo: "Entrega hoje",
      mensagem: `${quem} tem entrega HOJE, ${br(g.entrega)}. Faltam ${carga}.`,
      acao: emProducao ? "Acompanhe de perto até concluir." : "Ainda não está em produção: inicie agora ou avise o cliente.",
    });
  } else if (diasEntrega === 1) {
    motivos.push({
      tipo: "ENTREGA_AMANHA", nivel: emProducao ? "atencao" : "critico", urgencia: 1,
      titulo: emProducao ? "Entrega amanhã" : "Entrega amanhã e ainda não começou",
      mensagem: `${quem} tem entrega AMANHÃ, ${br(g.entrega)}. Faltam ${carga}.`,
      acao: emProducao ? "Confirme que termina hoje ou amanhã cedo." : "Passe à frente das ordens com prazo mais folgado.",
    });
  } else if (diasEntrega === 2) {
    motivos.push({
      tipo: "ENTREGA_2_DIAS", nivel: "atencao", urgencia: 2,
      titulo: "Entrega em 2 dias",
      mensagem: `${quem} tem entrega em ${br(g.entrega)}. Faltam ${carga}.`,
      acao: "Confira se a posição dela na fila dá tempo.",
    });
  }

  if (diasEntrega !== null && diasEntrega >= 0 && estouro > 0) {
    motivos.push({
      tipo: "RISCO_PRAZO", nivel: diasEntrega <= 2 ? "critico" : "atencao", urgencia: diasEntrega + 0.5,
      titulo: "Vai atrasar se nada mudar",
      mensagem: `${quem} está programada para terminar em ${br(g.final)}, ${plural(estouro, "dia", "dias")} depois da entrega (${br(g.entrega)}). ${carga}.`,
      acao: "Adiante a ordem, divida em mais bocas ou combine nova data com o cliente.",
    });
  }

  if (g.final && g.final < hoje && !(diasEntrega !== null && diasEntrega < 0)) {
    const passou = diasEntre(g.final, hoje);
    motivos.push({
      tipo: "FINAL_VENCIDO", nivel: "atencao", urgencia: 10 - passou,
      titulo: "Passou do final programado",
      mensagem: `${quem} deveria ter terminado em ${br(g.final)} (há ${plural(passou, "dia", "dias")}) e segue aberta. ${carga}.`,
      acao: "Se já terminou, conclua a ordem no sistema. Se não, atualize a programação.",
    });
  } else if (todasAguardando && g.inicio && g.inicio < hoje) {
    const passou = diasEntre(g.inicio, hoje);
    motivos.push({
      tipo: "NAO_INICIADA", nivel: "atencao", urgencia: 12 - passou,
      titulo: "Deveria ter começado",
      mensagem: `${quem} tinha início em ${br(g.inicio)} (há ${plural(passou, "dia", "dias")}) e ainda está aguardando. ${carga}.`,
      acao: "Inicie a produção ou ajuste a data de início.",
    });
  }

  if (algumaPausada && diasEntrega !== null && diasEntrega >= 0 && diasEntrega <= 5) {
    motivos.push({
      tipo: "PAUSADA", nivel: diasEntrega <= 2 ? "critico" : "atencao", urgencia: diasEntrega + 0.2,
      titulo: "Pausada com entrega chegando",
      mensagem: `${quem} está pausada e a entrega é em ${br(g.entrega)} (${diasEntrega === 0 ? "hoje" : `em ${plural(diasEntrega, "dia", "dias")}`}).`,
      acao: "Retome a produção ou veja o que está travando.",
    });
  }

  if (!g.entrega) {
    motivos.push({
      tipo: "SEM_DATA", nivel: "info", urgencia: 30,
      titulo: "Sem data de entrega",
      mensagem: `${quem} não tem data de entrega. ${carga}.`,
      acao: "Preencha a data para o sistema vigiar o prazo.",
    });
  }

  if (motivos.length === 0) return null;
  motivos.sort((a, b) => PESO[a.nivel] - PESO[b.nivel] || a.urgencia - b.urgencia);
  const [principal, ...outros] = motivos;
  return {
    id: `ordem-${g.op}-${g.cliente.toLowerCase()}`,
    chave: `ordem-${g.op}-${g.cliente.toLowerCase()}|${principal.tipo}|${hoje}`,
    nivel: principal.nivel, tipo: principal.tipo, titulo: principal.titulo,
    mensagem: principal.mensagem, acao: principal.acao,
    observacoes: outros.map(m => `${m.titulo}: ${m.mensagem}`),
    rota: "/programacao-diaria", op: g.op, cliente: g.cliente,
    urgencia: principal.urgencia,
  };
}

export function gerarAlertasPcp(
  ordens: OrdemDoAlerta[], paradas: ParadaDoAlerta[], maquinas: MaquinaDoAlerta[], agora: Date = new Date(),
  /** Fuso para decidir "que dia é hoje". No navegador, deixe vazio (usa o do aparelho). No servidor, informe (ex.: America/Sao_Paulo). */
  fuso?: string
): AlertaPcp[] {
  const isoLocal = (d: Date) => (fuso ? new Intl.DateTimeFormat("en-CA", { timeZone: fuso }).format(d) : isoDoAparelho(d));
  const hoje = isoLocal(agora);
  const nomeDoTear = (id?: number | null) => maquinas.find(m => m.id === id)?.nome || (id ? `Tear ${id}` : "tear não definido");
  const existe = (id?: number | null) => !id || maquinas.length === 0 || maquinas.some(m => m.id === id);

  const grupos = agruparPorOp(ordens.filter(o => existe(o.maquinaId)), nomeDoTear);
  const alertas: AlertaPcp[] = [];
  for (const g of grupos) {
    const a = alertaDaOrdem(g, hoje);
    if (a) alertas.push(a);
  }

  // ── Teares parados ────────────────────────────────────────────────────────
  for (const p of paradas) {
    if (p.fim || !existe(p.maquinaId)) continue;
    const minutos = Math.max(0, Math.round((agora.getTime() - new Date(p.inicio).getTime()) / 60000));
    const nome = nomeDoTear(p.maquinaId);
    const noTear = grupos.filter(g => g.maquinas.includes(p.maquinaId));
    const urgentes = noTear
      .filter(g => g.entrega && diasEntre(hoje, g.entrega) <= 2)
      .sort((a, b) => a.entrega.localeCompare(b.entrega));
    const nivel: NivelAlerta = urgentes.length > 0 || minutos >= 60 ? "critico" : "atencao";
    const motivo = (p.motivo || "").trim() || "motivo não informado";

    let impacto = noTear.length === 0 ? "Não há ordens abertas nele." : `Segura ${plural(noTear.length, "ordem", "ordens")}.`;
    if (urgentes.length > 0) {
      const u = urgentes[0];
      const d = diasEntre(hoje, u.entrega);
      const quando = d < 0 ? `já atrasada (${br(u.entrega)})` : d === 0 ? "com entrega hoje" : d === 1 ? "com entrega amanhã" : `com entrega em ${br(u.entrega)}`;
      impacto = `Segura ${plural(noTear.length, "ordem", "ordens")}; a mais urgente é a OP ${u.op} (${u.cliente}), ${quando}.`;
    }
    alertas.push({
      id: `parada-${p.id}`,
      chave: `parada-${p.id}|${nivel}`,
      nivel, tipo: "TEAR_PARADO",
      titulo: `${nome} parado há ${duracao(minutos)}`,
      mensagem: `Motivo: ${motivo}. ${impacto}`,
      acao: urgentes.length > 0
        ? "Cobre a liberação do tear ou passe a ordem urgente para outro tear compatível."
        : minutos >= 60 ? "Parada longa: veja a previsão de retorno e, se preciso, redistribua as ordens." : "Acompanhe o retorno e encerre a parada no sistema quando voltar.",
      observacoes: [], rota: "/paradas", maquinaNome: nome,
      urgencia: urgentes.length > 0 ? -1000 - minutos : -minutos,
    });
  }

  // ── Tear que parou várias vezes hoje ──────────────────────────────────────
  const doDia = new Map<number, { vezes: number; minutos: number }>();
  for (const p of paradas) {
    if (!existe(p.maquinaId)) continue;
    const inicio = new Date(p.inicio);
    if (isNaN(inicio.getTime()) || isoLocal(inicio) !== hoje) continue;
    const fim = p.fim ? new Date(p.fim) : agora;
    const s = doDia.get(p.maquinaId) || { vezes: 0, minutos: 0 };
    s.vezes += 1;
    s.minutos += Math.max(0, Math.round((fim.getTime() - inicio.getTime()) / 60000));
    doDia.set(p.maquinaId, s);
  }
  for (const [maquinaId, s] of Array.from(doDia.entries())) {
    if (s.vezes < 3) continue;
    const nome = nomeDoTear(maquinaId);
    alertas.push({
      id: `repetidas-${maquinaId}`,
      chave: `repetidas-${maquinaId}|${s.vezes}|${hoje}`,
      nivel: "atencao", tipo: "PARADAS_REPETIDAS",
      titulo: `${nome} parou ${s.vezes} vezes hoje`,
      mensagem: `Somando ${duracao(s.minutos)} sem produzir. Paradas repetidas costumam indicar um problema que não foi resolvido de vez.`,
      acao: "Peça uma avaliação da manutenção antes de programar mais ordens nele.",
      observacoes: [], rota: "/paradas", maquinaNome: nome, urgencia: 20 - s.vezes,
    });
  }

  // ── Tear sem programação ─────────────────────────────────────────────────
  const parados = new Set(paradas.filter(p => !p.fim).map(p => p.maquinaId));
  const livres = maquinas.filter(m => m.ativa !== false && !parados.has(m.id) && !grupos.some(g => g.maquinas.includes(m.id)));
  if (livres.length > 0) {
    // Um aviso só, mesmo com vários teares livres, para não encher a lista
    const nomes = livres.map(m => m.nome).sort((a, b) => a.localeCompare(b, "pt-BR", { numeric: true }));
    const um = livres.length === 1;
    alertas.push({
      id: "teares-livres",
      chave: `livres-${livres.map(m => m.id).sort((a, b) => a - b).join(",")}|${hoje}`,
      nivel: "info", tipo: "TEAR_LIVRE",
      titulo: um ? `${nomes[0]} sem programação` : `${livres.length} teares sem programação`,
      mensagem: um ? `Não há nenhuma ordem aberta no ${nomes[0]}.` : `Sem nenhuma ordem aberta: ${nomes.join(", ")}.`,
      acao: "Bom lugar para adiantar uma ordem apertada de outro tear.",
      observacoes: [], rota: "/nova-ordem", maquinaNome: nomes.join(", "), quantidade: livres.length, urgencia: 40,
    });
  }

  return alertas.sort((a, b) => PESO[a.nivel] - PESO[b.nivel] || a.urgencia - b.urgencia || a.titulo.localeCompare(b.titulo, "pt-BR", { numeric: true }));
}

export interface ResumoDoDia {
  saudacao: string;
  /** Frase curta com o retrato do momento. */
  frase: string;
  /** Por onde começar (o alerta mais importante), ou vazio. */
  comecePor: string;
  criticos: number;
  atencao: number;
  info: number;
}

export function resumoDoDia(alertas: AlertaPcp[], agora: Date = new Date(), fuso?: string): ResumoDoDia {
  const h = fuso ? Number(new Intl.DateTimeFormat("en-GB", { timeZone: fuso, hour: "2-digit", hour12: false }).format(agora)) % 24 : agora.getHours();
  const saudacao = h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite";
  const conta = (...tipos: TipoAlerta[]) => alertas.filter(a => tipos.includes(a.tipo)).reduce((s, a) => s + (a.quantidade || 1), 0);
  const partes: string[] = [];
  const atrasadas = conta("ATRASADA"), hoje = conta("ENTREGA_HOJE"), amanha = conta("ENTREGA_AMANHA");
  const risco = conta("RISCO_PRAZO"), paradosN = conta("TEAR_PARADO"), livres = conta("TEAR_LIVRE");
  if (atrasadas) partes.push(plural(atrasadas, "ordem atrasada", "ordens atrasadas"));
  if (hoje) partes.push(plural(hoje, "entrega hoje", "entregas hoje"));
  if (amanha) partes.push(plural(amanha, "entrega amanhã", "entregas amanhã"));
  if (risco) partes.push(plural(risco, "ordem com risco de atraso", "ordens com risco de atraso"));
  if (paradosN) partes.push(plural(paradosN, "tear parado", "teares parados"));
  if (livres) partes.push(plural(livres, "tear livre", "teares livres"));

  const criticos = alertas.filter(a => a.nivel === "critico").length;
  const atencao = alertas.filter(a => a.nivel === "atencao").length;
  const info = alertas.filter(a => a.nivel === "info").length;
  const juntar = (l: string[]) => l.length <= 1 ? l.join("") : `${l.slice(0, -1).join(", ")} e ${l[l.length - 1]}`;

  let frase = "Tudo em dia: nenhum prazo apertado e nenhum tear parado.";
  if (partes.length) frase = `Agora: ${juntar(partes)}.`;
  else if (alertas.length) frase = `${plural(alertas.length, "ponto", "pontos")} para acompanhar, nada urgente.`;

  const primeiro = alertas.find(a => a.nivel !== "info");
  const comecePor = primeiro ? `${primeiro.titulo}${primeiro.op ? `: OP ${primeiro.op} (${primeiro.cliente})` : ""}. ${primeiro.acao}` : "";
  return { saudacao, frase, comecePor, criticos, atencao, info };
}
