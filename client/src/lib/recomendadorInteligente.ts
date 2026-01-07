import { OrdemProducao } from "@/contexts/OrdensContext";
import { getTodosTeares } from "@/data/teares";

export interface RecomendacaoInteligente {
  tear: any;
  bocas: number;
  score: number;
  motivo: string;
  filaProducao: boolean;
}

export function recomendarTearInteligente(
  referencia: string,
  largura: number,
  cor: string,
  corBorracha: string | undefined,
  metros: number,
  cliente: string,
  ordens: OrdemProducao[]
): RecomendacaoInteligente | null {
  const teares = getTodosTeares();
  const recomendacoes: RecomendacaoInteligente[] = [];

  for (const tear of teares) {
    // Verificar compatibilidade básica
    if (largura > tear.larguraMaxima) continue;

    // Calcular score de compatibilidade
    let score = 0;
    let motivo = "";

    // Analisar ordens já programadas neste tear
    const ordensNoTear = ordens.filter((o) => o.tearAtribuido === tear.id);

    // Prioridade 1: Mesma referência (maior compatibilidade)
    const mesmaReferencia = ordensNoTear.some((o) => o.referencia === referencia);
    if (mesmaReferencia) {
      score += 1000;
      motivo = "Mesma referência já em produção";
    }

    // Prioridade 2: Mesma largura
    const mesmaLargura = ordensNoTear.some((o) => o.largura === largura);
    if (mesmaLargura && score < 1000) {
      score += 500;
      motivo = "Mesma largura já em produção";
    }

    // Prioridade 3: Mesma cor de borracha (para produtos EL)
    if (corBorracha) {
      const mesmaCorBorracha = ordensNoTear.some(
        (o) => o.corBorracha === corBorracha
      );
      if (mesmaCorBorracha && score < 500) {
        score += 300;
        motivo = "Mesma cor de borracha já em produção";
      }
    }

    // Prioridade 4: Mesmo cliente
    const mesmoCliente = ordensNoTear.some((o) => o.cliente === cliente);
    if (mesmoCliente && score < 300) {
      score += 200;
      motivo = "Mesmo cliente já em produção";
    }

    // Se nenhuma compatibilidade encontrada, usar tear com menos carga
    if (score === 0) {
      const horasUsadas = ordensNoTear.reduce(
        (total, o) => total + o.metros / 1200,
        0
      );
      score = Math.max(0, 12 - horasUsadas) * 10; // Prefere tear com mais horas disponíveis
      motivo = "Tear com melhor disponibilidade";
    }

    // Calcular número de bocas recomendado
    const bocasDisponiveis = tear.bocas;
    const bocasRecomendadas = Math.min(
      Math.ceil(metros / 500), // Mínimo 500m por boca
      bocasDisponiveis
    );

    // Verificar se há bocas disponíveis
    let filaProducao = false;
    const bocasOcupadas = new Set<number>();

    for (const ordem of ordensNoTear) {
      if (ordem.numeroBoca) {
        bocasOcupadas.add(ordem.numeroBoca);
      }
    }

    if (bocasOcupadas.size >= bocasDisponiveis) {
      filaProducao = true;
      motivo += " (FILA DE PRODUÇÃO)";
    }

    recomendacoes.push({
      tear,
      bocas: bocasRecomendadas,
      score,
      motivo,
      filaProducao,
    });
  }

  // Ordenar por score (maior primeiro)
  recomendacoes.sort((a, b) => b.score - a.score);

  // Retornar melhor recomendação
  if (recomendacoes.length > 0) {
    return recomendacoes[0];
  }

  return null;
}

export function obterProximaBocaDisponivel(
  tear: any,
  ordens: OrdemProducao[],
  bocasNecessarias: number
): number[] {
  const ordensNoTear = ordens.filter((o) => o.tearAtribuido === tear.id);
  const bocasOcupadas = new Set<number>();

  for (const ordem of ordensNoTear) {
    if (ordem.numeroBoca) {
      bocasOcupadas.add(ordem.numeroBoca);
    }
  }

  // Encontrar bocas disponíveis seguindo padrão do meio para fora
  const bocasDisponiveis: number[] = [];
  const todasBocas = Array.from({ length: tear.bocas }, (_, i) => i + 1);

  // Ordenar do meio para fora
  const bocasOrdenadas = todasBocas.sort((a, b) => {
    const meio = (tear.bocas + 1) / 2;
    return Math.abs(a - meio) - Math.abs(b - meio);
  });

  for (const boca of bocasOrdenadas) {
    if (!bocasOcupadas.has(boca)) {
      bocasDisponiveis.push(boca);
      if (bocasDisponiveis.length === bocasNecessarias) {
        break;
      }
    }
  }

  return bocasDisponiveis;
}
