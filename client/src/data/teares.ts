/**
 * Banco de dados completo de teares da Geração Têxtil
 * Baseado na análise da planilha de programação
 */

export interface Tear {
  id: string;
  numero: number;
  tipo: string; // Tear chinesa, Tear Ivasa, Jacquard, RAMA, URDIDEIRA, REVISADEIRA, CIRCULAR, TRANÇADEIRA, OUTROS
  bocas: number;
  larguraMaxima: number;
  alimentador: 'COM' | 'SEM';
  produtosCompatíveis: string[];
  velocidadeMedia: number; // metros por hora
  status: 'ATIVO' | 'INATIVO' | 'MANUTENÇÃO';
  descricao: string;
}

export interface Produto {
  referencia: string;
  nome: string;
  tipo: 'ELÁSTICO' | 'PLÁSTICO' | 'TRANÇADO' | 'FITA' | 'VIÉS';
  larguras: number[]; // em mm
  cores: string[];
  velocidadeProducao: number; // metros por hora
  clientes: string[];
}

// ============================================================
// DADOS LEGADOS - DESATIVADOS
// Sistema agora usa banco de dados via tRPC (maquinas.listar)
// Mantido apenas para referência histórica
// ============================================================

/*
// Banco de dados de teares (LEGADO - NÃO USADO)
export const teares: Record<string, Tear> = {
  'TEAR-01': {
    id: 'TEAR-01',
    numero: 1,
    tipo: 'CHINESA',
    bocas: 6,
    larguraMaxima: 55,
    alimentador: 'COM',
    produtosCompatíveis: ['EL389', 'EL016', 'EL017', 'EL239'],
    velocidadeMedia: 25,
    status: 'ATIVO',
    descricao: 'Chinesa 6 bocas até 55mm com alimentador de borracha',
  },
  'TEAR-02': {
    id: 'TEAR-02',
    numero: 2,
    tipo: 'CHINESA',
    bocas: 8,
    larguraMaxima: 45,
    alimentador: 'COM',
    produtosCompatíveis: ['EL239', 'EL389', 'EL016'],
    velocidadeMedia: 30,
    status: 'ATIVO',
    descricao: 'Chinesa 8 bocas até 45mm com alimentador de borracha',
  },
  'TEAR-03': {
    id: 'TEAR-03',
    numero: 3,
    tipo: 'IVASA',
    bocas: 8,
    larguraMaxima: 35,
    alimentador: 'SEM',
    produtosCompatíveis: ['EL373', 'PL024', 'EL257'],
    velocidadeMedia: 28,
    status: 'ATIVO',
    descricao: 'Ivasa 8 bocas 35mm sem alimentador de borracha',
  },
  'TEAR-04': {
    id: 'TEAR-04',
    numero: 4,
    tipo: 'IVASA',
    bocas: 6,
    larguraMaxima: 45,
    alimentador: 'COM',
    produtosCompatíveis: ['EL373', 'EL389', 'EL257'],
    velocidadeMedia: 26,
    status: 'ATIVO',
    descricao: 'Ivasa 6 bocas até 45mm com alimentador de borracha',
  },
  'TEAR-05': {
    id: 'TEAR-05',
    numero: 5,
    tipo: 'IVASA',
    bocas: 8,
    larguraMaxima: 35,
    alimentador: 'SEM',
    produtosCompatíveis: ['PL024', 'EL373', 'EL389'],
    velocidadeMedia: 27,
    status: 'ATIVO',
    descricao: 'Ivasa 8 bocas até 35mm sem alimentador de borracha',
  },
  'TEAR-06': {
    id: 'TEAR-06',
    numero: 6,
    tipo: 'CHINESA',
    bocas: 10,
    larguraMaxima: 27,
    alimentador: 'COM',
    produtosCompatíveis: ['ELBI082', 'EL016', 'EL017'],
    velocidadeMedia: 32,
    status: 'ATIVO',
    descricao: 'Chinesa 10 bocas até 27mm com alimentador de borracha',
  },
  'TEAR-07': {
    id: 'TEAR-07',
    numero: 7,
    tipo: 'CHINESA',
    bocas: 10,
    larguraMaxima: 27,
    alimentador: 'COM',
    produtosCompatíveis: ['ELBI082', 'EL016', 'EL017'],
    velocidadeMedia: 32,
    status: 'ATIVO',
    descricao: 'Chinesa 10 bocas até 27mm com alimentador de borracha',
  },
  'TEAR-08': {
    id: 'TEAR-08',
    numero: 8,
    tipo: 'CHINESA',
    bocas: 6,
    larguraMaxima: 55,
    alimentador: 'COM',
    produtosCompatíveis: ['EL017', 'EL016', 'EL389'],
    velocidadeMedia: 25,
    status: 'ATIVO',
    descricao: 'Chinesa 6 bocas até 55mm com alimentador de borracha',
  },
  'TEAR-09': {
    id: 'TEAR-09',
    numero: 9,
    tipo: 'CHINESA',
    bocas: 8,
    larguraMaxima: 35,
    alimentador: 'COM',
    produtosCompatíveis: ['EL389', 'EL016', 'EL017'],
    velocidadeMedia: 28,
    status: 'ATIVO',
    descricao: 'Chinesa 8 bocas até 35mm com alimentador de borracha',
  },
  'TEAR-10': {
    id: 'TEAR-10',
    numero: 10,
    tipo: 'CHINESA',
    bocas: 6,
    larguraMaxima: 55,
    alimentador: 'COM',
    produtosCompatíveis: ['EL257', 'EL389', 'EL016'],
    velocidadeMedia: 25,
    status: 'ATIVO',
    descricao: 'Chinesa 6 bocas até 55mm com alimentador de borracha',
  },
  'TEAR-11': {
    id: 'TEAR-11',
    numero: 11,
    tipo: 'IVASA',
    bocas: 2,
    larguraMaxima: 190,
    alimentador: 'COM',
    produtosCompatíveis: ['PL024', 'FITA', 'VIÉS'],
    velocidadeMedia: 20,
    status: 'ATIVO',
    descricao: 'Ivasa 2 bocas até 190mm com alimentador de borracha',
  },
  'TEAR-12': {
    id: 'TEAR-12',
    numero: 12,
    tipo: 'CHINESA',
    bocas: 4,
    larguraMaxima: 95,
    alimentador: 'COM',
    produtosCompatíveis: ['EL016', 'EL017', 'EL389'],
    velocidadeMedia: 22,
    status: 'ATIVO',
    descricao: 'Chinesa 4 bocas até 95mm com alimentador de borracha',
  },
  'TEAR-13': {
    id: 'TEAR-13',
    numero: 13,
    tipo: 'CHINESA',
    bocas: 6,
    larguraMaxima: 55,
    alimentador: 'COM',
    produtosCompatíveis: ['EL017', 'EL190', 'EL016'],
    velocidadeMedia: 25,
    status: 'ATIVO',
    descricao: 'Chinesa 6 bocas até 55mm com alimentador de borracha',
  },
  'TEAR-14': {
    id: 'TEAR-14',
    numero: 14,
    tipo: 'CHINESA',
    bocas: 10,
    larguraMaxima: 27,
    alimentador: 'COM',
    produtosCompatíveis: ['ELBI082', 'EL016', 'EL017'],
    velocidadeMedia: 32,
    status: 'ATIVO',
    descricao: 'Chinesa 10 bocas até 27mm com alimentador de borracha',
  },
  'TEAR-15': {
    id: 'TEAR-15',
    numero: 15,
    tipo: 'IVASA',
    bocas: 2,
    larguraMaxima: 190,
    alimentador: 'COM',
    produtosCompatíveis: ['PL024', 'FITA', 'VIÉS'],
    velocidadeMedia: 20,
    status: 'ATIVO',
    descricao: 'Ivasa 2 bocas até 190mm com alimentador de borracha',
  },
  'TEAR-16': {
    id: 'TEAR-16',
    numero: 16,
    tipo: 'IVASA',
    bocas: 2,
    larguraMaxima: 190,
    alimentador: 'COM',
    produtosCompatíveis: ['EL016', 'PL024', 'FITA'],
    velocidadeMedia: 20,
    status: 'ATIVO',
    descricao: 'Ivasa 2 bocas até 190mm com alimentador de borracha',
  },
};
*/

