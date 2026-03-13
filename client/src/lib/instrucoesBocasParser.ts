/**
 * Parser de instruções de programação de bocas
 * Interpreta comandos em linguagem natural para controlar quais bocas usar
 */

export interface InstrucoesBocas {
  bocasEspecificas?: number[]; // Ex: [1, 2, 3, 4, 5]
  bocasEvitar?: number[]; // Ex: [6, 7, 8, 9, 10]
  preferenciaCentral?: boolean; // Ex: "bocas centrais"
  preferenciaExtremas?: boolean; // Ex: "bocas das pontas"
}

/**
 * Extrai números de uma string
 * Ex: "boca 1 a 5" → [1, 5]
 */
function extrairNumeros(texto: string): number[] {
  const matches = texto.match(/\d+/g);
  return matches ? matches.map(Number) : [];
}

/**
 * Gera range de números
 * Ex: gerarRange(1, 5) → [1, 2, 3, 4, 5]
 */
function gerarRange(inicio: number, fim: number): number[] {
  const range: number[] = [];
  for (let i = inicio; i <= fim; i++) {
    range.push(i);
  }
  return range;
}

/**
 * Parser principal de instruções
 */
export function parseInstrucoesBocas(instrucoes: string): InstrucoesBocas | null {
  if (!instrucoes || instrucoes.trim() === '') {
    return null;
  }

  const texto = instrucoes.toLowerCase().trim();
  const resultado: InstrucoesBocas = {};

  // Padrão 1: "bocas centrais" ou "meio" (verificar ANTES de range para evitar conflito)
  if (texto.includes('central') || texto.includes('centrais') || texto.includes('meio') || texto.includes('centro')) {
    resultado.preferenciaCentral = true;
  }

  // Padrão 2: "bocas das pontas" ou "extremas"
  if (texto.includes('ponta') || texto.includes('pontas') || texto.includes('extrema') || texto.includes('extremas') || texto.includes('lateral') || texto.includes('laterais')) {
    resultado.preferenciaExtremas = true;
  }

  // Padrão 3: "deixar bocas X-Y livres" ou "evitar bocas X a Y" (ANTES de range genérico!)
  const padraoEvitar = /(?:deixar|evitar)\s+bocas?\s*(\d+)\s*(?:a|à|-|até)\s*(?:boca\s*)?(\d+)/i;
  const matchEvitar = texto.match(padraoEvitar);
  
  if (matchEvitar) {
    const inicio = parseInt(matchEvitar[1]);
    const fim = parseInt(matchEvitar[2]);
    resultado.bocasEvitar = gerarRange(Math.min(inicio, fim), Math.max(inicio, fim));
  }

  // Padrão 4: "programar da boca X a Y" ou "boca X a Y" ou "bocas X-Y" (só se NÃO for evitar)
  let matchRange = null;
  if (!matchEvitar) {
    const padraoRange = /(?:programar\s+)?(?:da\s+)?bocas?\s*(\d+)\s*(?:a|à|-|até)\s*(?:boca\s*)?(\d+)/i;
    matchRange = texto.match(padraoRange);
    
    if (matchRange) {
      const inicio = parseInt(matchRange[1]);
      const fim = parseInt(matchRange[2]);
      resultado.bocasEspecificas = gerarRange(Math.min(inicio, fim), Math.max(inicio, fim));
    }
  }

  // Padrão 5: Lista específica "bocas 1, 3, 5"
  // Só aplicar se não for range E não for preferência (central/extrema) E não for evitar
  if (!matchRange && !matchEvitar && !resultado.preferenciaCentral && !resultado.preferenciaExtremas) {
    const padraoLista = /bocas?\s*([\d,\s]+)/i;
    const matchLista = texto.match(padraoLista);
    
    if (matchLista) {
      const numeros = matchLista[1].split(',').map(n => parseInt(n.trim())).filter(n => !isNaN(n));
      if (numeros.length > 0) {
        resultado.bocasEspecificas = numeros;
      }
    }
  }

  return Object.keys(resultado).length > 0 ? resultado : null;
}

/**
 * Aplica instruções de bocas ao cálculo de distribuição
 */
export function aplicarInstrucoesBocas(
  bocasDisponiveis: number[],
  bocasRecomendadas: number,
  instrucoes: InstrucoesBocas | null,
  totalBocasTear: number
): number[] {
  if (!instrucoes) {
    return bocasDisponiveis.slice(0, bocasRecomendadas);
  }

  // Se há bocas específicas, usar TODAS elas (ignorar bocasRecomendadas)
  // Quando usuário especifica "bocas 6 a 10", deve usar TODAS as 5 bocas
  if (instrucoes.bocasEspecificas && instrucoes.bocasEspecificas.length > 0) {
    // Filtrar apenas bocas que estão disponíveis
    const bocasValidas = instrucoes.bocasEspecificas.filter(b => bocasDisponiveis.includes(b));
    // Retornar TODAS as bocas especificadas, não limitar por bocasRecomendadas
    return bocasValidas;
  }

  // Se há bocas para evitar, remover da lista
  let bocasFiltradas = [...bocasDisponiveis];
  if (instrucoes.bocasEvitar && instrucoes.bocasEvitar.length > 0) {
    bocasFiltradas = bocasFiltradas.filter(b => !instrucoes.bocasEvitar!.includes(b));
  }

  // Se preferência central, ordenar do meio para fora
  if (instrucoes.preferenciaCentral) {
    const meio = Math.ceil(totalBocasTear / 2);
    bocasFiltradas.sort((a, b) => Math.abs(a - meio) - Math.abs(b - meio));
  }

  // Se preferência extremas, ordenar das pontas para dentro
  if (instrucoes.preferenciaExtremas) {
    const meio = Math.ceil(totalBocasTear / 2);
    bocasFiltradas.sort((a, b) => Math.abs(b - meio) - Math.abs(a - meio));
  }

  return bocasFiltradas.slice(0, bocasRecomendadas);
}
