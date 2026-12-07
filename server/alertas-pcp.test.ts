import { describe, it, expect } from 'vitest';
import { gerarAlertasPcp, resumoDoDia, duracao } from '../client/src/lib/alertasPcp';

/** Motor de alertas do PCP. Nos testes, agora é 07/12/2026 às 10h. */
const agora = new Date(2026, 11, 7, 10, 0, 0);
const maquinas = [{ id: 8, nome: 'Tear 06', ativa: true }, { id: 9, nome: 'Tear 07', ativa: true }];
const ordem = (d: any = {}) => ({
  id: 1, op: '100', cliente: 'Pelin', referencia: 'EL373', status: 'EM PRODUÇÃO', metros: 88,
  maquinaId: 8, numeroBoca: 5, dataEntrada: '2026-12-07', dataSaida: '2026-12-09', dataEntrega: '2026-12-20', ...d,
});
const minutosAtras = (m: number) => new Date(agora.getTime() - m * 60000);
const semLivres = (l: any[]) => l.filter(a => a.tipo !== 'TEAR_LIVRE');

describe('Motor de alertas do PCP', () => {
  it('ordem com prazo folgado e em dia não gera alerta', () => {
    expect(semLivres(gerarAlertasPcp([ordem()], [], maquinas, agora))).toHaveLength(0);
  });

  it('atrasada é crítica, diz há quantos dias e usa o nome do tear', () => {
    const [a] = gerarAlertasPcp([ordem({ dataEntrega: '2026-12-04' })], [], maquinas, agora);
    expect(a.nivel).toBe('critico');
    expect(a.tipo).toBe('ATRASADA');
    expect(a.titulo).toBe('Atrasada há 3 dias');
    expect(a.mensagem).toContain('Tear 06 (boca 5)');
    expect(a.mensagem).not.toContain('TEAR-08');
  });

  it('entrega hoje é crítica; amanhã é crítica só se ainda não começou', () => {
    expect(gerarAlertasPcp([ordem({ dataEntrega: '2026-12-07' })], [], maquinas, agora)[0].tipo).toBe('ENTREGA_HOJE');
    const rodando = gerarAlertasPcp([ordem({ dataEntrega: '2026-12-08', dataSaida: '2026-12-08' })], [], maquinas, agora)[0];
    expect(rodando.tipo).toBe('ENTREGA_AMANHA');
    expect(rodando.nivel).toBe('atencao');
    const parada = gerarAlertasPcp([ordem({ dataEntrega: '2026-12-08', dataSaida: '2026-12-08', status: 'AGUARDANDO' })], [], maquinas, agora)[0];
    expect(parada.nivel).toBe('critico');
    expect(parada.titulo).toBe('Entrega amanhã e ainda não começou');
  });

  it('entrega em 2 dias avisa; em 3 dias não', () => {
    expect(semLivres(gerarAlertasPcp([ordem({ dataEntrega: '2026-12-09' })], [], maquinas, agora))[0].tipo).toBe('ENTREGA_2_DIAS');
    expect(semLivres(gerarAlertasPcp([ordem({ dataEntrega: '2026-12-10' })], [], maquinas, agora))).toHaveLength(0);
  });

  it('final programado depois da entrega vira risco de atraso, mesmo com prazo longe', () => {
    const [a] = gerarAlertasPcp([ordem({ dataSaida: '2026-12-18', dataEntrega: '2026-12-16' })], [], maquinas, agora);
    expect(a.tipo).toBe('RISCO_PRAZO');
    expect(a.nivel).toBe('atencao');
    expect(a.mensagem).toContain('terminar em 18/12/2026, 2 dias depois da entrega (16/12/2026)');
  });

  it('uma OP gera um alerta só: o motivo mais grave, o resto vira observação', () => {
    const alertas = semLivres(gerarAlertasPcp([
      ordem({ id: 1, numeroBoca: 4, dataEntrega: '2026-12-08', dataSaida: '2026-12-10', status: 'AGUARDANDO', dataEntrada: '2026-12-05' }),
      ordem({ id: 2, numeroBoca: 5, dataEntrega: '2026-12-08', dataSaida: '2026-12-10', status: 'AGUARDANDO', dataEntrada: '2026-12-05' }),
    ], [], maquinas, agora));
    expect(alertas).toHaveLength(1);
    expect(alertas[0].nivel).toBe('critico');
    expect(alertas[0].mensagem).toContain('176 m em Tear 06 (bocas 4, 5)');
    expect(alertas[0].observacoes.length).toBeGreaterThanOrEqual(2);
    expect(alertas[0].observacoes.join(' ')).toContain('Deveria ter começado');
  });

  it('ordem que deveria ter começado e ordem que passou do final programado', () => {
    const naoIniciada = semLivres(gerarAlertasPcp([ordem({ status: 'AGUARDANDO', dataEntrada: '2026-12-04' })], [], maquinas, agora))[0];
    expect(naoIniciada.tipo).toBe('NAO_INICIADA');
    const vencida = semLivres(gerarAlertasPcp([ordem({ dataEntrada: '2026-12-01', dataSaida: '2026-12-05' })], [], maquinas, agora))[0];
    expect(vencida.tipo).toBe('FINAL_VENCIDO');
    expect(vencida.mensagem).toContain('há 2 dias');
  });

  it('pausada com entrega chegando avisa; pausada com prazo longe não', () => {
    expect(semLivres(gerarAlertasPcp([ordem({ status: 'PAUSADO', dataEntrega: '2026-12-11' })], [], maquinas, agora))[0].tipo).toBe('PAUSADA');
    expect(semLivres(gerarAlertasPcp([ordem({ status: 'PAUSADO', dataEntrega: '2026-12-25' })], [], maquinas, agora))).toHaveLength(0);
  });

  it('ordens encerradas ou sem metros não geram alerta', () => {
    for (const status of ['CONCLUÍDO', 'FINALIZADO', 'CANCELADA']) {
      expect(semLivres(gerarAlertasPcp([ordem({ status, dataEntrega: '2026-12-01' })], [], maquinas, agora))).toHaveLength(0);
    }
    expect(semLivres(gerarAlertasPcp([ordem({ metros: 0, dataEntrega: '2026-12-01' })], [], maquinas, agora))).toHaveLength(0);
  });

  it('ordem sem data de entrega vira aviso informativo', () => {
    const [a] = gerarAlertasPcp([ordem({ dataEntrega: '' })], [], maquinas, agora);
    expect(a.tipo).toBe('SEM_DATA');
    expect(a.nivel).toBe('info');
  });

  it('tear parado há pouco, sem urgência, é atenção; com 1h vira crítico', () => {
    const curta = gerarAlertasPcp([ordem()], [{ id: 1, maquinaId: 8, motivo: 'Troca de fio', inicio: minutosAtras(20) }], maquinas, agora)[0];
    expect(curta.tipo).toBe('TEAR_PARADO');
    expect(curta.nivel).toBe('atencao');
    expect(curta.titulo).toBe('Tear 06 parado há 20 min');
    const longa = gerarAlertasPcp([ordem()], [{ id: 1, maquinaId: 8, motivo: 'Quebra', inicio: minutosAtras(95) }], maquinas, agora)[0];
    expect(longa.nivel).toBe('critico');
    expect(longa.titulo).toBe('Tear 06 parado há 1h35');
    expect(longa.chave).not.toBe(curta.chave); // ao piorar, volta a avisar mesmo se foi dispensado
  });

  it('tear parado que segura entrega urgente é crítico e vem antes de tudo', () => {
    const alertas = gerarAlertasPcp(
      [ordem({ dataEntrega: '2026-12-08', dataSaida: '2026-12-08' }), ordem({ id: 2, op: '200', cliente: 'Outro', maquinaId: 9, dataEntrega: '2026-12-01' })],
      [{ id: 1, maquinaId: 8, motivo: 'Quebra de agulha', inicio: minutosAtras(10) }], maquinas, agora);
    expect(alertas[0].tipo).toBe('TEAR_PARADO');
    expect(alertas[0].nivel).toBe('critico');
    expect(alertas[0].mensagem).toContain('a mais urgente é a OP 100 (Pelin), com entrega amanhã');
  });

  it('parada já encerrada não avisa; 3 paradas no dia avisam de recorrência', () => {
    const p = (id: number, ini: number, fim: number) => ({ id, maquinaId: 8, motivo: 'x', inicio: minutosAtras(ini), fim: minutosAtras(fim) });
    expect(gerarAlertasPcp([ordem()], [p(1, 60, 40)], maquinas, agora).some(a => a.tipo === 'TEAR_PARADO')).toBe(false);
    const rep = gerarAlertasPcp([ordem()], [p(1, 200, 180), p(2, 120, 100), p(3, 60, 30)], maquinas, agora).find(a => a.tipo === 'PARADAS_REPETIDAS')!;
    expect(rep.titulo).toBe('Tear 06 parou 3 vezes hoje');
    expect(rep.mensagem).toContain('1h10');
  });

  it('tear ativo sem ordens aparece como livre; inativo ou parado não', () => {
    const livres = gerarAlertasPcp([ordem()], [], [...maquinas, { id: 10, nome: 'Tear 08', ativa: false }], agora).filter(a => a.tipo === 'TEAR_LIVRE');
    expect(livres.map(a => a.maquinaNome)).toEqual(['Tear 07']);
    const varios = gerarAlertasPcp([], [], [...maquinas, { id: 3, nome: 'Tear 02', ativa: true }], agora).filter(a => a.tipo === 'TEAR_LIVRE');
    expect(varios).toHaveLength(1);
    expect(varios[0].titulo).toBe('3 teares sem programação');
    expect(varios[0].mensagem).toContain('Tear 02, Tear 06, Tear 07');
    expect(resumoDoDia(varios, agora).frase).toBe('Agora: 3 teares livres.');
    const comParada =gerarAlertasPcp([ordem()], [{ id: 1, maquinaId: 9, motivo: 'x', inicio: minutosAtras(5) }], maquinas, agora);
    expect(comParada.some(a => a.tipo === 'TEAR_LIVRE')).toBe(false);
  });

  it('ordem de máquina excluída é ignorada', () => {
    expect(semLivres(gerarAlertasPcp([ordem({ maquinaId: 99, dataEntrega: '2026-12-01' })], [], maquinas, agora))).toHaveLength(0);
  });

  it('a chave de dispensar muda no dia seguinte (o aviso volta se continuar valendo)', () => {
    const hoje = gerarAlertasPcp([ordem({ dataEntrega: '2026-12-04' })], [], maquinas, agora)[0];
    const amanha = gerarAlertasPcp([ordem({ dataEntrega: '2026-12-04' })], [], maquinas, new Date(2026, 11, 8, 10))[0];
    expect(hoje.id).toBe(amanha.id);
    expect(hoje.chave).not.toBe(amanha.chave);
  });

  it('ordem: críticos, depois atenção, depois informativos', () => {
    const alertas = gerarAlertasPcp([
      ordem({ id: 1, op: 'A', dataEntrega: '2026-12-09' }),
      ordem({ id: 2, op: 'B', dataEntrega: '2026-12-01' }),
      ordem({ id: 3, op: 'C', dataEntrega: '2026-12-05' }),
    ], [], maquinas, agora);
    expect(alertas.map(a => a.op || a.tipo)).toEqual(['B', 'C', 'A', 'TEAR_LIVRE']);
  });

  it('resumo do dia conta os casos e aponta por onde começar', () => {
    const alertas = gerarAlertasPcp([
      ordem({ id: 1, op: 'A', dataEntrega: '2026-12-04' }), ordem({ id: 2, op: 'B', dataEntrega: '2026-12-07' }),
    ], [{ id: 1, maquinaId: 9, motivo: 'x', inicio: minutosAtras(5) }], maquinas, agora);
    const r = resumoDoDia(alertas, agora);
    expect(r.saudacao).toBe('Bom dia');
    expect(r.frase).toBe('Agora: 1 ordem atrasada, 1 entrega hoje e 1 tear parado.');
    expect(r.comecePor).toContain('OP A (Pelin)');
    expect(resumoDoDia([], agora).frase).toContain('Tudo em dia');
  });

  it('duração em minutos e horas', () => {
    expect(duracao(45)).toBe('45 min');
    expect(duracao(60)).toBe('1h');
    expect(duracao(135)).toBe('2h15');
  });
});
