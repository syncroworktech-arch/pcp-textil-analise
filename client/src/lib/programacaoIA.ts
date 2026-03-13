import { OrdemProducao } from '@/contexts/OrdensContext';
import { gerarSequenciaMeioParaFora, calcularBocasDisponiveis } from './bocasDistribution';

export interface TearInfo {
  id: string;
  bocas: number;
  descricao: string;
}

/**
 * IA INTELIGENTE DE PROGRAMAÇÃO - VERSÃO 2.0
 * 
 * Algoritmo otimizado para programar máquinas têxteis com máxima eficiência.
 * 
 * REGRAS FUNDAMENTAIS:
 * 1. Programar bocas DO MEIO PARA FORA (4→5→3→6→2→7→1→8 para 8 bocas)
 * 2. Critérios de reposição por prioridade:
 *    a) REFERÊNCIA do produto (mesma referência = mesma máquina)
 *    b) LARGURA (mesma largura = menos setup)
 *    c) COR DE BORRACHA (mesma cor = sem troca de material)
 *    d) METRAGEM (agrupar volumes similares)
 * 3. Agrupar produções similares na mesma máquina para reduzir setup
 * 4. Considerar bocas ocupadas e disponíveis
 */

interface GrupoProducao {
  chave: string;
  ordens: OrdemProducao[];
  referencia: string;
  largura: number;
  cor: string;
  corBorracha: string;
  metrosTotal: number;
}

/**
 * Agrupa ordens por características para otimizar programação.
 * Critérios de agrupamento (por prioridade):
 * 1. Mesma referência + cor de borracha (MÁXIMA prioridade)
 * 2. Mesma referência + largura
 * 3. Mesma referência
 */
function agruparPorCaracteristicas(ordens: OrdemProducao[]): GrupoProducao[] {
  const mapaGrupos = new Map<string, OrdemProducao[]>();

  ordens.forEach(ordem => {
    // Chave de agrupamento: referência + largura + cor + corBorracha
    const chave = `${ordem.referencia}|${ordem.largura}|${ordem.cor}|${ordem.corBorracha || 'N/A'}`;
    if (!mapaGrupos.has(chave)) {
      mapaGrupos.set(chave, []);
    }
    mapaGrupos.get(chave)!.push(ordem);
  });

  return Array.from(mapaGrupos.entries()).map(([chave, ordens]) => ({
    chave,
    ordens,
    referencia: ordens[0].referencia,
    largura: ordens[0].largura,
    cor: ordens[0].cor,
    corBorracha: ordens[0].corBorracha || '',
    metrosTotal: ordens.reduce((sum, o) => sum + o.metros, 0),
  }));
}

/**
 * Ordena grupos por prioridade de programação.
 * 
 * Critérios (em ordem de importância):
 * 1. Grupos que já têm produção em andamento (continuidade)
 * 2. Grupos com mesma referência de produção ativa (agrupamento)
 * 3. Grupos com mesma cor de borracha de produção ativa
 * 4. Grupos com mesma largura de produção ativa
 * 5. Grupos maiores (mais ordens = menos setup por ordem)
 * 6. Grupos com mais metros (maior volume = prioridade)
 * 7. Ordens mais antigas (FIFO)
 */
