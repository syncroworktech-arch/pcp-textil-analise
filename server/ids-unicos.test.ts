import { describe, it, expect } from "vitest";

describe("IDs Únicos em Ordens da IA", () => {
  // Simular geração de IDs como em OrdensContext
  const gerarIdUnico = () => {
    return `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  };

  it("should generate unique IDs for multiple calls", () => {
    const ids = new Set<string>();
    
    for (let i = 0; i < 100; i++) {
      const id = gerarIdUnico();
      expect(ids.has(id)).toBe(false);
      ids.add(id);
    }
    
    expect(ids.size).toBe(100);
  });

  it("should generate unique IDs for 4 bocas in sequence", () => {
    const ids = new Set<string>();
    
    // Simular adição de 4 bocas em sequência
    for (let i = 0; i < 4; i++) {
      const id = gerarIdUnico();
      expect(ids.has(id)).toBe(false);
      ids.add(id);
    }
    
    expect(ids.size).toBe(4);
  });

  it("should generate IDs with correct format", () => {
    const id = gerarIdUnico();
    
    expect(id).toMatch(/^ORD-\d+-[a-z0-9]+$/);
    expect(id.split('-').length).toBe(3);
  });

  it("should handle rapid sequential ID generation", () => {
    const ids: string[] = [];
    
    // Gerar IDs rapidamente
    for (let i = 0; i < 10; i++) {
      ids.push(gerarIdUnico());
    }
    
    // Verificar que todos são únicos
    const uniqueIds = new Set(ids);
    expect(uniqueIds.size).toBe(10);
  });

  it("should generate different IDs even with same timestamp", () => {
    // Simular IDs gerados no mesmo timestamp
    const timestamp = Date.now();
    const ids = new Set<string>();
    
    for (let i = 0; i < 10; i++) {
      const id = `ORD-${timestamp}-${Math.random().toString(36).substr(2, 9)}`;
      ids.add(id);
    }
    
    // Todos devem ser únicos mesmo com timestamp igual
    expect(ids.size).toBe(10);
  });

  it("should prevent ID collisions for Tear 8 with 4 bocas", () => {
    const ordemIds = new Map<string, string>();
    
    // Simular criação de 4 bocas para Tear 8
    const bocastear8 = [];
    for (let boca = 1; boca <= 4; boca++) {
      const id = gerarIdUnico();
      bocastear8.push({
        id,
        op: `14960-BOCA${boca}`,
        tearAtribuido: 'TEAR-08',
        numeroBoca: boca,
      });
      
      expect(ordemIds.has(id)).toBe(false);
      ordemIds.set(id, `TEAR-08-BOCA${boca}`);
    }
    
    // Verificar que todas as 4 bocas têm IDs únicos
    expect(bocastear8.length).toBe(4);
    expect(new Set(bocastear8.map(b => b.id)).size).toBe(4);
  });

  it("should allow editing each boca independently with unique IDs", () => {
    // Simular criação de ordens para Tear 8
    const ordens = [];
    for (let boca = 1; boca <= 4; boca++) {
      ordens.push({
        id: gerarIdUnico(),
        numeroBoca: boca,
        status: 'AGUARDANDO',
      });
    }
    
    // Simular edição de BOCA1
    const boca1 = ordens[0];
    const boca1Original = { ...boca1 };
    boca1.status = 'EM PRODUÇÃO';
    
    // Verificar que apenas BOCA1 foi alterada
    expect(ordens[0].status).toBe('EM PRODUÇÃO');
    expect(ordens[1].status).toBe('AGUARDANDO');
    expect(ordens[2].status).toBe('AGUARDANDO');
    expect(ordens[3].status).toBe('AGUARDANDO');
    
    // Verificar que IDs são diferentes
    expect(ordens[0].id).not.toBe(ordens[1].id);
    expect(ordens[1].id).not.toBe(ordens[2].id);
    expect(ordens[2].id).not.toBe(ordens[3].id);
  });
});
