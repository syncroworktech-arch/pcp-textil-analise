import { OrdemProducao } from "@/contexts/OrdensContext";
import { getTodosTeares } from "@/data/teares";
import { gerarSequenciaMeioParaFora, calcularBocasDisponiveis } from "./bocasDistribution";

export interface RecomendacaoInteligente {
  tear: any;
  bocas: number;
  score: number;
  motivo: string;
  motivosDetalhados: string[];
  filaProducao: boolean;
  sequenciaRecomendada?: string;
  ordemSimilar?: OrdemProducao;
  bocaSugerida?: number;
  sequenciaSugerida?: number;
  bocasRecomendadas: number[]; // Lista de bocas na ordem do meio para fora
  confianca: number; // 0-100, nível de confiança da recomendação
}

export interface PadroesAprendidos {
  referencia: string;
  maquinaId: number;
  tearNome: string;
  scoreTotal: number;
  totalAlocacoes: number;
}

/**
 * Classificação de largura do produto
 */
function classificarLargura(largura: number): 'ESTREITA' | 'MEDIA' | 'LARGA' | 'EXTRA_LARGA' {
  if (largura <= 15) return 'ESTREITA';
  if (largura <= 40) return 'MEDIA';
  if (largura <= 80) return 'LARGA';
  return 'EXTRA_LARGA';
}

/**
 * Classificação de capacidade da máquina
 */
function classificarCapacidadeMaquina(larguraMaxima: number): 'ESTREITA' | 'MEDIA' | 'LARGA' | 'EXTRA_LARGA' {
  if (larguraMaxima <= 30) return 'ESTREITA';
  if (larguraMaxima <= 50) return 'MEDIA';
  if (larguraMaxima <= 100) return 'LARGA';
  return 'EXTRA_LARGA';
}

/**
 * Verifica compatibilidade de largura entre produto e máquina
 */
function verificarCompatibilidadeLargura(larguraProduto: number, larguraMaximaMaquina: number): boolean {
  return larguraProduto <= larguraMaximaMaquina;
}

/**
 * Calcula score de compatibilidade de largura (0-100)
 * Máquinas com largura mais próxima do produto recebem score maior
 */
function calcularScoreLargura(larguraProduto: number, larguraMaximaMaquina: number): number {
  if (larguraProduto > larguraMaximaMaquina) return 0;
  
  const classificacaoProduto = classificarLargura(larguraProduto);
  const classificacaoMaquina = classificarCapacidadeMaquina(larguraMaximaMaquina);
  
  // Compatibilidade perfeita (mesma faixa)
  if (classificacaoProduto === classificacaoMaquina) return 100;
  
  // Compatibilidade boa (uma faixa acima)
  const faixas = ['ESTREITA', 'MEDIA', 'LARGA', 'EXTRA_LARGA'];
  const idxProduto = faixas.indexOf(classificacaoProduto);
  const idxMaquina = faixas.indexOf(classificacaoMaquina);
  const diferenca = idxMaquina - idxProduto;
  
  if (diferenca === 1) return 70;
  if (diferenca === 2) return 40;
  if (diferenca === 3) return 20;
  
  return 0;
}

/**
 * RECOMENDADOR INTELIGENTE DE TEAR - VERSÃO 2.0
 * 
 * Analisa todas as máquinas disponíveis e recomenda a melhor opção
 * para uma nova produção, considerando:
 * 
 * CRITÉRIOS DE REPOSIÇÃO (por prioridade):
 * 1. REFERÊNCIA: Mesma referência já em produção = mesma máquina
 * 2. COR DE BORRACHA: Mesma cor = sem troca de material
 * 3. LARGURA: Mesma largura = menos ajuste de máquina
 * 4. METRAGEM: Volumes similares = produção balanceada
 * 
 * PROGRAMAÇÃO DE BOCAS:
 * - Sempre do MEIO PARA FORA (4→5→3→6→2→7→1→8)
 * - Reposições vão na mesma boca da produção similar
 * - Novas produções usam próxima boca disponível do centro
 * 
 * @param padroesAprendidos - Padrões aprendidos pela IA (opcional)
 */
