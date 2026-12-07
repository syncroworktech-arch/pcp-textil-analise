import { describe, it, expect, vi } from 'vitest';

vi.mock('./db', () => ({}));
vi.mock('./ai', () => ({ openAiTools: [], executeToolCall: vi.fn() }));

import { listaDeOrdensAtivas } from './agente';

const linha = (id: number, op: string, tear: string, boca: number, status = 'AGUARDANDO') => ({
  id, op, cliente: 'Cliente', referencia: 'EL239', tear, boca, metros: 100, status,
  dataEntrega: '2026-12-20', criadaAs: '07/12 15:42',
});

describe('Assistente - ordens em aberto que ele enxerga a cada mensagem', () => {
  it('a ordem lançada por último aparece em primeiro, com tear, bocas e situação', () => {
    const texto = listaDeOrdensAtivas([
      linha(1, '100', 'Tear 01', 1, 'EM PRODUÇÃO'),
      linha(8, '18340', 'Tear 02', 1), linha(9, '18340', 'Tear 02', 2),
    ]);
    const linhas = texto.split('\n');
    expect(linhas[0]).toContain('OP 18340');
    expect(linhas[0]).toContain('Tear 02');
    expect(linhas[0]).toContain('bocas 1,2');
    expect(linhas[0]).toContain('200 m');
    expect(linhas[0]).toContain('AGUARDANDO');
    expect(linhas[0]).toContain('programada em 07/12 15:42');
    expect(linhas[1]).toContain('OP 100');
  });

  it('junta as bocas da mesma OP numa linha só e avisa quando há mais do que cabe', () => {
    const muitas = Array.from({ length: 5 }, (_, i) => linha(i + 1, `OP${i}`, 'Tear 01', i + 1));
    const texto = listaDeOrdensAtivas(muitas, 3);
    expect(texto.split('\n')).toHaveLength(4);
    expect(texto).toContain('mais 2 OP(s) em aberto');
    expect(listaDeOrdensAtivas([])).toContain('Nenhuma ordem em aberto');
  });
});