function ordenarGruposPorPrioridade(
  grupos: GrupoProducao[],
  ordensEmProducao: OrdemProducao[]
): GrupoProducao[] {
  return grupos.sort((a, b) => {
    // Critério 1: Mesma referência + cor borracha em produção (MÁXIMA)
    const aTemRefBorracha = ordensEmProducao.some(
      o => o.referencia === a.referencia && o.corBorracha === a.corBorracha
    );
    const bTemRefBorracha = ordensEmProducao.some(
      o => o.referencia === b.referencia && o.corBorracha === b.corBorracha
    );
    if (aTemRefBorracha !== bTemRefBorracha) return aTemRefBorracha ? -1 : 1;

    // Critério 2: Mesma referência em produção
    const aTemRef = ordensEmProducao.some(o => o.referencia === a.referencia);
    const bTemRef = ordensEmProducao.some(o => o.referencia === b.referencia);
    if (aTemRef !== bTemRef) return aTemRef ? -1 : 1;

    // Critério 3: Mesma largura em produção
    const aTemLargura = ordensEmProducao.some(o => o.largura === a.largura);
    const bTemLargura = ordensEmProducao.some(o => o.largura === b.largura);
    if (aTemLargura !== bTemLargura) return aTemLargura ? -1 : 1;

    // Critério 4: Mesma cor de borracha em produção
    const aTemBorracha = ordensEmProducao.some(o => o.corBorracha === a.corBorracha);
    const bTemBorracha = ordensEmProducao.some(o => o.corBorracha === b.corBorracha);
    if (aTemBorracha !== bTemBorracha) return aTemBorracha ? -1 : 1;

    // Critério 5: Tamanho do grupo (mais ordens primeiro)
    if (a.ordens.length !== b.ordens.length) return b.ordens.length - a.ordens.length;

    // Critério 6: Volume total (mais metros primeiro)
    if (a.metrosTotal !== b.metrosTotal) return b.metrosTotal - a.metrosTotal;

    // Critério 7: FIFO (mais antigo primeiro)
    const dataA = new Date(a.ordens[0].dataLancamento || 0).getTime();
    const dataB = new Date(b.ordens[0].dataLancamento || 0).getTime();
    return dataA - dataB;
  });
}

/**
 * Programação inteligente de ordens em um tear específico.
 * 
 * @param ordensAguardando - Ordens aguardando programação neste tear
 * @param tear - Informações do tear
 * @param ordensEmProducao - Ordens já em produção neste tear
 * @returns Map com atualizações de boca e sequência para cada ordem
 */
export function programacaoInteligente(
  ordensAguardando: OrdemProducao[],
  tear: TearInfo,
  ordensEmProducao: OrdemProducao[]
): Map<number | string, { numeroBoca: number; sequencia: number }> {
  const atualizacoes = new Map<number | string, { numeroBoca: number; sequencia: number }>();

  if (ordensAguardando.length === 0) return atualizacoes;

  // PASSO 1: Agrupar ordens por características
  const grupos = agruparPorCaracteristicas(ordensAguardando);

  // PASSO 2: Ordenar grupos por prioridade de programação
  const gruposOrdenados = ordenarGruposPorPrioridade(grupos, ordensEmProducao);

  // PASSO 3: Identificar bocas ocupadas
  const bocasOcupadas = new Set<number>();
  ordensEmProducao.forEach(o => {
    if (o.numeroBoca) bocasOcupadas.add(o.numeroBoca);
  });

  // PASSO 4: Calcular bocas disponíveis do meio para fora
  const sequenciaMeioParaFora = gerarSequenciaMeioParaFora(tear.bocas);
  
  // Para reposições, preferir bocas onde já existe produção com mesma referência
  let bocaIdx = 0;
  let sequencia = Math.max(0, ...ordensEmProducao.map(o => o.sequencia || 0)) + 1;

  // PASSO 5: Atribuir ordens às bocas seguindo critérios inteligentes
  gruposOrdenados.forEach(grupo => {
    grupo.ordens.forEach(ordem => {
      let bocaAtribuida: number | null = null;

      // CRITÉRIO 1: Buscar boca com mesma referência + cor borracha (reposição ideal)
      if (!bocaAtribuida) {
        for (const boca of sequenciaMeioParaFora) {
          const ordemNaBoca = ordensEmProducao.find(
            o => o.numeroBoca === boca && 
                 o.referencia === ordem.referencia &&
                 (ordem.corBorracha ? o.corBorracha === ordem.corBorracha : true)
          );
          if (ordemNaBoca) {
            bocaAtribuida = boca;
            break;
          }
        }
      }

      // CRITÉRIO 2: Buscar boca com mesma referência + largura
      if (!bocaAtribuida) {
        for (const boca of sequenciaMeioParaFora) {
          const ordemNaBoca = ordensEmProducao.find(
            o => o.numeroBoca === boca && 
                 o.referencia === ordem.referencia &&
                 o.largura === ordem.largura
          );
          if (ordemNaBoca) {
            bocaAtribuida = boca;
            break;
          }
        }
      }

      // CRITÉRIO 3: Buscar boca com mesma referência
      if (!bocaAtribuida) {
        for (const boca of sequenciaMeioParaFora) {
          const ordemNaBoca = ordensEmProducao.find(
            o => o.numeroBoca === boca && o.referencia === ordem.referencia
          );
          if (ordemNaBoca) {
            bocaAtribuida = boca;
            break;
          }
        }
      }

      // CRITÉRIO 4: Usar próxima boca disponível do meio para fora
      if (!bocaAtribuida) {
        const bocasLivres = calcularBocasDisponiveis(tear.bocas, bocasOcupadas, 1);
        if (bocasLivres.length > 0) {
          bocaAtribuida = bocasLivres[0];
          bocasOcupadas.add(bocaAtribuida);
        }
      }

      // CRITÉRIO 5: Se todas as bocas estão ocupadas, usar fila na boca mais central
      if (!bocaAtribuida) {
        bocaAtribuida = sequenciaMeioParaFora[bocaIdx % sequenciaMeioParaFora.length];
        bocaIdx++;
      }

      if (bocaAtribuida) {
        atualizacoes.set(ordem.id, {
          numeroBoca: bocaAtribuida,
          sequencia: sequencia
        });
        sequencia++;
      }
    });
  });

  return atualizacoes;
}

