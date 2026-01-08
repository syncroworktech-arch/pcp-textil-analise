import { describe, it, expect } from "vitest";

describe("Montagens com Tear e Prioridade", () => {
  type Prioridade = '1°' | '2°' | '3°' | '4°';

  interface Montagem {
    id: string;
    tearAtribuido: string;
    prioridade?: Prioridade;
    cliente: string;
    status: string;
  }

  const criarMontagem = (tear: string, prioridade?: Prioridade): Montagem => ({
    id: `MON-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    tearAtribuido: tear,
    prioridade,
    cliente: 'CLIENTE',
    status: 'AGUARDANDO',
  });

  it("should create montagem with tear", () => {
    const montagem = criarMontagem('TEAR-08');
    expect(montagem.tearAtribuido).toBe('TEAR-08');
  });

  it("should create montagem with priority", () => {
    const montagem = criarMontagem('TEAR-08', '1°');
    expect(montagem.prioridade).toBe('1°');
  });

  it("should filter montagens by tear", () => {
    const montagens: Montagem[] = [
      criarMontagem('TEAR-08', '1°'),
      criarMontagem('TEAR-01', '2°'),
      criarMontagem('TEAR-08', '3°'),
      criarMontagem('TEAR-02', '4°'),
    ];

    const tear8 = montagens.filter(m => m.tearAtribuido === 'TEAR-08');
    expect(tear8).toHaveLength(2);
    expect(tear8.every(m => m.tearAtribuido === 'TEAR-08')).toBe(true);
  });

  it("should sort montagens by priority", () => {
    const montagens: Montagem[] = [
      criarMontagem('TEAR-08', '3°'),
      criarMontagem('TEAR-08', '1°'),
      criarMontagem('TEAR-08', '4°'),
      criarMontagem('TEAR-08', '2°'),
    ];

    const prioridadeOrder = { '1°': 1, '2°': 2, '3°': 3, '4°': 4 };
    const ordenadas = montagens.sort((a, b) => {
      const prioridadeA = prioridadeOrder[a.prioridade as keyof typeof prioridadeOrder] || 999;
      const prioridadeB = prioridadeOrder[b.prioridade as keyof typeof prioridadeOrder] || 999;
      return prioridadeA - prioridadeB;
    });

    expect(ordenadas[0].prioridade).toBe('1°');
    expect(ordenadas[1].prioridade).toBe('2°');
    expect(ordenadas[2].prioridade).toBe('3°');
    expect(ordenadas[3].prioridade).toBe('4°');
  });

  it("should handle montagens without priority", () => {
    const montagens: Montagem[] = [
      criarMontagem('TEAR-08', '1°'),
      criarMontagem('TEAR-08'),
      criarMontagem('TEAR-08', '3°'),
    ];

    const semPrioridade = montagens.filter(m => !m.prioridade);
    expect(semPrioridade).toHaveLength(1);
  });

  it("should show all montagens from all teares", () => {
    const montagens: Montagem[] = [
      criarMontagem('TEAR-01', '1°'),
      criarMontagem('TEAR-02', '2°'),
      criarMontagem('TEAR-08', '1°'),
      criarMontagem('TEAR-10', '3°'),
    ];

    expect(montagens).toHaveLength(4);
    expect(new Set(montagens.map(m => m.tearAtribuido)).size).toBe(4);
  });

  it("should count urgent montagens (priority 1°)", () => {
    const montagens: Montagem[] = [
      criarMontagem('TEAR-08', '1°'),
      criarMontagem('TEAR-01', '2°'),
      criarMontagem('TEAR-08', '1°'),
      criarMontagem('TEAR-02', '3°'),
    ];

    const urgentes = montagens.filter(m => m.prioridade === '1°');
    expect(urgentes).toHaveLength(2);
  });

  it("should update priority of montagem", () => {
    let montagem = criarMontagem('TEAR-08', '3°');
    expect(montagem.prioridade).toBe('3°');
    
    montagem = { ...montagem, prioridade: '1°' };
    expect(montagem.prioridade).toBe('1°');
  });

  it("should maintain tear when updating priority", () => {
    let montagem = criarMontagem('TEAR-08', '3°');
    const tearOriginal = montagem.tearAtribuido;
    
    montagem = { ...montagem, prioridade: '1°' };
    expect(montagem.tearAtribuido).toBe(tearOriginal);
  });

  it("should group montagens by tear and sort by priority", () => {
    const montagens: Montagem[] = [
      criarMontagem('TEAR-08', '3°'),
      criarMontagem('TEAR-01', '2°'),
      criarMontagem('TEAR-08', '1°'),
      criarMontagem('TEAR-01', '1°'),
    ];

    const prioridadeOrder = { '1°': 1, '2°': 2, '3°': 3, '4°': 4 };
    const ordenadas = montagens.sort((a, b) => {
      const prioridadeA = prioridadeOrder[a.prioridade as keyof typeof prioridadeOrder] || 999;
      const prioridadeB = prioridadeOrder[b.prioridade as keyof typeof prioridadeOrder] || 999;
      return prioridadeA - prioridadeB;
    });

    expect(ordenadas[0].prioridade).toBe('1°');
    expect(ordenadas[1].prioridade).toBe('1°');
    expect(ordenadas[2].prioridade).toBe('2°');
    expect(ordenadas[3].prioridade).toBe('3°');
  });
});
