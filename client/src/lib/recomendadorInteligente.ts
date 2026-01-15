import { OrdemProducao } from "@/contexts/OrdensContext";
import { getTodosTeares } from "@/data/teares";

export interface RecomendacaoInteligente {
  tear: any;
  bocas: number;
  score: number;
  motivo: string;
  filaProducao: boolean;
  sequenciaRecomendada?: string;
  ordemSimilar?: OrdemProducao; // Ordem similar encontrada para agrupamento
  bocaSugerida?: number; // Boca sugerida para agrupamento
  sequenciaSugerida?: number; // Sequência sugerida após ordem similar
}

/**
 * Classifica a largura do produto em categorias
 * Estreita: < 30mm
 * Média: 30-50mm
 * Larga: > 50mm
 */
function classificarLargura(largura: number): 'ESTREITA' | 'MEDIA' | 'LARGA' {
  if (largura < 30) return 'ESTREITA';
  if (largura <= 50) return 'MEDIA';
  return 'LARGA';
}

/**
 * Classifica a máquina por capacidade de largura de bocas
 * Bocas estreitas: máquinas com larguraMaxima < 40mm
 * Bocas médias: máquinas com larguraMaxima 40-50mm
 * Bocas largas: máquinas com larguraMaxima > 50mm
 */
function classificarCapacidadeMaquina(larguraMaxima: number): 'ESTREITA' | 'MEDIA' | 'LARGA' {
  if (larguraMaxima < 40) return 'ESTREITA';
  if (larguraMaxima <= 50) return 'MEDIA';
  return 'LARGA';
}

/**
 * Verifica compatibilidade entre largura do produto e capacidade da máquina
 */
function verificarCompatibilidadeLargura(larguraProduto: number, larguraMaximaMaquina: number): boolean {
  // Produto não pode ser maior que a máquina
  if (larguraProduto > larguraMaximaMaquina) return false;
  
  // Preferir máquinas que não sejam muito maiores que o produto (evitar desperdício)
  // Se produto é estreito, preferir máquina estreita
  // Se produto é médio, preferir máquina média
  // Se produto é largo, preferir máquina larga
  const classificacaoProduto = classificarLargura(larguraProduto);
  const classificacaoMaquina = classificarCapacidadeMaquina(larguraMaximaMaquina);
  
  // Compatibilidade perfeita
  if (classificacaoProduto === classificacaoMaquina) return true;
  
  // Compatibilidade aceitável (um nível acima)
  if (classificacaoProduto === 'ESTREITA' && classificacaoMaquina === 'MEDIA') return true;
  if (classificacaoProduto === 'MEDIA' && classificacaoMaquina === 'LARGA') return true;
  
  return false;
}

/**
 * Calcula score de compatibilidade de largura
 * Máquinas perfeitas recebem score maior
 */
function calcularScoreLargura(larguraProduto: number, larguraMaximaMaquina: number): number {
  const classificacaoProduto = classificarLargura(larguraProduto);
  const classificacaoMaquina = classificarCapacidadeMaquina(larguraMaximaMaquina);
  
  if (classificacaoProduto === classificacaoMaquina) {
    // Compatibilidade perfeita
    return 100;
  } else if (
    (classificacaoProduto === 'ESTREITA' && classificacaoMaquina === 'MEDIA') ||
    (classificacaoProduto === 'MEDIA' && classificacaoMaquina === 'LARGA')
  ) {
    // Compatibilidade aceitável
    return 50;
  }
  return 0;
}

/**
 * Encontra ordens em produção com mesma referência
 */
function encontrarOrdensComMesmaReferencia(
  referencia: string,
  ordens: OrdemProducao[]
): OrdemProducao[] {
  return ordens.filter(
    (o) => o.referencia === referencia && 
    (o.status === 'EM PRODUÇÃO' || o.status === 'AGUARDANDO')
  );
}

/**
 * Encontra ordens em produção com mesmas características (largura, cor, referência, cor da borracha)
 */