export function recomendarTearInteligente(
  referencia: string,
  largura: number,
  cor: string,
  corBorracha: string | undefined,
  metros: number,
  cliente: string,
  ordens: OrdemProducao[],
  padroesAprendidos?: PadroesAprendidos[],
  tearesFornecidos?: any[] // Teares fornecidos externamente (do banco de dados)
): RecomendacaoInteligente | null {
  // Usar teares fornecidos ou buscar do arquivo legado (para compatibilidade)
  const teares = tearesFornecidos || getTodosTeares();
  const recomendacoes: RecomendacaoInteligente[] = [];

  for (const tear of teares) {
    // Verificar compatibilidade básica de largura
    if (!verificarCompatibilidadeLargura(largura, tear.larguraMaxima)) continue;

    let score = 0;
    const motivosDetalhados: string[] = [];
    let sequenciaRecomendada = "";
    let ordemSimilarEncontrada: OrdemProducao | undefined;
    let bocaSugeridaAgrupamento: number | undefined;
    let sequenciaSugeridaAgrupamento: number | undefined;

    // Ordens já programadas neste tear
    // Comparar maquinaId (number) com tear.id convertido para number
    // tear.id pode ser string "TEAR-01" ou number 1
    const tearIdNumerico = typeof tear.id === 'string' ? parseInt(tear.id.replace(/\D/g, '')) : tear.id;
    const ordensNoTear = ordens.filter(o => o.maquinaId === tearIdNumerico || o.tearAtribuido === tear.id);
    const ordensAtivas = ordensNoTear.filter(o => o.status === 'EM PRODUÇÃO' || o.status === 'AGUARDANDO');

    // ============================================================
    // CRITÉRIO 0: MÁQUINA VAZIA (MÁXIMA PRIORIDADE)
    // Máquinas sem nenhuma produção programada recebem score altíssimo
    // ============================================================
    const maquinaVazia = ordensAtivas.length === 0;
    if (maquinaVazia) {
      score += 15000;
      motivosDetalhados.push(`MÁQUINA VAZIA - Sem nenhuma produção programada`);
      sequenciaRecomendada = `Primeira produção nesta máquina`;
    }

    // ============================================================
    // CRITÉRIO 0.5: DATA DE ENTREGA PRÓXIMA (ALTA PRIORIDADE)
    // Máquinas com produção finalizando em breve (data de entrega próxima)
    // ============================================================
    if (!maquinaVazia && ordensAtivas.length > 0) {
      // Encontrar ordem com data de entrega mais próxima
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);
      
      let menorDataEntrega: Date | null = null;
      let ordemMaisProxima: OrdemProducao | null = null;
      
      for (const ordem of ordensAtivas) {
        if (ordem.dataEntrega) {
          const dataEntrega = new Date(ordem.dataEntrega);
          if (!menorDataEntrega || dataEntrega < menorDataEntrega) {
            menorDataEntrega = dataEntrega;
            ordemMaisProxima = ordem;
          }
        }
      }
      
      if (menorDataEntrega && ordemMaisProxima) {
        const diasAteEntrega = Math.ceil((menorDataEntrega.getTime() - hoje.getTime()) / (1000 * 60 * 60 * 24));
        
        // Score inversamente proporcional aos dias até entrega
        // Quanto mais próxima a entrega, maior o score
        if (diasAteEntrega <= 3) {
          score += 12000; // Entrega em até 3 dias
          motivosDetalhados.push(`LIBERANDO EM BREVE: Produção atual finaliza em ${diasAteEntrega} dia(s) - OP ${ordemMaisProxima.op}`);
        } else if (diasAteEntrega <= 7) {
          score += 9000; // Entrega em até 7 dias
          motivosDetalhados.push(`Produção atual finaliza em ${diasAteEntrega} dias - OP ${ordemMaisProxima.op}`);
        } else if (diasAteEntrega <= 14) {
          score += 5000; // Entrega em até 14 dias
          motivosDetalhados.push(`Produção atual finaliza em ${diasAteEntrega} dias`);
        }
      }
    }

    // ============================================================
    // CRITÉRIO 1: REFERÊNCIA + COR DE BORRACHA (MÁXIMA PRIORIDADE)
    // Se encontrar mesma referência E cor de borracha = reposição perfeita
    // ============================================================
    const ordemMesmaRefBorracha = ordensAtivas.find(
      o => o.referencia?.toLowerCase() === referencia.toLowerCase() &&
           (corBorracha ? o.corBorracha?.toLowerCase() === corBorracha.toLowerCase() : true)
    );
    
    if (ordemMesmaRefBorracha) {
      score += 10000;
      motivosDetalhados.push(`REPOSIÇÃO PERFEITA: Mesma referência (${referencia}) e cor de borracha (${corBorracha || 'N/A'})`);
      sequenciaRecomendada = `Colocar LOGO APÓS OP ${ordemMesmaRefBorracha.op} na mesma boca`;
      ordemSimilarEncontrada = ordemMesmaRefBorracha;
      bocaSugeridaAgrupamento = ordemMesmaRefBorracha.numeroBoca;
      sequenciaSugeridaAgrupamento = (ordemMesmaRefBorracha.sequencia || 0) + 1;
    }

    // ============================================================
    // CRITÉRIO 2: MESMA REFERÊNCIA + MESMA LARGURA
    // ============================================================
    if (score < 10000) {
      const ordemMesmaRefLargura = ordensAtivas.find(
        o => o.referencia === referencia && o.largura === largura
      );
      if (ordemMesmaRefLargura) {
        score += 8000;
        motivosDetalhados.push(`Mesma referência (${referencia}) e largura (${largura}mm)`);
        sequenciaRecomendada = `Sequência após OP ${ordemMesmaRefLargura.op}`;
        if (!ordemSimilarEncontrada) {
          ordemSimilarEncontrada = ordemMesmaRefLargura;
          bocaSugeridaAgrupamento = ordemMesmaRefLargura.numeroBoca;
          sequenciaSugeridaAgrupamento = (ordemMesmaRefLargura.sequencia || 0) + 1;
        }
      }
    }

    // ============================================================
    // CRITÉRIO 3: MESMA REFERÊNCIA (qualquer configuração)
    // ============================================================
    if (score < 8000) {
      const ordemMesmaRef = ordensAtivas.find(o => o.referencia === referencia);
      if (ordemMesmaRef) {
        score += 6000;
        motivosDetalhados.push(`Mesma referência (${referencia}) já em produção`);
        sequenciaRecomendada = `Colocar em sequência na mesma máquina`;
        if (!ordemSimilarEncontrada) {
          ordemSimilarEncontrada = ordemMesmaRef;
          bocaSugeridaAgrupamento = ordemMesmaRef.numeroBoca;
          sequenciaSugeridaAgrupamento = (ordemMesmaRef.sequencia || 0) + 1;
        }
      }
    }

    // ============================================================
    // CRITÉRIO 4: MESMA COR DE BORRACHA (sem troca de material)
    // ============================================================
    if (score < 6000 && corBorracha) {
      const ordemMesmaBorracha = ordensAtivas.find(
        o => o.corBorracha?.toLowerCase() === corBorracha.toLowerCase()
      );
      if (ordemMesmaBorracha) {
        score += 4000;
        motivosDetalhados.push(`Mesma cor de borracha (${corBorracha}) - sem troca de material`);
      }
    }

    // ============================================================
    // CRITÉRIO 5: MESMA LARGURA (menos ajuste de máquina)
    // ============================================================
    if (score < 4000) {
      const ordemMesmaLargura = ordensAtivas.find(o => o.largura === largura);
      if (ordemMesmaLargura) {
        score += 3000;
        motivosDetalhados.push(`Mesma largura (${largura}mm) - menos ajuste`);
      }
    }

    // ============================================================
    // CRITÉRIO 6: COMPATIBILIDADE DE LARGURA DA MÁQUINA
    // ============================================================
    const scoreLargura = calcularScoreLargura(largura, tear.larguraMaxima);
    if (scoreLargura > 0) {
      score += scoreLargura * 10;
      motivosDetalhados.push(`Compatibilidade de largura: ${scoreLargura}%`);
    }

    // ============================================================
    // CRITÉRIO 7: MESMO CLIENTE (conveniência logística)
    // ============================================================
    const ordemMesmoCliente = ordensAtivas.find(o => o.cliente === cliente);
    if (ordemMesmoCliente) {
      score += 500;
      motivosDetalhados.push(`Mesmo cliente (${cliente})`);
    }

    // ============================================================
    // CRITÉRIO 8: PADRÕES APRENDIDOS PELA IA
    // ============================================================
    if (padroesAprendidos && padroesAprendidos.length > 0) {
      const maquinaIdNum = parseInt(tear.id.replace('TEAR-', ''));
      const padrao = padroesAprendidos.find(
        p => p.referencia === referencia && p.maquinaId === maquinaIdNum
      );
      if (padrao) {
        // Score proporcional ao número de alocações e taxa de sucesso
        const scoreIA = Math.min(padrao.scoreTotal * 10, 3000);
        score += scoreIA;
        motivosDetalhados.push(`IA aprendeu: ${padrao.totalAlocacoes} alocações anteriores (score: ${padrao.scoreTotal})`);
      }
    }

    // ============================================================
    // CRITÉRIO 9: DISPONIBILIDADE (tear com menos carga)
    // ============================================================
    if (score === 0) {
      const cargaTotal = ordensAtivas.reduce((total, o) => total + (o.metros || 0), 0);
      const cargaNormalizada = Math.max(0, 100 - (cargaTotal / 100));
      score = Math.round(cargaNormalizada);
      motivosDetalhados.push(`Tear com melhor disponibilidade (carga: ${cargaTotal}m)`);
    }

    // Calcular bocas recomendadas
    const bocasOcupadas = new Set<number>();
    ordensAtivas.forEach(o => {
      if (o.numeroBoca) bocasOcupadas.add(o.numeroBoca);
    });

    // Calcular número de bocas recomendado
    const bocasRecomendadas = Math.min(
      Math.max(1, Math.ceil(metros / 500)),
      tear.bocas
    );

    // Obter bocas disponíveis do meio para fora
    let bocasParaUsar: number[];
    if (bocaSugeridaAgrupamento) {
      // Se é reposição, usar mesma boca da ordem similar
      bocasParaUsar = [bocaSugeridaAgrupamento];
    } else {
      // Caso contrário, usar próximas bocas disponíveis do meio para fora
      bocasParaUsar = calcularBocasDisponiveis(tear.bocas, bocasOcupadas, bocasRecomendadas);
      if (bocasParaUsar.length === 0) {
        // Todas ocupadas - usar fila na boca mais central
        bocasParaUsar = gerarSequenciaMeioParaFora(tear.bocas).slice(0, bocasRecomendadas);
      }
    }

    const filaProducao = bocasOcupadas.size >= tear.bocas;

    // Calcular confiança da recomendação
    let confianca = Math.min(100, Math.round(score / 100));
    if (padroesAprendidos && padroesAprendidos.length > 0) {
      confianca = Math.min(100, confianca + 10);
    }

    // Gerar motivo principal
    const motivo = motivosDetalhados.length > 0 
      ? motivosDetalhados[0] 
      : "Tear disponível";

    recomendacoes.push({
      tear,
      bocas: bocasRecomendadas,
      score,
      motivo: filaProducao ? `${motivo} (FILA)` : motivo,
      motivosDetalhados,
      filaProducao,
      sequenciaRecomendada,
      ordemSimilar: ordemSimilarEncontrada,
      bocaSugerida: bocaSugeridaAgrupamento,
      sequenciaSugerida: sequenciaSugeridaAgrupamento,
      bocasRecomendadas: bocasParaUsar,
      confianca,
    });
  }

  // Ordenar por score (maior primeiro)
  recomendacoes.sort((a, b) => b.score - a.score);

  return recomendacoes.length > 0 ? recomendacoes[0] : null;
}

