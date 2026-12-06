/**
 * DISTRIBUIÇÃO DE BOCAS - DO MEIO PARA FORA
 * 
 * Padrão da indústria têxtil: programar máquinas começando pelas bocas centrais
 * e expandindo para as extremidades. Isso garante tensão uniforme no tecido
 * e melhor qualidade de produção.
 * 
 * REGRA FUNDAMENTAL:
 * - Máquina de 8 bocas: 4 → 5 → 3 → 6 → 2 → 7 → 1 → 8
 * - Máquina de 6 bocas: 3 → 4 → 2 → 5 → 1 → 6
 * - Máquina de 10 bocas: 5 → 6 → 4 → 7 → 3 → 8 → 2 → 9 → 1 → 10
 * - Máquina de 4 bocas: 2 → 3 → 1 → 4
 * - Máquina de 2 bocas: 1 → 2
 * 
 * A lógica: começa pela boca do meio (totalBocas/2), depois a seguinte (meio+1),
 * depois alterna esquerda-direita: meio-1, meio+2, meio-2, meio+3...
 */

/**
 * Gera a sequência COMPLETA de bocas do meio para fora para uma máquina.
 * Esta é a ordem de prioridade para alocação.
 * 
 * @param totalBocas - Número total de bocas da máquina
 * @returns Array com todas as bocas na ordem do meio para fora
 * 
 * Exemplos:
 * - 8 bocas → [4, 5, 3, 6, 2, 7, 1, 8]
 * - 6 bocas → [3, 4, 2, 5, 1, 6]
 * - 10 bocas → [5, 6, 4, 7, 3, 8, 2, 9, 1, 10]
 * - 4 bocas → [2, 3, 1, 4]
 * - 2 bocas → [1, 2]
 */
export function gerarSequenciaMeioParaFora(totalBocas: number): number[] {
  if (totalBocas <= 0) return [];
  if (totalBocas === 1) return [1];
  if (totalBocas === 2) return [1, 2];

  const sequencia: number[] = [];
  
  // O meio é totalBocas/2 (arredondado para baixo para par, para cima para ímpar)
  // Para 8 bocas: meio = 4
  // Para 6 bocas: meio = 3
  // Para 10 bocas: meio = 5
  // Para 4 bocas: meio = 2
  const meio = Math.floor(totalBocas / 2);
  
  // Começa pelo meio
  sequencia.push(meio);
  
  // Depois a boca seguinte (meio + 1)
  sequencia.push(meio + 1);
  
  // Alterna: esquerda, direita, esquerda, direita...
  let offset = 1;
  while (sequencia.length < totalBocas) {
    const esquerda = meio - offset;
    const direita = meio + 1 + offset;
    
    if (esquerda >= 1) {
      sequencia.push(esquerda);
    }
    if (direita <= totalBocas && sequencia.length < totalBocas) {
      sequencia.push(direita);
    }
    
    offset++;
  }
  
  return sequencia;
}

/**
 * Calcula quais bocas devem ser usadas para uma nova produção,
 * seguindo a ordem do meio para fora.
 * 
 * @param totalBocas - Total de bocas da máquina
 * @param quantidadeBocasNecessarias - Quantas bocas a produção precisa
 * @returns Array com os números das bocas na ORDEM DE PROGRAMAÇÃO (meio para fora)
 */
export function calcularDistribuicaoBocas(
  totalBocas: number,
  quantidadeBocasNecessarias: number
): number[] {
  if (quantidadeBocasNecessarias <= 0) return [];
  if (quantidadeBocasNecessarias > totalBocas) {
    // Se pedir mais bocas que o disponível, usar todas
    return gerarSequenciaMeioParaFora(totalBocas);
  }

  // Pegar as primeiras N bocas da sequência do meio para fora
  const sequenciaCompleta = gerarSequenciaMeioParaFora(totalBocas);
  return sequenciaCompleta.slice(0, quantidadeBocasNecessarias);
}

/**
 * Calcula quais bocas estão disponíveis (não ocupadas) seguindo
 * a ordem do meio para fora.
 * 
 * @param totalBocas - Total de bocas da máquina
 * @param bocasOcupadas - Set com números das bocas já ocupadas
 * @param quantidadeNecessaria - Quantas bocas livres precisa
 * @returns Array com bocas disponíveis na ordem do meio para fora
 */
export function calcularBocasDisponiveis(
  totalBocas: number,
  bocasOcupadas: Set<number>,
  quantidadeNecessaria: number
): number[] {
  const sequencia = gerarSequenciaMeioParaFora(totalBocas);
  const disponiveis: number[] = [];
  
  for (const boca of sequencia) {
    if (!bocasOcupadas.has(boca)) {
      disponiveis.push(boca);
      if (disponiveis.length >= quantidadeNecessaria) break;
    }
  }
  
  return disponiveis;
}

/**
 * Gera ordens de produção distribuídas nas bocas do meio para fora.
 * 
 * @param tearId - ID do tear
 * @param totalBocas - Total de bocas da máquina
 * @param quantidadeBocas - Quantas bocas usar
 * @param ordemProducao - Dados da ordem de produção
 * @returns Array de ordens com bocas atribuídas
 */
export function gerarOrdensBocas(
  tearId: string,
  totalBocas: number,
  quantidadeBocas: number,
  ordemProducao: any
): any[] {
  const bocas = calcularDistribuicaoBocas(totalBocas, quantidadeBocas);
  const metrosPorBoca = Math.ceil(ordemProducao.metros / quantidadeBocas);

  return bocas.map((boca, index) => ({
    ...ordemProducao,
    numeroBoca: boca,
    metros: index === bocas.length - 1 
      ? ordemProducao.metros - (metrosPorBoca * (bocas.length - 1))
      : metrosPorBoca,
    sequencia: index,
  }));
}

/**
 * Verifica se uma boca específica é "central" (próxima do meio).
 * Útil para priorizar bocas centrais em reposições.
 * 
 * @param boca - Número da boca
 * @param totalBocas - Total de bocas da máquina
 * @returns Score de centralidade (0-100, 100 = mais central)
 */
export function scoreCentralidade(boca: number, totalBocas: number): number {
  const meio = (totalBocas + 1) / 2;
  const distancia = Math.abs(boca - meio);
  const maxDistancia = (totalBocas - 1) / 2;
  return Math.round((1 - distancia / maxDistancia) * 100);
}

/**
 * Divide o total de metros entre as bocas em números inteiros, garantindo que
 * a soma seja exatamente o total. A sobra da divisão vai, 1 metro por boca,
 * para as primeiras bocas. Ex.: 500 m em 3 bocas -> [167, 167, 166].
 */
export function dividirMetrosPorBocas(totalMetros: number, quantidadeBocas: number): number[] {
  if (!quantidadeBocas || quantidadeBocas < 1) return [];
  const total = Math.max(0, Math.round(Number(totalMetros) || 0));
  const base = Math.floor(total / quantidadeBocas);
  const sobra = total - base * quantidadeBocas;
  return Array.from({ length: quantidadeBocas }, (_, i) => base + (i < sobra ? 1 : 0));
}
