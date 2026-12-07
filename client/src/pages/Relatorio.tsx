'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { useOrdens, OrdemProducao } from "@/contexts/OrdensContext";
import { trpc } from "@/lib/trpc";

import { Download, GripVertical, Printer, Save, Trash2, X, Plus, Copy } from "lucide-react";
import { useState, useCallback } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { gerarWordRelatorio, baixarWord, abrirWordAutomaticamente } from "@/lib/wordGenerator";
import { toast } from "sonner";

// Hook para registrar edições manuais na IA
const useRegistrarEdicaoManual = () => {
  const registrar = trpc.ia.registrarEdicaoManual.useMutation();
  return (dados: {
    maquinaId: number;
    tearNome: string;
    bocaAtribuida: number;
    totalBocasMaquina: number;
    referencia: string;
    largura?: string;
    cor?: string;
    corBorracha?: string;
    metros?: number;
    cliente?: string;
    tipoEdicao: string;
  }) => {
    registrar.mutate(dados);
  };
};

const formatarData = (data: string | Date | null | undefined, apenasdiaMes: boolean = false): string => {
  if (!data) return '';
  try {
    // Se for string no formato YYYY-MM-DD, extrair diretamente sem converter para Date
    if (typeof data === 'string') {
      const match = data.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (match) {
        const [, ano, mes, dia] = match;
        if (apenasdiaMes) return `${dia}/${mes}`;
        return `${dia}/${mes}/${ano}`;
      }
    }
    // Para Date objects do banco, usar UTC para preservar a data original
    const d = typeof data === 'string' ? new Date(data) : data;
    if (apenasdiaMes) {
      const dia = String(d.getUTCDate()).padStart(2, '0');
      const mes = String(d.getUTCMonth() + 1).padStart(2, '0');
      return `${dia}/${mes}`;
    }
    const dia = String(d.getUTCDate()).padStart(2, '0');
    const mes = String(d.getUTCMonth() + 1).padStart(2, '0');
    const ano = d.getUTCFullYear();
    return `${dia}/${mes}/${ano}`;
  } catch {
    return '';
  }
};

