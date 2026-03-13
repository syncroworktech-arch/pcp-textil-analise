import { describe, it, expect } from 'vitest';
import { recomendarTearInteligente } from '../client/src/lib/recomendadorInteligente';
import { OrdemProducao } from '../client/src/contexts/OrdensContext';

describe('Recomendador Inteligente - Cores Sinônimas e Reposição', () => {
  // Mock de teares (formato do banco de dados)
  const tearesMock = [
    {
      id: 'TEAR-01',
      numero: 1,
      tipo: 'TEAR',
      bocas: 6,
      larguraMaxima: 55,
      alimentador: 'COM' as const,
      produtosCompatíveis: ['EL389'],
      velocidadeMedia: 25,
      status: 'ATIVO' as const,
      descricao: 'Tear 6 bocas'
    },
    {
      id: 'TEAR-02',
      numero: 2,
      tipo: 'TEAR',
      bocas: 8,
      larguraMaxima: 45,
      alimentador: 'COM' as const,
      produtosCompatíveis: ['EL389'],
      velocidadeMedia: 30,
      status: 'ATIVO' as const,
      descricao: 'Tear 8 bocas'
    },
    {
      id: 'TEAR-03',
      numero: 3,
      tipo: 'TEAR',
      bocas: 8,
      larguraMaxima: 35,
      alimentador: 'SEM' as const,
      produtosCompatíveis: ['EL373'],
      velocidadeMedia: 28,
      status: 'ATIVO' as const,
      descricao: 'Tear 8 bocas'
    }
  ];

  // Cenário real do usuário: EL389 vanilla na boca 4 da máquina 1
  // Programando EL389 baunilha 30mm -> deve ir para máquina 1, boca 4
  it('deve reconhecer baunilha e vanilla como cores sinônimas e recomendar mesma boca', () => {
    const ordensExistentes: OrdemProducao[] = [
      {
        id: 1, op: '15249', cliente: 'Usaflex', referencia: 'EL389',
        largura: 25, cor: 'camomila', corBorracha: 'branca',
        metros: 230, dataEntrega: '2026-02-19',
        tearAtribuido: 'TEAR-01', maquinaId: 1,
        bocasUtilizadas: 1, tempoProducaoMinutos: 0,
        status: 'EM PRODUÇÃO', dataLancamento: '2026-02-13',
        observacoes: '', sequencia: 1, dataEntrada: '2026-02-13',
        dataSaida: '', numeroBoca: 1, metrosPorHora: 25,
        tipoProducao: 'MONTAGEM', prioridade: undefined,
      },
      {
        id: 2, op: '15344', cliente: 'Usaflex', referencia: 'EL389',
        largura: 30, cor: 'vanilla', corBorracha: 'branca',
        metros: 100, dataEntrega: '2026-02-27',
        tearAtribuido: 'TEAR-01', maquinaId: 1,
        bocasUtilizadas: 1, tempoProducaoMinutos: 0,
        status: 'AGUARDANDO', dataLancamento: '2026-02-16',
        observacoes: '', sequencia: 1, dataEntrada: '2026-02-16',
        dataSaida: '', numeroBoca: 4, metrosPorHora: 25,
        tipoProducao: 'MONTAGEM', prioridade: undefined,
      },
    ];

    const resultado = recomendarTearInteligente(
      'EL389', 30, 'baunilha', 'branca', 100, 'Usaflex',
      ordensExistentes, undefined, tearesMock
    );

    expect(resultado).not.toBeNull();
    // Deve recomendar máquina 1 (onde vanilla está na boca 4)
    expect(resultado!.tear.id).toBe('TEAR-01');
    // Deve sugerir boca 4 (onde vanilla está)
    expect(resultado!.bocaSugerida).toBe(4);
    // Deve ter encontrado ordem similar
    expect(resultado!.ordemSimilar).toBeDefined();
    expect(resultado!.ordemSimilar!.cor).toBe('vanilla');
    // Motivo deve mencionar reposição ou indicação de match
    const motivoLower = resultado!.motivo.toLowerCase();
    const motivosLower = resultado!.motivosDetalhados.map((m: string) => m.toLowerCase()).join(' ');
    expect(motivosLower).toContain('reposi');
  });

  it('deve sempre retornar uma recomendação (nunca null quando há teares)', () => {
    // Produto que não tem nenhum match - sistema deve escolher melhor opção
    const resultado = recomendarTearInteligente(
      'PRODUTO_NOVO', 20, 'azul', undefined, 50, 'ClienteNovo',
      [], undefined, tearesMock
    );

    expect(resultado).not.toBeNull();
    expect(resultado!.tear).toBeDefined();
    expect(resultado!.score).toBeGreaterThan(0);
  });

  it('deve priorizar máquina com mesma referência e cor exata sobre cor sinônima', () => {
    const ordensExistentes: OrdemProducao[] = [
      {
        id: 1, op: '15001', cliente: 'Usaflex', referencia: 'EL389',
        largura: 30, cor: 'vanilla', corBorracha: 'branca',
        metros: 100, dataEntrega: '2026-02-27',
        tearAtribuido: 'TEAR-01', maquinaId: 1,
        bocasUtilizadas: 1, tempoProducaoMinutos: 0,
        status: 'AGUARDANDO', dataLancamento: '2026-02-16',
        observacoes: '', sequencia: 1, dataEntrada: '2026-02-16',
        dataSaida: '', numeroBoca: 3, metrosPorHora: 25,
        tipoProducao: 'MONTAGEM', prioridade: undefined,
      },
      {
        id: 2, op: '15002', cliente: 'Usaflex', referencia: 'EL389',
        largura: 30, cor: 'baunilha', corBorracha: 'branca',
        metros: 100, dataEntrega: '2026-02-27',
        tearAtribuido: 'TEAR-02', maquinaId: 2,
        bocasUtilizadas: 1, tempoProducaoMinutos: 0,
        status: 'AGUARDANDO', dataLancamento: '2026-02-16',
        observacoes: '', sequencia: 1, dataEntrada: '2026-02-16',
        dataSaida: '', numeroBoca: 5, metrosPorHora: 30,
        tipoProducao: 'MONTAGEM', prioridade: undefined,
      },
    ];

    const resultado = recomendarTearInteligente(
      'EL389', 30, 'baunilha', 'branca', 100, 'Usaflex',
      ordensExistentes, undefined, tearesMock
    );

    expect(resultado).not.toBeNull();
    // Deve priorizar TEAR-02 (cor exata baunilha) sobre TEAR-01 (sinônima vanilla)
    expect(resultado!.tear.id).toBe('TEAR-02');
    expect(resultado!.bocaSugerida).toBe(5);
  });

  it('deve recomendar reposição na boca correta quando só uma boca tem produto similar', () => {
    const ordensExistentes: OrdemProducao[] = [
      // Boca 1: camomila 25mm
      {
        id: 1, op: '15249', cliente: 'Usaflex', referencia: 'EL389',
        largura: 25, cor: 'camomila', corBorracha: 'branca',
        metros: 230, dataEntrega: '2026-02-19',
        tearAtribuido: 'TEAR-01', maquinaId: 1,
        bocasUtilizadas: 1, tempoProducaoMinutos: 0,
        status: 'EM PRODUÇÃO', dataLancamento: '2026-02-13',
        observacoes: '', sequencia: 1, dataEntrada: '2026-02-13',
        dataSaida: '', numeroBoca: 1, metrosPorHora: 25,
        tipoProducao: 'MONTAGEM', prioridade: undefined,
      },
      // Boca 2: camomila 25mm (reposição)
      {
        id: 2, op: '15249', cliente: 'Usaflex', referencia: 'EL389',
        largura: 25, cor: 'camomila', corBorracha: 'branca',
        metros: 230, dataEntrega: '2026-02-18',
        tearAtribuido: 'TEAR-01', maquinaId: 1,
        bocasUtilizadas: 1, tempoProducaoMinutos: 0,
        status: 'EM PRODUÇÃO', dataLancamento: '2026-02-13',
        observacoes: '', sequencia: 1, dataEntrada: '2026-02-13',
        dataSaida: '', numeroBoca: 2, metrosPorHora: 25,
        tipoProducao: 'REPOSICAO', prioridade: undefined,
      },
      // Boca 4: vanilla 30mm
      {
        id: 3, op: '15344', cliente: 'Usaflex', referencia: 'EL389',
        largura: 30, cor: 'vanilla', corBorracha: 'branca',
        metros: 100, dataEntrega: '2026-02-27',
        tearAtribuido: 'TEAR-01', maquinaId: 1,
        bocasUtilizadas: 1, tempoProducaoMinutos: 0,
        status: 'AGUARDANDO', dataLancamento: '2026-02-16',
        observacoes: '', sequencia: 1, dataEntrada: '2026-02-16',
        dataSaida: '', numeroBoca: 4, metrosPorHora: 25,
        tipoProducao: 'MONTAGEM', prioridade: undefined,
      },
    ];

    // Programando baunilha 30mm -> deve ir para boca 4 (vanilla 30mm)
    const resultado = recomendarTearInteligente(
      'EL389', 30, 'baunilha', 'branca', 100, 'Usaflex',
      ordensExistentes, undefined, tearesMock
    );

    expect(resultado).not.toBeNull();
    expect(resultado!.tear.id).toBe('TEAR-01');
    // Deve sugerir boca 4 (vanilla 30mm = match perfeito com baunilha 30mm)
    expect(resultado!.bocaSugerida).toBe(4);
  });

  it('deve funcionar com máquinas no formato numérico de ID', () => {
    const tearesNumericId = [
      {
        id: 1, numero: 1, tipo: 'TEAR', bocas: 6,
        larguraMaxima: 55, alimentador: 'COM' as const,
        produtosCompatíveis: [], velocidadeMedia: 25,
        status: 'ATIVO' as const, descricao: 'Tear 1'
      }
    ];

    const ordensExistentes: OrdemProducao[] = [
      {
        id: 1, op: '15344', cliente: 'Usaflex', referencia: 'EL389',
        largura: 30, cor: 'vanilla', corBorracha: 'branca',
        metros: 100, dataEntrega: '2026-02-27',
        tearAtribuido: 'TEAR-01', maquinaId: 1,
        bocasUtilizadas: 1, tempoProducaoMinutos: 0,
        status: 'AGUARDANDO', dataLancamento: '2026-02-16',
        observacoes: '', sequencia: 1, dataEntrada: '2026-02-16',
        dataSaida: '', numeroBoca: 4, metrosPorHora: 25,
        tipoProducao: 'MONTAGEM', prioridade: undefined,
      },
    ];

    const resultado = recomendarTearInteligente(
      'EL389', 30, 'baunilha', 'branca', 100, 'Usaflex',
      ordensExistentes, undefined, tearesNumericId
    );

    expect(resultado).not.toBeNull();
    expect(resultado!.bocaSugerida).toBe(4);
  });

  it('deve dar score alto para máquina vazia quando largura é compatível', () => {
    const resultado = recomendarTearInteligente(
      'EL389', 30, 'baunilha', 'branca', 100, 'Usaflex',
      [], undefined, tearesMock
    );

    expect(resultado).not.toBeNull();
    expect(resultado!.score).toBeGreaterThan(10000);
    expect(resultado!.motivosDetalhados.some(m => m.includes('VAZIA'))).toBe(true);
  });
});
