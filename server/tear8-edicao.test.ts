import { describe, it, expect, beforeEach } from "vitest";

describe("Tear 8 - Edição Individual de Campos", () => {
  // Simular estado de múltiplos teares
  const teares = new Map<string, Map<string, { valor: string; editando: boolean }>>();
  
  // Inicializar teares
  beforeEach(() => {
    teares.clear();
    for (let i = 1; i <= 10; i++) {
      teares.set(`TEAR-${String(i).padStart(2, '0')}`, new Map());
    }
  });

  const iniciarEdicaoCelula = (tearId: string, ordemId: string, campo: string, valor: any) => {
    const chave = `${ordemId}-${campo}`;
    const valorBruto = String(valor || '');
    const edicaoMap = teares.get(tearId);
    if (edicaoMap) {
      edicaoMap.set(chave, { valor: valorBruto, editando: true });
    }
  };

  const atualizarValorEdicao = (tearId: string, ordemId: string, campo: string, novoValor: string) => {
    const chave = `${ordemId}-${campo}`;
    const edicaoMap = teares.get(tearId);
    if (edicaoMap) {
      const estadoAtual = edicaoMap.get(chave) || { valor: '', editando: true };
      edicaoMap.set(chave, { ...estadoAtual, valor: novoValor });
    }
  };

  const cancelarEdicaoCelula = (tearId: string, ordemId: string, campo: string) => {
    const chave = `${ordemId}-${campo}`;
    const edicaoMap = teares.get(tearId);
    if (edicaoMap) {
      edicaoMap.delete(chave);
    }
  };

  it("should allow editing a single row in TEAR-08 without affecting other rows", () => {
    const tearId = "TEAR-08";
    
    // Simular 3 ordens no Tear 8
    const ordem1 = { id: "ORD-001", status: "AGUARDANDO", metros: 100 };
    const ordem2 = { id: "ORD-002", status: "EM PRODUÇÃO", metros: 200 };
    const ordem3 = { id: "ORD-003", status: "AGUARDANDO", metros: 150 };
    
    // Editar apenas a primeira ordem
    iniciarEdicaoCelula(tearId, ordem1.id, "status", ordem1.status);
    atualizarValorEdicao(tearId, ordem1.id, "status", "CONCLUÍDO");
    
    // Verificar que a primeira ordem foi editada
    const edicaoMap = teares.get(tearId);
    expect(edicaoMap?.get("ORD-001-status")?.valor).toBe("CONCLUÍDO");
    
    // Verificar que as outras ordens NÃO foram afetadas
    expect(edicaoMap?.get("ORD-002-status")).toBeUndefined();
    expect(edicaoMap?.get("ORD-003-status")).toBeUndefined();
  });

  it("should isolate edits between different teares", () => {
    const tear7 = "TEAR-07";
    const tear8 = "TEAR-08";
    
    // Editar ordem no Tear 7
    iniciarEdicaoCelula(tear7, "ORD-001", "status", "AGUARDANDO");
    atualizarValorEdicao(tear7, "ORD-001", "status", "CONCLUÍDO");
    
    // Editar ordem no Tear 8
    iniciarEdicaoCelula(tear8, "ORD-002", "status", "AGUARDANDO");
    atualizarValorEdicao(tear8, "ORD-002", "status", "EM PRODUÇÃO");
    
    // Verificar que as edições são isoladas
    const edicaoMap7 = teares.get(tear7);
    const edicaoMap8 = teares.get(tear8);
    
    expect(edicaoMap7?.get("ORD-001-status")?.valor).toBe("CONCLUÍDO");
    expect(edicaoMap8?.get("ORD-002-status")?.valor).toBe("EM PRODUÇÃO");
    
    // Verificar que não há contaminação cruzada
    expect(edicaoMap7?.get("ORD-002-status")).toBeUndefined();
    expect(edicaoMap8?.get("ORD-001-status")).toBeUndefined();
  });

  it("should handle multiple field edits in TEAR-08 independently", () => {
    const tearId = "TEAR-08";
    const ordemId = "ORD-001";
    
    // Editar múltiplos campos da mesma ordem
    iniciarEdicaoCelula(tearId, ordemId, "status", "AGUARDANDO");
    iniciarEdicaoCelula(tearId, ordemId, "metros", "100");
    iniciarEdicaoCelula(tearId, ordemId, "cliente", "CLIENTE A");
    
    atualizarValorEdicao(tearId, ordemId, "status", "CONCLUÍDO");
    atualizarValorEdicao(tearId, ordemId, "metros", "200");
    atualizarValorEdicao(tearId, ordemId, "cliente", "CLIENTE B");
    
    const edicaoMap = teares.get(tearId);
    
    // Verificar que todos os campos foram atualizados corretamente
    expect(edicaoMap?.get("ORD-001-status")?.valor).toBe("CONCLUÍDO");
    expect(edicaoMap?.get("ORD-001-metros")?.valor).toBe("200");
    expect(edicaoMap?.get("ORD-001-cliente")?.valor).toBe("CLIENTE B");
  });

  it("should not affect other orders when changing status in TEAR-08", () => {
    const tearId = "TEAR-08";
    
    // Criar 5 ordens
    const ordens = Array.from({ length: 5 }, (_, i) => ({
      id: `ORD-${String(i + 1).padStart(3, '0')}`,
      status: "AGUARDANDO"
    }));
    
    // Mudar status apenas da ordem 3
    iniciarEdicaoCelula(tearId, ordens[2].id, "status", "AGUARDANDO");
    atualizarValorEdicao(tearId, ordens[2].id, "status", "CONCLUÍDO");
    
    const edicaoMap = teares.get(tearId);
    
    // Verificar que apenas ordem 3 foi alterada
    expect(edicaoMap?.get("ORD-003-status")?.valor).toBe("CONCLUÍDO");
    
    // Verificar que as outras ordens NÃO foram alteradas
    expect(edicaoMap?.get("ORD-001-status")).toBeUndefined();
    expect(edicaoMap?.get("ORD-002-status")).toBeUndefined();
    expect(edicaoMap?.get("ORD-004-status")).toBeUndefined();
    expect(edicaoMap?.get("ORD-005-status")).toBeUndefined();
  });

  it("should cancel edit without affecting other rows", () => {
    const tearId = "TEAR-08";
    
    // Iniciar edição de duas ordens
    iniciarEdicaoCelula(tearId, "ORD-001", "status", "AGUARDANDO");
    iniciarEdicaoCelula(tearId, "ORD-002", "status", "EM PRODUÇÃO");
    
    // Atualizar ambas
    atualizarValorEdicao(tearId, "ORD-001", "status", "CONCLUÍDO");
    atualizarValorEdicao(tearId, "ORD-002", "status", "CANCELADA");
    
    // Cancelar apenas a primeira
    cancelarEdicaoCelula(tearId, "ORD-001", "status");
    
    const edicaoMap = teares.get(tearId);
    
    // Verificar que a primeira foi cancelada
    expect(edicaoMap?.get("ORD-001-status")).toBeUndefined();
    
    // Verificar que a segunda ainda está editando
    expect(edicaoMap?.get("ORD-002-status")?.valor).toBe("CANCELADA");
  });

  it("should maintain separate edit states for each tear", () => {
    // Editar a mesma ordem em teares diferentes
    iniciarEdicaoCelula("TEAR-07", "ORD-001", "status", "AGUARDANDO");
    iniciarEdicaoCelula("TEAR-08", "ORD-001", "status", "AGUARDANDO");
    
    atualizarValorEdicao("TEAR-07", "ORD-001", "status", "CONCLUÍDO");
    atualizarValorEdicao("TEAR-08", "ORD-001", "status", "EM PRODUÇÃO");
    
    const edicaoMap7 = teares.get("TEAR-07");
    const edicaoMap8 = teares.get("TEAR-08");
    
    // Verificar que cada tear tem seu próprio estado
    expect(edicaoMap7?.get("ORD-001-status")?.valor).toBe("CONCLUÍDO");
    expect(edicaoMap8?.get("ORD-001-status")?.valor).toBe("EM PRODUÇÃO");
  });

  it("should handle rapid successive edits in TEAR-08", () => {
    const tearId = "TEAR-08";
    const ordemId = "ORD-001";
    
    // Simular edições rápidas
    iniciarEdicaoCelula(tearId, ordemId, "metros", "100");
    atualizarValorEdicao(tearId, ordemId, "metros", "150");
    atualizarValorEdicao(tearId, ordemId, "metros", "200");
    atualizarValorEdicao(tearId, ordemId, "metros", "250");
    
    const edicaoMap = teares.get(tearId);
    
    // Verificar que o valor final está correto
    expect(edicaoMap?.get("ORD-001-metros")?.valor).toBe("250");
  });

  it("should prevent state leakage between teares during concurrent edits", () => {
    // Simular edições concorrentes em múltiplos teares
    for (let i = 1; i <= 10; i++) {
      const tearId = `TEAR-${String(i).padStart(2, '0')}`;
      const ordemId = `ORD-${String(i).padStart(3, '0')}`;
      
      iniciarEdicaoCelula(tearId, ordemId, "status", "AGUARDANDO");
      atualizarValorEdicao(tearId, ordemId, "status", `STATUS-${i}`);
    }
    
    // Verificar que cada tear tem seu próprio estado
    for (let i = 1; i <= 10; i++) {
      const tearId = `TEAR-${String(i).padStart(2, '0')}`;
      const ordemId = `ORD-${String(i).padStart(3, '0')}`;
      const edicaoMap = teares.get(tearId);
      
      expect(edicaoMap?.get(`${ordemId}-status`)?.valor).toBe(`STATUS-${i}`);
    }
  });
});
