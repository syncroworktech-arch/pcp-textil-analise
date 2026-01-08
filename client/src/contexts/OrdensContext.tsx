import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';

export interface OrdemProducao {
  id: string;
  op: string;
  cliente: string;
  referencia: string;
  largura: number;
  cor: string;
  corBorracha?: string; // Cor da borracha para produtos EL
  metros: number;
  dataEntrega: string;
  tearAtribuido: string;
  bocasUtilizadas: number;
  tempoProducaoMinutos: number;
  status: 'AGUARDANDO' | 'EM PRODUÇÃO' | 'CONCLUÍDO' | 'CANCELADA';
  dataLancamento: string;
  observacoes: string;
  sequencia: number; // Ordem de execução na máquina
  dataEntrada: string; // Data de início da produção
  dataSaida: string; // Data de término da produção (calculada)
  numeroBoca: number; // Número da boca (1, 2, 3, ...)
  metrosPorHora: number; // Produtividade do produto em metros/hora
  tipoProducao: 'REPOSICAO' | 'MONTAGEM'; // Tipo de produção
  prioridade?: '1°' | '2°' | '3°' | '4°'; // Prioridade de montagem (apenas para MONTAGEM)
}

interface OrdensContextType {
  ordens: OrdemProducao[];
  adicionarOrdem: (ordem: Omit<OrdemProducao, 'id' | 'dataLancamento'>) => string;
  atualizarOrdem: (id: string, dados: Partial<OrdemProducao>) => void;
  removerOrdem: (id: string) => void;
  obterOrdensPorTear: (tearId: string) => OrdemProducao[];
  obterOrdensPorStatus: (status: OrdemProducao['status']) => OrdemProducao[];
  reordenarOrdensTear: (tearId: string, novaSequencia: string[]) => void;
  moverOrdemParaTear: (ordemId: string, novoTearId: string, novaSequencia: number) => void;
  limparOrdens: () => void;
}

const OrdensContext = createContext<OrdensContextType | undefined>(undefined);

const DADOS_PADRAO: OrdemProducao[] = [
  {
    id: 'ORD-001',
    op: '14960',
    cliente: 'USAFLEX',
    referencia: 'EL389',
    largura: 30,
    cor: 'TURMALINA',
    metros: 250,
    dataEntrega: '2026-01-12',
    tearAtribuido: 'TEAR-01',
    bocasUtilizadas: 1,
    tempoProducaoMinutos: 600,
    status: 'CONCLUÍDO',
    dataLancamento: '2025-12-11',
    observacoes: 'Revestida',
    sequencia: 1,
    dataEntrada: '2026-01-10',
    dataSaida: '2026-01-11',
    numeroBoca: 1,
    metrosPorHora: 16,
        tipoProducao: 'REPOSICAO',
  },
  {
    id: 'ORD-002',
    op: '14958',
    cliente: 'USAFLEX',
    referencia: 'EL389',
    largura: 30,
    cor: 'PRETO',
    metros: 300,
    dataEntrega: '2026-01-12',
    tearAtribuido: 'TEAR-01',
    bocasUtilizadas: 1,
    tempoProducaoMinutos: 720,
    status: 'EM PRODUÇÃO',
    dataLancamento: '2025-12-11',
    observacoes: 'Revestida',
    sequencia: 2,
    dataEntrada: '2026-01-11',
    dataSaida: '2026-01-12',
    numeroBoca: 1,
    metrosPorHora: 16,
        tipoProducao: 'REPOSICAO',
  },
  {
    id: 'ORD-003',
    op: '14959',
    cliente: 'USAFLEX',
    referencia: 'EL389',
    largura: 30,
    cor: 'SIENNA',
    metros: 140,
    dataEntrega: '2026-01-12',
    tearAtribuido: 'TEAR-01',
    bocasUtilizadas: 1,
    tempoProducaoMinutos: 336,
    status: 'EM PRODUÇÃO',
    dataLancamento: '2025-12-11',
    observacoes: 'Revestida',
    sequencia: 3,
    dataEntrada: '2026-01-11',
    dataSaida: '2026-01-12',
    numeroBoca: 1,
    metrosPorHora: 16,
        tipoProducao: 'REPOSICAO',
  },
];

