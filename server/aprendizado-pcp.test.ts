import { describe, it, expect } from 'vitest';
import { aprenderComPcp, preferenciaParaOrdem, type ObservacaoPcp } from '../client/src/lib/aprendizadoPcp';
import { calcularBocasPelaFaixaDeHoras, recomendarTearInteligente } from '../client/src/lib/recomendadorInteligente';

const agora = new Date('2026-12-20T12:00:00Z');
const diasAtras = (n: number) => new Date(agora.getTime() - n * 86400000).toISOString();

const obs = (d: Partial<ObservacaoPcp>): ObservacaoPcp => ({
  referencia: 'EL389', largura: '30', tipoProducao: 'MONTAGEM', metros: 400, metrosPorHora: 16,
  tearSugerido: 'Tear 01', bocasSugeridas: 5, maquinaIdFinal: 1, tearFinal: 'Tear 01', tearFinalAtivo: true,
  bocasFinais: 5, criadaEm: diasAtras(1), ...d,
});

describe('Aprendizado com o PCP', () => {
  it('sem programações não aprende nada', () => {
    const a = aprenderComPcp([], agora);
    expect(a.totalObservadas).toBe(0);
    expect(a.acertoTear).toBeNull();
    expect(preferenciaParaOrdem(a, 'EL389')).toEqual({ tearPreferido: undefined, horasAlvo: undefined, baseDasHoras: undefined });
  });

  it('não tira conclusão com menos de 3 programações da referência', () => {
    const a = aprenderComPcp([obs({ maquinaIdFinal: 2, tearFinal: 'Tear 02' }), obs({ maquinaIdFinal: 2, tearFinal: 'Tear 02' })], agora);
    expect(a.referencias[0].tearPreferido).toBeUndefined();
  });

  it('aprende o tear que o PCP usa, mesmo quando a IA sugeriu outro', () => {
    // A IA sugeriu o Tear 01 e o PCP trocou para o Tear 02 em 4 de 5 vezes
    const lista = [1, 2, 3, 4].map(d => obs({ maquinaIdFinal: 2, tearFinal: 'Tear 02', criadaEm: diasAtras(d) }));
    lista.push(obs({ criadaEm: diasAtras(5) }));
    const a = aprenderComPcp(lista, agora);
    expect(a.acertoTear).toBe(20); // só 1 de 5 manteve a sugestão
    const pref = preferenciaParaOrdem(a, 'el389'); // não diferencia maiúsculas
    expect(pref.tearPreferido?.nome).toBe('Tear 02');
    expect(pref.tearPreferido?.vezes).toBe(4);
    expect(pref.tearPreferido?.total).toBe(5);
  });

  it('não fixa tear quando o PCP divide a referência entre vários teares', () => {
    const lista = [
      obs({ maquinaIdFinal: 1, tearFinal: 'Tear 01' }), obs({ maquinaIdFinal: 2, tearFinal: 'Tear 02' }),
      obs({ maquinaIdFinal: 3, tearFinal: 'Tear 03' }), obs({ maquinaIdFinal: 1, tearFinal: 'Tear 01' }),
    ];
    expect(aprenderComPcp(lista, agora).referencias[0].tearPreferido).toBeUndefined();
  });

  it('acompanha a mudança de hábito: o recente pesa mais que o antigo', () => {
    // 5 programações antigas no Tear 01 e 4 recentes no Tear 03
    const antigas = [150, 160, 170, 180, 190].map(d => obs({ criadaEm: diasAtras(d) }));
    const recentes = [1, 2, 3, 4].map(d => obs({ maquinaIdFinal: 3, tearFinal: 'Tear 03', criadaEm: diasAtras(d) }));
    const a = aprenderComPcp([...antigas, ...recentes], agora);
    expect(a.referencias[0].tearPreferido?.nome).toBe('Tear 03');
  });

  it('não sugere tear que foi removido do cadastro', () => {
    const lista = [1, 2, 3].map(d => obs({ maquinaIdFinal: 9, tearFinal: 'Tear 09', tearFinalAtivo: false, criadaEm: diasAtras(d) }));
    expect(aprenderComPcp(lista, agora).referencias[0].tearPreferido).toBeUndefined();
  });

  it('aprende o ritmo de horas e mede o acerto das bocas', () => {
    // IA sugeriu 5 bocas (5 h); o PCP ficou com 6 bocas (400 / (16 x 6) = 4,17 h) em 3 de 4
    const lista = [1, 2, 3].map(d => obs({ bocasFinais: 6, criadaEm: diasAtras(d) }));
    lista.push(obs({ criadaEm: diasAtras(4) }));
    const a = aprenderComPcp(lista, agora);
    expect(a.acertoBocas).toBe(25);
    expect(a.referencias[0].bocasHabituais).toBe(6);
    const pref = preferenciaParaOrdem(a, 'EL389');
    expect(pref.horasAlvo!).toBeCloseTo(4.17, 1);
    expect(pref.baseDasHoras).toBe(4);
  });

  it('o ritmo aprendido nunca sai da meta de 3 a 6 horas', () => {
    const lentas = [1, 2, 3].map(d => obs({ bocasFinais: 1, criadaEm: diasAtras(d) })); // 25 h
    expect(preferenciaParaOrdem(aprenderComPcp(lentas, agora), 'EL389').horasAlvo).toBe(6);
    const rapidas = [1, 2, 3].map(d => obs({ metros: 80, bocasFinais: 8, criadaEm: diasAtras(d) })); // 0,6 h
    expect(preferenciaParaOrdem(aprenderComPcp(rapidas, agora), 'EL389').horasAlvo).toBe(3);
  });

  it('referência nova usa o ritmo geral da fábrica', () => {
    const lista = [1, 2, 3, 4, 5].map(d => obs({ referencia: 'EL016', bocasFinais: 6, criadaEm: diasAtras(d) }));
    const pref = preferenciaParaOrdem(aprenderComPcp(lista, agora), 'EL999');
    expect(pref.tearPreferido).toBeUndefined();
    expect(pref.horasAlvo!).toBeCloseTo(4.17, 1);
  });
});

