
/**
 * Tenta converter uma string para Date com segurança.
 * Retorna null se a string for inválida ou vazia, evitando "Invalid Date".
 */
export function parseSafeDate(dateStr: string | null | undefined): Date | null {
  if (!dateStr || typeof dateStr !== 'string') return null;
  
  const d = new Date(dateStr);
  return isNaN(d.getTime()) ? null : d;
}
