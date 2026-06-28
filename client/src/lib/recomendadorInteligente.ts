import { OrdemProducao } from "@/contexts/OrdensContext";
import { getTodosTeares } from "@/data/teares";
import { gerarSequenciaMeioParaFora, calcularBocasDisponiveis } from "./bocasDistribution";
import { calcularSimilaridadeCor, coresCompativeis, normalizarCor } from "./coresSimilares";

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
 * RECOMENDADOR INTELIGENTE DE TEAR - VERSÃO 3.0
 * 
 * MELHORIAS V3:
 * - Reconhecimento de cores sinônimas (baunilha=vanilla, etc)
 * - SEMPRE recomenda uma máquina (nunca retorna null)
 * - Análise profunda de cada boca para encaixar reposição perfeita
 * - Fallback inteligente quando não há match perfeito
 * 
 * CRITÉRIOS DE REPOSIÇÃO (por prioridade):
 * 1. REFERÊNCIA + COR SIMILAR + LARGURA: Match perfeito de reposição
 * 2. REFERÊNCIA + COR DE BORRACHA: Mesma ref e borracha = reposição
 * 3. REFERÊNCIA + LARGURA: Mesma ref e largura = boa reposição
 * 4. REFERÊNCIA (qualquer config): Mesma ref = reposição possível
 * 5. COR DE BORRACHA: Sem troca de material
 * 6. LARGURA: Menos ajuste de máquina
 * 7. DISPONIBILIDADE: Máquina com menos carga
 * 
 * PROGRAMAÇÃO DE BOCAS:
 * - Reposições vão na mesma boca da produção similar
 * - Novas produções usam próxima boca disponível do centro
 * - Sempre do MEIO PARA FORA (4→5→3→6→2→7→1→8)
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

  // Se não há teares disponíveis, retornar null
  if (!teares || teares.length === 0) return null;

  // Verificar se a referência já está ativa em alguma máquina do setor produtivo.
  // Quando existe, máquinas com essa referência devem ser preferidas — máquinas
  // vazias NÃO devem ganhar prioridade sobre quem já produz a mesma referência.
  const referenciaJaEmProducao = ordens.some(
    o =>
      o.referencia?.toLowerCase() === referencia.toLowerCase() &&
      (o.status === 'EM PRODUÇÃO' || o.status === 'AGUARDANDO')
  );

  const recomendacoes: RecomendacaoInteligente[] = [];

  for (const tear of teares) {
    let score = 0;
    const motivosDetalhados: string[] = [];
    let sequenciaRecomendada = "";
    let ordemSimilarEncontrada: OrdemProducao | undefined;
    let bocaSugeridaAgrupamento: number | undefined;
    let sequenciaSugeridaAgrupamento: number | undefined;
    
    // Verificar compatibilidade de largura - NÃO pular, apenas penalizar
    const larguraCompativel = verificarCompatibilidadeLargura(largura, tear.larguraMaxima);
    if (!larguraCompativel) {
      // Penalizar fortemente mas NÃO excluir - pode ser a única opção
      score -= 50000;
      motivosDetalhados.push(`ATENÇÃO: Largura ${largura}mm excede máximo da máquina (${tear.larguraMaxima}mm)`);
    }

    // Ordens já programadas neste tear
    const tearIdNumerico = typeof tear.id === 'string' ? parseInt(tear.id.replace(/\D/g, '')) : tear.id;
    const ordensNoTear = ordens.filter(o => o.maquinaId === tearIdNumerico || o.tearAtribuido === tear.id);
    const ordensAtivas = ordensNoTear.filter(o => o.status === 'EM PRODUÇÃO' || o.status === 'AGUARDANDO');

    // ============================================================
    // CRITÉRIO 0: MÁQUINA VAZIA (MÁXIMA PRIORIDADE)
    // Só se aplica quando a referência NÃO existe em nenhuma outra
    // máquina ativa — caso contrário a reposição deve ser priorizada.
    // ============================================================
    const maquinaVazia = ordensAtivas.length === 0;
    if (maquinaVazia && larguraCompativel && !referenciaJaEmProducao) {
      score += 15000;
      motivosDetalhados.push(`MÁQUINA VAZIA - Sem nenhuma produção programada`);
      sequenciaRecomendada = `Primeira produção nesta máquina`;
    }

    // ============================================================
    // CRITÉRIO 0.5: DATA DE ENTREGA PRÓXIMA
    // ============================================================
    if (!maquinaVazia && ordensAtivas.length > 0) {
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
        
        if (diasAteEntrega <= 3) {
          score += 12000;
          motivosDetalhados.push(`LIBERANDO EM BREVE: Produção atual finaliza em ${diasAteEntrega} dia(s) - OP ${ordemMaisProxima.op}`);
        } else if (diasAteEntrega <= 7) {
          score += 9000;
          motivosDetalhados.push(`Produção atual finaliza em ${diasAteEntrega} dias - OP ${ordemMaisProxima.op}`);
        } else if (diasAteEntrega <= 14) {
          score += 5000;
          motivosDetalhados.push(`Produção atual finaliza em ${diasAteEntrega} dias`);
        }
      }
    }

    // ============================================================
    // CRITÉRIO 1: REFERÊNCIA + COR SIMILAR + LARGURA (REPOSIÇÃO PERFEITA)
    // Analisa CADA BOCA para encontrar match perfeito de reposição
    // Reconhece cores sinônimas: baunilha=vanilla, camomila=chamomile, etc
    // ============================================================
    let melhorMatchBoca: OrdemProducao | undefined;
    let melhorMatchScore = 0;
    
    for (const ordemAtiva of ordensAtivas) {
      if (!ordemAtiva.referencia) continue;
      
      // Verificar mesma referência (case insensitive)
      const mesmaRef = ordemAtiva.referencia.toLowerCase() === referencia.toLowerCase();
      if (!mesmaRef) continue;
      
      let matchScore = 0;
      const matchMotivos: string[] = [];
      
      // Mesma referência = base.
      // Score elevado (20000) para que esta máquina sempre vença
      // qualquer máquina vazia quando a referência já está em produção.
      matchScore += 20000;
      
      // Verificar cor similar usando módulo de similaridade
      const similaridadeCor = calcularSimilaridadeCor(cor, ordemAtiva.cor || '');
      if (similaridadeCor >= 90) {
        // Cores idênticas ou sinônimas (baunilha=vanilla)
        matchScore += 5000;
        matchMotivos.push(`Cor compatível: "${cor}" ≈ "${ordemAtiva.cor}" (${similaridadeCor}%)`);
      } else if (similaridadeCor >= 75) {
        // Cores muito similares
        matchScore += 3000;
        matchMotivos.push(`Cor similar: "${cor}" ~ "${ordemAtiva.cor}" (${similaridadeCor}%)`);
      } else if (similaridadeCor >= 50) {
        // Cores com alguma similaridade
        matchScore += 1000;
        matchMotivos.push(`Cor parcialmente similar: "${cor}" / "${ordemAtiva.cor}"`);
      }
      
      // Verificar mesma largura
      if (ordemAtiva.largura === largura) {
        matchScore += 3000;
        matchMotivos.push(`Mesma largura (${largura}mm)`);
      }
      
      // Verificar cor de borracha
      if (corBorracha && ordemAtiva.corBorracha) {
        const simBorracha = calcularSimilaridadeCor(corBorracha, ordemAtiva.corBorracha);
        if (simBorracha >= 75) {
          matchScore += 2000;
          matchMotivos.push(`Mesma cor de borracha (${corBorracha})`);
        }
      }
      
      if (matchScore > melhorMatchScore) {
        melhorMatchScore = matchScore;
        melhorMatchBoca = ordemAtiva;
      }
    }
    
    // Aplicar o melhor match encontrado
    if (melhorMatchBoca && melhorMatchScore > 0) {
      score += melhorMatchScore;

      if (melhorMatchScore >= 28000) {
        motivosDetalhados.push(`REPOSIÇÃO PERFEITA: ${referencia} cor "${cor}" ≈ "${melhorMatchBoca.cor}" na Boca ${melhorMatchBoca.numeroBoca}`);
      } else if (melhorMatchScore >= 25000) {
        motivosDetalhados.push(`REPOSIÇÃO MUITO BOA: ${referencia} na Boca ${melhorMatchBoca.numeroBoca} (cor "${melhorMatchBoca.cor}", ${melhorMatchBoca.largura}mm)`);
      } else if (melhorMatchScore >= 20000) {
        motivosDetalhados.push(`REPOSIÇÃO: Mesma referência ${referencia} já em produção nesta máquina — Boca ${melhorMatchBoca.numeroBoca}`);
      }
      
      sequenciaRecomendada = `Colocar LOGO APÓS OP ${melhorMatchBoca.op} na Boca ${melhorMatchBoca.numeroBoca}`;
      ordemSimilarEncontrada = melhorMatchBoca;
      bocaSugeridaAgrupamento = melhorMatchBoca.numeroBoca;
      sequenciaSugeridaAgrupamento = (melhorMatchBoca.sequencia || 0) + 1;
    }

    // ============================================================
    // CRITÉRIO 2: COR DE BORRACHA (sem troca de material)
    // Só aplica se não encontrou match por referência
    // ============================================================
    if (!melhorMatchBoca && corBorracha) {
      const ordemMesmaBorracha = ordensAtivas.find(
        o => o.corBorracha && calcularSimilaridadeCor(corBorracha, o.corBorracha) >= 75
      );
      if (ordemMesmaBorracha) {
        score += 4000;
        motivosDetalhados.push(`Mesma cor de borracha (${corBorracha}) - sem troca de material`);
      }
    }

    // ============================================================
    // CRITÉRIO 3: MESMA LARGURA (menos ajuste de máquina)
    // Só aplica se não encontrou match por referência
    // ============================================================
    if (!melhorMatchBoca) {
      const ordemMesmaLargura = ordensAtivas.find(o => o.largura === largura);
      if (ordemMesmaLargura) {
        score += 3000;
        motivosDetalhados.push(`Mesma largura (${largura}mm) - menos ajuste`);
      }
    }

    // ============================================================
    // CRITÉRIO 4: COMPATIBILIDADE DE LARGURA DA MÁQUINA
    // ============================================================
    if (larguraCompativel) {
      const scoreLargura = calcularScoreLargura(largura, tear.larguraMaxima);
      if (scoreLargura > 0) {
        score += scoreLargura * 10;
        motivosDetalhados.push(`Compatibilidade de largura: ${scoreLargura}%`);
      }
    }

    // ============================================================
    // CRITÉRIO 5: MESMO CLIENTE (conveniência logística)
    // ============================================================
    const ordemMesmoCliente = ordensAtivas.find(o => o.cliente === cliente);
    if (ordemMesmoCliente) {
      score += 500;
      motivosDetalhados.push(`Mesmo cliente (${cliente})`);
    }

    // ============================================================
    // CRITÉRIO 6: PADRÕES APRENDIDOS PELA IA
    // ============================================================
    if (padroesAprendidos && padroesAprendidos.length > 0) {
      const maquinaIdNum = typeof tear.id === 'string' ? parseInt(tear.id.replace(/\D/g, '')) : tear.id;
      const padrao = padroesAprendidos.find(
        p => p.referencia === referencia && p.maquinaId === maquinaIdNum
      );
      if (padrao) {
        const scoreIA = Math.min(padrao.scoreTotal * 10, 3000);
        score += scoreIA;
        motivosDetalhados.push(`IA aprendeu: ${padrao.totalAlocacoes} alocações anteriores (score: ${padrao.scoreTotal})`);
      }
    }

    // ============================================================
    // CRITÉRIO 7: DISPONIBILIDADE (tear com menos carga)
    // Sempre aplica como bônus/penalidade
    // ============================================================
    const cargaTotal = ordensAtivas.reduce((total, o) => total + (o.metros || 0), 0);
    const cargaNormalizada = Math.max(0, 100 - (cargaTotal / 100));
    score += Math.round(cargaNormalizada);
    
    // Se nenhum critério principal foi atingido, dar score base de disponibilidade
    if (score <= 0 && larguraCompativel) {
      score = Math.max(1, Math.round(cargaNormalizada)); // Garantir score > 0 para máquinas compatíveis
      motivosDetalhados.push(`Tear disponível (carga: ${cargaTotal}m)`);
    }

    // Calcular bocas recomendadas
    const bocasOcupadas = new Set<number>();
    ordensAtivas.forEach(o => {
      if (o.numeroBoca) bocasOcupadas.add(o.numeroBoca);
    });

    const bocasRecomendadas = Math.min(
      Math.max(1, Math.ceil(metros / 500)),
      tear.bocas
    );

    let bocasParaUsar: number[];
    if (bocaSugeridaAgrupamento) {
      bocasParaUsar = [bocaSugeridaAgrupamento];
    } else {
      bocasParaUsar = calcularBocasDisponiveis(tear.bocas, bocasOcupadas, bocasRecomendadas);
      if (bocasParaUsar.length === 0) {
        bocasParaUsar = gerarSequenciaMeioParaFora(tear.bocas).slice(0, bocasRecomendadas);
      }
    }

    const filaProducao = bocasOcupadas.size >= tear.bocas;

    // Calcular confiança da recomendação
    let confianca = Math.min(100, Math.round(Math.max(0, score) / 100));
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

  // SEMPRE retornar uma recomendação (a melhor disponível)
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
  tearesFornecidos?: any[]
): RecomendacaoInteligente[] {
  const teares = tearesFornecidos || getTodosTeares();
  const recomendacoes: RecomendacaoInteligente[] = [];

  for (const tear of teares) {
    // Criar um array com apenas este tear para avaliar individualmente
    const rec = recomendarTearInteligente(
      referencia, largura, cor, corBorracha, metros, cliente,
      ordens, padroesAprendidos, [tear]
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