/**
 * Obter as TOP N recomendações (para mostrar alternativas ao usuário)
 */
export function obterTopRecomendacoes(
  referencia: string,
  largura: number,
  cor: string,
  corBorracha: string | undefined,
  metros: number,
  cliente: string,
  ordens: OrdemProducao[],
  padroesAprendidos?: PadroesAprendidos[],
  topN: number = 3,
  tearesFornecidos?: any[] // Teares fornecidos externamente (do banco de dados)
): RecomendacaoInteligente[] {
  // Usar teares fornecidos ou buscar do arquivo legado (para compatibilidade)
  const teares = tearesFornecidos || getTodosTeares();
  const recomendacoes: RecomendacaoInteligente[] = [];

  for (const tear of teares) {
    if (!verificarCompatibilidadeLargura(largura, tear.larguraMaxima)) continue;

    const rec = recomendarTearInteligente(
      referencia, largura, cor, corBorracha, metros, cliente,
      ordens, padroesAprendidos
    );
    if (rec) recomendacoes.push(rec);
  }

  return recomendacoes
    .sort((a, b) => b.score - a.score)
    .slice(0, topN);
}

export function obterProximaBocaDisponivel(
  tear: any,
  ordens: OrdemProducao[],
  bocasNecessarias: number
): number[] {
  const ordensNoTear = ordens.filter(o => o.tearAtribuido === tear.id);
  const bocasOcupadas = new Set<number>();

  for (const ordem of ordensNoTear) {
    if (ordem.numeroBoca) {
      bocasOcupadas.add(ordem.numeroBoca);
    }
  }

  return calcularBocasDisponiveis(tear.bocas, bocasOcupadas, bocasNecessarias);
}