describe('Recomendador usando o aprendizado', () => {
  const teares = [
    { id: 1, numero: 1, nome: 'Tear 01', tipo: 'TEAR', bocas: 8, larguraMaxima: 55 },
    { id: 2, numero: 2, nome: 'Tear 02', tipo: 'TEAR', bocas: 8, larguraMaxima: 55 },
  ];
  const base = { tipoProducao: 'MONTAGEM' as const, metrosPorHoraPorBoca: 16, dataEntrega: '2026-12-30' };

  it('com ritmo aprendido de ~4 h, sugere mais bocas que o mínimo', () => {
    expect(calcularBocasPelaFaixaDeHoras(400, 16, 8).bocas).toBe(5); // sem aprendizado: 5 h
    const r = calcularBocasPelaFaixaDeHoras(400, 16, 8, 6, 4.17);
    expect(r.bocas).toBe(6); // 4,17 h
    expect(r.usouAlvo).toBe(true);
  });

  it('o ritmo aprendido não leva a produção para menos de 3 horas', () => {
    const r = calcularBocasPelaFaixaDeHoras(100, 16, 8, 6, 3); // 1 boca = 6,25 h; 2 = 3,1 h; 3 = 2,1 h
    expect(r.bocas).toBe(2);
    expect(r.horas).toBeGreaterThanOrEqual(3);
  });

  it('o tear preferido pelo PCP ganha de uma máquina vazia igual', () => {
    const semAprender = recomendarTearInteligente('EL389', 30, 'preto', undefined, 400, 'Cliente', [], undefined, teares, base);
    expect(semAprender!.tear.id).toBe(1); // empate: fica o primeiro
    const aprendido = recomendarTearInteligente('EL389', 30, 'preto', undefined, 400, 'Cliente', [], undefined, teares, {
      ...base, aprendizado: { tearPreferido: { maquinaId: 2, nome: 'Tear 02', vezes: 4, total: 5, participacao: 0.8 } },
    });
    expect(aprendido!.tear.id).toBe(2);
    expect(aprendido!.motivo).toContain('Aprendido com o PCP');
  });

  it('na reposição, a regra "libera antes" continua acima da preferência aprendida', () => {
    const ordem = (d: any): any => ({
      op: '1', cliente: 'C', referencia: 'EL389', largura: 30, cor: 'preto', metros: 100, status: 'EM PRODUÇÃO',
      sequencia: 1, bocasUtilizadas: 1, dataEntrada: '2026-12-01', dataEntrega: '2026-12-20',
      tearAtribuido: `TEAR-0${d.maquinaId}`, ...d,
    });
    const ordens = [
      ordem({ id: 1, maquinaId: 1, numeroBoca: 1, dataSaida: '2026-12-09' }), // libera antes
      ordem({ id: 2, maquinaId: 2, numeroBoca: 1, dataSaida: '2026-12-15' }), // preferido, mas libera depois
    ];
    const rec = recomendarTearInteligente('EL389', 30, 'preto', undefined, 90, 'C', ordens, undefined, teares, {
      tipoProducao: 'REPOSICAO', hoje: '2026-12-07', dataEntrada: '2026-12-07', dataEntrega: '2026-12-30', metrosPorHoraPorBoca: 16,
      aprendizado: { tearPreferido: { maquinaId: 2, nome: 'Tear 02', vezes: 5, total: 5, participacao: 1 } },
    });
    expect(rec!.tear.id).toBe(1);
  });
});
