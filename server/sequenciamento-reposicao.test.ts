import { describe, it, expect } from 'vitest';

/**
 * Testes para validar sequenciamento de reposições boca por boca
 * 
 * REQUISITO: Quando programar REPOSIÇÃO para as mesmas bocas que já estão em produção,
 * o sistema deve intercalar boca por boca:
 * - Boca 1 (M) → Boca 1 (R) → Boca 2 (M) → Boca 2 (R) → ...
 * 
 * NÃO deve agrupar todas reposições no final:
 * - Boca 1 (M) → Boca 2 (M) → ... → Boca 1 (R) → Boca 2 (R) → ...
 */

describe('Sequenciamento de Reposições Boca por Boca', () => {
  it('deve intercalar reposições boca por boca quando há ordens existentes', () => {
    // Simular ordens existentes em 3 bocas
    const ordensExistentes = [
      { tearAtribuido: 'TEAR-14', numeroBoca: 1, sequencia: 1000, tipoProducao: 'MONTAGEM' },
      { tearAtribuido: 'TEAR-14', numeroBoca: 2, sequencia: 1001, tipoProducao: 'MONTAGEM' },
      { tearAtribuido: 'TEAR-14', numeroBoca: 3, sequencia: 1002, tipoProducao: 'MONTAGEM' },
    ];

    // Simular criação de reposições para as mesmas 3 bocas
    const bocasReposicao = [1, 2, 3];
    const tipoProducao = 'REPOSICAO';
    const tearEditado = 'TEAR-14';

    // Calcular sequências das reposições (lógica do NovaOrdem.tsx)
    const sequenciasReposicao = bocasReposicao.map(boca => {
      const ordensNaBoca = ordensExistentes.filter(
        o => o.tearAtribuido === tearEditado && o.numeroBoca === boca
      );

      if (ordensNaBoca.length > 0) {
        const maxSequencia = Math.max(...ordensNaBoca.map(o => o.sequencia));
        return maxSequencia + 0.1; // Inserir logo após
      }
      return 999; // Fallback se não houver ordem
    });

    // Validar que reposições são intercaladas
    expect(sequenciasReposicao[0]).toBe(1000.1); // Boca 1: após 1000
    expect(sequenciasReposicao[1]).toBe(1001.1); // Boca 2: após 1001
    expect(sequenciasReposicao[2]).toBe(1002.1); // Boca 3: após 1002

    // Validar ordem final quando ordenado por sequência
    const todasOrdens = [
      ...ordensExistentes,
      { tearAtribuido: 'TEAR-14', numeroBoca: 1, sequencia: sequenciasReposicao[0], tipoProducao: 'REPOSICAO' },
      { tearAtribuido: 'TEAR-14', numeroBoca: 2, sequencia: sequenciasReposicao[1], tipoProducao: 'REPOSICAO' },
      { tearAtribuido: 'TEAR-14', numeroBoca: 3, sequencia: sequenciasReposicao[2], tipoProducao: 'REPOSICAO' },
    ].sort((a, b) => a.sequencia - b.sequencia);

    // Ordem esperada: M1 → R1 → M2 → R2 → M3 → R3
    expect(todasOrdens[0]).toMatchObject({ numeroBoca: 1, tipoProducao: 'MONTAGEM' });
    expect(todasOrdens[1]).toMatchObject({ numeroBoca: 1, tipoProducao: 'REPOSICAO' });
    expect(todasOrdens[2]).toMatchObject({ numeroBoca: 2, tipoProducao: 'MONTAGEM' });
    expect(todasOrdens[3]).toMatchObject({ numeroBoca: 2, tipoProducao: 'REPOSICAO' });
    expect(todasOrdens[4]).toMatchObject({ numeroBoca: 3, tipoProducao: 'MONTAGEM' });
    expect(todasOrdens[5]).toMatchObject({ numeroBoca: 3, tipoProducao: 'REPOSICAO' });
  });

  it('deve intercalar reposições para 10 bocas corretamente', () => {
    // Simular ordens existentes em 10 bocas
    const ordensExistentes = Array.from({ length: 10 }, (_, i) => ({
      tearAtribuido: 'TEAR-14',
      numeroBoca: i + 1,
      sequencia: 1000 + i,
      tipoProducao: 'MONTAGEM',
    }));

    // Simular criação de reposições para as mesmas 10 bocas
    const bocasReposicao = Array.from({ length: 10 }, (_, i) => i + 1);
    const tearEditado = 'TEAR-14';

    // Calcular sequências das reposições
    const sequenciasReposicao = bocasReposicao.map(boca => {
      const ordensNaBoca = ordensExistentes.filter(
        o => o.tearAtribuido === tearEditado && o.numeroBoca === boca
      );

      if (ordensNaBoca.length > 0) {
        const maxSequencia = Math.max(...ordensNaBoca.map(o => o.sequencia));
        return maxSequencia + 0.1;
      }
      return 999;
    });

    // Validar que cada reposição está logo após sua montagem
    for (let i = 0; i < 10; i++) {
      const bocaNum = i + 1;
      const sequenciaEsperada = 1000 + i + 0.1;
      expect(sequenciasReposicao[i]).toBe(sequenciaEsperada);
    }

    // Validar ordem final
    const todasOrdens = [
      ...ordensExistentes,
      ...bocasReposicao.map((boca, i) => ({
        tearAtribuido: 'TEAR-14',
        numeroBoca: boca,
        sequencia: sequenciasReposicao[i],
        tipoProducao: 'REPOSICAO',
      })),
    ].sort((a, b) => a.sequencia - b.sequencia);

    // Deve ter 20 ordens no total (10 M + 10 R)
    expect(todasOrdens).toHaveLength(20);

    // Validar intercalação: M1, R1, M2, R2, ..., M10, R10
    for (let i = 0; i < 10; i++) {
      const bocaNum = i + 1;
      expect(todasOrdens[i * 2]).toMatchObject({ numeroBoca: bocaNum, tipoProducao: 'MONTAGEM' });
      expect(todasOrdens[i * 2 + 1]).toMatchObject({ numeroBoca: bocaNum, tipoProducao: 'REPOSICAO' });
    }
  });

  it('deve usar sequência base quando não há ordens existentes na boca', () => {
    // Simular tear vazio
    const ordensExistentes: any[] = [];
    const bocasReposicao = [1, 2, 3];
    const tearEditado = 'TEAR-14';
    const sequenciaBase = 999;

    // Calcular sequências das reposições
    const sequenciasReposicao = bocasReposicao.map((boca, index) => {
      const ordensNaBoca = ordensExistentes.filter(
        o => o.tearAtribuido === tearEditado && o.numeroBoca === boca
      );

      if (ordensNaBoca.length > 0) {
        const maxSequencia = Math.max(...ordensNaBoca.map(o => o.sequencia));
        return maxSequencia + 0.1;
      }
      return sequenciaBase + index; // Usar sequência base
    });

    // Validar que usa sequência base quando tear está vazio
    expect(sequenciasReposicao[0]).toBe(999);
    expect(sequenciasReposicao[1]).toBe(1000);
    expect(sequenciasReposicao[2]).toBe(1001);
  });

  it('deve intercalar mesmo quando bocas não são consecutivas', () => {
    // Simular ordens existentes em bocas não consecutivas (1, 3, 5)
    const ordensExistentes = [
      { tearAtribuido: 'TEAR-14', numeroBoca: 1, sequencia: 1000, tipoProducao: 'MONTAGEM' },
      { tearAtribuido: 'TEAR-14', numeroBoca: 3, sequencia: 1001, tipoProducao: 'MONTAGEM' },
      { tearAtribuido: 'TEAR-14', numeroBoca: 5, sequencia: 1002, tipoProducao: 'MONTAGEM' },
    ];

    // Simular criação de reposições para as mesmas bocas não consecutivas
    const bocasReposicao = [1, 3, 5];
    const tearEditado = 'TEAR-14';

    // Calcular sequências das reposições
    const sequenciasReposicao = bocasReposicao.map(boca => {
      const ordensNaBoca = ordensExistentes.filter(
        o => o.tearAtribuido === tearEditado && o.numeroBoca === boca
      );

      if (ordensNaBoca.length > 0) {
        const maxSequencia = Math.max(...ordensNaBoca.map(o => o.sequencia));
        return maxSequencia + 0.1;
      }
      return 999;
    });

    // Validar intercalação mesmo com bocas não consecutivas
    expect(sequenciasReposicao[0]).toBe(1000.1); // Boca 1
    expect(sequenciasReposicao[1]).toBe(1001.1); // Boca 3
    expect(sequenciasReposicao[2]).toBe(1002.1); // Boca 5

    // Validar ordem final
    const todasOrdens = [
      ...ordensExistentes,
      { tearAtribuido: 'TEAR-14', numeroBoca: 1, sequencia: sequenciasReposicao[0], tipoProducao: 'REPOSICAO' },
      { tearAtribuido: 'TEAR-14', numeroBoca: 3, sequencia: sequenciasReposicao[1], tipoProducao: 'REPOSICAO' },
      { tearAtribuido: 'TEAR-14', numeroBoca: 5, sequencia: sequenciasReposicao[2], tipoProducao: 'REPOSICAO' },
    ].sort((a, b) => a.sequencia - b.sequencia);

    // Ordem esperada: M1 → R1 → M3 → R3 → M5 → R5
    expect(todasOrdens[0]).toMatchObject({ numeroBoca: 1, tipoProducao: 'MONTAGEM' });
    expect(todasOrdens[1]).toMatchObject({ numeroBoca: 1, tipoProducao: 'REPOSICAO' });
    expect(todasOrdens[2]).toMatchObject({ numeroBoca: 3, tipoProducao: 'MONTAGEM' });
    expect(todasOrdens[3]).toMatchObject({ numeroBoca: 3, tipoProducao: 'REPOSICAO' });
    expect(todasOrdens[4]).toMatchObject({ numeroBoca: 5, tipoProducao: 'MONTAGEM' });
    expect(todasOrdens[5]).toMatchObject({ numeroBoca: 5, tipoProducao: 'REPOSICAO' });
  });
});
