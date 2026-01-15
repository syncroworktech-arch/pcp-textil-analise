import { OrdemProducao } from '@/contexts/OrdensContext';

/**
 * Encontra a próxima sequência disponível para uma boca específica em um tear
 * Retorna a sequência onde a nova ordem deve ser inserida
 */
export function encontrarProximaSequenciaBoca(
  ordens: OrdemProducao[],
  tearId: string,
  numeroBoca: number
): number {
  // Filtra todas as ordens do tear e boca específicos
  const ordensNaBoca = ordens.filter(
    ordem => ordem.tearAtribuido === tearId && ordem.numeroBoca === numeroBoca
  );

  if (ordensNaBoca.length === 0) {
    // Se não há ordens na boca, começa com sequência 1
    return 1;
  }

  // Encontra a maior sequência existente e adiciona 1
  const maiorSequencia = Math.max(...ordensNaBoca.map(o => o.sequencia));
  return maiorSequencia + 1;
}

/**
 * Obtém todas as ordens de uma boca específica ordenadas por sequência
 */
export function obterOrdensSequenciadasBoca(
  ordens: OrdemProducao[],
  tearId: string,
  numeroBoca: number
): OrdemProducao[] {
  return ordens
    .filter(ordem => ordem.tearAtribuido === tearId && ordem.numeroBoca === numeroBoca)
    .sort((a, b) => a.sequencia - b.sequencia);
}

/**
 * Determina se uma ordem é a produção atual ou secundária (fila)
 * Produção atual: primeira na sequência
 * Produção secundária: demais na sequência
 */
export function ehProducaoAtual(
  ordem: OrdemProducao,
  todasAsOrdens: OrdemProducao[]
): boolean {
  const ordensNaBoca = obterOrdensSequenciadasBoca(
    todasAsOrdens,
    ordem.tearAtribuido,
    ordem.numeroBoca
  );

  if (ordensNaBoca.length === 0) return false;
  return ordensNaBoca[0].id === ordem.id;
}

/**
 * Obtém a cor do texto baseado se é produção atual ou secundária
 * Atual: preto
 * Secundária: azul
 */
export function obterCorTexto(
  ordem: OrdemProducao,
  todasAsOrdens: OrdemProducao[]
): string {
  return ehProducaoAtual(ordem, todasAsOrdens) ? 'text-black dark:text-white' : 'text-blue-600 dark:text-blue-400';
}

/**
 * Reorganiza as sequências de uma boca após deleção ou reordenação
 */
export function reorganizarSequenciasBoca(
  ordens: OrdemProducao[],
  tearId: string,
  numeroBoca: number,
  novaOrdem: (number | string)[]
): OrdemProducao[] {
  return ordens.map((ordem, index) => {
    if (ordem.tearAtribuido === tearId && ordem.numeroBoca === numeroBoca) {
      const novaSequencia = novaOrdem.indexOf(ordem.id);
      if (novaSequencia !== -1) {
        return { ...ordem, sequencia: novaSequencia + 1 };
      }
    }
    return ordem;
  });
}

/**
 * Calcula o tempo total de produção para uma boca (soma de todas as ordens)
 */
export function calcularTempoTotalBoca(
  ordens: OrdemProducao[],
  tearId: string,
  numeroBoca: number
): number {
  const ordensNaBoca = ordens.filter(
    ordem => ordem.tearAtribuido === tearId && ordem.numeroBoca === numeroBoca
  );
  
  return ordensNaBoca.reduce((total, ordem) => total + ordem.tempoProducaoMinutos, 0);
}

/**
 * Verifica se uma boca está disponível (sem produção em andamento)
 */
export function bocaEstaDisponivel(
  ordens: OrdemProducao[],
  tearId: string,
  numeroBoca: number
): boolean {
  const ordensNaBoca = ordens.filter(
    ordem => 
      ordem.tearAtribuido === tearId && 
      ordem.numeroBoca === numeroBoca &&
      ordem.status !== 'CONCLUÍDO' &&
      ordem.status !== 'CANCELADA'
  );

  return ordensNaBoca.length === 0;
}

/**
 * Obtém a próxima boca disponível em um tear (do meio para fora)
 */
export function obterProximaBocaDisponivel(
  ordens: OrdemProducao[],
  tearId: string,
  totalBocas: number
): number | null {
  // Ordem do meio para fora
  const sequenciaBocas = gerarSequenciaBocasDoMeioParaFora(totalBocas);
  
  for (const boca of sequenciaBocas) {
    if (bocaEstaDisponivel(ordens, tearId, boca)) {
      return boca;
    }
  }
  
  return null;
}

/**
 * Gera sequência de bocas do meio para fora
 * Ex: 8 bocas -> [4, 5, 3, 6, 2, 7, 1, 8]
 */
export function gerarSequenciaBocasDoMeioParaFora(totalBocas: number): number[] {
  const sequencia: number[] = [];
  const meio = Math.ceil(totalBocas / 2);
  
  for (let i = 0; i < totalBocas; i++) {
    if (i === 0) {
      sequencia.push(meio);
    } else if (i % 2 === 1) {
      sequencia.push(meio + Math.ceil(i / 2));
    } else {
      sequencia.push(meio - i / 2);
    }
  }
  
  return sequencia.filter(boca => boca >= 1 && boca <= totalBocas);
}
