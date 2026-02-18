import { describe, it, expect } from 'vitest';
import { recomendarTearInteligente } from '../client/src/lib/recomendadorInteligente';
import { OrdemProducao } from '../client/src/contexts/OrdensContext';

describe('Recomendador Inteligente - Ordens Manuais', () => {
  // Mock de teares para todos os testes
  const tearesMock = [
    {
      id: 3,
      numero: 3,
      tipo: 'TEAR',
      bocas: 8,
      larguraMaxima: 35,
      alimentador: 'SEM' as const,
      produtosCompatíveis: ['EL373'],
      velocidadeMedia: 28,
      status: 'ATIVO' as const,
      descricao: 'Tear 8 bocas'
    },
    {
      id: 4,
      numero: 4,
      tipo: 'TEAR',
      bocas: 6,
      larguraMaxima: 45,
      alimentador: 'COM' as const,
      produtosCompatíveis: ['EL373'],
      velocidadeMedia: 26,
      status: 'ATIVO' as const,
      descricao: 'Tear 6 bocas'
    },
    {
      id: 5,
      numero: 5,
      tipo: 'TEAR',
      bocas: 8,
      larguraMaxima: 35,
      alimentador: 'SEM' as const,
      produtosCompatíveis: ['EL373'],
      velocidadeMedia: 27,
      status: 'ATIVO' as const,
      descricao: 'Tear 8 bocas'
    }
  ];

  it('deve detectar produto EL373 já em produção na máquina 3 (ordem manual)', () => {
    // Simular ordem manual criada na Programação Diária
    const ordensExistentes: OrdemProducao[] = [
      {
        id: 1,
        op: '15318',
        cliente: 'hoffles',
        referencia: 'EL373',
        largura: 7,
        cor: 'preto',
        corBorracha: 'preto',
        metros: 500,
        dataEntrega: '2026-02-19',
        tearAtribuido: 'TEAR-03',
        maquinaId: 3,
        bocasUtilizadas: 1,
        tempoProducaoMinutos: 0,
        status: 'EM PRODUÇÃO',
        dataLancamento: '2026-02-16',
        observacoes: '',
        sequencia: 1,
        dataEntrada: '2026-02-16',
        dataSaida: '2026-02-19',
        numeroBoca: 1,
        metrosPorHora: 18,
        tipoProducao: 'REPOSICAO',
      }
    ];

    // Nova ordem do mesmo produto EL373
    const recomendacao = recomendarTearInteligente(
      'EL373',
      7,
      'preto',
      'preto',
      2000,
      'hoffles',
      ordensExistentes,
      undefined,
      tearesMock
    );

    expect(recomendacao).not.toBeNull();
    
    // Sistema deve recomendar MÁQUINA 3 onde EL373 já está
    expect(recomendacao!.tear.numero).toBe(3);
    
    // Score deve ser alto (REPOSIÇÃO PERFEITA)
    expect(recomendacao!.score).toBeGreaterThan(10000);
    
    // Motivo deve mencionar reposição
    const motivoReposicao = recomendacao!.motivosDetalhados.find(m => 
      m.includes('REPOSIÇÃO') || m.includes('Mesma referência')
    );
    expect(motivoReposicao).toBeDefined();
  });

  it('deve priorizar máquina com mesma referência sobre máquina vazia', () => {
    const ordensExistentes: OrdemProducao[] = [
      {
        id: 1,
        op: '15318',
        cliente: 'hoffles',
        referencia: 'EL373',
        largura: 7,
        cor: 'preto',
        corBorracha: 'preto',
        metros: 500,
        dataEntrega: '2026-02-19',
        tearAtribuido: 'TEAR-03',
        maquinaId: 3,
        bocasUtilizadas: 1,
        tempoProducaoMinutos: 0,
        status: 'EM PRODUÇÃO',
        dataLancamento: '2026-02-16',
        observacoes: '',
        sequencia: 1,
        dataEntrada: '2026-02-16',
        dataSaida: '2026-02-19',
        numeroBoca: 1,
        metrosPorHora: 18,
        tipoProducao: 'REPOSICAO',
      }
    ];

    const recomendacao = recomendarTearInteligente(
      'EL373',
      7,
      'preto',
      'preto',
      2000,
      'hoffles',
      ordensExistentes,
      undefined,
      tearesMock
    );

    expect(recomendacao).not.toBeNull();
    
    // Deve recomendar máquina 3 (com EL373) e NÃO máquina vazia
    expect(recomendacao!.tear.numero).toBe(3);
    
    // Score de reposição (10000+) > Score de máquina vazia (15000)
    // Mas reposição perfeita tem prioridade lógica
    expect(recomendacao!.motivosDetalhados.some(m => 
      m.includes('REPOSIÇÃO PERFEITA') || m.includes('Mesma referência')
    )).toBe(true);
  });

  it('deve funcionar com ordens do banco (maquinaId numérico)', () => {
    // Simular estrutura de ordem vinda do banco de dados
    const ordensExistentes: OrdemProducao[] = [
      {
        id: 1,
        op: '15318',
        cliente: 'hoffles',
        referencia: 'EL373',
        largura: 7,
        cor: 'preto',
        corBorracha: 'preto',
        metros: 500,
        dataEntrega: '2026-02-19',
        tearAtribuido: 'TEAR-05',
        maquinaId: 5, // ID numérico do banco
        bocasUtilizadas: 1,
        tempoProducaoMinutos: 0,
        status: 'EM PRODUÇÃO',
        dataLancamento: '2026-02-16',
        observacoes: '',
        sequencia: 1,
        dataEntrada: '2026-02-16',
        dataSaida: '2026-02-19',
        numeroBoca: 1,
        metrosPorHora: 18,
        tipoProducao: 'REPOSICAO',
      }
    ];

    const recomendacao = recomendarTearInteligente(
      'EL373',
      7,
      'preto',
      'preto',
      2000,
      'hoffles',
      ordensExistentes,
      undefined,
      tearesMock
    );

    expect(recomendacao).not.toBeNull();
    expect(recomendacao!.tear.numero).toBe(5);
  });

  it('deve recomendar máquina vazia quando produto não existe em nenhuma máquina', () => {
    const ordensExistentes: OrdemProducao[] = [
      {
        id: 1,
        op: '15318',
        cliente: 'cliente1',
        referencia: 'EL999', // Produto diferente
        largura: 7,
        cor: 'azul',
        corBorracha: 'azul',
        metros: 500,
        dataEntrega: '2026-02-19',
        tearAtribuido: 'TEAR-03',
        maquinaId: 3,
        bocasUtilizadas: 1,
        tempoProducaoMinutos: 0,
        status: 'EM PRODUÇÃO',
        dataLancamento: '2026-02-16',
        observacoes: '',
        sequencia: 1,
        dataEntrada: '2026-02-16',
        dataSaida: '2026-02-19',
        numeroBoca: 1,
        metrosPorHora: 18,
        tipoProducao: 'REPOSICAO',
      }
    ];

    const recomendacao = recomendarTearInteligente(
      'EL373', // Produto novo
      7,
      'preto',
      'preto',
      2000,
      'hoffles',
      ordensExistentes,
      undefined,
      tearesMock
    );

    expect(recomendacao).not.toBeNull();
    
    // Deve recomendar máquina vazia (não a 3 que tem EL999)
    expect(recomendacao!.tear.numero).not.toBe(3);
    
    // Motivo deve mencionar máquina vazia
    const motivoVazia = recomendacao!.motivosDetalhados.find(m => 
      m.includes('MÁQUINA VAZIA')
    );
    expect(motivoVazia).toBeDefined();
  });
});
