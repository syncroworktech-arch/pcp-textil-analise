import type { OrdemProducao } from "@/contexts/OrdensContext";
import { getTodosTeares } from "@/data/teares";
import { gerarSequenciaMeioParaFora, calcularBocasDisponiveis } from "./bocasDistribution";
import { calcularSimilaridadeCor, coresCompativeis, normalizarCor } from "./coresSimilares";
import type { PreferenciaAprendida } from "./aprendizadoPcp";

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
  /** Reposição pedida, mas nenhum tear está com o produto (ref. + largura) montado. */
  semTearParaReposicao?: boolean;
  /** Reposição: bocas escolhidas, na ordem em que liberam. */
  bocasReposicao?: number[];
  /** Reposição: false quando nem todas as bocas do produto cumprem a data de entrega. */
  prazoAtendido?: boolean;
  /** Horas de produção com as bocas sugeridas. */
  horasEstimadas?: number;
  /** true quando nem usando todas as bocas possíveis a produção cabe em 6 horas. */
  horasForaDaFaixa?: boolean;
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
  tearesFornecidos?: any[], // Teares fornecidos externamente (do banco de dados)
  opcoes?: OpcoesRecomendacao
): RecomendacaoInteligente | null {
  // REPOSIÇÃO tem regra própria: só entra em tear que já está com o produto montado.
  if (opcoes?.tipoProducao === 'REPOSICAO') {
    const tearesDisponiveis = tearesFornecidos || getTodosTeares();
    if (!tearesDisponiveis || tearesDisponiveis.length === 0) return null;
    const reposicao = recomendarReposicao(referencia, largura, cor, corBorracha, metros, ordens, tearesDisponiveis, opcoes);
    if (reposicao) return reposicao;

    // Nenhum tear com o produto montado: avisa e indica o melhor tear para MONTAR.
    const paraMontagem = recomendarTearInteligente(
      referencia, largura, cor, corBorracha, metros, cliente, ordens, padroesAprendidos, tearesFornecidos,
      { ...opcoes, tipoProducao: 'MONTAGEM' }
    );
    if (!paraMontagem) return null;
    const nomeTear = paraMontagem.tear?.nome || paraMontagem.tear?.id;
    return {
      ...paraMontagem,
      semTearParaReposicao: true,
      motivo: `Nenhum tear está com ${referencia} ${largura}mm montado. Para montar, o melhor é o ${nomeTear}.`,
      motivosDetalhados: [
        `Nenhum tear está com ${referencia} ${largura}mm montado. Para montar, o melhor é o ${nomeTear}.`,
        ...paraMontagem.motivosDetalhados,
      ],
      confianca: Math.min(paraMontagem.confianca, 40),
    };
  }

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
    // CRITÉRIO 6.5: TEAR PREFERIDO PELO PCP (aprendizado)
    // Quando o PCP coloca esta referência quase sempre no mesmo tear, esse
    // tear ganha da máquina vazia (15000), mas não de quem já está com a
    // referência em produção (20000+).
    // ============================================================
    const preferido = opcoes?.aprendizado?.tearPreferido;
    if (preferido && larguraCompativel) {
      const idDoTear = typeof tear.id === 'string' ? parseInt(tear.id.replace(/\D/g, '')) : tear.id;
      if (idDoTear === preferido.maquinaId) {
        score += Math.round(6000 + 12000 * preferido.participacao);
        motivosDetalhados.unshift(`Aprendido com o PCP: em ${preferido.vezes} das últimas ${preferido.total} programações de ${referencia} você usou o ${preferido.nome}`);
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

    // Quantidade de bocas: a menor que deixa a produção em até 6 horas
    // (meta de 3 a 6 h). Sem os metros por hora do produto, usa a regra antiga.
    let bocasRecomendadas: number;
    let horasEstimadas: number | undefined;
    let horasForaDaFaixa: boolean | undefined;
    const velocidadeBoca = opcoes?.metrosPorHoraPorBoca;
    if (velocidadeBoca && velocidadeBoca > 0) {
      const faixa = calcularBocasPelaFaixaDeHoras(metros, velocidadeBoca, tear.bocas, opcoes?.horasMaximas, opcoes?.aprendizado?.horasAlvo);
      bocasRecomendadas = faixa.bocas;
      horasEstimadas = faixa.horas;
      horasForaDaFaixa = !faixa.dentroDaFaixa;
      const livres = tear.bocas - bocasOcupadas.size;
      if (faixa.dentroDaFaixa) {
        motivosDetalhados.push(`${faixa.bocas} boca(s) para produzir ${metros} m em cerca de ${formatarHoras(faixa.horas)} (meta: 3 a 6 h; ${velocidadeBoca} m/h por boca)`);
        if (livres >= faixa.bocas) score += 1500;
        if (faixa.usouAlvo && opcoes?.aprendizado?.horasAlvo) {
          motivosDetalhados.push(`Aprendido com o PCP: suas programações costumam ficar em cerca de ${formatarHoras(opcoes.aprendizado.horasAlvo)} (base: ${opcoes.aprendizado.baseDasHoras ?? 0} programações)`);
        }
      } else {
        score -= 2000;
        motivosDetalhados.push(`ATENÇÃO: mesmo com as ${tear.bocas} bocas deste tear a produção leva cerca de ${formatarHoras(faixa.horas)} (acima das 6 h)`);
      }
      if (livres < faixa.bocas && livres > 0) {
        motivosDetalhados.push(`Só ${livres} boca(s) livre(s) neste tear; as demais entram na fila`);
      }
    } else {
      bocasRecomendadas = Math.min(Math.max(1, Math.ceil(metros / 500)), tear.bocas);
    }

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
      horasEstimadas,
      horasForaDaFaixa,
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
  tearesFornecidos?: any[],
  opcoes?: OpcoesRecomendacao
): RecomendacaoInteligente[] {
  const teares = tearesFornecidos || getTodosTeares();
  const recomendacoes: RecomendacaoInteligente[] = [];

  for (const tear of teares) {
    // Criar um array com apenas este tear para avaliar individualmente
    const rec = recomendarTearInteligente(
      referencia, largura, cor, corBorracha, metros, cliente,
      ordens, padroesAprendidos, [tear], opcoes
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

// ============================================================
// REPOSIÇÃO
// Regras (definidas com o PCP em 12/2026):
// 1. Só serve tear que já tem a MESMA REFERÊNCIA na MESMA LARGURA em produção
//    ou na fila. A cor pode mudar.
// 2. Entre os teares que servem, ganha o que LIBERA ANTES (a boca com o produto
//    que termina primeiro). Empate: mais bocas na mesma cor, depois menor fila.
// 3. A quantidade de bocas é a MENOR que termina os metros antes da data de
//    entrega, usando os metros por hora do produto e as horas por dia da fábrica.
// 4. Sem tear com o produto montado: não há onde repor (quem chama avisa e
//    sugere montagem).
// ============================================================
export interface OpcoesRecomendacao {
  tipoProducao?: 'REPOSICAO' | 'MONTAGEM';
  /** YYYY-MM-DD */
  dataEntrada?: string;
  /** YYYY-MM-DD */
  dataEntrega?: string;
  /** Metros por hora que UMA boca produz deste produto. */
  metrosPorHoraPorBoca?: number;
  /** Horas de produção por dia. */
  horasPorDia?: number;
  /** Teto de horas de produção por programação. Padrão: 6. */
  horasMaximas?: number;
  /** O que o sistema aprendeu observando o PCP (tear preferido e ritmo de horas). */
  aprendizado?: PreferenciaAprendida;
  /** YYYY-MM-DD; só para testes. Padrão: hoje. */
  hoje?: string;
}

const paraUtc = (iso: string) => {
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d));
};
const isoHoje = () => {
  const h = new Date();
  return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`;
};
const dataBr = (iso: string) => iso.slice(0, 10).split('-').reverse().slice(0, 2).join('/');
const maiorData = (...datas: (string | undefined | null)[]) =>
  datas.filter((d): d is string => !!d && d.length >= 10).map(d => d.slice(0, 10)).sort().pop();

/** Dias úteis (segunda a sexta) de `inicio` (inclusive) até `fim` (exclusive). */
export function diasUteisEntre(inicio: string, fim: string): number {
  const fimUtc = paraUtc(fim).getTime();
  let dias = 0;
  for (let d = paraUtc(inicio); d.getTime() < fimUtc; d = new Date(d.getTime() + 86400000)) {
    const diaSemana = d.getUTCDay();
    if (diaSemana >= 1 && diaSemana <= 5) dias++;
  }
  return dias;
}

interface BocaComProduto {
  boca: number;
  /** Dia em que a boca fica livre para a reposição começar. */
  inicio: string;
  ultimaOrdem: OrdemProducao;
  mesmaCor: boolean;
  maiorSequencia: number;
}

function recomendarReposicao(
  referencia: string,
  largura: number,
  cor: string,
  corBorracha: string | undefined,
  metros: number,
  ordens: OrdemProducao[],
  teares: any[],
  opcoes: OpcoesRecomendacao
): RecomendacaoInteligente | null {
  const hoje = opcoes.hoje || isoHoje();
  const refAlvo = referencia.trim().toLowerCase();
  const ativa = (o: OrdemProducao) => o.status === 'EM PRODUÇÃO' || o.status === 'AGUARDANDO';

  const candidatos: { tear: any; bocas: BocaComProduto[]; libera: string; cargaTotal: number }[] = [];

  for (const tear of teares) {
    const idNumerico = typeof tear.id === 'string' ? parseInt(tear.id.replace(/\D/g, '')) : tear.id;
    const ativasNoTear = ordens.filter(o => (o.maquinaId === idNumerico || o.tearAtribuido === tear.id) && ativa(o));
    if (ativasNoTear.length === 0) continue;

    const porBoca = new Map<number, OrdemProducao[]>();
    for (const o of ativasNoTear) {
      if (!o.numeroBoca) continue;
      porBoca.set(o.numeroBoca, [...(porBoca.get(o.numeroBoca) || []), o]);
    }

    const bocas: BocaComProduto[] = [];
    porBoca.forEach((fila, boca) => {
      const temProduto = fila.some(o =>
        (o.referencia || '').trim().toLowerCase() === refAlvo && Number(o.largura) === Number(largura)
      );
      if (!temProduto) return;
      const ultimaOrdem = [...fila].sort((a, b) => (a.sequencia || 0) - (b.sequencia || 0))[fila.length - 1];
      const fimDaFila = maiorData(...fila.map(o => o.dataSaida));
      const corOk = calcularSimilaridadeCor(cor, ultimaOrdem.cor || '') >= 90;
      const borrachaOk = !corBorracha || !ultimaOrdem.corBorracha
        || calcularSimilaridadeCor(corBorracha, ultimaOrdem.corBorracha) >= 75;
      bocas.push({
        boca,
        inicio: maiorData(fimDaFila, opcoes.dataEntrada, hoje) || hoje,
        ultimaOrdem,
        mesmaCor: corOk && borrachaOk,
        maiorSequencia: Math.max(...fila.map(o => o.sequencia || 0)),
      });
    });
    if (bocas.length === 0) continue;

    // Bocas que liberam antes vêm primeiro; no empate, as que já estão na mesma cor.
    bocas.sort((a, b) => a.inicio.localeCompare(b.inicio) || Number(b.mesmaCor) - Number(a.mesmaCor) || a.boca - b.boca);
    candidatos.push({
      tear,
      bocas,
      libera: bocas[0].inicio,
      cargaTotal: ativasNoTear.reduce((soma, o) => soma + (o.metros || 0), 0),
    });
  }

  if (candidatos.length === 0) return null;

  // O tear preferido pelo PCP só decide quando dois teares liberam no mesmo dia:
  // a regra "libera antes" continua valendo primeiro.
  const idPreferido = opcoes.aprendizado?.tearPreferido?.maquinaId;
  const ehPreferido = (t: any) => {
    if (idPreferido === undefined) return 0;
    const id = typeof t.id === 'string' ? parseInt(t.id.replace(/\D/g, '')) : t.id;
    return id === idPreferido ? 1 : 0;
  };
  candidatos.sort((a, b) =>
    a.libera.localeCompare(b.libera)
    || ehPreferido(b.tear) - ehPreferido(a.tear)
    || b.bocas.filter(x => x.mesmaCor).length - a.bocas.filter(x => x.mesmaCor).length
    || a.cargaTotal - b.cargaTotal
  );
  const escolhido = candidatos[0];
  const nome = (t: any) => t?.nome || t?.id;

  // Quantas bocas para cumprir a entrega
  const velocidade = opcoes.metrosPorHoraPorBoca && opcoes.metrosPorHoraPorBoca > 0 ? opcoes.metrosPorHoraPorBoca : 16;
  const horasPorDia = opcoes.horasPorDia && opcoes.horasPorDia > 0 ? opcoes.horasPorDia : 12;
  let qtdBocas = 1;
  let prazoAtendido = true;
  let capacidade = 0;
  const motivoBocas: string[] = [];

  if (opcoes.dataEntrega) {
    prazoAtendido = false;
    qtdBocas = 0;
    for (const b of escolhido.bocas) {
      capacidade += diasUteisEntre(b.inicio, opcoes.dataEntrega) * horasPorDia * velocidade;
      qtdBocas++;
      if (capacidade >= metros) { prazoAtendido = true; break; }
    }
    if (prazoAtendido) {
      motivoBocas.push(
        `${qtdBocas} boca(s) bastam para produzir ${metros} m até ${dataBr(opcoes.dataEntrega)} (${velocidade} m/h por boca, ${horasPorDia} h por dia)`
      );
    } else {
      motivoBocas.push(
        `ATENÇÃO: mesmo usando as ${qtdBocas} boca(s) com o produto, cabem cerca de ${Math.round(capacidade)} m até ${dataBr(opcoes.dataEntrega)} — faltam ${Math.round(metros - capacidade)} m`
      );
    }
  }

  // Além do prazo, a produção deve ficar em até 6 horas (meta de 3 a 6 h):
  // usa mais bocas com o produto se for preciso.
  const faixa = calcularBocasPelaFaixaDeHoras(metros, velocidade, escolhido.bocas.length, opcoes.horasMaximas, opcoes.aprendizado?.horasAlvo);
  if (faixa.bocas > qtdBocas) qtdBocas = faixa.bocas;
  qtdBocas = Math.max(1, Math.min(qtdBocas, escolhido.bocas.length));
  const horasEstimadas = metros / (velocidade * qtdBocas);
  const horasForaDaFaixa = horasEstimadas > (opcoes.horasMaximas || HORAS_MAXIMAS_PADRAO) + 1e-9;
  if (horasForaDaFaixa) {
    motivoBocas.push(
      `ATENÇÃO: só ${escolhido.bocas.length} boca(s) deste tear estão com o produto; com elas a produção leva cerca de ${formatarHoras(horasEstimadas)} (acima das 6 h)`
    );
  } else {
    motivoBocas.push(
      `${qtdBocas} boca(s) para produzir ${metros} m em cerca de ${formatarHoras(horasEstimadas)} (meta: 3 a 6 h; ${velocidade} m/h por boca)`
    );
  }

  if (faixa.usouAlvo && !horasForaDaFaixa && opcoes.aprendizado?.horasAlvo) {
    motivoBocas.push(`Aprendido com o PCP: suas programações costumam ficar em cerca de ${formatarHoras(opcoes.aprendizado.horasAlvo)} (base: ${opcoes.aprendizado.baseDasHoras ?? 0} programações)`);
  }
  if (ehPreferido(escolhido.tear) && candidatos.length > 1 && candidatos[1].libera === escolhido.libera) {
    motivoBocas.push(`Aprendido com o PCP: entre teares que liberam no mesmo dia, você costuma usar o ${nome(escolhido.tear)} para ${referencia}`);
  }

  const usadas = escolhido.bocas.slice(0, Math.max(1, qtdBocas));
  const primeira = usadas[0];
  const motivo = `Reposição no ${nome(escolhido.tear)}: já está com ${referencia} ${largura}mm e é o que libera antes (${dataBr(escolhido.libera)})`;

  const motivosDetalhados = [
    motivo,
    ...motivoBocas,
    `Bocas com o produto neste tear: ${escolhido.bocas.map(b => `${b.boca} (livre em ${dataBr(b.inicio)}${b.mesmaCor ? '' : ', cor diferente'})`).join(', ')}`,
    ...candidatos.slice(1).map(c => `${nome(c.tear)} também serve, mas só libera em ${dataBr(c.libera)}`),
  ];
  if (usadas.some(b => !b.mesmaCor)) {
    motivosDetalhados.push(`Haverá troca de cor em: boca ${usadas.filter(b => !b.mesmaCor).map(b => b.boca).join(', ')}`);
  }

  return {
    tear: escolhido.tear,
    bocas: usadas.length,
    score: 50000,
    motivo,
    motivosDetalhados,
    filaProducao: true,
    sequenciaRecomendada: `Entra logo após a OP ${primeira.ultimaOrdem.op} na boca ${primeira.boca}`,
    ordemSimilar: primeira.ultimaOrdem,
    bocaSugerida: primeira.boca,
    sequenciaSugerida: primeira.maiorSequencia + 1,
    bocasRecomendadas: usadas.map(b => b.boca),
    bocasReposicao: escolhido.bocas.map(b => b.boca),
    prazoAtendido,
    horasEstimadas,
    horasForaDaFaixa,
    confianca: prazoAtendido && !horasForaDaFaixa ? 95 : 70,
  };
}
// ============================================================
// FAIXA DE HORAS DE PRODUÇÃO
// Uma programação deve levar de 3 a 6 horas. Em vez de sugerir 1 boca e
// deixar a produção com 25 horas, o sistema sugere a MENOR quantidade de
// bocas que traz a produção para até 6 horas.
//   horas = metros / (metros por hora de uma boca x quantidade de bocas)
// ============================================================
export const HORAS_MAXIMAS_PADRAO = 6;
export const HORAS_MINIMAS_PADRAO = 3;

export function calcularBocasPelaFaixaDeHoras(
  metros: number,
  metrosPorHoraPorBoca: number,
  bocasDoTear: number,
  horasMaximas: number = HORAS_MAXIMAS_PADRAO,
  /** Ritmo que o PCP costuma usar (aprendido). Sem ele, vale a menor quantidade de bocas. */
  horasAlvo?: number
): { bocas: number; horas: number; dentroDaFaixa: boolean; usouAlvo?: boolean } {
  const teto = horasMaximas && horasMaximas > 0 ? horasMaximas : HORAS_MAXIMAS_PADRAO;
  const limiteBocas = Math.max(1, Math.floor(bocasDoTear) || 1);
  if (!(metros > 0) || !(metrosPorHoraPorBoca > 0)) {
    return { bocas: 1, horas: 0, dentroDaFaixa: true };
  }
  // 1e-9 evita que erro de ponto flutuante peça uma boca a mais em contas exatas
  const necessarias = Math.max(1, Math.ceil(metros / (metrosPorHoraPorBoca * teto) - 1e-9));
  let bocas = Math.min(necessarias, limiteBocas);
  let usouAlvo = false;

  // Com um ritmo aprendido, procura a quantidade de bocas que deixa a produção
  // mais perto dele, sem sair da meta (nem acima do teto, nem abaixo de 3 horas).
  if (horasAlvo && horasAlvo > 0 && necessarias <= limiteBocas) {
    const alvo = Math.min(teto, Math.max(HORAS_MINIMAS_PADRAO, horasAlvo));
    const horasCom = (n: number) => metros / (metrosPorHoraPorBoca * n);
    let melhor = bocas;
    for (let n = bocas + 1; n <= limiteBocas; n++) {
      if (horasCom(n) < HORAS_MINIMAS_PADRAO - 1e-9) break;
      if (Math.abs(horasCom(n) - alvo) < Math.abs(horasCom(melhor) - alvo) - 1e-9) melhor = n;
    }
    usouAlvo = melhor !== bocas;
    bocas = melhor;
  }

  const horas = metros / (metrosPorHoraPorBoca * bocas);
  return { bocas, horas, dentroDaFaixa: horas <= teto + 1e-9, usouAlvo };
}

function formatarHoras(horas: number): string {
  const minutosTotais = Math.round(horas * 60);
  const h = Math.floor(minutosTotais / 60);
  const m = minutosTotais % 60;
  if (h === 0) return `${m} min`;
  return m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, '0')}`;
}