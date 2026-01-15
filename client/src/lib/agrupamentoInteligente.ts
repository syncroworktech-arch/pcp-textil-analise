import { OrdemProducao } from '@/contexts/OrdensContext';

/**
 * SISTEMA DE AGRUPAMENTO INTELIGENTE
 * 
 * Quando uma nova ordem é criada com mesma referência e cor de borracha
 * de uma ordem existente, o sistema automaticamente:
 * 1. Identifica a ordem similar
 * 2. Posiciona a nova ordem logo após na sequência
 * 3. Atribui a mesma máquina e bocas
 */

export interface SugestaoAgrupamento {
  encontrouSimilar: boolean;
  ordemSimilar?: OrdemProducao;
  tearSugerido?: string;
  maquinaIdSugerido?: number;
  bocaSugerida?: number;
  sequenciaSugerida?: number;
  mensagem: string;
}

/**
 * Busca ordens similares por referência e cor de borracha
 */
export function buscarOrdemSimilarLocal(
  ordens: OrdemProducao[],
  referencia: string,
  corBorracha?: string
): OrdemProducao | null {
  if (!referencia) return null;

  // Filtrar ordens com mesma referência
  let ordensSimilares = ordens.filter(
    (o) => o.referencia?.toLowerCase() === referencia.toLowerCase()
  );

  // Se cor de borracha fornecida, filtrar também por ela
  if (corBorracha) {
    const ordensMesmaCorBorracha = ordensSimilares.filter(
      (o) => o.corBorracha?.toLowerCase() === corBorracha.toLowerCase()
    );
    // Se encontrou com mesma cor de borracha, usar essas
    if (ordensMesmaCorBorracha.length > 0) {
      ordensSimilares = ordensMesmaCorBorracha;
    }
  }

  if (ordensSimilares.length === 0) return null;

  // Priorizar ordens em produção ou aguardando (não concluídas)
  const ordensAtivas = ordensSimilares.filter(
    (o) => o.status === 'EM PRODUÇÃO' || o.status === 'AGUARDANDO'
  );

  if (ordensAtivas.length > 0) {
    // Retornar a última ordem ativa (maior sequência)
    return ordensAtivas.reduce((max, o) => 
      o.sequencia > max.sequencia ? o : max
    );
  }

  // Se não há ordens ativas, retornar a mais recente
  return ordensSimilares.reduce((max, o) => 
    o.sequencia > max.sequencia ? o : max
  );
}

/**
 * Sugere agrupamento inteligente para nova ordem
 */
export function sugerirAgrupamento(
  ordens: OrdemProducao[],
  referencia: string,
  corBorracha?: string
): SugestaoAgrupamento {
  const ordemSimilar = buscarOrdemSimilarLocal(ordens, referencia, corBorracha);

  if (!ordemSimilar) {
    return {
      encontrouSimilar: false,
      mensagem: 'Nenhuma ordem similar encontrada. A ordem será programada normalmente.',
    };
  }

  // Calcular próxima sequência (logo após a ordem similar)
  const ordensDoTear = ordens.filter(
    (o) => o.tearAtribuido === ordemSimilar.tearAtribuido
  );
  const maxSequencia = Math.max(...ordensDoTear.map((o) => o.sequencia), 0);

  return {
    encontrouSimilar: true,
    ordemSimilar,
    tearSugerido: ordemSimilar.tearAtribuido,
    maquinaIdSugerido: ordemSimilar.maquinaId,
    bocaSugerida: ordemSimilar.numeroBoca,
    sequenciaSugerida: ordemSimilar.sequencia + 1,
    mensagem: `Ordem similar encontrada! Sugestão: ${ordemSimilar.tearAtribuido}, Boca ${ordemSimilar.numeroBoca}, após OP ${ordemSimilar.op}`,
  };
}

/**
 * Reorganiza sequências após inserir ordem em posição específica
 */
export function reorganizarSequenciasAposInsercao(
  ordens: OrdemProducao[],
  tearId: string,
  sequenciaInserida: number
): { id: number | string; novaSequencia: number }[] {
  const atualizacoes: { id: number | string; novaSequencia: number }[] = [];

  // Encontrar ordens do mesmo tear com sequência >= à inserida
  const ordensAfetadas = ordens.filter(
    (o) => o.tearAtribuido === tearId && o.sequencia >= sequenciaInserida
  );

  // Incrementar sequência de cada uma
  ordensAfetadas.forEach((ordem) => {
    atualizacoes.push({
      id: ordem.id,
      novaSequencia: ordem.sequencia + 1,
    });
  });

  return atualizacoes;
}

/**
 * Verifica se duas ordens podem ser agrupadas (mesma referência e cor de borracha)
 */
export function podemSerAgrupadas(
  ordem1: { referencia: string; corBorracha?: string },
  ordem2: { referencia: string; corBorracha?: string }
): boolean {
  const mesmaReferencia = 
    ordem1.referencia?.toLowerCase() === ordem2.referencia?.toLowerCase();
  
  // Se ambas têm cor de borracha, verificar se são iguais
  if (ordem1.corBorracha && ordem2.corBorracha) {
    return mesmaReferencia && 
      ordem1.corBorracha.toLowerCase() === ordem2.corBorracha.toLowerCase();
  }
  
  // Se apenas uma tem cor de borracha, ainda podem ser agrupadas pela referência
  return mesmaReferencia;
}

/**
 * Calcula a melhor posição para inserir uma nova ordem
 * considerando agrupamento por referência e cor de borracha
 */
export function calcularMelhorPosicaoInsercao(
  ordens: OrdemProducao[],
  novaOrdem: { referencia: string; corBorracha?: string; tearAtribuido?: string }
): { tearId: string; sequencia: number; bocaSugerida?: number } | null {
  const sugestao = sugerirAgrupamento(ordens, novaOrdem.referencia, novaOrdem.corBorracha);

  if (sugestao.encontrouSimilar && sugestao.tearSugerido && sugestao.sequenciaSugerida) {
    return {
      tearId: sugestao.tearSugerido,
      sequencia: sugestao.sequenciaSugerida,
      bocaSugerida: sugestao.bocaSugerida,
    };
  }

  // Se não encontrou similar e tem tear atribuído, usar o tear fornecido
  if (novaOrdem.tearAtribuido) {
    const ordensDoTear = ordens.filter((o) => o.tearAtribuido === novaOrdem.tearAtribuido);
    const maxSequencia = Math.max(...ordensDoTear.map((o) => o.sequencia), 0);
    return {
      tearId: novaOrdem.tearAtribuido,
      sequencia: maxSequencia + 1,
    };
  }

  return null;
}
