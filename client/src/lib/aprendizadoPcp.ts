/**
 * APRENDIZADO COM O PCP
 *
 * O sistema observa cada programação lançada na Nova Ordem: o que a IA sugeriu
 * e o que o PCP deixou valendo (incluindo trocas de tear e de bocas feitas
 * depois). Com isso ele aprende o jeito de trabalhar da fábrica:
 *
 * 1. TEAR PREFERIDO por referência: em qual tear o PCP costuma colocar cada produto.
 * 2. HORAS HABITUAIS: quanto tempo de produção o PCP costuma deixar por
 *    programação (dentro da meta de 3 a 6 horas), para sugerir as bocas já
 *    nesse ritmo.
 * 3. ACERTO DA IA: quantas vezes a sugestão de tear e de bocas foi mantida.
 *
 * As programações recentes pesam mais que as antigas (o peso cai pela metade
 * a cada 30 dias), para o sistema acompanhar mudanças no modo de trabalho.
 *
 * Nada aqui é "caixa preta": é contagem e média sobre o histórico, e cada
 * sugestão influenciada pelo aprendizado diz isso na explicação.
 */

export interface ObservacaoPcp {
  id?: number;
  referencia: string;
  largura?: string | number | null;
  tipoProducao?: string | null;
  /** Metros que estão valendo hoje nas ordens da programação. */
  metros: number;
  /** Metros por hora de UMA boca usados na conta (do cadastro do produto). */
  metrosPorHora?: number | null;
  tearSugerido?: string | null;
  bocasSugeridas?: number | null;
  maquinaIdFinal: number;
  tearFinal: string;
  /** false quando o tear foi removido do cadastro. */
  tearFinalAtivo?: boolean;
  bocasFinais: number;
  criadaEm: string | Date;
}

export interface PreferenciaDeTear {
  maquinaId: number;
  nome: string;
  /** Programações desta referência que ficaram neste tear. */
  vezes: number;
  /** Total de programações observadas desta referência. */
  total: number;
  /** 0 a 1, já com o peso das programações recentes. */
  participacao: number;
}

export interface AprendizadoDaReferencia {
  referencia: string;
  total: number;
  tearPreferido?: PreferenciaDeTear;
  /** Horas de produção que o PCP costuma deixar para esta referência. */
  horasHabituais?: number;
  bocasHabituais?: number;
  ultimaEm: string;
}

export interface AprendizadoPcp {
  totalObservadas: number;
  /** % das programações em que o tear sugerido pela IA foi mantido. null = sem base. */
  acertoTear: number | null;
  /** % das programações em que a quantidade de bocas sugerida foi mantida. */
  acertoBocas: number | null;
  /** Acerto do tear só nas 10 programações mais recentes (mostra a evolução). */
  acertoTearRecente: number | null;
  /** Horas de produção que o PCP costuma deixar, somando todas as referências. */
  horasHabituais: number | null;
  referencias: AprendizadoDaReferencia[];
}

/** O que o recomendador usa para uma ordem específica. */
export interface PreferenciaAprendida {
  tearPreferido?: PreferenciaDeTear;
  /** Alvo de horas de produção (entre 3 e 6). */
  horasAlvo?: number;
  /** Em quantas programações o alvo de horas se baseia. */
  baseDasHoras?: number;
}

export const MINIMO_PARA_APRENDER = 3;
const PARTICIPACAO_MINIMA = 0.6;
const MEIA_VIDA_DIAS = 30;
const HORAS_MINIMAS = 3;
const HORAS_MAXIMAS = 6;

const chaveRef = (referencia: string) => (referencia || '').trim().toUpperCase();
const mesmoNome = (a?: string | null, b?: string | null) =>
  (a || '').trim().toLowerCase() === (b || '').trim().toLowerCase();

function peso(criadaEm: string | Date, agora: Date): number {
  const dias = Math.max(0, (agora.getTime() - new Date(criadaEm).getTime()) / 86400000);
  return Math.pow(0.5, dias / MEIA_VIDA_DIAS);
}

/** Mediana ponderada: o valor "do meio", com as observações recentes pesando mais. */
function medianaPonderada(itens: { valor: number; peso: number }[]): number | undefined {
  if (itens.length === 0) return undefined;
  const ordenados = [...itens].sort((a, b) => a.valor - b.valor);
  const metade = ordenados.reduce((s, i) => s + i.peso, 0) / 2;
  let acumulado = 0;
  for (const item of ordenados) {
    acumulado += item.peso;
    if (acumulado >= metade) return item.valor;
  }
  return ordenados[ordenados.length - 1].valor;
}

function horasDaObservacao(o: ObservacaoPcp): number | undefined {
  if (!o.metrosPorHora || o.metrosPorHora <= 0 || !o.bocasFinais || o.metros <= 0) return undefined;
  return o.metros / (o.metrosPorHora * o.bocasFinais);
}

const percentual = (parte: number, total: number) => (total > 0 ? Math.round((parte / total) * 100) : null);

