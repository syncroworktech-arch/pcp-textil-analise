/**
 * Calcula a próxima data útil (segunda a sexta)
 * @param data Data inicial
 * @returns Próxima data útil
 */
export function obterProximoDiaUtil(data: Date): Date {
  const novaData = new Date(data);
  novaData.setDate(novaData.getDate() + 1);
  
  // Se for sábado (6) ou domingo (0), pula para segunda
  const dia = novaData.getDay();
  if (dia === 6) {
    novaData.setDate(novaData.getDate() + 2); // Sábado -> Segunda
  } else if (dia === 0) {
    novaData.setDate(novaData.getDate() + 1); // Domingo -> Segunda
  }
  
  return novaData;
}

/**
 * Calcula a data de saída com 1 dia útil adicional
 * @param dataEntrada Data de entrada
 * @param diasProducao Número de dias de produção necessários
 * @returns Data de saída com 1 dia útil adicional
 */
export function calcularDataSaidaComDiaUtil(dataEntrada: string, diasProducao: number): string {
  const data = new Date(dataEntrada);
  
  // Adiciona dias de produção
  data.setDate(data.getDate() + diasProducao);
  
  // Adiciona 1 dia útil (que pula fim de semana se necessário)
  const dataSaida = obterProximoDiaUtil(data);
  
  return dataSaida.toISOString().split('T')[0];
}

/**
 * Calcula a data de saída baseada em horas de produção
 * @param dataEntrada Data de entrada
 * @param horasProducao Horas necessárias para produção
 * @param horasPorDia Horas de produção por dia (padrão: 12)
 * @returns Data de saída com 1 dia útil adicional
 */
export function calcularDataSaidaPorHoras(
  dataEntrada: string,
  horasProducao: number,
  horasPorDia: number = 12
): string {
  const diasNecessarios = Math.ceil(horasProducao / horasPorDia);
  return calcularDataSaidaComDiaUtil(dataEntrada, diasNecessarios);
}

/**
 * Formata data para string ISO
 * @param data Data a formatar
 * @returns String no formato YYYY-MM-DD
 */
export function formatarDataISO(data: Date): string {
  return data.toISOString().split('T')[0];
}

/**
 * Verifica se uma data é um dia útil
 * @param data Data a verificar
 * @returns true se for dia útil (segunda a sexta)
 */
export function ehDiaUtil(data: Date): boolean {
  const dia = data.getDay();
  return dia >= 1 && dia <= 5; // 1 = segunda, 5 = sexta
}