export function OrdensProvider({ children }: { children: React.ReactNode }) {
  const [ordens, setOrdens] = useState<OrdemProducao[]>(() => {
    // Carregar ordens do localStorage ao inicializar
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('ordens-pcp');
        if (stored) {
          return JSON.parse(stored);
        }
      } catch (e) {
        console.error('Erro ao carregar ordens do localStorage', e);
      }
    }
    return DADOS_PADRAO;
  });

  // Sincronizar ordens com localStorage sempre que mudam
  useEffect(() => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('ordens-pcp', JSON.stringify(ordens));
    }
  }, [ordens]);

  const adicionarOrdem = useCallback((ordem: Omit<OrdemProducao, 'id' | 'dataLancamento'>) => {
    const novoId = `ORD-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const novaOrdem: OrdemProducao = {
      ...ordem,
      id: novoId,
      dataLancamento: new Date().toISOString().split('T')[0],
    };
    
    setOrdens((prev) => [...prev, novaOrdem]);
    return novoId;
  }, []);

  const atualizarOrdem = useCallback((id: string, dados: Partial<OrdemProducao>) => {
    setOrdens((prev) =>
      prev.map((ordem) =>
        ordem.id === id ? { ...ordem, ...dados } : ordem
      )
    );
  }, []);

  const removerOrdem = useCallback((id: string) => {
    setOrdens((prev) => prev.filter((ordem) => ordem.id !== id));
  }, []);

  const obterOrdensPorTear = useCallback((tearId: string) => {
    return ordens
      .filter((ordem) => ordem.tearAtribuido === tearId)
      .sort((a, b) => a.sequencia - b.sequencia);
  }, [ordens]);

  const obterOrdensPorStatus = useCallback((status: OrdemProducao['status']) => {
    return ordens.filter((ordem) => ordem.status === status);
  }, [ordens]);

  const reordenarOrdensTear = useCallback((tearId: string, novaSequencia: string[]) => {
    setOrdens((prev) =>
      prev.map((ordem) => {
        if (ordem.tearAtribuido === tearId) {
          const novaPos = novaSequencia.indexOf(ordem.id);
          return { ...ordem, sequencia: novaPos + 1 };
        }
        return ordem;
      })
    );
  }, []);

  const moverOrdemParaTear = useCallback((ordemId: string, novoTearId: string, novaSequencia: number) => {
    setOrdens((prev) => {
      // Atualizar sequência das ordens no tear antigo
      const ordemAtual = prev.find((o) => o.id === ordemId);
      if (!ordemAtual) return prev;

      const tearAntigo = ordemAtual.tearAtribuido;
      
      return prev.map((ordem) => {
        // Se é a ordem sendo movida
        if (ordem.id === ordemId) {
          return { ...ordem, tearAtribuido: novoTearId, sequencia: novaSequencia };
        }
        
        // Se está no tear antigo e tem sequência >= da ordem movida, decrementar
        if (ordem.tearAtribuido === tearAntigo && ordem.sequencia > ordemAtual.sequencia) {
          return { ...ordem, sequencia: ordem.sequencia - 1 };
        }
        
        // Se está no novo tear e tem sequência >= da nova posição, incrementar
        if (ordem.tearAtribuido === novoTearId && ordem.sequencia >= novaSequencia) {
          return { ...ordem, sequencia: ordem.sequencia + 1 };
        }
        
        return ordem;
      });
    });
  }, []);

  const limparOrdens = useCallback(() => {
    setOrdens([]);
  }, []);

  const value: OrdensContextType = {
    ordens,
    adicionarOrdem,
    atualizarOrdem,
    removerOrdem,
    obterOrdensPorTear,
    obterOrdensPorStatus,
    reordenarOrdensTear,
    moverOrdemParaTear,
    limparOrdens,
  };

  return (
    <OrdensContext.Provider value={value}>
      {children}
    </OrdensContext.Provider>
  );
}

export function useOrdens() {
  const context = useContext(OrdensContext);
  if (!context) {
    throw new Error('useOrdens deve ser usado dentro de OrdensProvider');
  }
  return context;
}
