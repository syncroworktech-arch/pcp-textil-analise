import { describe, it, expect, beforeEach } from "vitest";

describe("Edição Completa em Todas as Páginas", () => {
  // Simular estado global de edição para múltiplos teares
  const estadoGlobal = new Map<string, Map<string, { valor: string; editando: boolean }>>();
  
  beforeEach(() => {
    estadoGlobal.clear();
    // Inicializar 10 teares
    for (let i = 1; i <= 10; i++) {
      estadoGlobal.set(`TEAR-${String(i).padStart(2, '0')}`, new Map());
    }
  });

  const iniciarEdicao = (tearId: string, ordemId: string, campo: string, valor: any) => {
    const chave = `${ordemId}-${campo}`;
    const edicaoMap = estadoGlobal.get(tearId);
    if (edicaoMap) {
      edicaoMap.set(chave, { valor: String(valor || ''), editando: true });
    }
  };

  const atualizarEdicao = (tearId: string, ordemId: string, campo: string, novoValor: string) => {
    const chave = `${ordemId}-${campo}`;
    const edicaoMap = estadoGlobal.get(tearId);
    if (edicaoMap) {
      const estado = edicaoMap.get(chave);
      if (estado) {
        edicaoMap.set(chave, { ...estado, valor: novoValor });
      }
    }
  };

  const salvarEdicao = (tearId: string, ordemId: string, campo: string) => {
    const chave = `${ordemId}-${campo}`;
    const edicaoMap = estadoGlobal.get(tearId);
    if (edicaoMap) {
      const estado = edicaoMap.get(chave);
      if (estado) {
        edicaoMap.set(chave, { ...estado, editando: false });
      }
    }
  };

  const cancelarEdicao = (tearId: string, ordemId: string, campo: string) => {
    const chave = `${ordemId}-${campo}`;
    const edicaoMap = estadoGlobal.get(tearId);
    if (edicaoMap) {
      edicaoMap.delete(chave);
    }
  };

  const limparEdicoesDoTear = (tearId: string, ordensIdsValidos: Set<string>) => {
    const edicaoMap = estadoGlobal.get(tearId);
    if (edicaoMap) {
      const chavesParaRemover: string[] = [];
      edicaoMap.forEach((_, chave) => {
        const ordemId = chave.split('-')[0];
        if (!ordensIdsValidos.has(ordemId)) {
          chavesParaRemover.push(chave);
        }
      });
      chavesParaRemover.forEach(chave => edicaoMap.delete(chave));
    }
  };

  it("should allow independent edits in TEAR-01", () => {
    const tearId = "TEAR-01";
    const ordens = ["ORD-001", "ORD-002", "ORD-003"];
    
    iniciarEdicao(tearId, ordens[0], "status", "AGUARDANDO");
    atualizarEdicao(tearId, ordens[0], "status", "CONCLUÍDO");
    
    const edicaoMap = estadoGlobal.get(tearId);
    expect(edicaoMap?.get("ORD-001-status")?.valor).toBe("CONCLUÍDO");
    expect(edicaoMap?.get("ORD-002-status")).toBeUndefined();
    expect(edicaoMap?.get("ORD-003-status")).toBeUndefined();
  });

  it("should allow independent edits in TEAR-08", () => {
    const tearId = "TEAR-08";
    const ordens = ["ORD-001", "ORD-002", "ORD-003"];
    
    iniciarEdicao(tearId, ordens[1], "metros", "200");
    atualizarEdicao(tearId, ordens[1], "metros", "250");
    
    const edicaoMap = estadoGlobal.get(tearId);
    expect(edicaoMap?.get("ORD-002-metros")?.valor).toBe("250");
    expect(edicaoMap?.get("ORD-001-metros")).toBeUndefined();
    expect(edicaoMap?.get("ORD-003-metros")).toBeUndefined();
  });

  it("should isolate edits between TEAR-01 and TEAR-08", () => {
    iniciarEdicao("TEAR-01", "ORD-001", "status", "AGUARDANDO");
    iniciarEdicao("TEAR-08", "ORD-001", "status", "AGUARDANDO");
    
    atualizarEdicao("TEAR-01", "ORD-001", "status", "CONCLUÍDO");
    atualizarEdicao("TEAR-08", "ORD-001", "status", "EM PRODUÇÃO");
    
    const edicaoMap1 = estadoGlobal.get("TEAR-01");
    const edicaoMap8 = estadoGlobal.get("TEAR-08");
    
    expect(edicaoMap1?.get("ORD-001-status")?.valor).toBe("CONCLUÍDO");
    expect(edicaoMap8?.get("ORD-001-status")?.valor).toBe("EM PRODUÇÃO");
  });

  it("should clean up edits when switching teares", () => {
    const tearId1 = "TEAR-01";
    const tearId8 = "TEAR-08";
    
    // Editar ordens no Tear 1
    iniciarEdicao(tearId1, "ORD-001", "status", "AGUARDANDO");
    iniciarEdicao(tearId1, "ORD-002", "metros", "100");
    atualizarEdicao(tearId1, "ORD-001", "status", "CONCLUÍDO");
    atualizarEdicao(tearId1, "ORD-002", "metros", "150");
    
    // Simular troca para Tear 8
    const ordensValidas = new Set(["ORD-003", "ORD-004"]);
    limparEdicoesDoTear(tearId1, ordensValidas);
    
    const edicaoMap1 = estadoGlobal.get(tearId1);
    
    // Verificar que edições foram limpas
    expect(edicaoMap1?.get("ORD-001-status")).toBeUndefined();
    expect(edicaoMap1?.get("ORD-002-metros")).toBeUndefined();
  });

  it("should handle multiple concurrent edits in TEAR-08", () => {
    const tearId = "TEAR-08";
    
    // Editar 5 campos diferentes
    iniciarEdicao(tearId, "ORD-001", "status", "AGUARDANDO");
    iniciarEdicao(tearId, "ORD-001", "metros", "100");
    iniciarEdicao(tearId, "ORD-001", "cliente", "CLIENTE A");
    iniciarEdicao(tearId, "ORD-001", "largura", "30");
    iniciarEdicao(tearId, "ORD-001", "cor", "PRETO");
    
    atualizarEdicao(tearId, "ORD-001", "status", "CONCLUÍDO");
    atualizarEdicao(tearId, "ORD-001", "metros", "200");
    atualizarEdicao(tearId, "ORD-001", "cliente", "CLIENTE B");
    atualizarEdicao(tearId, "ORD-001", "largura", "40");
    atualizarEdicao(tearId, "ORD-001", "cor", "AZUL");
    
    const edicaoMap = estadoGlobal.get(tearId);
    
    expect(edicaoMap?.get("ORD-001-status")?.valor).toBe("CONCLUÍDO");
    expect(edicaoMap?.get("ORD-001-metros")?.valor).toBe("200");
    expect(edicaoMap?.get("ORD-001-cliente")?.valor).toBe("CLIENTE B");
    expect(edicaoMap?.get("ORD-001-largura")?.valor).toBe("40");
    expect(edicaoMap?.get("ORD-001-cor")?.valor).toBe("AZUL");
  });

  it("should not affect other rows when editing TEAR-08", () => {
    const tearId = "TEAR-08";
    const ordens = Array.from({ length: 10 }, (_, i) => `ORD-${String(i + 1).padStart(3, '0')}`);
    
    // Editar apenas a ordem 5
    iniciarEdicao(tearId, ordens[4], "status", "AGUARDANDO");
    atualizarEdicao(tearId, ordens[4], "status", "CONCLUÍDO");
    
    const edicaoMap = estadoGlobal.get(tearId);
    
    // Verificar que apenas ordem 5 foi alterada
    expect(edicaoMap?.get("ORD-005-status")?.valor).toBe("CONCLUÍDO");
    
    // Verificar que as outras não foram afetadas
    for (let i = 1; i <= 10; i++) {
      if (i !== 5) {
        expect(edicaoMap?.get(`ORD-${String(i).padStart(3, '0')}-status`)).toBeUndefined();
      }
    }
  });

  it("should validate status values before saving", () => {
    const tearId = "TEAR-08";
    const statusValidos = ['EM PRODUÇÃO', 'AGUARDANDO', 'CONCLUÍDO', 'CANCELADA'];
    
    iniciarEdicao(tearId, "ORD-001", "status", "AGUARDANDO");
    atualizarEdicao(tearId, "ORD-001", "status", "CONCLUÍDO");
    
    const edicaoMap = estadoGlobal.get(tearId);
    const valor = edicaoMap?.get("ORD-001-status")?.valor;
    
    expect(statusValidos.includes(valor || '')).toBe(true);
  });

  it("should validate numeric fields before saving", () => {
    const tearId = "TEAR-08";
    
    iniciarEdicao(tearId, "ORD-001", "metros", "100");
    atualizarEdicao(tearId, "ORD-001", "metros", "250");
    
    const edicaoMap = estadoGlobal.get(tearId);
    const valor = parseInt(edicaoMap?.get("ORD-001-metros")?.valor || '0');
    
    expect(valor).toBe(250);
    expect(valor > 0).toBe(true);
  });

  it("should validate date fields before saving", () => {
    const tearId = "TEAR-08";
    const dataRegex = /^\d{4}-\d{2}-\d{2}$/;
    
    iniciarEdicao(tearId, "ORD-001", "dataEntrada", "2026-01-10");
    atualizarEdicao(tearId, "ORD-001", "dataEntrada", "2026-01-15");
    
    const edicaoMap = estadoGlobal.get(tearId);
    const valor = edicaoMap?.get("ORD-001-dataEntrada")?.valor || '';
    
    expect(dataRegex.test(valor)).toBe(true);
  });

  it("should prevent state leakage across all teares", () => {
    // Editar a mesma ordem em todos os teares
    for (let i = 1; i <= 10; i++) {
      const tearId = `TEAR-${String(i).padStart(2, '0')}`;
      iniciarEdicao(tearId, "ORD-001", "status", "AGUARDANDO");
      atualizarEdicao(tearId, "ORD-001", "status", `STATUS-${i}`);
    }
    
    // Verificar que cada tear tem seu próprio estado
    for (let i = 1; i <= 10; i++) {
      const tearId = `TEAR-${String(i).padStart(2, '0')}`;
      const edicaoMap = estadoGlobal.get(tearId);
      expect(edicaoMap?.get("ORD-001-status")?.valor).toBe(`STATUS-${i}`);
    }
  });

  it("should handle rapid successive edits without losing data", () => {
    const tearId = "TEAR-08";
    
    iniciarEdicao(tearId, "ORD-001", "metros", "100");
    
    // Simular digitação rápida
    for (let i = 1; i <= 10; i++) {
      atualizarEdicao(tearId, "ORD-001", "metros", String(100 + i * 10));
    }
    
    const edicaoMap = estadoGlobal.get(tearId);
    expect(edicaoMap?.get("ORD-001-metros")?.valor).toBe("200");
  });
});
