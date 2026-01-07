/**
 * Calcula a distribuição de bocas do meio para fora
 * Exemplo: 8 bocas com 4 linhas de produção
 * Ordem: 4, 5, 3, 6, 2, 7, 1, 8
 */
export function calcularDistribuicaoBocas(
  totalBocas: number,
  quantidadeBocasNecessarias: number
): number[] {
  if (quantidadeBocasNecessarias > totalBocas) {
    throw new Error(`Quantidade de bocas (${quantidadeBocasNecessarias}) excede o total disponível (${totalBocas})`);
  }

  // Gera a sequência do meio para fora
  const sequencia: number[] = [];
  const meio = Math.floor((totalBocas + 1) / 2);

  // Começa do meio
  let esquerda = meio - 1;
  let direita = meio;

  // Alterna entre esquerda e direita
  while (sequencia.length < quantidadeBocasNecessarias) {
    if (direita <= totalBocas) {
      sequencia.push(direita);
      direita++;
    }
    if (sequencia.length < quantidadeBocasNecessarias && esquerda >= 1) {
      sequencia.push(esquerda);
      esquerda--;
    }
  }

  return sequencia.slice(0, quantidadeBocasNecessarias).sort((a, b) => a - b);
}

/**
 * Exemplo de uso:
 * 8 bocas, 4 necessárias: [3, 4, 5, 6]
 * 10 bocas, 6 necessárias: [3, 4, 5, 6, 7, 8]
 * 6 bocas, 2 necessárias: [3, 4]
 * 2 bocas, 2 necessárias: [1, 2]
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