// Banco de dados de produtos
export const produtos: Record<string, Produto> = {
  'EL389': {
    referencia: 'EL389',
    nome: 'Elástico Revestido 30mm',
    tipo: 'ELÁSTICO',
    larguras: [30],
    cores: ['TURMALINA', 'PRETO', 'SIENNA', 'BAUNILHA', 'BRANCO', 'WHISKY', 'BLUSH'],
    velocidadeProducao: 25,
    clientes: ['USAFLEX'],
  },
  'EL239': {
    referencia: 'EL239',
    nome: 'Elástico Revestido 30mm',
    tipo: 'ELÁSTICO',
    larguras: [30],
    cores: ['WHISKY', 'BLUSH', 'TURMALINA', 'OCEANO', 'CAFÉ', 'PRETO'],
    velocidadeProducao: 28,
    clientes: ['USAFLEX'],
  },
  'EL373': {
    referencia: 'EL373',
    nome: 'Elástico 7mm',
    tipo: 'ELÁSTICO',
    larguras: [7],
    cores: ['PRATA', 'BRANCO', 'VELHO'],
    velocidadeProducao: 30,
    clientes: ['CALÇADOS HOFFLES'],
  },
  'EL257': {
    referencia: 'EL257',
    nome: 'Elástico 7mm',
    tipo: 'ELÁSTICO',
    larguras: [7],
    cores: ['OLIVA', 'TWIGGY', 'KARNAK', 'PRAIA', 'ARGILA', 'BRANCO', 'PRETO', 'TAN'],
    velocidadeProducao: 28,
    clientes: ['CALÇADOS D\'HOFF'],
  },
  'EL016': {
    referencia: 'EL016',
    nome: 'Elástico Revestido',
    tipo: 'ELÁSTICO',
    larguras: [40, 70, 90, 100],
    cores: ['FULVO', 'CAMOMILA', 'PRETO', 'BRANCO'],
    velocidadeProducao: 22,
    clientes: ['USAFLEX', 'INNOVAT'],
  },
  'EL017': {
    referencia: 'EL017',
    nome: 'Elástico Revestido',
    tipo: 'ELÁSTICO',
    larguras: [18, 40],
    cores: ['PRETO', 'BRANCO'],
    velocidadeProducao: 24,
    clientes: ['A.GRINGS'],
  },
  'ELBI082': {
    referencia: 'ELBI082',
    nome: 'Elástico Beira Rio',
    tipo: 'ELÁSTICO',
    larguras: [9, 17],
    cores: ['PRAIA', 'PRETO'],
    velocidadeProducao: 32,
    clientes: ['BEIRA RIO'],
  },
  'EL190': {
    referencia: 'EL190',
    nome: 'Elástico Dettaglio',
    tipo: 'ELÁSTICO',
    larguras: [35],
    cores: ['MARROM', 'OCEANO', 'PRETO', 'CAMOMILA'],
    velocidadeProducao: 26,
    clientes: ['DETTAGLIO'],
  },
  'PL024': {
    referencia: 'PL024',
    nome: 'Plástico Rizllep',
    tipo: 'PLÁSTICO',
    larguras: [10, 15],
    cores: ['HORTENCIA', 'PRETO'],
    velocidadeProducao: 24,
    clientes: ['RIZLLEP'],
  },
  'TRE08': {
    referencia: 'TRE08',
    nome: 'Trançado 3mm',
    tipo: 'TRANÇADO',
    larguras: [3],
    cores: ['CHAMPAGNE'],
    velocidadeProducao: 18,
    clientes: ['HOFFLES'],
  },
};

