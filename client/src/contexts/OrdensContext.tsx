import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { trpc } from '@/lib/trpc';
import { toast } from 'sonner';
import { useAuth } from '@/_core/hooks/useAuth';

export interface OrdemProducao {
  id: number | string; // number do banco, string para compatibilidade temporária
  op: string;
  cliente: string;
  referencia: string;
  largura: number;
  cor: string;
  corBorracha?: string;
  metros: number;
  dataEntrega: string;
  tearAtribuido: string; // maquinaId convertido para string TEAR-XX
  maquinaId?: number; // Opcional, será calculado a partir de tearAtribuido se não fornecido
  bocasUtilizadas: number;
  tempoProducaoMinutos: number;
  status: 'AGUARDANDO' | 'EM PRODUÇÃO' | 'CONCLUÍDO' | 'CANCELADA' | 'FINALIZADO' | 'PAUSADO';
  dataLancamento: string;
  dataUltimaAlteracao?: string;
  observacoes: string;
  sequencia: number;
  dataEntrada: string;
  dataSaida: string;
  numeroBoca: number;
  metrosPorHora: number;
  tipoProducao: 'REPOSICAO' | 'MONTAGEM';
  prioridade?: '1°' | '2°' | '3°' | '4°';
  /** Instruções escritas na Nova Ordem para a IA distribuir as bocas. */
  instrucoesProgramacao?: string;
}

interface OrdensContextType {
  ordens: OrdemProducao[];
  carregando: boolean;
  adicionarOrdem: (ordem: Omit<OrdemProducao, 'id' | 'dataLancamento'>) => Promise<number | string | null>;
  atualizarOrdem: (id: number | string, dados: Partial<OrdemProducao>) => void;
  removerOrdem: (id: number | string) => void;
  obterOrdensPorTear: (tearId: string) => OrdemProducao[];
  obterOrdensPorStatus: (status: OrdemProducao['status']) => OrdemProducao[];
  reordenarOrdensTear: (tearId: string, novaSequencia: (number | string)[]) => void;
  moverOrdemParaTear: (ordemId: number | string, novoTearId: string, novaSequencia: number) => void;
  limparOrdens: () => void;
  recarregarOrdens: () => void;
  buscarOrdensSimilares: (referencia: string, corBorracha?: string) => Promise<OrdemProducao[]>;
}

const OrdensContext = createContext<OrdensContextType | undefined>(undefined);

// Converter maquinaId para tearAtribuido (ex: 1 -> "TEAR-01")
function maquinaIdParaTear(maquinaId: number): string {
  return `TEAR-${String(maquinaId).padStart(2, '0')}`;
}

// Converter tearAtribuido para maquinaId (ex: "TEAR-01" -> 1)
function tearParaMaquinaId(tear: string): number {
  const match = tear.match(/TEAR-(\d+)/);
  return match ? parseInt(match[1]) : 1;
}

