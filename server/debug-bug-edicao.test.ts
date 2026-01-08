import { describe, it, expect } from "vitest";

describe("Debug - Bug de Edição em Massa", () => {
  // Simular exatamente o que acontece em ProgramacaoDiaria.tsx
  
  const ordens = [
    { id: 'ORD-001', status: 'EM PRODUÇÃO', cliente: 'USAFLEX', metros: 150 },
    { id: 'ORD-002', status: 'EM PRODUÇÃO', cliente: 'USAFLEX', metros: 200 },
    { id: 'ORD-003', status: 'EM PRODUÇÃO', cliente: 'USAFLEX', metros: 140 },
    { id: 'ORD-004', status: 'EM PRODUÇÃO', cliente: 'USAFLEX', metros: 250 },
  ];

  let estadoOrdens = [...ordens];
  const edicaoMap = new Map<string, { valor: string; editando: boolean }>();

  const atualizarOrdem = (id: string, dados: Partial<typeof ordens[0]>) => {
    estadoOrdens = estadoOrdens.map((ordem) =>
      ordem.id === id ? { ...ordem, ...dados } : ordem
    );
  };

  const handleStatusChange = (ordemId: string, novoStatus: string) => {
    console.log(`Alterando status da ordem ${ordemId} para ${novoStatus}`);
    
    // Atualizar valor de edição
    const chave = `${ordemId}-status`;
    edicaoMap.set(chave, { valor: novoStatus, editando: true });
    
    // Salvar imediatamente
    const atualizacao: any = {};
    const statusValidos = ['EM PRODUÇÃO', 'AGUARDANDO', 'CONCLUÍDO', 'CANCELADA'];
    if (statusValidos.includes(novoStatus)) {
      atualizacao['status'] = novoStatus;
      atualizarOrdem(ordemId, atualizacao);
    }
    
    // Cancelar edição
    edicaoMap.delete(chave);
  };

  it("should update only ORD-001 status to AGUARDANDO", () => {
    // Resetar estado
    estadoOrdens = [...ordens];
    edicaoMap.clear();
    
    // Simular clique em ORD-001
    handleStatusChange('ORD-001', 'AGUARDANDO');
    
    // Verificar que apenas ORD-001 foi alterado
    expect(estadoOrdens[0].status).toBe('AGUARDANDO');
    expect(estadoOrdens[1].status).toBe('EM PRODUÇÃO');
    expect(estadoOrdens[2].status).toBe('EM PRODUÇÃO');
    expect(estadoOrdens[3].status).toBe('EM PRODUÇÃO');
  });

  it("should update only ORD-002 status to CONCLUÍDO", () => {
    // Resetar estado
    estadoOrdens = [...ordens];
    edicaoMap.clear();
    
    // Simular clique em ORD-002
    handleStatusChange('ORD-002', 'CONCLUÍDO');
    
    // Verificar que apenas ORD-002 foi alterado
    expect(estadoOrdens[0].status).toBe('EM PRODUÇÃO');
    expect(estadoOrdens[1].status).toBe('CONCLUÍDO');
    expect(estadoOrdens[2].status).toBe('EM PRODUÇÃO');
    expect(estadoOrdens[3].status).toBe('EM PRODUÇÃO');
  });

  it("should update only ORD-003 status to CANCELADA", () => {
    // Resetar estado
    estadoOrdens = [...ordens];
    edicaoMap.clear();
    
    // Simular clique em ORD-003
    handleStatusChange('ORD-003', 'CANCELADA');
    
    // Verificar que apenas ORD-003 foi alterado
    expect(estadoOrdens[0].status).toBe('EM PRODUÇÃO');
    expect(estadoOrdens[1].status).toBe('EM PRODUÇÃO');
    expect(estadoOrdens[2].status).toBe('CANCELADA');
    expect(estadoOrdens[3].status).toBe('EM PRODUÇÃO');
  });

  it("should handle multiple sequential edits correctly", () => {
    // Resetar estado
    estadoOrdens = [...ordens];
    edicaoMap.clear();
    
    // Editar ORD-001
    handleStatusChange('ORD-001', 'AGUARDANDO');
    expect(estadoOrdens[0].status).toBe('AGUARDANDO');
    
    // Editar ORD-002
    handleStatusChange('ORD-002', 'CONCLUÍDO');
    expect(estadoOrdens[1].status).toBe('CONCLUÍDO');
    
    // Editar ORD-003
    handleStatusChange('ORD-003', 'CANCELADA');
    expect(estadoOrdens[2].status).toBe('CANCELADA');
    
    // Verificar que ORD-004 não foi alterado
    expect(estadoOrdens[3].status).toBe('EM PRODUÇÃO');
    
    // Verificar estado final
    expect(estadoOrdens[0].status).toBe('AGUARDANDO');
    expect(estadoOrdens[1].status).toBe('CONCLUÍDO');
    expect(estadoOrdens[2].status).toBe('CANCELADA');
    expect(estadoOrdens[3].status).toBe('EM PRODUÇÃO');
  });

  it("should not affect other fields when updating status", () => {
    // Resetar estado
    estadoOrdens = [...ordens];
    edicaoMap.clear();
    
    // Editar apenas status de ORD-001
    handleStatusChange('ORD-001', 'AGUARDANDO');
    
    // Verificar que outros campos não foram alterados
    expect(estadoOrdens[0].cliente).toBe('USAFLEX');
    expect(estadoOrdens[0].metros).toBe(150);
    expect(estadoOrdens[1].cliente).toBe('USAFLEX');
    expect(estadoOrdens[1].metros).toBe(200);
  });

  it("should preserve order IDs during edits", () => {
    // Resetar estado
    estadoOrdens = [...ordens];
    edicaoMap.clear();
    
    // Editar todos os status
    handleStatusChange('ORD-001', 'AGUARDANDO');
    handleStatusChange('ORD-002', 'CONCLUÍDO');
    handleStatusChange('ORD-003', 'CANCELADA');
    handleStatusChange('ORD-004', 'EM PRODUÇÃO');
    
    // Verificar que IDs não mudaram
    expect(estadoOrdens[0].id).toBe('ORD-001');
    expect(estadoOrdens[1].id).toBe('ORD-002');
    expect(estadoOrdens[2].id).toBe('ORD-003');
    expect(estadoOrdens[3].id).toBe('ORD-004');
  });
});
