import { describe, it, expect } from 'vitest';
import { calcularIndicadores, diaDoBanco, diaLocalDoInstante } from '../client/src/lib/indicadoresDashboard';

const linha = (d: any) => ({ op: '100', status: 'AGUARDANDO', metros: 80, dataEntrega: '2026-12-18T00:00:00.000Z', ...d });

describe('Dashboard PCP - indicadores da Visão geral', () => {
  it('conta ordens (OPs), não bocas: 1 OP em 6 bocas é 1 ordem', () => {
    const ordens = [1, 2, 3, 4, 5, 6].map(b => linha({ boca: b, status: b <= 3 ? 'EM PRODUÇÃO' : 'AGUARDANDO' }));
    const r = calcularIndicadores(ordens, []);
    expect(r.total).toBe(1);
    expect(r.emProducao).toBe(1);
    expect(r.bocasEmProducao).toBe(3);
    expect(r.aguardando).toBe(1);
    expect(r.bocasAguardando).toBe(3);
    expect(r.metrosNaFila).toBe(480);
  });

  it('canceladas aparecem e não entram nos metros nem no total de ordens', () => {
    const ordens = [linha({ op: '1' }), linha({ op: '2', status: 'CANCELADA', metros: 500 })];
    const r = calcularIndicadores(ordens, []);
    expect(r.canceladas).toBe(1);
    expect(r.total).toBe(1);
    expect(r.metrosNaFila).toBe(80);
    expect(r.totalMetros).toBe(80);
  });

  it('pausadas são contadas à parte e continuam na fila', () => {
    const r = calcularIndicadores([linha({ op: '1', status: 'PAUSADO' }), linha({ op: '2' })], []);
    expect(r.pausadas).toBe(1);
    expect(r.bocasPausadas).toBe(1);
    expect(r.metrosNaFila).toBe(160);
  });

  it('uma OP só é finalizada quando não resta boca em andamento', () => {
    const concluida = linha({ op: '7', status: 'CONCLUÍDO', updatedAt: '2026-12-10T15:00:00.000Z' });
    const parcial = calcularIndicadores([linha({ op: '7', status: 'EM PRODUÇÃO' }), concluida], [concluida]);
    expect(parcial.concluidas).toBe(0);
    expect(parcial.total).toBe(1);
    const total = calcularIndicadores([concluida], [concluida]);
    expect(total.concluidas).toBe(1);
    expect(total.taxaEntrega).toBe(100);
  });

  it('entrega no próprio dia do prazo conta como no prazo (sem perder um dia pelo fuso)', () => {
    // Entrega 18/12 gravada como meia-noite UTC; concluída em 18/12 às 10h no horário local
    const concluidaNoDia = linha({ op: '8', status: 'CONCLUÍDO', updatedAt: new Date(2026, 11, 18, 10, 0, 0) });
    const r = calcularIndicadores([concluidaNoDia], [concluidaNoDia]);
    expect(r.concluidasNoPrazo).toBe(1);
    expect(r.concluidasAtrasadas).toBe(0);
    expect(r.taxaPontualidade).toBe(100);
  });

  it('concluída depois do prazo conta como atrasada; a OP atrasa se uma boca atrasar', () => {
    const noPrazo = linha({ op: '9', status: 'CONCLUÍDO', updatedAt: new Date(2026, 11, 17, 9, 0, 0) });
    const depois = linha({ op: '9', status: 'CONCLUÍDO', updatedAt: new Date(2026, 11, 19, 9, 0, 0) });
    const r = calcularIndicadores([noPrazo, depois], [noPrazo, depois]);
    expect(r.concluidasNoPrazo).toBe(0);
    expect(r.concluidasAtrasadas).toBe(1);
    expect(r.taxaPontualidade).toBe(0);
  });

  it('sem ordens concluídas com prazo, a pontualidade fica sem base (não 0% enganoso)', () => {
    const semPrazo = linha({ op: '10', status: 'CONCLUÍDO', dataEntrega: null, updatedAt: new Date(2026, 11, 17) });
    const r = calcularIndicadores([semPrazo], [semPrazo]);
    expect(r.concluidas).toBe(1);
    expect(r.comPrazo).toBe(0);
  });

  it('sistema vazio não quebra', () => {
    const r = calcularIndicadores([], []);
    expect(r).toMatchObject({ total: 0, concluidas: 0, totalMetros: 0, taxaEntrega: 0, taxaPontualidade: 0 });
  });

  it('o dia da entrega é lido sem fuso; o dia da conclusão é o dia local', () => {
    expect(diaDoBanco('2026-12-16T00:00:00.000Z')).toBe('2026-12-16');
    expect(diaDoBanco('2026-12-16')).toBe('2026-12-16');
    expect(diaDoBanco(new Date(Date.UTC(2026, 11, 16)))).toBe('2026-12-16');
    expect(diaDoBanco(null)).toBe('');
    expect(diaLocalDoInstante(new Date(2026, 11, 16, 23, 30))).toBe('2026-12-16');
  });
});
