import { describe, it, expect } from 'vitest';
import { calcularBocasPelaFaixaDeHoras, recomendarTearInteligente } from '../client/src/lib/recomendadorInteligente';

/**
 * Uma programação deve levar de 3 a 6 horas. O sistema sugere a menor
 * quantidade de bocas que traz a produção para até 6 horas.
 */
describe('Bocas pela faixa de horas (3 a 6 h)', () => {
  it('caso real: 400 m a 16 m/h em 1 boca dariam 25 h; sugere 5 bocas (5 h)', () => {
    const r = calcularBocasPelaFaixaDeHoras(400, 16, 8);
    expect(r.bocas).toBe(5);
    expect(r.horas).toBe(5);
    expect(r.dentroDaFaixa).toBe(true);
  });

  it('ordem pequena continua em 1 boca', () => {
    const r = calcularBocasPelaFaixaDeHoras(80, 16, 8); // 5 h em 1 boca
    expect(r.bocas).toBe(1);
    expect(r.horas).toBe(5);
  });

  it('conta exata de 6 horas não pede uma boca a mais', () => {
    expect(calcularBocasPelaFaixaDeHoras(96, 16, 8).bocas).toBe(1); // 96 / 16 = 6 h
    expect(calcularBocasPelaFaixaDeHoras(192, 16, 8).bocas).toBe(2);
  });

  it('o resultado fica entre 3 e 6 horas sempre que é possível', () => {
    for (const metros of [100, 250, 400, 486, 700, 768]) {
      const r = calcularBocasPelaFaixaDeHoras(metros, 16, 8);
      expect(r.horas).toBeLessThanOrEqual(6);
      if (r.bocas > 1) expect(r.horas).toBeGreaterThan(3);
    }
  });

  it('se nem todas as bocas do tear bastam, usa todas e avisa', () => {
    const r = calcularBocasPelaFaixaDeHoras(2000, 16, 8); // 8 bocas -> 15,6 h
    expect(r.bocas).toBe(8);
    expect(r.dentroDaFaixa).toBe(false);
  });

  it('a montagem também sugere as bocas pela faixa de horas', () => {
    const teares = [{ id: 1, numero: 1, nome: 'Tear 01', tipo: 'TEAR', bocas: 8, larguraMaxima: 55 }];
    const rec = recomendarTearInteligente('EL389', 30, 'preto', undefined, 400, 'Cliente', [], undefined, teares, {
      tipoProducao: 'MONTAGEM', metrosPorHoraPorBoca: 16, dataEntrega: '2026-12-30',
    });
    expect(rec!.bocas).toBe(5);
    expect(rec!.bocasRecomendadas).toHaveLength(5);
    expect(rec!.horasEstimadas).toBe(5);
    expect(rec!.motivosDetalhados.join(' ')).toContain('meta: 3 a 6 h');
  });

  it('sem metros por hora do produto, mantém a regra antiga (500 m por boca)', () => {
    const teares = [{ id: 1, numero: 1, nome: 'Tear 01', tipo: 'TEAR', bocas: 8, larguraMaxima: 55 }];
    const rec = recomendarTearInteligente('EL389', 30, 'preto', undefined, 400, 'Cliente', [], undefined, teares);
    expect(rec!.bocas).toBe(1);
  });
});