export function aprenderComPcp(observacoes: ObservacaoPcp[], agora: Date = new Date()): AprendizadoPcp {
  const validas = observacoes.filter(o => chaveRef(o.referencia) && o.bocasFinais > 0);
  const maisRecentesPrimeiro = [...validas].sort(
    (a, b) => new Date(b.criadaEm).getTime() - new Date(a.criadaEm).getTime()
  );

  // Acerto da IA
  const comTearSugerido = maisRecentesPrimeiro.filter(o => o.tearSugerido);
  const mantiveramTear = (lista: ObservacaoPcp[]) => lista.filter(o => mesmoNome(o.tearSugerido, o.tearFinal)).length;
  const comBocasSugeridas = maisRecentesPrimeiro.filter(o => o.bocasSugeridas);
  const recentes = comTearSugerido.slice(0, 10);

  // Horas habituais (todas as referências)
  const horasGerais = validas
    .map(o => ({ valor: horasDaObservacao(o), peso: peso(o.criadaEm, agora) }))
    .filter((i): i is { valor: number; peso: number } => i.valor !== undefined);

  // Por referência
  const grupos = new Map<string, ObservacaoPcp[]>();
  for (const o of validas) {
    const chave = chaveRef(o.referencia);
    grupos.set(chave, [...(grupos.get(chave) || []), o]);
  }

  const referencias: AprendizadoDaReferencia[] = [];
  grupos.forEach((lista, referencia) => {
    const pesoTotal = lista.reduce((s, o) => s + peso(o.criadaEm, agora), 0);
    const porTear = new Map<number, { nome: string; vezes: number; peso: number; ativo: boolean }>();
    for (const o of lista) {
      const atual = porTear.get(o.maquinaIdFinal) || { nome: o.tearFinal, vezes: 0, peso: 0, ativo: o.tearFinalAtivo !== false };
      atual.vezes += 1;
      atual.peso += peso(o.criadaEm, agora);
      atual.nome = o.tearFinal;
      atual.ativo = o.tearFinalAtivo !== false;
      porTear.set(o.maquinaIdFinal, atual);
    }

    let tearPreferido: PreferenciaDeTear | undefined;
    if (lista.length >= MINIMO_PARA_APRENDER && pesoTotal > 0) {
      const [maquinaId, melhor] = Array.from(porTear.entries()).sort((a, b) => b[1].peso - a[1].peso)[0];
      const participacao = melhor.peso / pesoTotal;
      if (melhor.ativo && participacao >= PARTICIPACAO_MINIMA) {
        tearPreferido = { maquinaId, nome: melhor.nome, vezes: melhor.vezes, total: lista.length, participacao };
      }
    }

    const horas = lista
      .map(o => ({ valor: horasDaObservacao(o), peso: peso(o.criadaEm, agora) }))
      .filter((i): i is { valor: number; peso: number } => i.valor !== undefined);
    const bocas = lista.map(o => ({ valor: o.bocasFinais, peso: peso(o.criadaEm, agora) }));

    referencias.push({
      referencia,
      total: lista.length,
      tearPreferido,
      horasHabituais: horas.length >= MINIMO_PARA_APRENDER ? medianaPonderada(horas) : undefined,
      bocasHabituais: lista.length >= MINIMO_PARA_APRENDER ? medianaPonderada(bocas) : undefined,
      ultimaEm: new Date(Math.max(...lista.map(o => new Date(o.criadaEm).getTime()))).toISOString(),
    });
  });
  referencias.sort((a, b) => b.total - a.total || a.referencia.localeCompare(b.referencia));

  return {
    totalObservadas: validas.length,
    acertoTear: percentual(mantiveramTear(comTearSugerido), comTearSugerido.length),
    acertoBocas: percentual(
      comBocasSugeridas.filter(o => o.bocasSugeridas === o.bocasFinais).length,
      comBocasSugeridas.length
    ),
    acertoTearRecente: recentes.length >= 5 ? percentual(mantiveramTear(recentes), recentes.length) : null,
    horasHabituais: horasGerais.length >= MINIMO_PARA_APRENDER ? medianaPonderada(horasGerais) ?? null : null,
    referencias,
  };
}

/**
 * O que o recomendador deve considerar para uma ordem desta referência.
 * Só devolve algo quando há base suficiente (3 programações ou mais).
 */
export function preferenciaParaOrdem(aprendizado: AprendizadoPcp | undefined, referencia: string): PreferenciaAprendida {
  if (!aprendizado) return {};
  const daReferencia = aprendizado.referencias.find(r => r.referencia === chaveRef(referencia));

  // Horas: primeiro o hábito da própria referência; sem base, o hábito geral.
  let horas = daReferencia?.horasHabituais;
  let base = daReferencia?.horasHabituais !== undefined ? daReferencia.total : undefined;
  if (horas === undefined && aprendizado.horasHabituais !== null && aprendizado.totalObservadas >= 5) {
    horas = aprendizado.horasHabituais;
    base = aprendizado.totalObservadas;
  }

  return {
    tearPreferido: daReferencia?.tearPreferido,
    // O hábito nunca tira a sugestão da meta de 3 a 6 horas
    horasAlvo: horas !== undefined ? Math.min(HORAS_MAXIMAS, Math.max(HORAS_MINIMAS, horas)) : undefined,
    baseDasHoras: horas !== undefined ? base : undefined,
  };
}