/**
 * Calcular tempo de produção estimado
 */
export function calcularTempoProducao(
  metros: number,
  metrosPorHora: number = 100
): number {
  return (metros / metrosPorHora) * 60; // Retorna em minutos
}

/**
 * Verificar se duas ordens podem ser agrupadas
 * Critérios: mesma referência, largura, cor E cor de borracha
 */
export function podemSerAgrupadas(
  ordem1: OrdemProducao,
  ordem2: OrdemProducao
): boolean {
  return (
    ordem1.referencia === ordem2.referencia &&
    ordem1.largura === ordem2.largura &&
    ordem1.cor === ordem2.cor &&
    (ordem1.corBorracha || '') === (ordem2.corBorracha || '')
  );
}

/**
 * Calcular capacidade disponível em uma boca
 */
export function calcularCapacidadeDisponivel(
  ordensNaBoca: OrdemProducao[],
  limiteDiarioHoras: number = 12
): number {
  const tempoUtilizado = ordensNaBoca.reduce(
    (acc, o) => acc + o.tempoProducaoMinutos,
    0
  ) / 60;
  return Math.max(0, limiteDiarioHoras - tempoUtilizado);
}

/**
 * Sugerir próxima ordem para programar baseado em critérios inteligentes.
 * 
 * Prioridades:
 * 1. Mesma referência + cor borracha de produção ativa
 * 2. Mesma referência + largura de produção ativa
 * 3. Mesma referência de produção ativa
 * 4. Mesma largura de produção ativa
 * 5. Ordem mais antiga (FIFO)
 */
export function sugerirProximaOrdem(
  ordensAguardando: OrdemProducao[],
  ordensEmProducao: OrdemProducao[]
): OrdemProducao | null {
  if (ordensAguardando.length === 0) return null;

  // Critério 1: Mesma referência + cor borracha
  for (const emProducao of ordensEmProducao) {
    const similar = ordensAguardando.find(o =>
      o.referencia === emProducao.referencia &&
      (o.corBorracha || '') === (emProducao.corBorracha || '')
    );
    if (similar) return similar;
  }

  // Critério 2: Mesma referência + largura
  for (const emProducao of ordensEmProducao) {
    const similar = ordensAguardando.find(o =>
      o.referencia === emProducao.referencia &&
      o.largura === emProducao.largura
    );
    if (similar) return similar;
  }

  // Critério 3: Mesma referência
  for (const emProducao of ordensEmProducao) {
    const similar = ordensAguardando.find(o =>
      o.referencia === emProducao.referencia
    );
    if (similar) return similar;
  }

  // Critério 4: Mesma largura
  for (const emProducao of ordensEmProducao) {
    const similar = ordensAguardando.find(o =>
      o.largura === emProducao.largura
    );
    if (similar) return similar;
  }

  // Critério 5: FIFO
  return ordensAguardando.reduce((maisAntiga, ordem) => {
    const dataOrdem = new Date(ordem.dataLancamento || 0).getTime();
    const dataMaisAntiga = new Date(maisAntiga.dataLancamento || 0).getTime();
    return dataOrdem < dataMaisAntiga ? ordem : maisAntiga;
  });
}
