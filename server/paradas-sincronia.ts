/**
 * Regra do painel de paradas:
 *  - tear COM ordem "EM PRODUÇÃO" não está parado → a parada automática aberta é encerrada;
 *  - tear SEM ordem "EM PRODUÇÃO" está parado → abre a parada automática, se não houver nenhuma aberta.
 * Paradas registradas à mão (quebra, falta de fio...) nunca são mexidas aqui: são um registro do PCP.
 */
export const PARADA_AUTOMATICA = "Aguardando OP / Setup";

type MaquinaMin = { id: number; ativa?: boolean | null };
type OrdemMin = { maquinaId: number; status: string };
type ParadaMin = { id: number; maquinaId: number; motivo: string; fim: Date | string | null };

export function decidirParadasAutomaticas(maquinas: MaquinaMin[], ordens: OrdemMin[], paradas: ParadaMin[]) {
  const produzindo = new Set(ordens.filter(o => o.status === "EM PRODUÇÃO").map(o => o.maquinaId));
  const abrir: number[] = [];   // ids de tear que precisam de parada automática
  const fechar: number[] = [];  // ids de parada automática a encerrar

  for (const m of maquinas) {
    const abertas = paradas.filter(p => p.maquinaId === m.id && !p.fim);
    const automaticas = abertas.filter(p => p.motivo === PARADA_AUTOMATICA);
    if (produzindo.has(m.id) || m.ativa === false) {
      // produzindo (ou tear desativado): não fica "aguardando OP"
      fechar.push(...automaticas.map(p => p.id));
    } else {
      if (abertas.length === 0) abrir.push(m.id);
      // nunca mais de uma parada automática aberta no mesmo tear
      fechar.push(...automaticas.slice(1).map(p => p.id));
    }
  }
  return { abrir, fechar };
}
