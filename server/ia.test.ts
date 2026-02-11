import { describe, it, expect } from 'vitest';

/**
 * Testes para a lógica de distribuição de bocas do meio para fora
 * e para a lógica de programação inteligente.
 * 
 * Como a lógica reside no client (frontend), replicamos as funções
 * puras aqui para testar no servidor.
 */

// ============================================================
// Replicar funções puras do client para teste
// ============================================================

function gerarSequenciaMeioParaFora(totalBocas: number): number[] {
  if (totalBocas <= 0) return [];
  if (totalBocas === 1) return [1];
  if (totalBocas === 2) return [1, 2];

  const sequencia: number[] = [];
  const meio = Math.floor(totalBocas / 2);
  
  sequencia.push(meio);
  sequencia.push(meio + 1);
  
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

function calcularDistribuicaoBocas(totalBocas: number, quantidadeNecessaria: number): number[] {
  if (quantidadeNecessaria <= 0) return [];
  if (quantidadeNecessaria > totalBocas) {
    return gerarSequenciaMeioParaFora(totalBocas);
  }
  return gerarSequenciaMeioParaFora(totalBocas).slice(0, quantidadeNecessaria);
}

function calcularBocasDisponiveis(totalBocas: number, bocasOcupadas: Set<number>, quantidadeNecessaria: number): number[] {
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

function scoreCentralidade(boca: number, totalBocas: number): number {
  const meio = (totalBocas + 1) / 2;
  const distancia = Math.abs(boca - meio);
  const maxDistancia = (totalBocas - 1) / 2;
  return Math.round((1 - distancia / maxDistancia) * 100);
}

// ============================================================
// TESTES: Distribuição de Bocas do Meio para Fora
// ============================================================

describe('gerarSequenciaMeioParaFora', () => {
  it('deve gerar sequência correta para 8 bocas: 4→5→3→6→2→7→1→8', () => {
    const resultado = gerarSequenciaMeioParaFora(8);
    expect(resultado).toEqual([4, 5, 3, 6, 2, 7, 1, 8]);
  });

  it('deve gerar sequência correta para 6 bocas: 3→4→2→5→1→6', () => {
    const resultado = gerarSequenciaMeioParaFora(6);
    expect(resultado).toEqual([3, 4, 2, 5, 1, 6]);
  });

  it('deve gerar sequência correta para 10 bocas: 5→6→4→7→3→8→2→9→1→10', () => {
    const resultado = gerarSequenciaMeioParaFora(10);
    expect(resultado).toEqual([5, 6, 4, 7, 3, 8, 2, 9, 1, 10]);
  });

  it('deve gerar sequência correta para 4 bocas: 2→3→1→4', () => {
    const resultado = gerarSequenciaMeioParaFora(4);
    expect(resultado).toEqual([2, 3, 1, 4]);
  });

  it('deve gerar sequência correta para 2 bocas: 1→2', () => {
    const resultado = gerarSequenciaMeioParaFora(2);
    expect(resultado).toEqual([1, 2]);
  });

  it('deve gerar sequência correta para 1 boca: [1]', () => {
    const resultado = gerarSequenciaMeioParaFora(1);
    expect(resultado).toEqual([1]);
  });

  it('deve retornar array vazio para 0 bocas', () => {
    const resultado = gerarSequenciaMeioParaFora(0);
    expect(resultado).toEqual([]);
  });

  it('deve conter todas as bocas sem repetição', () => {
    for (const total of [2, 4, 6, 8, 10]) {
      const resultado = gerarSequenciaMeioParaFora(total);
      expect(resultado.length).toBe(total);
      expect(new Set(resultado).size).toBe(total);
      
      // Todas as bocas devem estar entre 1 e total
      resultado.forEach(boca => {
        expect(boca).toBeGreaterThanOrEqual(1);
        expect(boca).toBeLessThanOrEqual(total);
      });
    }
  });

  it('deve começar sempre pelas bocas centrais', () => {
    // Para qualquer número par de bocas, as duas primeiras devem ser as centrais
    for (const total of [4, 6, 8, 10]) {
      const resultado = gerarSequenciaMeioParaFora(total);
      const meio = Math.floor(total / 2);
      expect(resultado[0]).toBe(meio);
      expect(resultado[1]).toBe(meio + 1);
    }
  });
});

describe('calcularDistribuicaoBocas', () => {
  it('deve retornar as primeiras N bocas da sequência do meio para fora', () => {
    // Para 8 bocas, pegar 3: deve retornar [4, 5, 3]
    const resultado = calcularDistribuicaoBocas(8, 3);
    expect(resultado).toEqual([4, 5, 3]);
  });

  it('deve retornar todas as bocas se pedir mais que o disponível', () => {
    const resultado = calcularDistribuicaoBocas(4, 6);
    expect(resultado).toEqual([2, 3, 1, 4]);
  });

  it('deve retornar array vazio para 0 bocas necessárias', () => {
    const resultado = calcularDistribuicaoBocas(8, 0);
    expect(resultado).toEqual([]);
  });

  it('deve retornar 1 boca central para 1 boca necessária em máquina de 8', () => {
    const resultado = calcularDistribuicaoBocas(8, 1);
    expect(resultado).toEqual([4]);
  });
});

describe('calcularBocasDisponiveis', () => {
  it('deve pular bocas ocupadas e retornar as próximas do meio para fora', () => {
    // Máquina de 8 bocas, bocas 4 e 5 ocupadas
    const ocupadas = new Set([4, 5]);
    const resultado = calcularBocasDisponiveis(8, ocupadas, 2);
    // Sequência: 4(ocupada), 5(ocupada), 3, 6 → deve retornar [3, 6]
    expect(resultado).toEqual([3, 6]);
  });

  it('deve retornar bocas centrais se nenhuma está ocupada', () => {
    const ocupadas = new Set<number>();
    const resultado = calcularBocasDisponiveis(8, ocupadas, 2);
    expect(resultado).toEqual([4, 5]);
  });

  it('deve retornar array vazio se todas estão ocupadas', () => {
    const ocupadas = new Set([1, 2, 3, 4, 5, 6, 7, 8]);
    const resultado = calcularBocasDisponiveis(8, ocupadas, 1);
    expect(resultado).toEqual([]);
  });
});

describe('scoreCentralidade', () => {
  it('deve dar score máximo para bocas centrais', () => {
    // Boca 4 em máquina de 8 (meio = 4.5)
    const score4 = scoreCentralidade(4, 8);
    const score5 = scoreCentralidade(5, 8);
    // Ambas devem ter score alto (próximas do centro)
    expect(score4).toBeGreaterThan(80);
    expect(score5).toBeGreaterThan(80);
  });

  it('deve dar score mínimo para bocas extremas', () => {
    const score1 = scoreCentralidade(1, 8);
    const score8 = scoreCentralidade(8, 8);
    expect(score1).toBeLessThan(20);
    expect(score8).toBeLessThan(20);
  });
});

// ============================================================
// TESTES: Critérios de Reposição
// ============================================================

describe('Critérios de Reposição', () => {
  // Simular a lógica de prioridade de reposição
  function calcularScoreReposicao(
    novaOrdem: { referencia: string; largura: number; cor: string; corBorracha: string; metros: number },
    ordemExistente: { referencia: string; largura: number; cor: string; corBorracha: string; metros: number }
  ): number {
    let score = 0;
    
    // Critério 1: Mesma referência + cor borracha (MÁXIMA)
    if (novaOrdem.referencia === ordemExistente.referencia && 
        novaOrdem.corBorracha === ordemExistente.corBorracha) {
      score += 10000;
    }
    // Critério 2: Mesma referência + largura
    else if (novaOrdem.referencia === ordemExistente.referencia && 
             novaOrdem.largura === ordemExistente.largura) {
      score += 8000;
    }
    // Critério 3: Mesma referência
    else if (novaOrdem.referencia === ordemExistente.referencia) {
      score += 6000;
    }
    // Critério 4: Mesma cor borracha
    else if (novaOrdem.corBorracha === ordemExistente.corBorracha) {
      score += 4000;
    }
    // Critério 5: Mesma largura
    else if (novaOrdem.largura === ordemExistente.largura) {
      score += 3000;
    }
    
    return score;
  }

  it('deve priorizar mesma referência + cor borracha (score máximo)', () => {
    const nova = { referencia: 'EL389', largura: 30, cor: 'PRETO', corBorracha: 'PRETA', metros: 500 };
    const existente = { referencia: 'EL389', largura: 30, cor: 'BRANCO', corBorracha: 'PRETA', metros: 300 };
    const score = calcularScoreReposicao(nova, existente);
    expect(score).toBe(10000);
  });

  it('deve priorizar mesma referência + largura como segundo critério', () => {
    const nova = { referencia: 'EL389', largura: 30, cor: 'PRETO', corBorracha: 'PRETA', metros: 500 };
    const existente = { referencia: 'EL389', largura: 30, cor: 'BRANCO', corBorracha: 'BRANCA', metros: 300 };
    const score = calcularScoreReposicao(nova, existente);
    expect(score).toBe(8000);
  });

  it('deve priorizar mesma referência como terceiro critério', () => {
    const nova = { referencia: 'EL389', largura: 30, cor: 'PRETO', corBorracha: 'PRETA', metros: 500 };
    const existente = { referencia: 'EL389', largura: 45, cor: 'BRANCO', corBorracha: 'BRANCA', metros: 300 };
    const score = calcularScoreReposicao(nova, existente);
    expect(score).toBe(6000);
  });

  it('deve priorizar mesma cor borracha como quarto critério', () => {
    const nova = { referencia: 'EL389', largura: 30, cor: 'PRETO', corBorracha: 'PRETA', metros: 500 };
    const existente = { referencia: 'EL016', largura: 45, cor: 'BRANCO', corBorracha: 'PRETA', metros: 300 };
    const score = calcularScoreReposicao(nova, existente);
    expect(score).toBe(4000);
  });

  it('deve priorizar mesma largura como quinto critério', () => {
    const nova = { referencia: 'EL389', largura: 30, cor: 'PRETO', corBorracha: 'PRETA', metros: 500 };
    const existente = { referencia: 'EL016', largura: 30, cor: 'BRANCO', corBorracha: 'BRANCA', metros: 300 };
    const score = calcularScoreReposicao(nova, existente);
    expect(score).toBe(3000);
  });

  it('deve retornar 0 se nenhum critério é atendido', () => {
    const nova = { referencia: 'EL389', largura: 30, cor: 'PRETO', corBorracha: 'PRETA', metros: 500 };
    const existente = { referencia: 'EL016', largura: 45, cor: 'BRANCO', corBorracha: 'BRANCA', metros: 300 };
    const score = calcularScoreReposicao(nova, existente);
    expect(score).toBe(0);
  });
});

// ============================================================
// TESTES: Agrupamento Inteligente
// ============================================================

describe('Agrupamento Inteligente', () => {
  function podemSerAgrupadas(
    ordem1: { referencia: string; largura: number; cor: string; corBorracha: string },
    ordem2: { referencia: string; largura: number; cor: string; corBorracha: string }
  ): boolean {
    return (
      ordem1.referencia === ordem2.referencia &&
      ordem1.largura === ordem2.largura &&
      ordem1.cor === ordem2.cor &&
      (ordem1.corBorracha || '') === (ordem2.corBorracha || '')
    );
  }

  it('deve agrupar ordens com mesmas características', () => {
    const o1 = { referencia: 'EL389', largura: 30, cor: 'PRETO', corBorracha: 'PRETA' };
    const o2 = { referencia: 'EL389', largura: 30, cor: 'PRETO', corBorracha: 'PRETA' };
    expect(podemSerAgrupadas(o1, o2)).toBe(true);
  });

  it('não deve agrupar ordens com referências diferentes', () => {
    const o1 = { referencia: 'EL389', largura: 30, cor: 'PRETO', corBorracha: 'PRETA' };
    const o2 = { referencia: 'EL016', largura: 30, cor: 'PRETO', corBorracha: 'PRETA' };
    expect(podemSerAgrupadas(o1, o2)).toBe(false);
  });

  it('não deve agrupar ordens com larguras diferentes', () => {
    const o1 = { referencia: 'EL389', largura: 30, cor: 'PRETO', corBorracha: 'PRETA' };
    const o2 = { referencia: 'EL389', largura: 45, cor: 'PRETO', corBorracha: 'PRETA' };
    expect(podemSerAgrupadas(o1, o2)).toBe(false);
  });

  it('não deve agrupar ordens com cores de borracha diferentes', () => {
    const o1 = { referencia: 'EL389', largura: 30, cor: 'PRETO', corBorracha: 'PRETA' };
    const o2 = { referencia: 'EL389', largura: 30, cor: 'PRETO', corBorracha: 'BRANCA' };
    expect(podemSerAgrupadas(o1, o2)).toBe(false);
  });

  it('deve tratar cor borracha vazia como igual', () => {
    const o1 = { referencia: 'PL024', largura: 10, cor: 'PRETO', corBorracha: '' };
    const o2 = { referencia: 'PL024', largura: 10, cor: 'PRETO', corBorracha: '' };
    expect(podemSerAgrupadas(o1, o2)).toBe(true);
  });
});

// ============================================================
// TESTES: Sequência de Máquinas Específicas
// ============================================================

describe('Sequências para máquinas da fábrica', () => {
  it('TEAR-02 (8 bocas): deve programar 4→5→3→6→2→7→1→8', () => {
    const seq = gerarSequenciaMeioParaFora(8);
    expect(seq).toEqual([4, 5, 3, 6, 2, 7, 1, 8]);
  });

  it('TEAR-01 (6 bocas): deve programar 3→4→2→5→1→6', () => {
    const seq = gerarSequenciaMeioParaFora(6);
    expect(seq).toEqual([3, 4, 2, 5, 1, 6]);
  });

  it('TEAR-06 (10 bocas): deve programar 5→6→4→7→3→8→2→9→1→10', () => {
    const seq = gerarSequenciaMeioParaFora(10);
    expect(seq).toEqual([5, 6, 4, 7, 3, 8, 2, 9, 1, 10]);
  });

  it('TEAR-12 (4 bocas): deve programar 2→3→1→4', () => {
    const seq = gerarSequenciaMeioParaFora(4);
    expect(seq).toEqual([2, 3, 1, 4]);
  });

  it('TEAR-11 (2 bocas): deve programar 1→2', () => {
    const seq = gerarSequenciaMeioParaFora(2);
    expect(seq).toEqual([1, 2]);
  });
});
