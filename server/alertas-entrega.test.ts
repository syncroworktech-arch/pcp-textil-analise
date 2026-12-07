import { describe, it, expect } from 'vitest';
import { alertasDeEntrega, alertasDeInicio } from '../client/src/lib/alertasEntrega';

/**
 * Alerta no rodapé da folha impressa: ordens com entrega hoje, amanhã ou em
 * até 2 dias (e as atrasadas). Hoje, nos testes, é 07/12/2026.
 */
const hoje = '2026-12-07';
const ordem = (d: any) => ({ op: '55998', cliente: 'Pelin', referencia: 'EL373', status: 'AGUARDANDO', numeroBoca: 5, metros: 88, dataEntrega: '2026-12-08', ...d });

describe('Alertas de entrega na impressão', () => {
  it('entrega amanhã vira prioridade, com o dia e a contagem', () => {
    const [a] = alertasDeEntrega([ordem({})], hoje);
    expect(a.dias).toBe(1);
    expect(a.texto).toBe('PRIORIDADE: a OP 55998 do cliente Pelin tem entrega AMANHÃ, 08/12/2026 (em 1 dia).');
  });

  it('entrega em 2 dias entra; em 3 dias não', () => {
    const emDois = alertasDeEntrega([ordem({ dataEntrega: '2026-12-09' })], hoje);
    expect(emDois).toHaveLength(1);
    expect(emDois[0].texto).toBe('PRIORIDADE: a OP 55998 do cliente Pelin tem entrega em 09/12/2026, em 2 dias.');
    expect(alertasDeEntrega([ordem({ dataEntrega: '2026-12-10' })], hoje)).toHaveLength(0);
  });

  it('entrega hoje e entrega atrasada também avisam', () => {
    expect(alertasDeEntrega([ordem({ dataEntrega: '2026-12-07' })], hoje)[0].texto)
      .toBe('PRIORIDADE: a OP 55998 do cliente Pelin tem entrega HOJE, 07/12/2026.');
    expect(alertasDeEntrega([ordem({ dataEntrega: '2026-12-04' })], hoje)[0].texto)
      .toBe('ATRASADA: a OP 55998 do cliente Pelin tinha entrega em 04/12/2026, há 3 dias.');
    expect(alertasDeEntrega([ordem({ dataEntrega: '2026-12-06' })], hoje)[0].texto).toContain('há 1 dia.');
  });

  it('várias bocas da mesma OP viram um aviso só, somando metros e listando as bocas', () => {
    const alertas = alertasDeEntrega([ordem({ numeroBoca: 6 }), ordem({ numeroBoca: 4 }), ordem({ numeroBoca: 5 })], hoje);
    expect(alertas).toHaveLength(1);
    expect(alertas[0].bocas).toEqual([4, 5, 6]);
    expect(alertas[0].metros).toBe(264);
  });

  it('ordens concluídas, finalizadas ou canceladas não avisam', () => {
    for (const status of ['CONCLUÍDO', 'FINALIZADO', 'CANCELADA']) {
      expect(alertasDeEntrega([ordem({ status })], hoje)).toHaveLength(0);
    }
    expect(alertasDeEntrega([ordem({ status: 'EM PRODUÇÃO' })], hoje)).toHaveLength(1);
    expect(alertasDeEntrega([ordem({ status: 'PAUSADO' })], hoje)).toHaveLength(1);
  });

  it('ordem sem data de entrega ou com data inválida não avisa', () => {
    expect(alertasDeEntrega([ordem({ dataEntrega: null }), ordem({ dataEntrega: '' }), ordem({ dataEntrega: '08/12/2026' })], hoje)).toHaveLength(0);
  });

  it('a mais urgente vem primeiro: atrasada, hoje, amanhã, em 2 dias', () => {
    const alertas = alertasDeEntrega([
      ordem({ op: 'D', dataEntrega: '2026-12-09' }), ordem({ op: 'B', dataEntrega: '2026-12-07' }),
      ordem({ op: 'A', dataEntrega: '2026-12-01' }), ordem({ op: 'C', dataEntrega: '2026-12-08' }),
    ], hoje);
    expect(alertas.map(a => a.op)).toEqual(['A', 'B', 'C', 'D']);
  });

  it('a virada de mês e de ano conta os dias certo', () => {
    expect(alertasDeEntrega([ordem({ dataEntrega: '2027-01-01' })], '2026-12-31')[0].dias).toBe(1);
    expect(alertasDeEntrega([ordem({ dataEntrega: '2026-12-01T00:00:00.000Z' })], '2026-11-29')[0].dias).toBe(2);
  });

  it('cliente em branco não quebra o texto', () => {
    expect(alertasDeEntrega([ordem({ cliente: '' })], hoje)[0].texto).toContain('do cliente sem cliente');
  });
});

describe('Alertas de montagem pelo início da produção', () => {
  const montagem = (d: any) => ({ op: '55998', cliente: 'Pelin', referencia: 'EL373', status: 'AGUARDANDO', numeroBoca: 5, metros: 88, dataInicio: '2026-12-08', ...d });

  it('início amanhã pede para montar logo', () => {
    const [a] = alertasDeInicio([montagem({})], hoje);
    expect(a.dias).toBe(1);
    expect(a.dataInicio).toBe('2026-12-08');
    expect(a.texto).toBe('MONTAR LOGO: a OP 55998 do cliente Pelin inicia a produção AMANHÃ, 08/12/2026 (em 1 dia).');
  });

  it('início hoje pede para montar já; início passado é montagem atrasada', () => {
    expect(alertasDeInicio([montagem({ dataInicio: '2026-12-07' })], hoje)[0].texto)
      .toBe('MONTAR JÁ: a OP 55998 do cliente Pelin inicia a produção HOJE, 07/12/2026.');
    expect(alertasDeInicio([montagem({ dataInicio: '2026-12-04' })], hoje)[0].texto)
      .toBe('MONTAGEM ATRASADA: a OP 55998 do cliente Pelin devia ter iniciado a produção em 04/12/2026, há 3 dias.');
  });

  it('início em 3 dias ou mais não alerta; montagem concluída ou cancelada também não', () => {
    expect(alertasDeInicio([montagem({ dataInicio: '2026-12-10' })], hoje)).toHaveLength(0);
    expect(alertasDeInicio([montagem({ status: 'CONCLUÍDO' }), montagem({ status: 'CANCELADA' })], hoje)).toHaveLength(0);
    expect(alertasDeInicio([montagem({ dataInicio: null })], hoje)).toHaveLength(0);
  });

  it('a data de entrega não interfere: só o início conta', () => {
    const r = alertasDeInicio([montagem({ dataInicio: '2026-12-20', dataEntrega: '2026-12-08' })], hoje);
    expect(r).toHaveLength(0);
  });

  it('várias bocas da mesma OP viram um aviso só, mais urgente primeiro', () => {
    const r = alertasDeInicio([
      montagem({ numeroBoca: 2 }), montagem({ numeroBoca: 1 }),
      montagem({ op: '60000', dataInicio: '2026-12-07' }),
    ], hoje);
    expect(r.map(a => a.op)).toEqual(['60000', '55998']);
    expect(r[1].bocas).toEqual([1, 2]);
    expect(r[1].metros).toBe(176);
  });
});