function encontrarOrdensComMesmasCaracteristicas(
  referencia: string,
  largura: number,
  cor: string,
  corBorracha: string | undefined,
  ordens: OrdemProducao[]
): OrdemProducao[] {
  return ordens.filter(
    (o) =>
      o.referencia === referencia &&
      o.largura === largura &&
      o.cor === cor &&
      o.corBorracha === corBorracha &&
      (o.status === 'EM PRODUÇÃO' || o.status === 'AGUARDANDO')
  );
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

  // Buscar ordens com mesma referência em produção
  const ordensComMesmaReferencia = encontrarOrdensComMesmaReferencia(referencia, ordens);
  
  // Buscar ordens com mesmas características
  const ordensComMesmasCaracteristicas = encontrarOrdensComMesmasCaracteristicas(
    referencia,
    largura,
    cor,
    corBorracha,
    ordens
  );

  // AGRUPAMENTO INTELIGENTE: Buscar ordem com mesma referência E cor de borracha
  const ordemParaAgrupamento = ordens.find(
    (o) =>
      o.referencia?.toLowerCase() === referencia.toLowerCase() &&
      (corBorracha ? o.corBorracha?.toLowerCase() === corBorracha.toLowerCase() : true) &&
      (o.status === 'EM PRODUÇÃO' || o.status === 'AGUARDANDO')
  );

  for (const tear of teares) {
    // Verificar compatibilidade básica de largura
    if (!verificarCompatibilidadeLargura(largura, tear.larguraMaxima)) continue;

    // Calcular score de compatibilidade
    let score = 0;
    let motivo = "";
    let sequenciaRecomendada = "";

    // Analisar ordens já programadas neste tear
    const ordensNoTear = ordens.filter((o) => o.tearAtribuido === tear.id);

    // PRIORIDADE 0: AGRUPAMENTO INTELIGENTE - Mesma referência E cor de borracha
    // Se encontrou ordem para agrupamento neste tear, dar máxima prioridade
    let ordemSimilarEncontrada: OrdemProducao | undefined;
    let bocaSugeridaAgrupamento: number | undefined;
    let sequenciaSugeridaAgrupamento: number | undefined;

    if (ordemParaAgrupamento && ordemParaAgrupamento.tearAtribuido === tear.id) {
      score += 10000; // Máxima prioridade para agrupamento
      motivo = `🎯 AGRUPAMENTO: Mesma referência (${referencia}) e cor de borracha (${corBorracha || 'N/A'}) no ${tear.id}`;
      sequenciaRecomendada = `Colocar LOGO APÓS OP ${ordemParaAgrupamento.op} na mesma máquina e boca`;
      ordemSimilarEncontrada = ordemParaAgrupamento;
      bocaSugeridaAgrupamento = ordemParaAgrupamento.numeroBoca;
      sequenciaSugeridaAgrupamento = ordemParaAgrupamento.sequencia + 1;
    }

    // PRIORIDADE 1: Mesma referência em produção (MÁXIMA PRIORIDADE)
    const mesmaReferenciaNoTear = ordensNoTear.some((o) => o.referencia === referencia);
    if (score < 10000 && mesmaReferenciaNoTear) {
      score += 5000;
      motivo = "✓ Mesma referência já em produção nesta máquina";
      sequenciaRecomendada = "Colocar em sequência após ordem atual";
    }

    // PRIORIDADE 2: Mesmas características (largura + cor + referência + cor da borracha)
    if (score < 5000) {
      const mesmasCaracteristicasNoTear = ordensNoTear.some(
        (o) =>
          o.referencia === referencia &&
          o.largura === largura &&
          o.cor === cor &&
          o.corBorracha === corBorracha
      );
      if (mesmasCaracteristicasNoTear) {
        score += 4500;
        motivo = "✓ Mesmas características (ref, largura, cor, borracha) em produção";
        sequenciaRecomendada = "Sequência perfeita - mesmos parâmetros";
      }
    }

    // PRIORIDADE 3: Mesma referência (em qualquer tear)
    if (score < 4500 && ordensComMesmaReferencia.length > 0) {
      // Preferir o tear que já tem essa referência
      const tearComMesmaRef = ordensComMesmaReferencia[0].tearAtribuido;
      if (tearComMesmaRef === tear.id) {
        score += 4000;
        motivo = "✓ Mesma referência já em produção nesta máquina";
        sequenciaRecomendada = "Colocar em sequência";
      } else {
        score += 3500;
        motivo = `Mesma referência em produção no TEAR-${tearComMesmaRef.split('-')[1]}`;
        sequenciaRecomendada = "Considerar mover para máquina com mesma referência";
      }
    }

    // PRIORIDADE 4: Compatibilidade de largura de bocas
    if (score < 3500) {
      const scoreLargura = calcularScoreLargura(largura, tear.larguraMaxima);
      if (scoreLargura > 0) {
        score += 2000 + scoreLargura * 10;
        const classificacao = classificarLargura(largura);
        motivo = `Máquina com bocas ${classificacao.toLowerCase()} - compatível`;
      }
    }

    // PRIORIDADE 5: Mesma largura
    if (score < 2000) {
      const mesmaLargura = ordensNoTear.some((o) => o.largura === largura);
      if (mesmaLargura) {
        score += 1500;
        motivo = "Mesma largura já em produção";
      }
    }

    // PRIORIDADE 6: Mesma cor
    if (score < 1500) {
      const mesmaCor = ordensNoTear.some((o) => o.cor === cor);
      if (mesmaCor) {
        score += 1000;
        motivo = "Mesma cor já em produção";
      }
    }

    // PRIORIDADE 7: Mesma cor de borracha (para produtos EL)
    if (score < 1000 && corBorracha) {
      const mesmaCorBorracha = ordensNoTear.some((o) => o.corBorracha === corBorracha);
      if (mesmaCorBorracha) {
        score += 800;
        motivo = "Mesma cor de borracha já em produção";
      }
    }

    // PRIORIDADE 8: Mesmo cliente
    if (score < 800) {
      const mesmoCliente = ordensNoTear.some((o) => o.cliente === cliente);
      if (mesmoCliente) {
        score += 500;
        motivo = "Mesmo cliente já em produção";
      }
    }

    // Se nenhuma compatibilidade específica encontrada, usar tear com menos carga
    if (score === 0) {
      const horasUsadas = ordensNoTear.reduce((total, o) => total + o.metros / 1200, 0);
      score = Math.max(0, 12 - horasUsadas) * 10;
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
      sequenciaRecomendada,
      ordemSimilar: ordemSimilarEncontrada,
      bocaSugerida: bocaSugeridaAgrupamento,
      sequenciaSugerida: sequenciaSugeridaAgrupamento,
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
