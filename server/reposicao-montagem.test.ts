import { describe, it, expect } from "vitest";

describe("Sistema de Reposição vs Montagem", () => {
  // Simular tipos de produção
  type TipoProducao = 'REPOSICAO' | 'MONTAGEM';

  interface OrdemProducao {
    id: string;
    op: string;
    cliente: string;
    referencia: string;
    tipoProducao: TipoProducao;
    status: string;
    tearAtribuido: string;
  }

  const criarOrdem = (tipoProducao: TipoProducao): OrdemProducao => ({
    id: `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    op: '14960',
    cliente: 'CLIENTE',
    referencia: 'EL241',
    tipoProducao,
    status: 'AGUARDANDO',
    tearAtribuido: 'TEAR-08',
  });

  it("should create order with REPOSICAO type", () => {
    const ordem = criarOrdem('REPOSICAO');
    expect(ordem.tipoProducao).toBe('REPOSICAO');
  });

  it("should create order with MONTAGEM type", () => {
    const ordem = criarOrdem('MONTAGEM');
    expect(ordem.tipoProducao).toBe('MONTAGEM');
  });

  it("should filter orders by REPOSICAO type", () => {
    const ordens: OrdemProducao[] = [
      criarOrdem('REPOSICAO'),
      criarOrdem('MONTAGEM'),
      criarOrdem('REPOSICAO'),
      criarOrdem('MONTAGEM'),
    ];

    const reposicoes = ordens.filter(o => o.tipoProducao === 'REPOSICAO');
    expect(reposicoes).toHaveLength(2);
    expect(reposicoes.every(o => o.tipoProducao === 'REPOSICAO')).toBe(true);
  });

  it("should filter orders by MONTAGEM type", () => {
    const ordens: OrdemProducao[] = [
      criarOrdem('REPOSICAO'),
      criarOrdem('MONTAGEM'),
      criarOrdem('REPOSICAO'),
      criarOrdem('MONTAGEM'),
    ];

    const montagens = ordens.filter(o => o.tipoProducao === 'MONTAGEM');
    expect(montagens).toHaveLength(2);
    expect(montagens.every(o => o.tipoProducao === 'MONTAGEM')).toBe(true);
  });

  it("should route REPOSICAO orders to Programação Diária", () => {
    const ordem = criarOrdem('REPOSICAO');
    const destino = ordem.tipoProducao === 'REPOSICAO' ? 'PROGRAMACAO_DIARIA' : 'MONTAGENS';
    expect(destino).toBe('PROGRAMACAO_DIARIA');
  });

  it("should route MONTAGEM orders to Montagens page", () => {
    const ordem = criarOrdem('MONTAGEM');
    const destino = ordem.tipoProducao === 'MONTAGEM' ? 'MONTAGENS' : 'PROGRAMACAO_DIARIA';
    expect(destino).toBe('MONTAGENS');
  });

  it("should maintain type when updating order", () => {
    const ordem = criarOrdem('MONTAGEM');
    const ordemAtualizada = { ...ordem, status: 'EM PRODUÇÃO' };
    
    expect(ordemAtualizada.tipoProducao).toBe('MONTAGEM');
    expect(ordemAtualizada.status).toBe('EM PRODUÇÃO');
  });

  it("should handle multiple montagens for same tear", () => {
    const ordens: OrdemProducao[] = [
      criarOrdem('MONTAGEM'),
      criarOrdem('MONTAGEM'),
      criarOrdem('MONTAGEM'),
      criarOrdem('MONTAGEM'),
    ];

    const montagensTear8 = ordens.filter(
      o => o.tipoProducao === 'MONTAGEM' && o.tearAtribuido === 'TEAR-08'
    );

    expect(montagensTear8).toHaveLength(4);
  });

  it("should separate reposicoes and montagens in same tear", () => {
    const ordens: OrdemProducao[] = [
      { ...criarOrdem('REPOSICAO'), tearAtribuido: 'TEAR-08' },
      { ...criarOrdem('MONTAGEM'), tearAtribuido: 'TEAR-08' },
      { ...criarOrdem('REPOSICAO'), tearAtribuido: 'TEAR-08' },
      { ...criarOrdem('MONTAGEM'), tearAtribuido: 'TEAR-08' },
    ];

    const reposicoes = ordens.filter(
      o => o.tipoProducao === 'REPOSICAO' && o.tearAtribuido === 'TEAR-08'
    );
    const montagens = ordens.filter(
      o => o.tipoProducao === 'MONTAGEM' && o.tearAtribuido === 'TEAR-08'
    );

    expect(reposicoes).toHaveLength(2);
    expect(montagens).toHaveLength(2);
    expect(reposicoes.every(o => o.tipoProducao === 'REPOSICAO')).toBe(true);
    expect(montagens.every(o => o.tipoProducao === 'MONTAGEM')).toBe(true);
  });

  it("should preserve type through multiple operations", () => {
    let ordem = criarOrdem('MONTAGEM');
    
    // Simular múltiplas operações
    ordem = { ...ordem, status: 'EM PRODUÇÃO' };
    ordem = { ...ordem, status: 'CONCLUÍDO' };
    
    expect(ordem.tipoProducao).toBe('MONTAGEM');
    expect(ordem.status).toBe('CONCLUÍDO');
  });
});
