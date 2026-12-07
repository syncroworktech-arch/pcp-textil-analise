import { describe, it, expect } from 'vitest';
import { recomendarTearInteligente, diasUteisEntre } from '../client/src/lib/recomendadorInteligente';

/**
 * Regras da REPOSIÇÃO (definidas com o PCP em 12/2026):
 * 1. Só serve tear que já tem a mesma referência na mesma largura.
 * 2. Entre os que servem, ganha o que libera antes.
 * 3. Quantidade de bocas = a menor que cumpre a data de entrega.
 * 4. Sem tear com o produto: avisa e sugere montagem.
 */
describe('Recomendador - reposição', () => {
  const teares = [
    { id: 1, numero: 1, nome: 'Tear 01', tipo: 'TEAR', bocas: 8, larguraMaxima: 55 },
    { id: 2, numero: 2, nome: 'Tear 02', tipo: 'TEAR', bocas: 8, larguraMaxima: 55 },
    { id: 3, numero: 3, nome: 'Tear 03', tipo: 'TEAR', bocas: 8, larguraMaxima: 55 },
  ];

  const ordem = (dados: any): any => ({
    op: '100', cliente: 'Cliente', referencia: 'EL389', largura: 30, cor: 'preto',
    metros: 500, status: 'EM PRODUÇÃO', sequencia: 1, bocasUtilizadas: 1,
    dataEntrada: '2026-12-01', dataEntrega: '2026-12-20', dataSaida: '2026-12-10',
    tearAtribuido: `TEAR-0${dados.maquinaId}`, ...dados,
  });

  // 2026-12-07 é segunda-feira
  const base = { tipoProducao: 'REPOSICAO' as const, hoje: '2026-12-07', dataEntrada: '2026-12-07', horasPorDia: 12, metrosPorHoraPorBoca: 10 };

  const recomendar = (ordens: any[], opcoes: any, extra: Partial<{ ref: string; largura: number; cor: string; metros: number }> = {}) =>
    recomendarTearInteligente(
      extra.ref ?? 'EL389', extra.largura ?? 30, extra.cor ?? 'preto', undefined, extra.metros ?? 500,
      'Cliente', ordens, undefined, teares, { ...base, ...opcoes }
    );

  it('conta dias úteis sem sábado e domingo', () => {
    // seg 07/12 até seg 14/12 (exclusive) = 5 dias úteis
    expect(diasUteisEntre('2026-12-07', '2026-12-14')).toBe(5);
    expect(diasUteisEntre('2026-12-12', '2026-12-14')).toBe(0); // só fim de semana
  });

  it('só escolhe tear que já tem a mesma referência e largura', () => {
    const ordens = [
      ordem({ id: 1, maquinaId: 1, numeroBoca: 1, referencia: 'EL389', largura: 40 }), // largura diferente
      ordem({ id: 2, maquinaId: 2, numeroBoca: 3, referencia: 'EL389', largura: 30 }), // serve
      ordem({ id: 3, maquinaId: 3, numeroBoca: 1, referencia: 'EL100', largura: 30 }), // outra referência
    ];
    const rec = recomendar(ordens, { dataEntrega: '2026-12-30' });
    expect(rec!.tear.id).toBe(2);
    expect(rec!.semTearParaReposicao).toBeUndefined();
    expect(rec!.bocasRecomendadas).toEqual([3]);
  });

  it('aceita cor diferente, mas avisa da troca de cor', () => {
    const ordens = [ordem({ id: 1, maquinaId: 2, numeroBoca: 3, cor: 'branco' })];
    const rec = recomendar(ordens, { dataEntrega: '2026-12-30' });
    expect(rec!.tear.id).toBe(2);
    expect(rec!.motivosDetalhados.join(' ')).toContain('troca de cor');
  });

  it('entre os teares que servem, ganha o que libera antes', () => {
    const ordens = [
      ordem({ id: 1, maquinaId: 1, numeroBoca: 1, dataSaida: '2026-12-18' }),
      ordem({ id: 2, maquinaId: 3, numeroBoca: 5, dataSaida: '2026-12-09' }), // libera antes
    ];
    const rec = recomendar(ordens, { dataEntrega: '2026-12-30' });
    expect(rec!.tear.id).toBe(3);
    expect(rec!.motivosDetalhados.join(' ')).toContain('Tear 01 também serve');
  });

  it('considera a fila inteira da boca para saber quando ela libera', () => {
    const ordens = [
      // Tear 1: boca 1 termina 09/12, mas tem outra ordem na fila até 22/12
      ordem({ id: 1, maquinaId: 1, numeroBoca: 1, dataSaida: '2026-12-09', sequencia: 1 }),
      ordem({ id: 2, maquinaId: 1, numeroBoca: 1, dataSaida: '2026-12-22', sequencia: 2, status: 'AGUARDANDO' }),
      // Tear 2: libera 15/12
      ordem({ id: 3, maquinaId: 2, numeroBoca: 4, dataSaida: '2026-12-15' }),
    ];
    const rec = recomendar(ordens, { dataEntrega: '2026-12-30' });
    expect(rec!.tear.id).toBe(2);
  });

  it('usa a menor quantidade de bocas que cumpre a entrega', () => {
    // 3 bocas com o produto, todas livres em 07/12 (seg). Entrega 14/12 => 5 dias úteis.
    // Cada boca: 5 dias x 12 h x 10 m/h = 600 m.
    // horasMaximas alto para isolar a regra do prazo da regra das 6 horas.
    const ordens = [1, 2, 3].map(b => ordem({ id: b, maquinaId: 2, numeroBoca: b, dataSaida: '2026-12-05' }));
    const soPrazo = { dataEntrega: '2026-12-14', horasMaximas: 1000 };

    const pouca = recomendar(ordens, soPrazo, { metros: 500 });
    expect(pouca!.bocas).toBe(1);
    expect(pouca!.prazoAtendido).toBe(true);

    const media = recomendar(ordens, soPrazo, { metros: 1100 });
    expect(media!.bocas).toBe(2);
    expect(media!.bocasRecomendadas).toHaveLength(2);

    const muita = recomendar(ordens, soPrazo, { metros: 5000 });
    expect(muita!.bocas).toBe(3); // usa todas
    expect(muita!.prazoAtendido).toBe(false);
    expect(muita!.motivosDetalhados.join(' ')).toContain('ATENÇÃO');
  });

  it('aumenta as bocas para a produção ficar em até 6 horas', () => {
    // 8 bocas com o produto; 10 m/h por boca. 400 m em 1 boca seriam 40 h.
    const ordens = [1, 2, 3, 4, 5, 6, 7, 8].map(b => ordem({ id: b, maquinaId: 2, numeroBoca: b, dataSaida: '2026-12-05' }));
    const rec = recomendar(ordens, { dataEntrega: '2026-12-30' }, { metros: 400 });
    // 400 / (10 x 6) = 6,67 -> 7 bocas -> 5 h 43
    expect(rec!.bocas).toBe(7);
    expect(rec!.horasEstimadas!).toBeLessThanOrEqual(6);
    expect(rec!.horasEstimadas!).toBeGreaterThan(3);
    expect(rec!.horasForaDaFaixa).toBe(false);
  });

  it('avisa quando as bocas com o produto não bastam para as 6 horas', () => {
    const ordens = [1, 2].map(b => ordem({ id: b, maquinaId: 2, numeroBoca: b, dataSaida: '2026-12-05' }));
    const rec = recomendar(ordens, { dataEntrega: '2026-12-30' }, { metros: 400 });
    expect(rec!.bocas).toBe(2); // só 2 bocas têm o produto: 20 h
    expect(rec!.horasForaDaFaixa).toBe(true);
    expect(rec!.motivosDetalhados.join(' ')).toContain('acima das 6 h');
  });

  it('sem tear com o produto: avisa e indica tear para montagem', () => {
    const ordens = [ordem({ id: 1, maquinaId: 1, numeroBoca: 1, referencia: 'EL100' })];
    const rec = recomendar(ordens, { dataEntrega: '2026-12-30' });
    expect(rec).not.toBeNull();
    expect(rec!.semTearParaReposicao).toBe(true);
    expect(rec!.motivo).toContain('Nenhum tear está com EL389 30mm montado');
  });

  it('ordens concluídas não contam como produto montado', () => {
    const ordens = [ordem({ id: 1, maquinaId: 2, numeroBoca: 3, status: 'CONCLUÍDO' })];
    const rec = recomendar(ordens, { dataEntrega: '2026-12-30' });
    expect(rec!.semTearParaReposicao).toBe(true);
  });

  it('montagem continua usando a regra antiga', () => {
    const ordens = [ordem({ id: 1, maquinaId: 2, numeroBoca: 3 })];
    const rec = recomendar(ordens, { tipoProducao: 'MONTAGEM', dataEntrega: '2026-12-30' });
    expect(rec!.semTearParaReposicao).toBeUndefined();
    expect(rec!.bocasReposicao).toBeUndefined();
  });
});