// Funções legadas - agora retornam vazios pois dados vêm do banco via tRPC
export function getTearById(id: string): Tear | undefined {
  // Dados agora vêm do banco de dados via tRPC (maquinas.listar)
  return undefined;
}

export function getProdutoByRef(ref: string): Produto | undefined {
  return produtos[ref];
}

export function getTodosTeares(): Tear[] {
  // Dados agora vêm do banco de dados via tRPC (maquinas.listar)
  return [];
}

export function getTearesCompatíveis(
  referencia: string,
  largura: number,
  color: string
): Tear[] {
  const produto = getProdutoByRef(referencia);
  if (!produto) return [];

  return getTodosTeares().filter(
    (tear) =>
      tear.produtosCompatíveis.includes(referencia) &&
      tear.larguraMaxima >= largura &&
      tear.status === 'ATIVO'
  );
}

export function calcularTempoProducao(
  metros: number,
  referencia: string,
  bocasUtilizadas: number
): number {
  const produto = getProdutoByRef(referencia);
  if (!produto) return 0;

  // Tempo total = metros / (velocidade * bocas)
  const tempoHoras = metros / (produto.velocidadeProducao * bocasUtilizadas);
  return Math.ceil(tempoHoras * 60); // retorna em minutos
}

export function recomendarTear(
  referencia: string,
  largura: number,
  cor: string,
  metros: number,
  dataEntrega: Date,
  teareOcupados: string[] = []
): { tear: Tear; bocasRecomendadas: number; tempoMinutos: number } | null {
  const compatíveis = getTearesCompatíveis(referencia, largura, cor);
  const disponíveis = compatíveis.filter((t) => !teareOcupados.includes(t.id));

  if (disponíveis.length === 0) return null;

  // Priorizar tear com mais bocas disponíveis para maior velocidade
  const melhorTear = disponíveis.reduce((prev, current) =>
    current.bocas > prev.bocas ? current : prev
  );

  // Calcular bocas necessárias
  const bocasRecomendadas = Math.min(
    melhorTear.bocas,
    Math.max(1, Math.ceil(metros / 500))
  );

  const tempoMinutos = calcularTempoProducao(metros, referencia, bocasRecomendadas);

  return {
    tear: melhorTear,
    bocasRecomendadas,
    tempoMinutos,
  };
}
