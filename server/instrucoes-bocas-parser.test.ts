import { describe, it, expect } from 'vitest';
import { parseInstrucoesBocas, aplicarInstrucoesBocas } from '../client/src/lib/instrucoesBocasParser';

describe('Parser de Instruções de Bocas', () => {
  describe('parseInstrucoesBocas', () => {
    it('deve parsear "programar da boca 1 a 5"', () => {
      const resultado = parseInstrucoesBocas('programar da boca 1 a 5');
      expect(resultado).toEqual({
        bocasEspecificas: [1, 2, 3, 4, 5],
      });
    });

    it('deve parsear "boca 3 à 7"', () => {
      const resultado = parseInstrucoesBocas('boca 3 à 7');
      expect(resultado).toEqual({
        bocasEspecificas: [3, 4, 5, 6, 7],
      });
    });

    it('deve parsear "bocas 2-6"', () => {
      const resultado = parseInstrucoesBocas('bocas 2-6');
      expect(resultado).toEqual({
        bocasEspecificas: [2, 3, 4, 5, 6],
      });
    });

    it('deve parsear "deixar bocas 6-10 livres"', () => {
      const resultado = parseInstrucoesBocas('deixar bocas 6-10 livres');
      expect(resultado).toEqual({
        bocasEvitar: [6, 7, 8, 9, 10],
      });
    });

    it('deve parsear "evitar bocas 1 a 3"', () => {
      const resultado = parseInstrucoesBocas('evitar bocas 1 a 3');
      expect(resultado).toEqual({
        bocasEvitar: [1, 2, 3],
      });
    });

    it('deve parsear "bocas centrais"', () => {
      const resultado = parseInstrucoesBocas('bocas centrais');
      expect(resultado).toEqual({
        preferenciaCentral: true,
      });
    });

    it('deve parsear "bocas das pontas"', () => {
      const resultado = parseInstrucoesBocas('bocas das pontas');
      expect(resultado).toEqual({
        preferenciaExtremas: true,
      });
    });

    it('deve retornar null para string vazia', () => {
      const resultado = parseInstrucoesBocas('');
      expect(resultado).toBeNull();
    });

    it('deve retornar null para texto sem instruções', () => {
      const resultado = parseInstrucoesBocas('alguma observação qualquer');
      expect(resultado).toBeNull();
    });
  });

  describe('aplicarInstrucoesBocas', () => {
    it('deve usar bocas específicas quando instruído', () => {
      const bocasDisponiveis = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const instrucoes = { bocasEspecificas: [1, 2, 3, 4, 5] };
      const resultado = aplicarInstrucoesBocas(bocasDisponiveis, 5, instrucoes, 10);
      expect(resultado).toEqual([1, 2, 3, 4, 5]);
    });

    it('deve evitar bocas quando instruído', () => {
      const bocasDisponiveis = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const instrucoes = { bocasEvitar: [6, 7, 8, 9, 10] };
      const resultado = aplicarInstrucoesBocas(bocasDisponiveis, 5, instrucoes, 10);
      expect(resultado).toEqual([1, 2, 3, 4, 5]);
    });

    it('deve priorizar bocas centrais quando instruído', () => {
      const bocasDisponiveis = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const instrucoes = { preferenciaCentral: true };
      const resultado = aplicarInstrucoesBocas(bocasDisponiveis, 4, instrucoes, 10);
      // Meio = 5, então deve pegar 5, 6, 4, 7 (mais próximos do meio)
      expect(resultado).toHaveLength(4);
      expect(resultado).toContain(5);
      expect(resultado).toContain(6);
    });

    it('deve priorizar bocas extremas quando instruído', () => {
      const bocasDisponiveis = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const instrucoes = { preferenciaExtremas: true };
      const resultado = aplicarInstrucoesBocas(bocasDisponiveis, 4, instrucoes, 10);
      // Meio = 5, então deve pegar 1, 10, 2, 9 (mais distantes do meio)
      expect(resultado).toHaveLength(4);
      expect(resultado).toContain(1);
      expect(resultado).toContain(10);
    });

    it('deve retornar bocas padrão quando não há instruções', () => {
      const bocasDisponiveis = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const resultado = aplicarInstrucoesBocas(bocasDisponiveis, 5, null, 10);
      expect(resultado).toEqual([1, 2, 3, 4, 5]);
    });

    it('deve combinar bocas específicas com bocas para evitar', () => {
      const bocasDisponiveis = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const instrucoes = { 
        bocasEspecificas: [1, 2, 3, 4, 5, 6],
        bocasEvitar: [5, 6]
      };
      const resultado = aplicarInstrucoesBocas(bocasDisponiveis, 4, instrucoes, 10);
      // Bocas específicas têm prioridade total - usa TODAS as 6 bocas especificadas
      // bocasEvitar é ignorado quando há bocasEspecificas
      expect(resultado).toEqual([1, 2, 3, 4, 5, 6]);
    });
  });
});
