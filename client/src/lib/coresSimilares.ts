/**
 * MÓDULO DE SIMILARIDADE DE CORES
 * 
 * Reconhece cores sinônimas, traduções e variações para
 * permitir match inteligente de reposições na programação.
 * 
 * Exemplo: "baunilha" e "vanilla" são a mesma cor
 *          "camomila" e "chamomile" são a mesma cor
 */

// Grupos de cores sinônimas - cada array contém variações da mesma cor
const GRUPOS_CORES_SINONIMAS: string[][] = [
  // Tons de bege/creme
  ['baunilha', 'vanilla', 'vanila', 'baunilia'],
  ['camomila', 'chamomile', 'camomilla'],
  ['creme', 'cream', 'marfim', 'ivory'],
  ['areia', 'sand', 'sandy'],
  ['nude', 'pele', 'skin'],
  
  // Tons de marrom
  ['whisky', 'whiskey', 'uísque', 'uisque'],
  ['chocolate', 'cacau', 'cacao'],
  ['café', 'cafe', 'coffee'],
  ['caramelo', 'caramel', 'toffee'],
  ['marrom', 'brown', 'castanho'],
  ['peroba', 'madeira', 'wood'],
  ['fulvo', 'tawny'],
  ['sienna', 'terra', 'terracota', 'terracotta'],
  ['argila', 'clay'],
  ['tan', 'bronzeado'],
  
  // Tons de rosa/vermelho
  ['rosa', 'pink', 'rosado'],
  ['blush', 'rosê', 'rose'],
  ['vermelho', 'red', 'rubro'],
  ['vinho', 'wine', 'bordô', 'bordo', 'burgundy'],
  ['coral', 'salmão', 'salmon'],
  
  // Tons de azul
  ['azul', 'blue'],
  ['marinho', 'navy', 'naval'],
  ['oceano', 'ocean', 'mar', 'sea'],
  ['turquesa', 'turquoise', 'tiffany'],
  ['celeste', 'sky', 'céu'],
  ['hortência', 'hortencia', 'hydrangea'],
  
  // Tons de verde
  ['verde', 'green'],
  ['oliva', 'olive'],
  ['musgo', 'moss'],
  ['menta', 'mint'],
  
  // Tons de amarelo/dourado
  ['amarelo', 'yellow'],
  ['dourado', 'gold', 'golden', 'ouro'],
  ['champagne', 'champanhe'],
  ['mostarda', 'mustard'],
  
  // Tons de roxo/lilás
  ['roxo', 'purple', 'violeta', 'violet'],
  ['lilás', 'lilas', 'lavanda', 'lavender'],
  
  // Tons de cinza
  ['cinza', 'gray', 'grey', 'grafite', 'graphite'],
  ['prata', 'silver', 'prateado'],
  ['chumbo', 'lead', 'plomo'],
  
  // Neutros
  ['preto', 'black', 'negro'],
  ['branco', 'white'],
  ['off-white', 'offwhite', 'branco gelo', 'gelo'],
  
  // Cores específicas da indústria têxtil
  ['turmalina', 'tourmaline'],
  ['twiggy', 'twig'],
  ['karnak', 'karnac'],
  ['praia', 'beach'],
];

// Cache para lookup rápido: cor normalizada -> grupo index
const cacheGrupos = new Map<string, number>();

function inicializarCache() {
  if (cacheGrupos.size > 0) return;
  
  GRUPOS_CORES_SINONIMAS.forEach((grupo, idx) => {
    grupo.forEach(cor => {
      cacheGrupos.set(normalizarCor(cor), idx);
    });
  });
}

/**
 * Normaliza uma cor para comparação (lowercase, sem acentos, sem espaços extras)
 */
export function normalizarCor(cor: string): string {
  return cor
    .toLowerCase()
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // Remove acentos
    .replace(/\s+/g, ' '); // Normaliza espaços
}

/**
 * Verifica se duas cores são iguais ou sinônimas
 * 
 * @returns score de similaridade: 100 = idênticas, 90 = sinônimas, 0 = diferentes
 */
export function calcularSimilaridadeCor(cor1: string, cor2: string): number {
  if (!cor1 || !cor2) return 0;
  
  const norm1 = normalizarCor(cor1);
  const norm2 = normalizarCor(cor2);
  
  // Idênticas
  if (norm1 === norm2) return 100;
  
  // Uma contém a outra (ex: "baunilha" contém em "baunilha claro")
  if (norm1.includes(norm2) || norm2.includes(norm1)) return 85;
  
  // Sinônimas (mesmo grupo)
  inicializarCache();
  const grupo1 = cacheGrupos.get(norm1);
  const grupo2 = cacheGrupos.get(norm2);
  
  if (grupo1 !== undefined && grupo2 !== undefined && grupo1 === grupo2) return 90;
  
  // Verificar se uma das cores é substring significativa da outra
  // Ex: "vanilla" vs "vanilla claro" 
  const palavras1 = norm1.split(' ');
  const palavras2 = norm2.split(' ');
  
  for (const p1 of palavras1) {
    if (p1.length < 3) continue; // Ignorar palavras muito curtas
    const g1 = cacheGrupos.get(p1);
    for (const p2 of palavras2) {
      if (p2.length < 3) continue;
      const g2 = cacheGrupos.get(p2);
      if (g1 !== undefined && g2 !== undefined && g1 === g2) return 80;
      if (p1 === p2) return 75;
    }
  }
  
  // Distância de Levenshtein simplificada para typos
  if (norm1.length > 3 && norm2.length > 3) {
    const distancia = calcularDistanciaLevenshtein(norm1, norm2);
    const maxLen = Math.max(norm1.length, norm2.length);
    const similaridade = 1 - (distancia / maxLen);
    
    if (similaridade >= 0.8) return Math.round(similaridade * 70); // Até 70 para typos
  }
  
  return 0;
}

/**
 * Verifica se duas cores são consideradas compatíveis para reposição
 * (score >= 75 = compatível)
 */
export function coresCompativeis(cor1: string, cor2: string): boolean {
  return calcularSimilaridadeCor(cor1, cor2) >= 75;
}

/**
 * Distância de Levenshtein para detectar typos
 */
function calcularDistanciaLevenshtein(a: string, b: string): number {
  const matrix: number[][] = [];
  
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }
  
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1
        );
      }
    }
  }
  
  return matrix[b.length][a.length];
}

/**
 * Encontra a melhor cor correspondente em uma lista
 * Retorna a cor com maior similaridade e o score
 */
export function encontrarMelhorCorCorrespondente(
  corBuscada: string,
  coresDisponiveis: string[]
): { cor: string; score: number } | null {
  if (!corBuscada || coresDisponiveis.length === 0) return null;
  
  let melhorCor = '';
  let melhorScore = 0;
  
  for (const cor of coresDisponiveis) {
    const score = calcularSimilaridadeCor(corBuscada, cor);
    if (score > melhorScore) {
      melhorScore = score;
      melhorCor = cor;
    }
  }
  
  return melhorScore > 0 ? { cor: melhorCor, score: melhorScore } : null;
}
