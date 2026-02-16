import { describe, it, expect } from 'vitest';
import { parseInstrucoesBocas, aplicarInstrucoesBocas } from '../client/src/lib/instrucoesBocasParser';

describe('Parser de Instruções de Bocas', () => {
  describe('parseInstrucoesBocas', () => {
    it('deve parsear "bocas 6 a 10" corretamente', () => {
      const resultado = parseInstrucoesBocas('bocas 6 a 10');
      expect(resultado).toEqual({
        bocasEspecificas: [6, 7, 8, 9, 10]
      });
    });

    it('deve parsear "bocas 1 a 5" corretamente', () => {
      const resultado = parseInstrucoesBocas('bocas 1 a 5');
      expect(resultado).toEqual({
        bocasEspecificas: [1, 2, 3, 4, 5]
      });
    });

    it('deve parsear "boca 1 a 10" corretamente', () => {
      const resultado = parseInstrucoesBocas('boca 1 a 10');
      expect(resultado).toEqual({
        bocasEspecificas: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
      });
    });

    it('deve parsear "programar da boca 3 a 7" corretamente', () => {
      const resultado = parseInstrucoesBocas('programar da boca 3 a 7');
      expect(resultado).toEqual({
        bocasEspecificas: [3, 4, 5, 6, 7]
      });
    });

    it('deve parsear "bocas centrais" corretamente', () => {
      const resultado = parseInstrucoesBocas('bocas centrais');
      expect(resultado).toEqual({
        preferenciaCentral: true
      });
    });

    it('deve parsear "bocas das pontas" corretamente', () => {
      const resultado = parseInstrucoesBocas('bocas das pontas');
      expect(resultado).toEqual({
        preferenciaExtremas: true
      });
    });

    it('deve parsear "evitar bocas 1 a 3" corretamente', () => {
      const resultado = parseInstrucoesBocas('evitar bocas 1 a 3');
      expect(resultado).toEqual({
        bocasEvitar: [1, 2, 3]
      });
    });

    it('deve retornar null para string vazia', () => {
      const resultado = parseInstrucoesBocas('');
      expect(resultado).toBeNull();
    });
  });

  describe('aplicarInstrucoesBocas', () => {
    it('deve usar TODAS as bocas especificadas em "bocas 6 a 10"', () => {
      const instrucoes = parseInstrucoesBocas('bocas 6 a 10');
      const bocasDisponiveis = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const bocasRecomendadas = 3; // Sistema recomenda 3, mas usuário pediu 5
      
      const resultado = aplicarInstrucoesBocas(
        bocasDisponiveis,
        bocasRecomendadas,
        instrucoes,
        10
      );
      
      // Deve retornar TODAS as 5 bocas especificadas, NÃO apenas 3
      expect(resultado).toEqual([6, 7, 8, 9, 10]);
      expect(resultado.length).toBe(5);
    });

    it('deve usar TODAS as bocas especificadas em "bocas 1 a 5"', () => {
      const instrucoes = parseInstrucoesBocas('bocas 1 a 5');
      const bocasDisponiveis = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const bocasRecomendadas = 2; // Sistema recomenda 2, mas usuário pediu 5
      
      const resultado = aplicarInstrucoesBocas(
        bocasDisponiveis,
        bocasRecomendadas,
        instrucoes,
        10
      );
      
      // Deve retornar TODAS as 5 bocas especificadas
      expect(resultado).toEqual([1, 2, 3, 4, 5]);
      expect(resultado.length).toBe(5);
    });

    it('deve usar TODAS as bocas especificadas em "boca 1 a 10"', () => {
      const instrucoes = parseInstrucoesBocas('boca 1 a 10');
      const bocasDisponiveis = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const bocasRecomendadas = 4; // Sistema recomenda 4, mas usuário pediu 10
      
      const resultado = aplicarInstrucoesBocas(
        bocasDisponiveis,
        bocasRecomendadas,
        instrucoes,
        10
      );
      
      // Deve retornar TODAS as 10 bocas especificadas
      expect(resultado).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
      expect(resultado.length).toBe(10);
    });

    it('deve respeitar bocasRecomendadas quando NÃO há instruções específicas', () => {
      const bocasDisponiveis = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const bocasRecomendadas = 3;
      
      const resultado = aplicarInstrucoesBocas(
        bocasDisponiveis,
        bocasRecomendadas,
        null,
        10
      );
      
      // Sem instruções, deve usar apenas bocasRecomendadas
      expect(resultado).toEqual([1, 2, 3]);
      expect(resultado.length).toBe(3);
    });

    it('deve filtrar bocas não disponíveis', () => {
      const instrucoes = parseInstrucoesBocas('bocas 6 a 10');
      const bocasDisponiveis = [1, 2, 3, 6, 7, 8]; // 9 e 10 não disponíveis
      const bocasRecomendadas = 3;
      
      const resultado = aplicarInstrucoesBocas(
        bocasDisponiveis,
        bocasRecomendadas,
        instrucoes,
        10
      );
      
      // Deve retornar apenas bocas disponíveis: 6, 7, 8
      expect(resultado).toEqual([6, 7, 8]);
      expect(resultado.length).toBe(3);
    });
  });
});
