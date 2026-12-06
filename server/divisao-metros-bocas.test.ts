import { describe, it, expect } from 'vitest';
import { dividirMetrosPorBocas } from '../client/src/lib/bocasDistribution';

const soma = (v: number[]) => v.reduce((a, b) => a + b, 0);

describe('Divisão de metros por boca', () => {
  it('a soma das bocas é sempre igual ao total digitado', () => {
    // Casos que antes gravavam um total diferente (501, 999, 252, 104, 1001...)
    const casos: [number, number][] = [[500, 3], [1000, 3], [250, 4], [100, 8], [1000, 7], [350, 4], [75, 2], [486, 6], [1, 8]];
    for (const [total, bocas] of casos) {
      const partes = dividirMetrosPorBocas(total, bocas);
      expect(partes).toHaveLength(bocas);
      expect(soma(partes)).toBe(total);
    }
  });

  it('usa só números inteiros e a diferença entre bocas é de no máximo 1 metro', () => {
    const partes = dividirMetrosPorBocas(500, 3);
    expect(partes).toEqual([167, 167, 166]);
    expect(partes.every(Number.isInteger)).toBe(true);
    expect(Math.max(...partes) - Math.min(...partes)).toBeLessThanOrEqual(1);
  });

  it('divisão exata fica igual em todas as bocas', () => {
    expect(dividirMetrosPorBocas(486, 6)).toEqual([81, 81, 81, 81, 81, 81]);
  });

  it('não quebra com entradas vazias', () => {
    expect(dividirMetrosPorBocas(500, 0)).toEqual([]);
    expect(dividirMetrosPorBocas(NaN, 2)).toEqual([0, 0]);
  });
});