// Converter data do banco para string local
function formatarDataBanco(data: Date | string | null): string {
  if (!data) {
    const hoje = new Date();
    const ano = hoje.getFullYear();
    const mes = String(hoje.getMonth() + 1).padStart(2, '0');
    const dia = String(hoje.getDate()).padStart(2, '0');
    return `${ano}-${mes}-${dia}`;
  }
  if (typeof data === 'string') {
    // Se já é string, extrair apenas a parte da data YYYY-MM-DD
    return data.split('T')[0];
  }

  // IMPORTANTE: Banco retorna DATE como Date("2026-02-13") = UTC midnight
  // Usar getUTC* para preservar a data original do banco sem conversão de timezone
  const ano = data.getUTCFullYear();
  const mes = String(data.getUTCMonth() + 1).padStart(2, '0');
  const dia = String(data.getUTCDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

export function OrdensProvider({ children }: { children: React.ReactNode }) {
  const [ordens, setOrdens] = useState<OrdemProducao[]>([]);
  const [carregando, setCarregando] = useState(true);

  // tRPC hooks
  const utils = trpc.useUtils();
  // Só busca as ordens com o usuário logado (nas páginas públicas, como o login, não há sessão)
  const { isAuthenticated } = useAuth();
  const { data: ordensDb, isLoading, refetch } = trpc.ordens.listar.useQuery(undefined, {
    enabled: isAuthenticated,
    refetchInterval: isAuthenticated ? 2500 : false,
  });

  const criarOrdemMutation = trpc.ordens.criar.useMutation({
    onSuccess: () => {
      utils.ordens.listar.invalidate();
    },
    onError: (error) => {
      toast.error(`Erro ao criar ordem: ${error.message}`);
    }
  });

  const atualizarOrdemMutation = trpc.ordens.atualizar.useMutation({
    onSuccess: (data: any) => {
      utils.ordens.listar.invalidate();
      if (data && data.maquinaFicouVazia) {
        toast.warning('⚠️ Atenção: Máquina Ociosa!', {
          description: 'A máquina perdeu sua última ordem e uma Parada Automática (Motivo: Aguardando OP / Setup) foi registrada.',
          action: {
            label: "Painel OEE",
            onClick: () => window.location.href = '/paradas'
          },
          duration: 10000,
          className: "border border-amber-500/50 bg-amber-950/90 text-amber-50 shadow-sm shadow-amber-900/10 backdrop-blur-md",
          descriptionClassName: "text-amber-200/90 font-medium text-sm mt-1.5",
          actionButtonStyle: {
            backgroundColor: "#d97706",
            color: "#ffffff",
            fontWeight: "bold",
            border: "none"
          }
        });
      }
    },
    onError: (error) => {
      toast.error(`Erro ao atualizar ordem: ${error.message}`);
    }
  });

  const removerOrdemMutation = trpc.ordens.remover.useMutation({
    onSuccess: (data: any) => {
      utils.ordens.listar.invalidate();
      toast.success('Ordem removida');

      if (data && data.maquinaFicouVazia) {
        toast.warning('⚠️ Atenção: Máquina Ociosa!', {
          description: 'A máquina perdeu sua última ordem e uma Parada Automática (Motivo: Aguardando OP / Setup) foi registrada.',
          action: {
            label: "Painel OEE",
            onClick: () => window.location.href = '/paradas'
          },
          duration: 10000,
          className: "border border-amber-500/50 bg-amber-950/90 text-amber-50 shadow-sm shadow-amber-900/10 backdrop-blur-md",
          descriptionClassName: "text-amber-200/90 font-medium text-sm mt-1.5",
          actionButtonStyle: {
            backgroundColor: "#d97706",
            color: "#ffffff",
            fontWeight: "bold",
            border: "none"
          }
        });
      }
    },
    onError: (error) => {
      toast.error(`Erro ao remover ordem: ${error.message}`);
    }
  });

  const reordenarLoteMutation = trpc.ordens.reordenarLote.useMutation({
    onSuccess: () => {
      utils.ordens.listar.invalidate();
    },
    onError: (error) => {
      toast.error(`Erro ao reordenar: ${error.message}`);
    }
  });

  const buscarSimilaresMutation = trpc.ordens.buscarSimilares.useQuery(
    { referencia: '', corBorracha: '' },
    { enabled: false }
  );

  // Sincronizar ordens do banco com estado local
  useEffect(() => {
    if (ordensDb) {
      const ordensConvertidas: OrdemProducao[] = ordensDb.map((o: any) => ({
        id: o.id,
        op: o.op,
        cliente: o.cliente || '',
        referencia: o.referencia || '',
        largura: parseFloat(o.largura) || 0,
        cor: o.cor || '',
        corBorracha: o.corBorracha || '',
        metros: o.metros || 0,
        dataEntrega: formatarDataBanco(o.dataEntrega),
        tearAtribuido: maquinaIdParaTear(o.maquinaId),
        maquinaId: o.maquinaId,
        bocasUtilizadas: o.bocasUtilizadas || 1,
        tempoProducaoMinutos: Math.round(((o.metros || 0) / (o.metrosPorHora || 16)) * 60),
        status: o.status as OrdemProducao['status'],
        dataLancamento: formatarDataBanco(o.createdAt),
        dataUltimaAlteracao: o.updatedAt ? new Date(o.updatedAt).toLocaleString('pt-BR') : undefined,
        observacoes: o.observacoes || '',
        sequencia: o.sequencia || 0,
        dataEntrada: formatarDataBanco(o.dataEntrada),
        dataSaida: formatarDataBanco(o.dataSaida),
        numeroBoca: o.boca || 1,
        metrosPorHora: o.metrosPorHora || 16,
        tipoProducao: (o.tipoProducao || 'REPOSICAO') as OrdemProducao['tipoProducao'],
      }));
      setOrdens(ordensConvertidas);
      setCarregando(false);
    }
  }, [ordensDb]);

  useEffect(() => {
    setCarregando(isLoading);
  }, [isLoading]);

  const adicionarOrdem = useCallback(async (ordem: Omit<OrdemProducao, 'id' | 'dataLancamento'>): Promise<number | string | null> => {
    try {
      const maquinaId = ordem.maquinaId || tearParaMaquinaId(ordem.tearAtribuido);

      console.log('[DEBUG adicionarOrdem] Datas recebidas:', {
        dataEntrada: ordem.dataEntrada,
        dataSaida: ordem.dataSaida,
        dataEntrega: ordem.dataEntrega
      });

      const criada: any = await criarOrdemMutation.mutateAsync({
        maquinaId,
        op: ordem.op,
        boca: ordem.numeroBoca,
        bocasUtilizadas: ordem.bocasUtilizadas,
        cliente: ordem.cliente,
        referencia: ordem.referencia,
        largura: String(ordem.largura),
        cor: ordem.cor,
        corBorracha: ordem.corBorracha,
        metros: ordem.metros,
        metrosPorHora: ordem.metrosPorHora,
        dataEntrada: ordem.dataEntrada,
        dataSaida: ordem.dataSaida,
        dataEntrega: ordem.dataEntrega,
        status: ordem.status,
        tipoProducao: ordem.tipoProducao,
        sequencia: ordem.sequencia,
        observacoes: ordem.observacoes,
        instrucoesProgramacao: ordem.instrucoesProgramacao,
        prioridade: ordem.prioridade,
      });

      toast.success('Ordem criada com sucesso');
      // O servidor devolve [{ id }] da ordem criada
      const idCriado = Array.isArray(criada) ? criada[0]?.id : criada?.id;
      return typeof idCriado === 'number' ? idCriado : null;
    } catch (error) {
      console.error('Erro ao adicionar ordem:', error);
      return null;
    }
  }, [criarOrdemMutation]);

  const atualizarOrdem = useCallback((id: number | string, dados: Partial<OrdemProducao>) => {
    // Atualizar estado local imediatamente para feedback visual
    setOrdens((prev) =>
      prev.map((ordem) =>
        ordem.id === id ? {
          ...ordem,
          ...dados,
          dataUltimaAlteracao: new Date().toLocaleString('pt-BR')
        } : ordem
      )
    );

    // Preparar dados para o banco - converter id para number se necessário
    const idNumerico = typeof id === 'string' ? parseInt(id) : id;
    if (isNaN(idNumerico)) return; // ID inválido, não salvar

    const dadosBanco: any = { id: idNumerico };

    if (dados.maquinaId !== undefined) dadosBanco.maquinaId = dados.maquinaId;
    if (dados.tearAtribuido !== undefined) dadosBanco.maquinaId = tearParaMaquinaId(dados.tearAtribuido);
    if (dados.numeroBoca !== undefined) dadosBanco.boca = dados.numeroBoca;
    if (dados.bocasUtilizadas !== undefined) dadosBanco.bocasUtilizadas = dados.bocasUtilizadas;
    if (dados.op !== undefined) dadosBanco.op = dados.op;
    if (dados.cliente !== undefined) dadosBanco.cliente = dados.cliente;
    if (dados.referencia !== undefined) dadosBanco.referencia = dados.referencia;
    if (dados.largura !== undefined) dadosBanco.largura = String(dados.largura);
    if (dados.cor !== undefined) dadosBanco.cor = dados.cor;
    if (dados.corBorracha !== undefined) dadosBanco.corBorracha = dados.corBorracha;
    if (dados.metros !== undefined) dadosBanco.metros = dados.metros;
    if (dados.metrosPorHora !== undefined) dadosBanco.metrosPorHora = dados.metrosPorHora;
    if (dados.dataEntrada !== undefined) {
      // Enviar como string YYYY-MM-DD (backend espera string agora)
      dadosBanco.dataEntrada = typeof dados.dataEntrada === 'string' ? dados.dataEntrada : String(dados.dataEntrada).split('T')[0];
    }
    if (dados.dataSaida !== undefined) {
      dadosBanco.dataSaida = typeof dados.dataSaida === 'string' ? dados.dataSaida : String(dados.dataSaida).split('T')[0];
    }
    if (dados.dataEntrega !== undefined) {
      dadosBanco.dataEntrega = typeof dados.dataEntrega === 'string' ? dados.dataEntrega : String(dados.dataEntrega).split('T')[0];
    }
    if (dados.status !== undefined) dadosBanco.status = dados.status;
    if (dados.tipoProducao !== undefined) dadosBanco.tipoProducao = dados.tipoProducao;
    if (dados.sequencia !== undefined) dadosBanco.sequencia = dados.sequencia;
    if (dados.observacoes !== undefined) dadosBanco.observacoes = dados.observacoes;

    // Enviar para o banco
    atualizarOrdemMutation.mutate(dadosBanco);
  }, [atualizarOrdemMutation]);

  const removerOrdem = useCallback((id: number | string) => {
    // Remover do estado local imediatamente
    setOrdens((prev) => prev.filter((ordem) => ordem.id !== id));

    // Remover do banco - converter id para number se necessário
    const idNumerico = typeof id === 'string' ? parseInt(id) : id;
    if (!isNaN(idNumerico)) {
      removerOrdemMutation.mutate({ id: idNumerico });
    }
  }, [removerOrdemMutation]);

  const obterOrdensPorTear = useCallback((tearId: string) => {
    return ordens
      .filter((ordem) => ordem.tearAtribuido === tearId)
      .sort((a, b) => a.sequencia - b.sequencia);
  }, [ordens]);

  const obterOrdensPorStatus = useCallback((status: OrdemProducao['status']) => {
    return ordens.filter((ordem) => ordem.status === status);
  }, [ordens]);

  const reordenarOrdensTear = useCallback((tearId: string, novaSequencia: (number | string)[]) => {
    const itensParaAtualizar: { id: number; sequencia: number }[] = [];
    
    setOrdens((prev) => {
      const novasOrdens = prev.map((ordem) => {
        if (ordem.tearAtribuido === tearId) {
          const novaPos = novaSequencia.indexOf(ordem.id);
          if (novaPos !== -1) {
            const idNum = typeof ordem.id === 'string' ? parseInt(ordem.id) : ordem.id;
            if (!isNaN(idNum)) {
              itensParaAtualizar.push({ id: idNum, sequencia: novaPos + 1 });
            }
            return { ...ordem, sequencia: novaPos + 1 };
          }
        }
        return ordem;
      });
      return novasOrdens;
    });

    if (itensParaAtualizar.length > 0) {
      reordenarLoteMutation.mutate(itensParaAtualizar);
    }
  }, [reordenarLoteMutation]);

  const moverOrdemParaTear = useCallback((ordemId: number | string, novoTearId: string, novaSequencia: number) => {
    const itensParaAtualizar: { id: number; sequencia: number; maquinaId?: number }[] = [];

    setOrdens((prev) => {
      const ordemAtual = prev.find((o) => o.id === ordemId);
      if (!ordemAtual) return prev;

      const tearAntigo = ordemAtual.tearAtribuido;
      const novoMaquinaId = tearParaMaquinaId(novoTearId);

      const aSeremAtualizadas = prev.map((ordem) => {
        if (ordem.id === ordemId) {
          const idNum = typeof ordemId === 'string' ? parseInt(ordemId) : ordemId;
          if (!isNaN(idNum)) {
            itensParaAtualizar.push({ id: idNum, sequencia: novaSequencia, maquinaId: novoMaquinaId });
          }
          return {
            ...ordem,
            tearAtribuido: novoTearId,
            maquinaId: novoMaquinaId,
            sequencia: novaSequencia
          };
        }

        if (ordem.tearAtribuido === tearAntigo && ordem.sequencia > ordemAtual.sequencia) {
          const idNum2 = typeof ordem.id === 'string' ? parseInt(ordem.id) : ordem.id;
          if (!isNaN(idNum2)) {
            itensParaAtualizar.push({ id: idNum2, sequencia: ordem.sequencia - 1 });
          }
          return { ...ordem, sequencia: ordem.sequencia - 1 };
        }

        if (ordem.tearAtribuido === novoTearId && ordem.sequencia >= novaSequencia) {
          const idNum3 = typeof ordem.id === 'string' ? parseInt(ordem.id) : ordem.id;
          if (!isNaN(idNum3)) {
            itensParaAtualizar.push({ id: idNum3, sequencia: ordem.sequencia + 1 });
          }
          return { ...ordem, sequencia: ordem.sequencia + 1 };
        }

        return ordem;
      });

      return aSeremAtualizadas;
    });

    if (itensParaAtualizar.length > 0) {
      reordenarLoteMutation.mutate(itensParaAtualizar);
    }
  }, [reordenarLoteMutation]);

  const limparOrdens = useCallback(() => {
    // Remover todas as ordens do banco
    ordens.forEach((ordem) => {
      const idNum = typeof ordem.id === 'string' ? parseInt(ordem.id) : ordem.id;
      if (!isNaN(idNum)) removerOrdemMutation.mutate({ id: idNum });
    });
    setOrdens([]);
  }, [ordens, removerOrdemMutation]);

  const recarregarOrdens = useCallback(() => {
    refetch();
  }, [refetch]);

  // Buscar ordens similares para agrupamento inteligente
  const buscarOrdensSimilares = useCallback(async (referencia: string, corBorracha?: string): Promise<OrdemProducao[]> => {
    try {
      const similares = await utils.ordens.buscarSimilares.fetch({ referencia, corBorracha: corBorracha || '' });

      return similares.map((o: any) => ({
        id: o.id,
        op: o.op,
        cliente: o.cliente || '',
        referencia: o.referencia || '',
        largura: parseFloat(o.largura) || 0,
        cor: o.cor || '',
        corBorracha: o.corBorracha || '',
        metros: o.metros || 0,
        dataEntrega: formatarDataBanco(o.dataEntrega),
        tearAtribuido: maquinaIdParaTear(o.maquinaId),
        maquinaId: o.maquinaId,
        bocasUtilizadas: o.bocasUtilizadas || 1,
        tempoProducaoMinutos: Math.round(((o.metros || 0) / (o.metrosPorHora || 16)) * 60),
        status: o.status as OrdemProducao['status'],
        dataLancamento: formatarDataBanco(o.createdAt),
        dataUltimaAlteracao: o.updatedAt ? new Date(o.updatedAt).toLocaleString('pt-BR') : undefined,
        observacoes: o.observacoes || '',
        sequencia: o.sequencia || 0,
        dataEntrada: formatarDataBanco(o.dataEntrada),
        dataSaida: formatarDataBanco(o.dataSaida),
        numeroBoca: o.boca || 1,
        metrosPorHora: o.metrosPorHora || 16,
        tipoProducao: (o.tipoProducao || 'REPOSICAO') as OrdemProducao['tipoProducao'],
      }));
    } catch (error) {
      console.error('Erro ao buscar ordens similares:', error);
      return [];
    }
  }, [utils]);

  const value: OrdensContextType = {
    ordens,
    carregando,
    adicionarOrdem,
    atualizarOrdem,
    removerOrdem,
    obterOrdensPorTear,
    obterOrdensPorStatus,
    reordenarOrdensTear,
    moverOrdemParaTear,
    limparOrdens,
    recarregarOrdens,
    buscarOrdensSimilares,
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
