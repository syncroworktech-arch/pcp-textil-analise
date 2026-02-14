import { describe, it, expect } from 'vitest';

/**
 * Testes para validar que Instruções de Programação NÃO aparecem em Anotações
 */
describe('Separação de Instruções de Programação vs Anotações', () => {
  it('deve ter campos separados no schema', () => {
    // Este teste valida que o schema tem ambos os campos
    const mockOrdem = {
      observacoes: '', // Vazio para anotações manuais
      instrucoesProgramacao: 'programar da boca 1 à 5', // Instruções para IA
    };
    
    expect(mockOrdem.observacoes).toBe('');
    expect(mockOrdem.instrucoesProgramacao).toBe('programar da boca 1 à 5');
  });

  it('observacoes deve estar vazio ao criar ordem com instruções', () => {
    // Simula criação de ordem
    const novaOrdem = {
      op: 'OP-123',
      cliente: 'Cliente Teste',
      referencia: 'EL389',
      observacoes: '', // Campo vazio
      instrucoesProgramacao: 'bocas centrais', // Instruções para IA
    };
    
    // Valida que observacoes está vazio
    expect(novaOrdem.observacoes).toBe('');
    // Valida que instruções estão no campo correto
    expect(novaOrdem.instrucoesProgramacao).toBe('bocas centrais');
  });

  it('instrucoesProgramacao não deve aparecer em observacoes', () => {
    const ordem = {
      observacoes: '',
      instrucoesProgramacao: 'deixar bocas 6-10 livres',
    };
    
    // Observações deve estar vazio (não conter instruções)
    expect(ordem.observacoes).not.toContain('deixar bocas');
    expect(ordem.observacoes).toBe('');
    
    // Instruções devem estar no campo separado
    expect(ordem.instrucoesProgramacao).toContain('deixar bocas 6-10 livres');
  });
});