export default function Relatorio() {
  const { ordens, adicionarOrdem, atualizarOrdem, removerOrdem } = useOrdens();
  const { data: maquinas } = trpc.maquinas.listar.useQuery();
  const utils = trpc.useUtils();
  const registrarEdicaoManual = useRegistrarEdicaoManual();
  const criarMontagem = trpc.montagens.criar.useMutation();
  const removerMontagemPorOp = trpc.montagens.removerPorOp.useMutation();
  
  const teares = maquinas || [];
  const [tearsSelecionados, setTearsSelecionados] = useState<number[]>([teares[0]?.id || 0]);
  
  // Estado de edição: Map com chave "ordemId-campo"
  const [edicaoMap, setEdicaoMap] = useState<Map<string, { valor: string; editando: boolean }>>(new Map());
  const [draggedItem, setDraggedItem] = useState<{ id: number | string; tearId: string } | null>(null);
  const [dragOverItem, setDragOverItem] = useState<{ id: number | string; tearId: string } | null>(null);

  const toggleTear = (tearId: number) => {
    setTearsSelecionados((prev) =>
      prev.includes(tearId)
        ? prev.filter((t) => t !== tearId)
        : [...prev, tearId]
    );
  };

  const selecionarTodos = () => {
    setTearsSelecionados(teares.map((t) => t.id));
  };

  const limparSelecao = () => {
    setTearsSelecionados([]);
  };

  const handleDragStart = (ordemId: number | string, tearId: string) => {
    setDraggedItem({ id: ordemId, tearId });
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
    setDragOverItem(null);
  };

  const handleDragOver = (e: React.DragEvent, ordemId: number | string, tearId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverItem({ id: ordemId, tearId });
  };

  const handleDrop = (ordemId: number | string, tearId: string) => {
    if (!draggedItem || !dragOverItem) {
      setDraggedItem(null);
      setDragOverItem(null);
      return;
    }
    
    if (draggedItem.id === ordemId) {
      setDraggedItem(null);
      setDragOverItem(null);
      return;
    }
    
    const ordemArrastada = ordens.find(o => o.id === draggedItem.id);
    const ordemAlvo = ordens.find(o => o.id === ordemId);
    
    if (!ordemArrastada || !ordemAlvo) {
      setDraggedItem(null);
      setDragOverItem(null);
      return;
    }
    
    const seqTemp = ordemArrastada.sequencia;
    atualizarOrdem(draggedItem.id, { sequencia: ordemAlvo.sequencia });
    atualizarOrdem(ordemId, { sequencia: seqTemp });
    
    setDraggedItem(null);
    setDragOverItem(null);
  };

  // Extrair valor bruto sem formatação
  const extrairValorBruto = (campo: string, valor: any): string => {
    if (campo === 'largura' || campo === 'metros') {
      return String(valor).replace(/[^\d.-]/g, '');
    }
    if (campo.includes('data')) {
      // O calendário só aceita AAAA-MM-DD; a data pode vir do banco como Date ou com hora junto
      if (!valor) return '';
      if (valor instanceof Date) return isNaN(valor.getTime()) ? '' : valor.toISOString().slice(0, 10);
      const iso = String(valor).match(/^\d{4}-\d{2}-\d{2}/);
      return iso ? iso[0] : '';
    }
    return String(valor || '');
  };

  // Iniciar edição de célula
  const iniciarEdicaoCelula = useCallback((ordemId: number | string, campo: string, valor: any) => {
    const chave = `${ordemId}-${campo}`;
    const valorBruto = extrairValorBruto(campo, valor);
    
    setEdicaoMap((prev) => {
      const novoMap = new Map(prev);
      novoMap.set(chave, { valor: valorBruto, editando: true });
      return novoMap;
    });
  }, []);

  // Salvar edição de célula
  const salvarEdicaoCelula = useCallback((ordemId: number | string, campo: string) => {
    const chave = `${ordemId}-${campo}`;
    const estadoEdicao = edicaoMap.get(chave);
    
    if (!estadoEdicao || !estadoEdicao.valor.trim()) {
      cancelarEdicaoCelula(ordemId, campo);
      return;
    }

    const ordem = ordens.find(o => o.id === ordemId);
    if (!ordem) {
      cancelarEdicaoCelula(ordemId, campo);
      return;
    }

    const atualizacao: any = {};
    
    try {
      if (campo === 'metros' || campo === 'largura' || campo === 'bocasUtilizadas' || campo === 'numeroBoca') {
        const valor = parseInt(estadoEdicao.valor);
        if (isNaN(valor) || valor < 0) {
          cancelarEdicaoCelula(ordemId, campo);
          return;
        }
        atualizacao[campo] = valor;
      } else if (campo === 'status') {
        const statusValidos = ['EM PRODUÇÃO', 'AGUARDANDO', 'CONCLUÍDO', 'CANCELADA'];
        if (!statusValidos.includes(estadoEdicao.valor)) {
          cancelarEdicaoCelula(ordemId, campo);
          return;
        }
        atualizacao[campo] = estadoEdicao.valor;
      } else {
        atualizacao[campo] = estadoEdicao.valor.trim();
      }
      
      // Se editando cor, salvar também cor de borracha se foi informada
      if (campo === 'cor') {
        const corBorrachaChave = `${ordemId}-corBorracha`;
        const corBorrachaEstado = edicaoMap.get(corBorrachaChave);
        if (corBorrachaEstado && corBorrachaEstado.valor.trim()) {
          atualizacao['corBorracha'] = corBorrachaEstado.valor.trim();
        }
      }
      
      atualizarOrdem(ordemId, atualizacao);
      
      // Registrar edição manual na IA para aprendizado
      try {
        const tear = teares.find(t => t.id === ordem.maquinaId);
        if (tear && ordem.referencia) {
          registrarEdicaoManual({
            maquinaId: ordem.maquinaId || tear.id,
            tearNome: tear.nome || `TEAR-${tear.id}`,
            bocaAtribuida: ordem.numeroBoca || 1,
            totalBocasMaquina: tear.bocas || 8,
            referencia: ordem.referencia,
            largura: String(ordem.largura || ''),
            cor: ordem.cor || undefined,
            corBorracha: ordem.corBorracha || undefined,
            metros: typeof ordem.metros === 'number' ? ordem.metros : undefined,
            cliente: ordem.cliente || undefined,
            tipoEdicao: 'edicao_campo',
          });
        }
      } catch (e) {
        // Silenciar erro de registro de IA
      }
    } catch (erro) {
      console.error(`Erro ao salvar edição de ${campo}:`, erro);
    }
    
    cancelarEdicaoCelula(ordemId, campo);
  }, [edicaoMap, ordens, atualizarOrdem, teares, registrarEdicaoManual]);

  // Cancelar edição de célula
  const cancelarEdicaoCelula = useCallback((ordemId: number | string, campo: string) => {
    const chave = `${ordemId}-${campo}`;
    setEdicaoMap((prev) => {
      const novoMap = new Map(prev);
      novoMap.delete(chave);
      return novoMap;
    });
  }, []);

  // Atualizar valor de edição
  const atualizarValorEdicao = useCallback((ordemId: number | string, campo: string, novoValor: string) => {
    const chave = `${ordemId}-${campo}`;
    setEdicaoMap((prev) => {
      const novoMap = new Map(prev);
      const estadoAtual = novoMap.get(chave) || { valor: '', editando: true };
      novoMap.set(chave, { ...estadoAtual, valor: novoValor });
      return novoMap;
    });
  }, []);

  const ehPrimeiraDaBoca = (ordem: OrdemProducao, idx: number, ordensAtual: OrdemProducao[]): boolean => {
    if (idx === 0) return true;
    return ordensAtual[idx - 1].numeroBoca !== ordem.numeroBoca;
  };

  const deveSerAzul = (ordem: OrdemProducao): boolean => {
    return ordem.status === 'AGUARDANDO';
  };

  const renderCelula = (ordem: OrdemProducao, campo: string, valor: any, isPrimeira: boolean = true) => {
    const chave = `${ordem.id}-${campo}`;
    const estadoEdicao = edicaoMap.get(chave);
    const isEditando = estadoEdicao?.editando ?? false;
    const valorEdicao = estadoEdicao?.valor ?? '';
    const isAzul = deveSerAzul(ordem);
    
    // Valor formatado para exibição
    let valorExibicao = valor;
    if (campo === 'numeroBoca') {
      // Adicionar "M" para montagem ou "R" para reposição
      const ehMontagem = ordem.tipoProducao === 'MONTAGEM';
      const ehReposicao = ordem.tipoProducao === 'REPOSICAO';
      valorExibicao = (
        <div className="flex items-center gap-2 justify-between">
          <span>{valor}</span>
          <button
            onClick={async (e) => {
              e.stopPropagation();
              const tipoAtual = ordem.tipoProducao || 'REPOSICAO';
              const novoTipo = tipoAtual === 'MONTAGEM' ? 'REPOSICAO' : 'MONTAGEM';
              
              try {
                // Atualizar tipo de produção
                await atualizarOrdem(ordem.id, { tipoProducao: novoTipo });
                
                // Sincronizar com Planilha de Montagens
                if (novoTipo === 'MONTAGEM') {
                  // M: adicionar à planilha de montagens
                  // Usar data local ao invés de UTC
                  const hoje = new Date();
                  const dataHoje = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
                  const dataEntrada = ordem.dataEntrada || dataHoje;
                  const dataSaida = ordem.dataSaida || undefined;
                  const dataEntrega = ordem.dataEntrega || undefined;
                  
                  console.log('Criando montagem:', {
                    maquinaId: ordem.maquinaId,
                    op: ordem.op,
                    boca: ordem.numeroBoca,
                  });
                  
                  await criarMontagem.mutateAsync({
                    maquinaId: ordem.maquinaId || 0,
                    op: ordem.op,
                    boca: ordem.numeroBoca || undefined,
                    cliente: ordem.cliente || '',
                    referencia: ordem.referencia || '',
                    largura: ordem.largura?.toString() || '',
                    cor: ordem.cor || '',
                    metros: ordem.metros?.toString() || '',
                    entrada: dataEntrada,
                    saida: dataSaida,
                    entrega: dataEntrega,
                    status: 'AGUARDANDO',
                    prioridade: '4°',
                  });
                  toast.success('Ordem adicionada à Planilha de Montagens');
                } else {
                  // R: remover da planilha de montagens
                  console.log('Removendo montagem por OP + boca:', {
                    op: ordem.op,
                    boca: ordem.numeroBoca,
                  });
                  await removerMontagemPorOp.mutateAsync({ 
                    op: ordem.op, 
                    boca: ordem.numeroBoca 
                  });
                  toast.success('Ordem removida da Planilha de Montagens');
                }
                
                // Invalidar queries para atualizar dados sem recarregar
                await utils.ordens.listar.invalidate();
                await utils.montagens.listar.invalidate();
              } catch (error) {
                console.error('Erro ao sincronizar:', error);
                toast.error(`Erro ao sincronizar: ${error}`);
              }
            }}
            className={
              ehMontagem
                ? "text-red-600 font-bold text-sm border border-red-600 rounded px-2 py-0.5 print:hidden hover:bg-red-50 transition-colors"
                : "text-blue-600 font-bold text-sm border border-blue-600 rounded px-2 py-0.5 print:hidden hover:bg-blue-50 transition-colors"
            }
          >
            {ehMontagem ? 'M' : 'R'}
          </button>
          {/* Mostrar M/R na impressão */}
          <span className="hidden print:inline-block font-bold text-xs">
            {ehMontagem ? 'M' : 'R'}
          </span>
        </div>
      );
    } else if (campo === 'largura') {
      valorExibicao = `${valor}mm`;
    } else if (campo === 'metros') {
      valorExibicao = `${valor}m`;
    } else if (campo.includes('data') && valor) {
      // Na impressão, mostrar apenas dia/mês
      valorExibicao = (
        <>
          <span className="print:hidden">{formatarData(valor)}</span>
          <span className="hidden print:inline">{formatarData(valor, true)}</span>
        </>
      );
    }
    

    
    // Cor do texto vem da linha (<tr>) agora, não precisa aplicar aqui
    
    return (
      <td
        key={chave}
        className={`border border-border p-1 text-xs cursor-pointer transition-all duration-150 ${
          isEditando ? 'bg-yellow-50 dark:bg-yellow-900/10' : 'hover:bg-yellow-50 dark:hover:bg-yellow-900/10'
        } ${
          isAzul ? 'text-blue-600 dark:text-blue-400 font-normal' : 'font-bold'
        }`}
        onClick={() => iniciarEdicaoCelula(ordem.id, campo, valor)}
      >
        {isEditando ? (
          <div className="flex flex-col gap-1" onClick={(e) => e.stopPropagation()}>
            {/* Campo cor borracha (apenas quando editando cor) */}
            {campo === 'cor' && (
              <div className="flex gap-1 items-center">
                <Input
                  type="text"
                  placeholder="Cor borracha"
                  value={edicaoMap.get(`${ordem.id}-corBorracha`)?.valor ?? ordem.corBorracha ?? ''}
                  onChange={(e) => atualizarValorEdicao(ordem.id, 'corBorracha', e.target.value)}
                  className="h-6 text-xs px-2 py-1 bg-gray-50 dark:bg-zinc-800 border border-gray-300 rounded"
                  onClick={(e) => e.stopPropagation()}
                />
                <span className="text-xs text-gray-500 whitespace-nowrap">borracha</span>
              </div>
            )}
            {/* Campo principal */}
            <div className="flex gap-1 items-center">
            {campo === 'status' ? (
              <Select value={valorEdicao} onValueChange={(novoStatus) => {
                atualizarValorEdicao(ordem.id, campo, novoStatus);
                const atualizacao: any = {};
                const statusValidos = ['EM PRODUÇÃO', 'AGUARDANDO', 'CONCLUÍDO', 'CANCELADA'];
                if (statusValidos.includes(novoStatus)) {
                  atualizacao[campo] = novoStatus;
                  atualizarOrdem(ordem.id, atualizacao);
                }
                cancelarEdicaoCelula(ordem.id, campo);
              }}>
                <SelectTrigger className="h-5 text-xs">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EM PRODUÇÃO">EM PRODUÇÃO</SelectItem>
                  <SelectItem value="AGUARDANDO">AGUARDANDO</SelectItem>
                  <SelectItem value="CONCLUÍDO">CONCLUÍDO</SelectItem>
                  <SelectItem value="CANCELADA">CANCELADA</SelectItem>
                </SelectContent>
              </Select>
            ) : (
              <Input
                type={campo.includes('data') ? 'date' : campo === 'numeroBoca' || campo === 'largura' || campo === 'metros' ? 'number' : 'text'}
                value={valorEdicao}
                onChange={(e) => atualizarValorEdicao(ordem.id, campo, e.target.value)}
                className="h-8 text-sm px-2 py-1 bg-white dark:bg-zinc-900 border-2 border-blue-500 rounded text-black dark:text-white font-semibold"
                autoFocus
                onClick={(e) => e.stopPropagation()}
              />
            )}
            {campo !== 'status' && (
              <>
                <Button
                  size="sm"
                  onClick={(e) => {
                    e.stopPropagation();
                    salvarEdicaoCelula(ordem.id, campo);
                  }}
                  className="h-5 px-1 text-xs"
                >
                  <Save className="h-2.5 w-2.5" />
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={(e) => {
                    e.stopPropagation();
                    cancelarEdicaoCelula(ordem.id, campo);
                  }}
                  className="h-5 px-1 text-xs"
                >
                  <X className="h-2.5 w-2.5" />
                </Button>
              </>
            )}
            </div>
          </div>
        ) : (
          <span>{valorExibicao}</span>
        )}
      </td>
    );
  };

  const duplicarOrdem = (ordem: OrdemProducao) => {
    const maxSequencia = ordens.length > 0 ? Math.max(...ordens.map(o => o.sequencia)) + 1 : 0;
    
    const ordemDuplicada: Omit<OrdemProducao, 'id' | 'dataLancamento'> = {
      ...ordem,
      op: `${ordem.op}-DUP`,
      sequencia: maxSequencia,
      status: 'AGUARDANDO',
      tempoProducaoMinutos: 0,
      observacoes: '',
    };
    
    adicionarOrdem(ordemDuplicada);
  };

  const removerOrdenFunc = (ordemId: number | string) => {
    removerOrdem(ordemId);
  };

  const imprimirRelatorio = async () => {
    try {
      const ordensFormatadas = ordens.map(o => ({
        id: o.id as number,
        tear: String(o.maquinaId),
        boca: o.numeroBoca || 0,
        cliente: o.cliente || '',
        op: String(o.op),
        referencia: o.referencia || '',
        largura: String(o.largura || ''),
        cor: o.cor || '',
        metros: String(o.metros || ''),
        entrada: formatarData(o.dataEntrada),
        saida: formatarData(o.dataSaida),
        entrega: formatarData(o.dataEntrega),
        status: o.status || 'EM PRODUÇÃO',
      }));
      
      const doc = await gerarWordRelatorio(ordensFormatadas, tearsSelecionados.map(String));
      const nomeArquivo = `Relatorio-${new Date().toISOString().split('T')[0]}.docx`;
      window.print();
      toast.success('Visualização de impressão aberta - Use Ctrl+P para imprimir');
    } catch (error) {
      console.error('Erro ao gerar Word:', error);
      toast.error('Erro ao gerar relatório');
    }
  };

  const ordensAgrupadas = tearsSelecionados.reduce((acc, tearId) => {
    const ordensDoTear = ordens
      .filter(o => String(o.maquinaId) === String(tearId))
      .sort((a, b) => {
        // Prioridade 1: Boca (1, 2, 3...)
        if (a.numeroBoca !== b.numeroBoca) {
          return a.numeroBoca - b.numeroBoca;
        }
        // Prioridade 2: Status (EM PRODUÇÃO antes de AGUARDANDO dentro da mesma boca)
        const statusPriority = { 'EM PRODUÇÃO': 0, 'AGUARDANDO': 1, 'CONCLUÍDO': 2 };
        const statusA = statusPriority[a.status as keyof typeof statusPriority] ?? 3;
        const statusB = statusPriority[b.status as keyof typeof statusPriority] ?? 3;
        if (statusA !== statusB) {
          return statusA - statusB;
        }
        // Prioridade 3: Sequência
        return a.sequencia - b.sequencia;
      });
    
    if (ordensDoTear.length > 0) {
      acc[tearId] = ordensDoTear;
    }
    return acc;
  }, {} as Record<string, any[]>);

  return (
    <DashboardLayout>
      <div className="space-y-4 animate-in fade-in duration-500 p-4 print:space-y-0 print:p-0">
        {/* Cabeçalho para tela */}
        <div className="border-b-2 border-border pb-3 print:hidden">
          <h1 className="text-2xl font-mono font-bold tracking-tight">RELATÓRIO DIÁRIO</h1>
          <p className="text-muted-foreground font-mono text-xs mt-1">
            CLIQUE EM QUALQUER CÉLULA PARA EDITAR | SELECIONE TEARES PARA VISUALIZAR
          </p>
          <p className="text-yellow-500 font-mono text-sm mt-2 font-bold">
            Última alteração: {ordens.length > 0 ? ordens.reduce((max, o) => {
              if (!max) return o.dataUltimaAlteracao || new Date().toLocaleString('pt-BR');
              if (!o.dataUltimaAlteracao) return max;
              return new Date(o.dataUltimaAlteracao) > new Date(max) ? o.dataUltimaAlteracao : max;
            }, '') || new Date().toLocaleString('pt-BR') : new Date().toLocaleString('pt-BR')}
          </p>
        </div>

        {/* Cabeçalho global removido - cada tear terá seu próprio cabeçalho */}

        {/* Seletor de Teares */}
        <Card className="brutalist-card print:hidden">
          <CardHeader className="pb-3">
            <CardTitle className="font-mono text-sm">SELECIONAR TEARES</CardTitle>
          </CardHeader>
          <CardContent className="pb-3">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2 md:gap-3">
                <Button
                  onClick={selecionarTodos}
                  className="brutalist-btn h-9 md:h-10 px-4 md:px-5 text-xs md:text-sm font-semibold"
                >
                  Selecionar Todos
                </Button>
                <Button
                  onClick={limparSelecao}
                  variant="outline"
                  className="border-border h-9 md:h-10 px-4 md:px-5 text-xs md:text-sm font-semibold"
                >
                  Limpar Seleção
                </Button>
                <Button
                  onClick={async () => {
                    // Abrir visualização de impressão diretamente
                    window.print();
                    toast.success('Visualização de impressão aberta - Use Ctrl+P para imprimir');
                  }}
                  className="brutalist-btn h-9 md:h-10 px-4 md:px-5 text-xs md:text-sm font-semibold ml-auto"
                >
                  <Printer className="h-4 w-4 md:h-5 md:w-5 mr-1" />
                  Imprimir
                </Button>
              </div>
              
              <div className="w-full">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                {teares.map((maq) => (
                  <button
                    key={maq.id}
                    onClick={() => toggleTear(maq.id)}
                    className={`
                      px-2 py-3 sm:px-3 sm:py-4 rounded-sm font-mono font-bold
                      transition-all duration-200 border-2 cursor-pointer flex flex-col items-center justify-center gap-0.5
                      ${
                        tearsSelecionados.includes(maq.id)
                          ? 'bg-blue-600 text-white border-blue-700 shadow-sm scale-105 hover:bg-blue-700'
                          : 'bg-gray-100 text-gray-800 border-gray-300 hover:bg-gray-200 hover:border-gray-400'
                      }
                    `}
                    title={`${maq.tipo} ${maq.id} - ${maq.nome}`}
                  >
                    <span className="text-xs sm:text-sm font-bold uppercase">{maq.tipo}</span>
                    <span className="text-lg sm:text-xl font-bold">{String(maq.id).padStart(2, '0')}</span>
                  </button>
                ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabelas de Ordens por Tear */}
        {Object.entries(ordensAgrupadas).map(([tearId, ordensDoTear], tearIndex) => {
          // Calcular total de metros do tear
          const totalMetros = ordensDoTear.reduce((sum, ordem) => sum + (ordem.metros || 0), 0);
          
          // Buscar dados da máquina - tentar por nome exato ou por ID
          let maquina = teares.find(t => t.nome === tearId);
          
          // Se não encontrou por nome, tentar buscar pelo ID extraído do tearId
          if (!maquina) {
            // Extrair número do tearId (ex: "TEAR 01" -> 1, "Tear 5" -> 5)
            const tearNumMatch = tearId.match(/(\d+)/);
            if (tearNumMatch) {
              const tearNum = parseInt(tearNumMatch[1]);
              maquina = teares.find(t => t.id === tearNum);
            }
          }
          
          return (
          <Card key={tearId} className="brutalist-card print:shadow-none print:border-0 print:break-after-page">
            {/* Cabeçalho individual para cada tear - só na impressão */}
            <div className="hidden print:block text-center mb-3">
              <h1 className="text-base font-bold font-mono mb-1">RELATÓRIO DIÁRIO - {tearId}</h1>
              
              {/* Configurações da Máquina */}
              <div className="text-[9px] mb-2 border-2 border-black p-2 bg-gray-50">
                <div className="grid grid-cols-4 gap-2 font-mono">
                  <div><strong>TIPO:</strong> {maquina?.tipo || 'N/A'}</div>
                  <div><strong>BOCAS:</strong> {maquina?.bocas || 'N/A'}</div>
                  <div><strong>LARGURA MÁX:</strong> {maquina?.larguraMaxima ? `${maquina.larguraMaxima}mm` : 'N/A'}</div>
                  <div><strong>ALIMENTADOR:</strong> {maquina?.alimentador || 'N/A'}</div>
                </div>
                {!maquina && (
                  <div className="text-[8px] text-red-600 mt-1">
                    (Cadastre esta máquina em Configurações &gt; Máquinas para exibir informações completas)
                  </div>
                )}
              </div>
              
              <p className="text-[10px]">
                Última alteração: {ordensDoTear.length > 0 ? (() => {
                  const maxDateStr = ordensDoTear.reduce((max, o) => {
                    if (!o.dataUltimaAlteracao) return max;
                    if (!max) return o.dataUltimaAlteracao;
                    return new Date(o.dataUltimaAlteracao) > new Date(max) ? o.dataUltimaAlteracao : max;
                  }, null as string | null);
                  if (!maxDateStr) return 'N/A';
                  const date = new Date(maxDateStr);
                  if (isNaN(date.getTime())) return 'N/A';
                  return date.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
                })() : 'N/A'}
              </p>
              <p className="text-[10px]">
                {ordensDoTear.length} ORDEM(NS) | {totalMetros}m TOTAL | Impresso em: {new Date().toLocaleString('pt-BR')}
              </p>
            </div>
            
            <CardHeader className="pb-3 print:hidden">
              <CardTitle className="font-mono text-sm">
                <div className="flex flex-col gap-1">
                  <div className="text-lg font-bold">{tearId}</div>
                  <div className="text-xs text-muted-foreground font-normal">
                    {ordensDoTear.length} ORDEM(NS) | {totalMetros}m TOTAL | Impresso em: {new Date().toLocaleString('pt-BR')}
                  </div>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-3">
              <div className="overflow-x-auto relatorio-print-container">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-primary text-primary-foreground">
                      <th className="border-2 border-border p-1 text-center font-mono font-bold print:hidden">ARRASTE</th>
                      <th className="border-2 border-border p-1 text-left font-mono font-bold">BOCA</th>
                      <th className="border-2 border-border p-1 text-left font-mono font-bold">CLIENTE</th>
                      <th className="border-2 border-border p-1 text-left font-mono font-bold">OP</th>
                      <th className="border-2 border-border p-1 text-left font-mono font-bold">REFERÊNCIA</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">LARGURA</th>
                      <th className="border-2 border-border p-1 text-left font-mono font-bold">COR</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">METROS</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">INÍCIO</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">FINAL</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">ENTREGA</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold print:hidden">STATUS</th>
                      <th className="border-2 border-border p-1 text-left font-mono font-bold">ANOTAÇÕES</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold print:hidden">ÇÕES</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ordensDoTear.map((ordem, idx) => {
                      const isPrimeira = ehPrimeiraDaBoca(ordem, idx, ordensDoTear);
                      const isAzul = deveSerAzul(ordem);
                      const isDragging = draggedItem?.id === ordem.id;
                      const isDragOver = dragOverItem?.id === ordem.id;
                      
                      return (
                        <tr
                          key={ordem.id}
                          draggable
                          onDragStart={() => handleDragStart(ordem.id, tearId)}
                          onDragEnd={handleDragEnd}
                          onDragOver={(e) => handleDragOver(e, ordem.id, tearId)}
                          onDrop={() => handleDrop(ordem.id, tearId)}
                          className={`border-b border-border hover:bg-secondary/10 transition-all ${
                            isDragging ? 'opacity-50 bg-yellow-100 dark:bg-yellow-900/10' : ''
                          } ${
                            isDragOver ? 'bg-green-100 dark:bg-green-900/10 border-b-4 border-green-500' : ''
                          } ${
                            ordem.status === 'CONCLUÍDO' ? 'bg-green-50 dark:bg-green-950/10 text-green-700 dark:text-green-400' :
                            isAzul ? 'bg-blue-50 dark:bg-blue-950/10' : 'bg-white dark:bg-background'
                          } ${
                            isPrimeira && idx > 0 ? 'boca-separator' : ''
                          }`}
                        >
                          <td className="border-2 border-border p-1 text-center cursor-move hover:bg-gray-200 dark:hover:bg-gray-700 print:hidden">
                            <GripVertical className="h-3 w-3 mx-auto" />
                          </td>
                          {renderCelula(ordem, 'numeroBoca', ordem.numeroBoca, isPrimeira)}
                          {renderCelula(ordem, 'cliente', ordem.cliente, isPrimeira)}
                          {renderCelula(ordem, 'op', ordem.op, isPrimeira)}
                          {renderCelula(ordem, 'referencia', ordem.referencia, isPrimeira)}
                          {renderCelula(ordem, 'largura', ordem.largura, isPrimeira)}
                          {renderCelula(ordem, 'cor', ordem.cor, isPrimeira)}
                          {renderCelula(ordem, 'metros', ordem.metros, isPrimeira)}
                          {renderCelula(ordem, 'dataEntrada', ordem.dataEntrada, isPrimeira)}
                          {renderCelula(ordem, 'dataSaida', ordem.dataSaida, isPrimeira)}
                          {renderCelula(ordem, 'dataEntrega', ordem.dataEntrega, isPrimeira)}
                          <td className="print:hidden">{renderCelula(ordem, 'status', ordem.status, isPrimeira)}</td>
                          {renderCelula(ordem, 'observacoes', ordem.observacoes, isPrimeira)}
                          <td className="border-2 border-border p-1 text-center flex gap-1 justify-center print:hidden">
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => duplicarOrdem(ordem)}
                              title="Duplicar linha"
                              className="h-5 px-1 text-xs"
                            >
                              <Copy className="h-3 w-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => removerOrdenFunc(ordem.id)}
                              title="Remover linha"
                              className="h-5 px-1 text-xs text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        );
        })}
      </div>
    </DashboardLayout>
  );
}
