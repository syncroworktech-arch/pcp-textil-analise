import { describe, it, expect } from 'vitest';
import { calcularSimilaridadeCor, coresCompativeis, normalizarCor, encontrarMelhorCorCorrespondente } from '../client/src/lib/coresSimilares';

describe('Módulo de Cores Similares', () => {
  describe('normalizarCor', () => {
    it('deve converter para lowercase', () => {
      expect(normalizarCor('BAUNILHA')).toBe('baunilha');
    });

    it('deve remover acentos', () => {
      expect(normalizarCor('café')).toBe('cafe');
    });

    it('deve normalizar espaços', () => {
      expect(normalizarCor('  branco  gelo  ')).toBe('branco gelo');
    });
  });

  describe('calcularSimilaridadeCor', () => {
    it('deve retornar 100 para cores idênticas', () => {
      expect(calcularSimilaridadeCor('baunilha', 'baunilha')).toBe(100);
    });

    it('deve retornar 100 para cores idênticas com case diferente', () => {
      expect(calcularSimilaridadeCor('BAUNILHA', 'baunilha')).toBe(100);
    });

    it('deve reconhecer baunilha e vanilla como sinônimas (score >= 90)', () => {
      const score = calcularSimilaridadeCor('baunilha', 'vanilla');
      expect(score).toBeGreaterThanOrEqual(90);
    });

    it('deve reconhecer camomila e chamomile como sinônimas', () => {
      const score = calcularSimilaridadeCor('camomila', 'chamomile');
      expect(score).toBeGreaterThanOrEqual(90);
    });

    it('deve reconhecer whisky e whiskey como sinônimas', () => {
      const score = calcularSimilaridadeCor('whisky', 'whiskey');
      expect(score).toBeGreaterThanOrEqual(90);
    });

    it('deve reconhecer preto e black como sinônimas', () => {
      const score = calcularSimilaridadeCor('preto', 'black');
      expect(score).toBeGreaterThanOrEqual(90);
    });

    it('deve reconhecer branco e white como sinônimas', () => {
      const score = calcularSimilaridadeCor('branco', 'white');
      expect(score).toBeGreaterThanOrEqual(90);
    });

    it('deve reconhecer oceano e ocean como sinônimas', () => {
      const score = calcularSimilaridadeCor('oceano', 'ocean');
      expect(score).toBeGreaterThanOrEqual(75); // substring match
    });

    it('deve retornar 0 para cores completamente diferentes', () => {
      expect(calcularSimilaridadeCor('preto', 'baunilha')).toBe(0);
    });

    it('deve retornar 0 para strings vazias', () => {
      expect(calcularSimilaridadeCor('', 'baunilha')).toBe(0);
    });

    it('deve reconhecer cores com acentos', () => {
      const score = calcularSimilaridadeCor('café', 'cafe');
      expect(score).toBe(100); // Normalização remove acentos
    });
  });

  describe('coresCompativeis', () => {
    it('baunilha e vanilla devem ser compatíveis', () => {
      expect(coresCompativeis('baunilha', 'vanilla')).toBe(true);
    });

    it('preto e branco NÃO devem ser compatíveis', () => {
      expect(coresCompativeis('preto', 'branco')).toBe(false);
    });

    it('camomila e camomila devem ser compatíveis', () => {
      expect(coresCompativeis('camomila', 'camomila')).toBe(true);
    });

    it('whisky e whiskey devem ser compatíveis', () => {
      expect(coresCompativeis('whisky', 'whiskey')).toBe(true);
    });

    it('peroba e madeira devem ser compatíveis', () => {
      expect(coresCompativeis('peroba', 'madeira')).toBe(true);
    });

    it('oliva e olive devem ser compatíveis', () => {
      expect(coresCompativeis('oliva', 'olive')).toBe(true);
    });
  });

  describe('encontrarMelhorCorCorrespondente', () => {
    it('deve encontrar vanilla como melhor match para baunilha', () => {
      const resultado = encontrarMelhorCorCorrespondente('baunilha', ['camomila', 'vanilla', 'whisky', 'peroba']);
      expect(resultado).not.toBeNull();
      expect(resultado!.cor).toBe('vanilla');
      expect(resultado!.score).toBeGreaterThanOrEqual(90);
    });

    it('deve encontrar camomila como melhor match para chamomile', () => {
      const resultado = encontrarMelhorCorCorrespondente('chamomile', ['camomila', 'vanilla', 'whisky']);
      expect(resultado).not.toBeNull();
      expect(resultado!.cor).toBe('camomila');
    });

    it('deve retornar null para cor sem correspondência', () => {
      const resultado = encontrarMelhorCorCorrespondente('turquesa', ['preto', 'branco']);
      expect(resultado).toBeNull();
    });

    it('deve priorizar match exato sobre sinônimo', () => {
      const resultado = encontrarMelhorCorCorrespondente('baunilha', ['baunilha', 'vanilla']);
      expect(resultado).not.toBeNull();
      expect(resultado!.cor).toBe('baunilha');
      expect(resultado!.score).toBe(100);
    });
  });
});
