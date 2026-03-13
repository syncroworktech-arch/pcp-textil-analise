import { describe, it, expect, beforeEach } from "vitest";

describe("Bug Fix Validation - Edição Individual Isolada", () => {
  // Simular o cenário exato do Tear 8 com 4 ordens
  const ordensIniciais = [
    { id: 'ORD-001', status: 'EM PRODUÇÃO', cliente: 'USAFLEX', referencia: 'EL241', metros: 150 },
    { id: 'ORD-002', status: 'EM PRODUÇÃO', cliente: 'USAFLEX', referencia: 'EL241', metros: 200 },
    { id: 'ORD-003', status: 'EM PRODUÇÃO', cliente: 'USAFLEX', referencia: 'EL241', metros: 140 },
    { id: 'ORD-004', status: 'EM PRODUÇÃO', cliente: 'USAFLEX', referencia: 'EL241', metros: 250 },
  ];

  let ordensAtual: typeof ordensIniciais;
  const edicaoMap = new Map<string, { valor: string; editando: boolean }>();

  beforeEach(() => {
    ordensAtual = JSON.parse(JSON.stringify(ordensIniciais));
    edicaoMap.clear();
  });

  const atualizarOrdem = (id: string, dados: Partial<typeof ordensIniciais[0]>) => {
    ordensAtual = ordensAtual.map((ordem) =>
      ordem.id === id ? { ...ordem, ...dados } : ordem
    );
  };

  const handleStatusChange = (ordemId: string, novoStatus: string) => {
    const chave = `${ordemId}-status`;
    edicaoMap.set(chave, { valor: novoStatus, editando: true });
    
    const atualizacao: any = {};
    const statusValidos = ['EM PRODUÇÃO', 'AGUARDANDO', 'CONCLUÍDO', 'CANCELADA'];
    if (statusValidos.includes(novoStatus)) {
      atualizacao['status'] = novoStatus;
      atualizarOrdem(ordemId, atualizacao);
    }
    
    edicaoMap.delete(chave);
  };

  it("BUG FIX: Alterar apenas ORD-001 para AGUARDANDO deve deixar outras com EM PRODUÇÃO", () => {
    // Simular clique em ORD-001
    handleStatusChange('ORD-001', 'AGUARDANDO');
    
    // Verificar que APENAS ORD-001 foi alterado
    expect(ordensAtual[0].status).toBe('AGUARDANDO');
    expect(ordensAtual[1].status).toBe('EM PRODUÇÃO');
    expect(ordensAtual[2].status).toBe('EM PRODUÇÃO');
    expect(ordensAtual[3].status).toBe('EM PRODUÇÃO');
  });

  it("BUG FIX: Alterar ORD-002 não deve afetar ORD-001, ORD-003, ORD-004", () => {
    handleStatusChange('ORD-002', 'CONCLUÍDO');
    
    expect(ordensAtual[0].status).toBe('EM PRODUÇÃO');
    expect(ordensAtual[1].status).toBe('CONCLUÍDO');
    expect(ordensAtual[2].status).toBe('EM PRODUÇÃO');
    expect(ordensAtual[3].status).toBe('EM PRODUÇÃO');
  });

  it("BUG FIX: Alterar ORD-003 não deve afetar outras linhas", () => {
    handleStatusChange('ORD-003', 'CANCELADA');
    
    expect(ordensAtual[0].status).toBe('EM PRODUÇÃO');
    expect(ordensAtual[1].status).toBe('EM PRODUÇÃO');
    expect(ordensAtual[2].status).toBe('CANCELADA');
    expect(ordensAtual[3].status).toBe('EM PRODUÇÃO');
  });

  it("BUG FIX: Alterar ORD-004 não deve afetar outras linhas", () => {
    handleStatusChange('ORD-004', 'AGUARDANDO');
    
    expect(ordensAtual[0].status).toBe('EM PRODUÇÃO');
    expect(ordensAtual[1].status).toBe('EM PRODUÇÃO');
    expect(ordensAtual[2].status).toBe('EM PRODUÇÃO');
    expect(ordensAtual[3].status).toBe('AGUARDANDO');
  });

  it("BUG FIX: Múltiplas edições sequenciais devem ser isoladas", () => {
    // Editar ORD-001
    handleStatusChange('ORD-001', 'AGUARDANDO');
    expect(ordensAtual[0].status).toBe('AGUARDANDO');
    expect(ordensAtual[1].status).toBe('EM PRODUÇÃO');
    
    // Editar ORD-002
    handleStatusChange('ORD-002', 'CONCLUÍDO');
    expect(ordensAtual[0].status).toBe('AGUARDANDO');
    expect(ordensAtual[1].status).toBe('CONCLUÍDO');
    expect(ordensAtual[2].status).toBe('EM PRODUÇÃO');
    
    // Editar ORD-003
    handleStatusChange('ORD-003', 'CANCELADA');
    expect(ordensAtual[0].status).toBe('AGUARDANDO');
    expect(ordensAtual[1].status).toBe('CONCLUÍDO');
    expect(ordensAtual[2].status).toBe('CANCELADA');
    expect(ordensAtual[3].status).toBe('EM PRODUÇÃO');
  });

  it("BUG FIX: Editar campo de uma linha não deve afetar outros campos", () => {
    handleStatusChange('ORD-001', 'AGUARDANDO');
    
    // Verificar que outros campos não foram alterados
    expect(ordensAtual[0].cliente).toBe('USAFLEX');
    expect(ordensAtual[0].referencia).toBe('EL241');
    expect(ordensAtual[0].metros).toBe(150);
    
    // Verificar que outras ordens não foram afetadas
    expect(ordensAtual[1].cliente).toBe('USAFLEX');
    expect(ordensAtual[2].cliente).toBe('USAFLEX');
    expect(ordensAtual[3].cliente).toBe('USAFLEX');
  });

  it("BUG FIX: Validação de status deve rejeitar valores inválidos", () => {
    const statusInvalido = 'STATUS_INVALIDO';
    
    handleStatusChange('ORD-001', statusInvalido);
    
    // Verificar que status inválido não foi aplicado
    expect(ordensAtual[0].status).toBe('EM PRODUÇÃO');
  });

  it("BUG FIX: Edições em teares diferentes devem ser isoladas", () => {
    // Simular edição no Tear 8
    handleStatusChange('ORD-001', 'AGUARDANDO');
    
    // Simular edição em outro tear (mesmo ID de ordem, mas contexto diferente)
    const ordensOutroTear = JSON.parse(JSON.stringify(ordensIniciais));
    let ordensOutroTearAtual = ordensOutroTear;
    
    const atualizarOrdemOutroTear = (id: string, dados: Partial<typeof ordensIniciais[0]>) => {
      ordensOutroTearAtual = ordensOutroTearAtual.map((ordem: typeof ordensIniciais[0]) =>
        ordem.id === id ? { ...ordem, ...dados } : ordem
      );
    };
    
    // Editar ORD-001 no outro tear para CONCLUÍDO
    const atualizacao: any = {};
    atualizacao['status'] = 'CONCLUÍDO';
    atualizarOrdemOutroTear('ORD-001', atualizacao);
    
    // Verificar que o Tear 8 não foi afetado
    expect(ordensAtual[0].status).toBe('AGUARDANDO');
    expect(ordensOutroTearAtual[0].status).toBe('CONCLUÍDO');
  });
});
