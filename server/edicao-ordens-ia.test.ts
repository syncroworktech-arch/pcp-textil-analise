import { describe, it, expect, beforeEach } from "vitest";

describe("Edição de Ordens Geradas pela IA", () => {
  // Simular ordens geradas pela IA (como em NovaOrdem.tsx)
  const criarOrdensIA = (op: string, tearId: string, bocas: number, metros: number) => {
    const ordens = [];
    const metrosPorBoca = metros / bocas;
    
    for (let i = 1; i <= bocas; i++) {
      ordens.push({
        id: `ORD-${op}-BOCA${i}`,
        op: `${op}-BOCA${i}`,
        cliente: 'USAFLEX',
        referencia: 'EL241',
        largura: 33,
        cor: 'OCEANO',
        corBorracha: 'AZUL',
        metros: i === bocas ? metros - (metrosPorBoca * (bocas - 1)) : metrosPorBoca,
        dataEntrega: '2026-01-10',
        tearAtribuido: tearId,
        bocasUtilizadas: 1,
        tempoProducaoMinutos: 60,
        status: 'AGUARDANDO',
        observacoes: '',
        sequencia: 999 + i,
        dataEntrada: '2026-01-08',
        dataSaida: '2026-01-09',
        numeroBoca: i,
        metrosPorHora: 16,
      });
    }
    
    return ordens;
  };

  let ordensIA: ReturnType<typeof criarOrdensIA> = [];
  const edicaoMap = new Map<string, { valor: string; editando: boolean }>();

  beforeEach(() => {
    ordensIA = criarOrdensIA('14960', 'TEAR-08', 4, 600);
    edicaoMap.clear();
  });

  const atualizarOrdem = (id: string, dados: any) => {
    ordensIA = ordensIA.map((ordem) =>
      ordem.id === id ? { ...ordem, ...dados } : ordem
    );
  };

  const iniciarEdicao = (ordemId: string, campo: string, valor: any) => {
    const chave = `${ordemId}-${campo}`;
    edicaoMap.set(chave, { valor: String(valor), editando: true });
  };

  const atualizarEdicao = (ordemId: string, campo: string, novoValor: string) => {
    const chave = `${ordemId}-${campo}`;
    const estado = edicaoMap.get(chave);
    if (estado) {
      edicaoMap.set(chave, { ...estado, valor: novoValor });
    }
  };

  const salvarEdicao = (ordemId: string, campo: string) => {
    const chave = `${ordemId}-${campo}`;
    const estado = edicaoMap.get(chave);
    
    if (!estado) return;
    
    const atualizacao: any = {};
    const statusValidos = ['EM PRODUÇÃO', 'AGUARDANDO', 'CONCLUÍDO', 'CANCELADA'];
    
    if (campo === 'status' && statusValidos.includes(estado.valor)) {
      atualizacao[campo] = estado.valor;
      atualizarOrdem(ordemId, atualizacao);
    } else if (campo === 'metros' && !isNaN(parseInt(estado.valor))) {
      atualizacao[campo] = parseInt(estado.valor);
      atualizarOrdem(ordemId, atualizacao);
    }
    
    edicaoMap.delete(chave);
  };

  it("should create 4 orders from IA for Tear 8", () => {
    expect(ordensIA.length).toBe(4);
    expect(ordensIA[0].numeroBoca).toBe(1);
    expect(ordensIA[1].numeroBoca).toBe(2);
    expect(ordensIA[2].numeroBoca).toBe(3);
    expect(ordensIA[3].numeroBoca).toBe(4);
  });

  it("should allow editing status of IA order BOCA1 independently", () => {
    iniciarEdicao('ORD-14960-BOCA1', 'status', 'AGUARDANDO');
    atualizarEdicao('ORD-14960-BOCA1', 'status', 'EM PRODUÇÃO');
    salvarEdicao('ORD-14960-BOCA1', 'status');
    
    expect(ordensIA[0].status).toBe('EM PRODUÇÃO');
    expect(ordensIA[1].status).toBe('AGUARDANDO');
    expect(ordensIA[2].status).toBe('AGUARDANDO');
    expect(ordensIA[3].status).toBe('AGUARDANDO');
  });

  it("should allow editing status of IA order BOCA2 without affecting others", () => {
    iniciarEdicao('ORD-14960-BOCA2', 'status', 'AGUARDANDO');
    atualizarEdicao('ORD-14960-BOCA2', 'status', 'CONCLUÍDO');
    salvarEdicao('ORD-14960-BOCA2', 'status');
    
    expect(ordensIA[0].status).toBe('AGUARDANDO');
    expect(ordensIA[1].status).toBe('CONCLUÍDO');
    expect(ordensIA[2].status).toBe('AGUARDANDO');
    expect(ordensIA[3].status).toBe('AGUARDANDO');
  });

  it("should allow editing metros of IA order independently", () => {
    iniciarEdicao('ORD-14960-BOCA1', 'metros', '150');
    atualizarEdicao('ORD-14960-BOCA1', 'metros', '180');
    salvarEdicao('ORD-14960-BOCA1', 'metros');
    
    expect(ordensIA[0].metros).toBe(180);
    expect(ordensIA[1].metros).toBe(150); // Should remain unchanged
    expect(ordensIA[2].metros).toBe(150);
    expect(ordensIA[3].metros).toBe(150);
  });

  it("should allow editing multiple fields of same IA order", () => {
    // Edit status
    iniciarEdicao('ORD-14960-BOCA1', 'status', 'AGUARDANDO');
    atualizarEdicao('ORD-14960-BOCA1', 'status', 'EM PRODUÇÃO');
    salvarEdicao('ORD-14960-BOCA1', 'status');
    
    // Edit metros
    iniciarEdicao('ORD-14960-BOCA1', 'metros', '150');
    atualizarEdicao('ORD-14960-BOCA1', 'metros', '200');
    salvarEdicao('ORD-14960-BOCA1', 'metros');
    
    expect(ordensIA[0].status).toBe('EM PRODUÇÃO');
    expect(ordensIA[0].metros).toBe(200);
    expect(ordensIA[1].status).toBe('AGUARDANDO');
    expect(ordensIA[1].metros).toBe(150);
  });

  it("should handle sequential edits of different IA orders", () => {
    // Edit BOCA1
    iniciarEdicao('ORD-14960-BOCA1', 'status', 'AGUARDANDO');
    atualizarEdicao('ORD-14960-BOCA1', 'status', 'EM PRODUÇÃO');
    salvarEdicao('ORD-14960-BOCA1', 'status');
    
    // Edit BOCA2
    iniciarEdicao('ORD-14960-BOCA2', 'status', 'AGUARDANDO');
    atualizarEdicao('ORD-14960-BOCA2', 'status', 'CONCLUÍDO');
    salvarEdicao('ORD-14960-BOCA2', 'status');
    
    // Edit BOCA3
    iniciarEdicao('ORD-14960-BOCA3', 'status', 'AGUARDANDO');
    atualizarEdicao('ORD-14960-BOCA3', 'status', 'CANCELADA');
    salvarEdicao('ORD-14960-BOCA3', 'status');
    
    expect(ordensIA[0].status).toBe('EM PRODUÇÃO');
    expect(ordensIA[1].status).toBe('CONCLUÍDO');
    expect(ordensIA[2].status).toBe('CANCELADA');
    expect(ordensIA[3].status).toBe('AGUARDANDO');
  });

  it("should validate status before saving", () => {
    iniciarEdicao('ORD-14960-BOCA1', 'status', 'AGUARDANDO');
    atualizarEdicao('ORD-14960-BOCA1', 'status', 'STATUS_INVALIDO');
    salvarEdicao('ORD-14960-BOCA1', 'status');
    
    // Status should remain unchanged because validation failed
    expect(ordensIA[0].status).toBe('AGUARDANDO');
  });

  it("should preserve other fields when editing one field", () => {
    const originalCliente = ordensIA[0].cliente;
    const originalReferencia = ordensIA[0].referencia;
    
    iniciarEdicao('ORD-14960-BOCA1', 'status', 'AGUARDANDO');
    atualizarEdicao('ORD-14960-BOCA1', 'status', 'EM PRODUÇÃO');
    salvarEdicao('ORD-14960-BOCA1', 'status');
    
    expect(ordensIA[0].cliente).toBe(originalCliente);
    expect(ordensIA[0].referencia).toBe(originalReferencia);
    expect(ordensIA[0].status).toBe('EM PRODUÇÃO');
  });

  it("should handle all 4 IA orders independently", () => {
    // Edit each boca to different status
    const statuses = ['EM PRODUÇÃO', 'CONCLUÍDO', 'CANCELADA', 'AGUARDANDO'];
    
    statuses.forEach((status, index) => {
      const ordemId = `ORD-14960-BOCA${index + 1}`;
      iniciarEdicao(ordemId, 'status', 'AGUARDANDO');
      atualizarEdicao(ordemId, 'status', status);
      salvarEdicao(ordemId, 'status');
    });
    
    expect(ordensIA[0].status).toBe('EM PRODUÇÃO');
    expect(ordensIA[1].status).toBe('CONCLUÍDO');
    expect(ordensIA[2].status).toBe('CANCELADA');
    expect(ordensIA[3].status).toBe('AGUARDANDO');
  });
});
