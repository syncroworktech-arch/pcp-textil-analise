import { OrdemProducao } from '@/contexts/OrdensContext';

export interface TearInfo {
  id: string;
  bocas: number;
  descricao: string;
}

/**
 * IA INTELIGENTE DE PROGRAMAÇÃO
 * 
 * Algoritmo otimizado para programar máquinas têxteis com máxima eficiência:
 * 1. Agrupa ordens por referência, largura e cor (mesmas características)
 * 2. Programa bocas do meio para fora (distribuição balanceada)
 * 3. Considera máquina com produção mais próxima de acabar
 * 4. Prioriza ordens com mesmas características para reduzir setup
 */

export function programacaoInteligente(
  ordensAguardando: OrdemProducao[],
  tear: TearInfo,
  ordensEmProducao: OrdemProducao[]
): Map<number | string, { numeroBoca: number; sequencia: number }> {
  const atualizacoes = new Map<number | string, { numeroBoca: number; sequencia: number }>();

  if (ordensAguardando.length === 0) return atualizacoes;

  // PASSO 1: Agrupar ordens por características (referência + largura + cor)
  const grupos = agruparPorCaracteristicas(ordensAguardando);

  // PASSO 2: Ordenar grupos por prioridade
  const gruposOrdenados = ordenarGruposPorPrioridade(grupos, ordensEmProducao);

  // PASSO 3: Calcular bocas do meio para fora
  const bocasOrdenadas = calcularBocasDoMeioParaFora(tear.bocas);

  // PASSO 4: Atribuir bocas às ordens
  let bocaIdx = 0;
  let sequencia = Math.max(...ordensEmProducao.map(o => o.sequencia), 0) + 1;

  gruposOrdenados.forEach(grupo => {
    grupo.forEach(ordem => {
      if (bocaIdx < bocasOrdenadas.length) {
        atualizacoes.set(ordem.id, {
          numeroBoca: bocasOrdenadas[bocaIdx],
          sequencia: sequencia
        });
        sequencia++;
        bocaIdx++;
      }
    });
  });

  return atualizacoes;
}

/**
 * PASSO 1: Agrupar ordens por características
 * Agrupa ordens com mesma referência, largura e cor
 */
function agruparPorCaracteristicas(
  ordens: OrdemProducao[]
): Map<string, OrdemProducao[]> {
  const grupos = new Map<string, OrdemProducao[]>();

  ordens.forEach(ordem => {
    const chave = `${ordem.referencia}|${ordem.largura}|${ordem.cor}`;
    if (!grupos.has(chave)) {
      grupos.set(chave, []);
    }
    grupos.get(chave)!.push(ordem);
  });

  return grupos;
}

/**
 * PASSO 2: Ordenar grupos por prioridade
 * Prioridades:
 * 1. Grupos com mais ordens (maior volume = menos setup)
 * 2. Ordens que já têm produção em andamento (mesma referência/largura/cor)
 * 3. Ordens mais antigas (FIFO)
 */
function ordenarGruposPorPrioridade(
  grupos: Map<string, OrdemProducao[]>,
  ordensEmProducao: OrdemProducao[]
): OrdemProducao[][] {
  const gruposArray = Array.from(grupos.values());

  gruposArray.sort((grupoA, grupoB) => {
    // Critério 1: Tamanho do grupo (maiores primeiro)
    const tamanhoA = grupoA.length;
    const tamanhoB = grupoB.length;
    if (tamanhoA !== tamanhoB) {
      return tamanhoB - tamanhoA;
    }

    // Critério 2: Verificar se há produção em andamento com mesmas características
    const primeiraA = grupoA[0];
    const primeiraB = grupoB[0];

    const temProducaoA = ordensEmProducao.some(
      o => o.referencia === primeiraA.referencia &&
           o.largura === primeiraA.largura &&
           o.cor === primeiraA.cor
    );
    const temProducaoB = ordensEmProducao.some(
      o => o.referencia === primeiraB.referencia &&
           o.largura === primeiraB.largura &&
           o.cor === primeiraB.cor
    );

    if (temProducaoA !== temProducaoB) {
      return temProducaoA ? -1 : 1;
    }

    // Critério 3: Data de lançamento (mais antigo primeiro)
    return new Date(primeiraA.dataLancamento).getTime() - 
           new Date(primeiraB.dataLancamento).getTime();
  });

  return gruposArray;
}

/**
 * PASSO 3: Calcular bocas do meio para fora
 * Distribui as bocas começando do meio e alternando para os lados
 * 
 * Exemplo com 6 bocas:
 * Ordem: [3, 4, 2, 5, 1, 6]
 * 
 * Exemplo com 8 bocas:
 * Ordem: [4, 5, 3, 6, 2, 7, 1, 8]
 */
function calcularBocasDoMeioParaFora(totalBocas: number): number[] {
  const bocas: number[] = [];
  const meio = Math.floor(totalBocas / 2);

  for (let i = 0; i < totalBocas; i++) {
    if (i === 0) {
      bocas.push(meio);
    } else if (i === 1) {
      bocas.push(meio + 1);
    } else if (i % 2 === 0) {
      // Lado esquerdo
      bocas.push(meio - Math.ceil(i / 2));
    } else {
      // Lado direito
      bocas.push(meio + 1 + Math.floor(i / 2));
    }
  }

  // Filtrar bocas válidas (entre 1 e totalBocas)
  return bocas.filter(b => b >= 1 && b <= totalBocas);
}

/**
 * Calcular tempo de produção estimado
 * Baseado em metros e velocidade média de produção
 */
export function calcularTempoProducao(
  metros: number,
  metrosPorHora: number = 100
): number {
  return (metros / metrosPorHora) * 60; // Retorna em minutos
}

/**
 * Verificar se duas ordens podem ser agrupadas
 * (mesma referência, largura e cor)
 */
export function podemSerAgrupadas(
  ordem1: OrdemProducao,
  ordem2: OrdemProducao
): boolean {
  return (
    ordem1.referencia === ordem2.referencia &&
    ordem1.largura === ordem2.largura &&
    ordem1.cor === ordem2.cor
  );
}

/**
 * Calcular capacidade disponível em uma boca
 * Baseado no tempo de produção disponível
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
 * Sugerir próxima ordem para programar
 * Baseado em critérios de otimização
 */
export function sugerirProximaOrdem(
  ordensAguardando: OrdemProducao[],
  ordensEmProducao: OrdemProducao[]
): OrdemProducao | null {
  if (ordensAguardando.length === 0) return null;

  // Critério 1: Procurar ordem com mesma referência/largura/cor de produção em andamento
  for (const ordemEmProducao of ordensEmProducao) {
    const ordemSimilar = ordensAguardando.find(o =>
      podemSerAgrupadas(o, ordemEmProducao)
    );
    if (ordemSimilar) return ordemSimilar;
  }

  // Critério 2: Retornar ordem mais antiga
  return ordensAguardando.reduce((mais_antiga, ordem) => {
    return new Date(ordem.dataLancamento) < new Date(mais_antiga.dataLancamento)
      ? ordem
      : mais_antiga;
  });
}
