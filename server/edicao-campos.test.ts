import { describe, it, expect } from "vitest";

describe("Edição Individual de Campos", () => {
  // Simular estado de edição como em ProgramacaoDiaria.tsx
  const edicaoMap = new Map<string, { valor: string; editando: boolean }>();

  const iniciarEdicaoCelula = (ordemId: string, campo: string, valor: any) => {
    const chave = `${ordemId}-${campo}`;
    const valorBruto = String(valor || '');
    edicaoMap.set(chave, { valor: valorBruto, editando: true });
  };

  const atualizarValorEdicao = (ordemId: string, campo: string, novoValor: string) => {
    const chave = `${ordemId}-${campo}`;
    const estadoAtual = edicaoMap.get(chave) || { valor: '', editando: true };
    edicaoMap.set(chave, { ...estadoAtual, valor: novoValor });
  };

  const cancelarEdicaoCelula = (ordemId: string, campo: string) => {
    const chave = `${ordemId}-${campo}`;
    edicaoMap.delete(chave);
  };

  it("should start editing a cell", () => {
    iniciarEdicaoCelula("ORD-001", "status", "AGUARDANDO");
    
    const chave = "ORD-001-status";
    const estado = edicaoMap.get(chave);
    
    expect(estado).toBeDefined();
    expect(estado?.editando).toBe(true);
    expect(estado?.valor).toBe("AGUARDANDO");
  });

  it("should update value during editing", () => {
    iniciarEdicaoCelula("ORD-002", "status", "EM PRODUÇÃO");
    atualizarValorEdicao("ORD-002", "status", "CONCLUÍDO");
    
    const chave = "ORD-002-status";
    const estado = edicaoMap.get(chave);
    
    expect(estado?.valor).toBe("CONCLUÍDO");
  });

  it("should cancel editing", () => {
    iniciarEdicaoCelula("ORD-003", "metros", "100");
    cancelarEdicaoCelula("ORD-003", "metros");
    
    const chave = "ORD-003-metros";
    const estado = edicaoMap.get(chave);
    
    expect(estado).toBeUndefined();
  });

  it("should allow editing different fields independently", () => {
    iniciarEdicaoCelula("ORD-004", "status", "AGUARDANDO");
    iniciarEdicaoCelula("ORD-004", "metros", "250");
    
    const chaveStatus = "ORD-004-status";
    const chaveMetros = "ORD-004-metros";
    
    const estadoStatus = edicaoMap.get(chaveStatus);
    const estadoMetros = edicaoMap.get(chaveMetros);
    
    expect(estadoStatus?.valor).toBe("AGUARDANDO");
    expect(estadoMetros?.valor).toBe("250");
  });

  it("should edit one row without affecting others", () => {
    edicaoMap.clear();
    
    // Simular duas ordens
    const ordem1 = { id: "ORD-001", status: "AGUARDANDO", metros: 100 };
    const ordem2 = { id: "ORD-002", status: "EM PRODUÇÃO", metros: 200 };
    
    // Editar apenas a primeira ordem
    iniciarEdicaoCelula(ordem1.id, "status", ordem1.status);
    atualizarValorEdicao(ordem1.id, "status", "CONCLUÍDO");
    
    // Verificar que a primeira ordem foi editada
    const chave1 = `${ordem1.id}-status`;
    const estado1 = edicaoMap.get(chave1);
    expect(estado1?.valor).toBe("CONCLUÍDO");
    
    // Verificar que a segunda ordem não foi afetada
    const chave2 = `${ordem2.id}-status`;
    const estado2 = edicaoMap.get(chave2);
    expect(estado2).toBeUndefined();
  });

  it("should validate status values", () => {
    const statusValidos = ['EM PRODUÇÃO', 'AGUARDANDO', 'CONCLUÍDO', 'CANCELADA'];
    const statusInvalido = 'INVALIDO';
    
    expect(statusValidos.includes('AGUARDANDO')).toBe(true);
    expect(statusValidos.includes(statusInvalido)).toBe(false);
  });

  it("should handle numeric field editing", () => {
    iniciarEdicaoCelula("ORD-005", "metros", "150");
    atualizarValorEdicao("ORD-005", "metros", "200");
    
    const chave = "ORD-005-metros";
    const estado = edicaoMap.get(chave);
    const valor = parseInt(estado?.valor || '0');
    
    expect(valor).toBe(200);
  });

  it("should handle text field editing", () => {
    iniciarEdicaoCelula("ORD-006", "cliente", "USAFLEX");
    atualizarValorEdicao("ORD-006", "cliente", "NOVA EMPRESA");
    
    const chave = "ORD-006-cliente";
    const estado = edicaoMap.get(chave);
    
    expect(estado?.valor).toBe("NOVA EMPRESA");
  });

  it("should preserve editing state for multiple fields", () => {
    edicaoMap.clear();
    
    // Editar múltiplos campos
    iniciarEdicaoCelula("ORD-007", "status", "AGUARDANDO");
    iniciarEdicaoCelula("ORD-007", "metros", "300");
    iniciarEdicaoCelula("ORD-007", "cliente", "CLIENTE A");
    
    // Verificar que todos foram salvos
    expect(edicaoMap.size).toBe(3);
    expect(edicaoMap.get("ORD-007-status")?.valor).toBe("AGUARDANDO");
    expect(edicaoMap.get("ORD-007-metros")?.valor).toBe("300");
    expect(edicaoMap.get("ORD-007-cliente")?.valor).toBe("CLIENTE A");
  });

  it("should handle editing with special characters", () => {
    iniciarEdicaoCelula("ORD-008", "observacoes", "Revestida - Especial");
    atualizarValorEdicao("ORD-008", "observacoes", "Revestida - Especial & Urgente");
    
    const chave = "ORD-008-observacoes";
    const estado = edicaoMap.get(chave);
    
    expect(estado?.valor).toContain("&");
  });
});
