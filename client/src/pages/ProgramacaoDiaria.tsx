import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useOrdens, OrdemProducao } from '@/contexts/OrdensContext';
import { trpc } from '@/lib/trpc';
import { calcularDataSaidaPorHoras } from '@/lib/dateUtils';
import { programacaoInteligente } from '@/lib/programacaoIA';
import { GripVertical, Save, Trash2, X, Copy, Zap, Edit2, Check } from "lucide-react";
import { useState, useCallback, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { toast } from "sonner";

// Função helper para obter data local no formato YYYY-MM-DD
const obterDataLocal = (): string => {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  const dia = String(hoje.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
};

export default function ProgramacaoDiaria() {
  const { ordens, adicionarOrdem, atualizarOrdem, removerOrdem } = useOrdens();
  const { data: maquinas, isLoading: carregandoMaquinas } = trpc.maquinas.listar.useQuery();
  
  const [tearSelecionado, setTearSelecionado] = useState<string>('');
  
  // Atualizar tear selecionado quando máquinas carregarem
  useEffect(() => {
    if (maquinas && maquinas.length > 0 && !tearSelecionado) {
      setTearSelecionado(`TEAR-${String(maquinas[0].id).padStart(2, '0')}`);
    }
  }, [maquinas, tearSelecionado]);
  
  // Estado de edição: Map com chave "ordemId-campo"
  const [edicaoMap, setEdicaoMap] = useState<Map<string, { valor: string; editando: boolean }>>(new Map());
  const [draggedItem, setDraggedItem] = useState<{ id: number | string; idx: number } | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  
  // Estado de seleção de linhas
  const [linhasSelecionadas, setLinhasSelecionadas] = useState<Set<string>>(new Set());
  const [filtroStatus, setFiltroStatus] = useState<string>('TODOS');

  const handleDragStart = (ordemId: number | string, idx: number) => {
    setDraggedItem({ id: ordemId, idx });
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
    setDragOverIdx(null);
  };

  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    setDragOverIdx(idx);
  };

  const handleDrop = (toIdx: number, ordensAtual: OrdemProducao[]) => {
    if (!draggedItem || draggedItem.idx === toIdx) {
      setDraggedItem(null);
      setDragOverIdx(null);
      return;
    }
    
    // Criar novo array com a ordem movida
    const novasOrdens = [...ordensAtual];
    const [ordemMovida] = novasOrdens.splice(draggedItem.idx, 1);
    novasOrdens.splice(toIdx, 0, ordemMovida);
    
    // Atualizar sequências de TODAS as ordens do tear
    novasOrdens.forEach((ordem, novoIdx) => {
      atualizarOrdem(ordem.id, { sequencia: novoIdx });
    });
    
    setDraggedItem(null);
    setDragOverIdx(null);
  };

  // Extrair valor bruto sem formatação
  const extrairValorBruto = (campo: string, valor: any): string => {
    if (campo === 'largura' || campo === 'metros') {
      return String(valor).replace(/[^\d.-]/g, '');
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
    let sucesso = false;
    
    try {
      if (campo === 'numeroBoca') {
        // Número da boca deve ser inteiro
        const valor = parseInt(estadoEdicao.valor);
        if (!isNaN(valor) && valor > 0) {
          atualizacao[campo] = valor;
          atualizarOrdem(ordemId, atualizacao);
          sucesso = true;
        } else {
          toast.error('Número da boca deve ser maior que zero');
        }
      } else if (campo === 'largura' || campo === 'metros') {
        // Largura e metros devem ser números decimais
        const valor = parseFloat(estadoEdicao.valor);
        if (!isNaN(valor) && valor >= 0) {
          atualizacao[campo] = valor;
          atualizarOrdem(ordemId, atualizacao);
          sucesso = true;
        } else {
          toast.error(`${campo === 'largura' ? 'Largura' : 'Metros'} deve ser um número válido`);
        }
      } else if (campo.includes('data')) {
        // Datas devem ser strings no formato YYYY-MM-DD
        if (estadoEdicao.valor && estadoEdicao.valor.match(/^\d{4}-\d{2}-\d{2}$/)) {
          atualizacao[campo] = estadoEdicao.valor;
          atualizarOrdem(ordemId, atualizacao);
          sucesso = true;
        } else {
          toast.error('Data inválida. Use o formato DD/MM/AAAA');
        }
      } else {
        // Outros campos (texto)
        atualizacao[campo] = estadoEdicao.valor.trim();
        
        // Se editando cor, salvar também cor de borracha se foi informada
        if (campo === 'cor') {
          const corBorrachaChave = `${ordemId}-corBorracha`;
          const corBorrachaEstado = edicaoMap.get(corBorrachaChave);
          if (corBorrachaEstado && corBorrachaEstado.valor.trim()) {
            atualizacao['corBorracha'] = corBorrachaEstado.valor.trim();
          }
        }
        
        atualizarOrdem(ordemId, atualizacao);
        sucesso = true;
      }
    } catch (erro) {
      console.error('Erro ao salvar edição:', erro);
      toast.error('Erro ao salvar alteração');
    }

    cancelarEdicaoCelula(ordemId, campo);
  }, [edicaoMap, ordens, atualizarOrdem]);

  // Cancelar edição
  const cancelarEdicaoCelula = useCallback((ordemId: number | string, campo: string) => {
    const chave = `${ordemId}-${campo}`;
    setEdicaoMap((prev) => {
      const novoMap = new Map(prev);
      novoMap.delete(chave);
      return novoMap;
    });
  }, []);

  // Atualizar valor durante edição
  const atualizarValorEdicao = useCallback((ordemId: number | string, campo: string, valor: string) => {
    const chave = `${ordemId}-${campo}`;
    setEdicaoMap((prev) => {
      const novoMap = new Map(prev);
      const estadoAtual = novoMap.get(chave);
      if (estadoAtual) {
        novoMap.set(chave, { ...estadoAtual, valor });
      }
      return novoMap;
    });
  }, []);

  const formatarData = (data: string) => {
    if (!data) return '';
    try {
      const [ano, mes, dia] = data.split('-');
      return `${dia}/${mes}/${ano}`;
    } catch {
      return data;
    }
  };

  const removerOrdenFunc = (ordemId: number | string) => {
    removerOrdem(ordemId);
  };

  const ordensDoTear = ordens
    .filter((ordem) => ordem.tearAtribuido === tearSelecionado)
    .sort((a, b) => {
      // Ordenar por numeroBoca crescente (3,4,5,6,7,8) ao invés de sequência do meio para fora
      if (a.numeroBoca !== b.numeroBoca) {
        return a.numeroBoca - b.numeroBoca;
      }
      return a.sequencia - b.sequencia;
    });

  const deveSerAzul = (ordem: OrdemProducao) => {
    return ordem.status === 'AGUARDANDO';
  };

  const ehPrimeiraDaBoca = (ordem: OrdemProducao, idx: number, ordensArray: OrdemProducao[]) => {
    if (idx === 0) return true;
    const anterior = ordensArray[idx - 1];
    return anterior.numeroBoca !== ordem.numeroBoca;
  };

  const aplicarProgramacaoInteligente = () => {
    const ordensAguardando = ordens.filter(o => o.status === 'AGUARDANDO' && o.tearAtribuido === tearSelecionado);
    if (ordensAguardando.length === 0) return;

    // Buscar informações da máquina selecionada
    const maqIdNum = parseInt(tearSelecionado.replace('TEAR-', ''));
    const maqInfo = maquinas?.find(m => m.id === maqIdNum);
    if (!maqInfo) return;

    // Converter para formato esperado pela programaçãoInteligente
    const tearInfo = {
      id: tearSelecionado,
      numero: maqInfo.id,
      tipo: maqInfo.tipo || 'TEAR',
      bocas: maqInfo.bocas || 8,
      larguraMaxima: maqInfo.larguraMaxima || 55,
      alimentador: (maqInfo.alimentador || 'COM') as 'COM' | 'SEM',
      produtosCompatíveis: maqInfo.produtosCompativeis ? maqInfo.produtosCompativeis.split(',').map(p => p.trim()) : [],
      velocidadeMedia: maqInfo.velocidadeMedia || 25,
      status: 'ATIVO' as const,
      descricao: maqInfo.descricao || '',
    };

    const ordensEmProducaoTear = ordens.filter(o => o.status === 'EM PRODUÇÃO' && o.tearAtribuido === tearSelecionado);
    const resultado = programacaoInteligente(ordensAguardando, tearInfo, ordensEmProducaoTear);
    
    resultado.forEach((dados, ordemId) => {
      atualizarOrdem(ordemId, {
        numeroBoca: dados.numeroBoca,
        status: 'EM PRODUÇÃO',
        sequencia: dados.sequencia,
      });
    });
  };

  // Cálculos de resumo
  const ordensEmProducao = ordensDoTear.filter(o => o.status === 'EM PRODUÇÃO');
  const ordensAguardando = ordens.filter(o => o.status === 'AGUARDANDO' && o.tearAtribuido === tearSelecionado);
  
  const velocidadeProducaoMetrosPorHora = 16;
  const horasPorDia = 6;
  
  const totalProgramado = ordensEmProducao.reduce((acc, o) => {
    const horas = o.metros / (o.metrosPorHora || velocidadeProducaoMetrosPorHora);
    return acc + horas;
  }, 0);
  
  const limiteDiario = horasPorDia;
  const disponivel = limiteDiario - totalProgramado;

  const metrosPorBoca = new Map<number, number>();
  ordensEmProducao.forEach(o => {
    const boca = o.numeroBoca;
    const metrosAtuais = metrosPorBoca.get(boca) || 0;
    metrosPorBoca.set(boca, metrosAtuais + o.metros);
  });
  
  let diasProducaoMaximo = 0;
  metrosPorBoca.forEach((metros) => {
    const horasNecessarias = metros / velocidadeProducaoMetrosPorHora;
    const dias = Math.ceil(horasNecessarias / horasPorDia);
    diasProducaoMaximo = Math.max(diasProducaoMaximo, dias);
  });
  
  const totalAguardando = ordensAguardando.reduce((acc, o) => acc + o.metros, 0);

  return (
    <DashboardLayout>
      <div className="space-y-4 animate-in fade-in duration-500 p-4">
        <div className="border-b-2 border-border pb-3">
          <h1 className="text-2xl font-mono font-bold tracking-tight">PROGRAMAÇÃO DIÁRIA</h1>
          <p className="text-muted-foreground font-mono text-xs mt-1">
            CLIQUE PARA EDITAR | ARRASTE PARA REORDENAR | ALTERE STATUS PARA AGUARDANDO PARA MUDAR PARA AZUL
          </p>
          <p className="text-yellow-500 font-mono text-sm mt-2 print:block font-bold">
            Última alteração: {ordens.length > 0 ? ordens.reduce((max, o) => {
              if (!max) return o.dataUltimaAlteracao || new Date().toLocaleString('pt-BR');
              if (!o.dataUltimaAlteracao) return max;
              return new Date(o.dataUltimaAlteracao) > new Date(max) ? o.dataUltimaAlteracao : max;
            }, '') || new Date().toLocaleString('pt-BR') : new Date().toLocaleString('pt-BR')}
          </p>
        </div>

        {/* Seletor de Tear */}
        <Card className="brutalist-card">
          <CardHeader className="pb-3">
            <CardTitle className="font-mono text-sm">SELECIONAR TEAR</CardTitle>
          </CardHeader>
          <CardContent className="pb-3">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2 md:gap-3">
                <Button
                  onClick={() => adicionarOrdem({
                    op: `OP-${Date.now()}`,
                    cliente: 'NOVO CLIENTE',
                    referencia: 'REF',
                    largura: 30,
                    cor: 'COR',
                    metros: 0,
                    dataEntrada: obterDataLocal(),
                    dataSaida: obterDataLocal(),
                    dataEntrega: obterDataLocal(),
                    status: 'AGUARDANDO',
                    numeroBoca: 1,
                    bocasUtilizadas: 1,
                    tearAtribuido: tearSelecionado,
                    sequencia: ordens.length,
                    tempoProducaoMinutos: 0,
                    observacoes: '',
                    metrosPorHora: 16,
                    tipoProducao: 'REPOSICAO',
                  })}
                  className="brutalist-btn h-9 md:h-10 px-4 md:px-5 text-xs md:text-sm font-semibold"
                >
                  + NOVA ORDEM
                </Button>
                {ordensAguardando.length > 0 && (
                  <Button
                    onClick={aplicarProgramacaoInteligente}
                    className="bg-purple-600 hover:bg-purple-700 text-white h-9 md:h-10 px-4 md:px-5 text-xs md:text-sm font-semibold"
                  >
                    <Zap className="h-4 w-4 mr-1" />
                    IA PROGRAMAR
                  </Button>
                )}
              </div>
              
              {carregandoMaquinas ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                  {maquinas?.map((maq) => {
                    const maqId = `TEAR-${String(maq.id).padStart(2, '0')}`;
                    return (
                      <button
                        key={maq.id}
                        onClick={() => setTearSelecionado(maqId)}
                        className={`px-2 py-3 sm:px-3 sm:py-4 rounded-lg font-mono font-bold transition-all duration-200 border-2 cursor-pointer flex flex-col items-center justify-center gap-0.5 ${
                          tearSelecionado === maqId
                            ? 'bg-blue-600 text-white border-blue-700 shadow-lg scale-105 hover:bg-blue-700'
                            : 'bg-gray-100 text-gray-800 border-gray-300 hover:bg-gray-200 hover:border-gray-400'
                        }`}
                        title={`${maq.tipo} ${maq.id} - ${maq.nome}`}
                      >
                        <span className="text-xs sm:text-sm font-bold uppercase">{maq.tipo}</span>
                        <span className="text-lg sm:text-xl font-bold">{String(maq.id).padStart(2, '0')}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Ordens em Cards */}
        <Card className="brutalist-card">
          <CardHeader className="pb-3">
            <CardTitle className="font-mono text-sm">
              ORDENS PROGRAMADAS - {ordensDoTear.length} ORDEM(NS)
            </CardTitle>
          </CardHeader>
          <CardContent className="pb-3 space-y-3">
            {ordensDoTear.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p className="font-mono">Nenhuma ordem para este tear</p>
              </div>
            ) : (
              <div className="space-y-2">
                {ordensDoTear.map((ordem, idx) => {
                  const isAzul = deveSerAzul(ordem);
                  const isDragging = draggedItem?.id === ordem.id;
                  
                  return (
                    <div
                      key={ordem.id}
                      draggable
                      onDragStart={() => handleDragStart(ordem.id, idx)}
                      onDragEnd={handleDragEnd}
                      onDragOver={(e) => handleDragOver(e, idx)}
                      onDrop={() => handleDrop(idx, ordensDoTear)}
                      className={`border-2 rounded-lg p-4 transition-all cursor-move ${
                        isDragging 
                          ? 'opacity-50 bg-yellow-100 dark:bg-yellow-900/20 border-yellow-500' 
                          : ordem.status === 'CONCLUÍDO'
                          ? 'bg-green-50 dark:bg-green-950/10 border-green-300 hover:border-green-500 text-green-700 dark:text-green-400'
                          : isAzul
                          ? 'bg-blue-50 dark:bg-blue-950/10 border-blue-300 hover:border-blue-500'
                          : 'bg-white dark:bg-background border-gray-300 hover:border-gray-500'
                      }`}
                    >
                      {/* Header do Card */}
                      <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-2">
                          <GripVertical className="h-4 w-4 text-gray-400" />
                          <div
                            onClick={() => iniciarEdicaoCelula(ordem.id, 'numeroBoca', ordem.numeroBoca)}
                            className="font-mono font-bold text-sm cursor-pointer hover:bg-yellow-100 dark:hover:bg-yellow-900/20 px-2 py-1 rounded transition-all"
                          >
                            {edicaoMap.get(`${ordem.id}-numeroBoca`)?.editando ? (
                              <Input
                                type="number"
                                value={edicaoMap.get(`${ordem.id}-numeroBoca`)?.valor || ''}
                                onChange={(e) => atualizarValorEdicao(ordem.id, 'numeroBoca', e.target.value)}
                                className="h-6 w-16 text-xs p-1"
                                autoFocus
                                onBlur={() => salvarEdicaoCelula(ordem.id, 'numeroBoca')}
                                onKeyDown={(e) => e.key === 'Enter' && salvarEdicaoCelula(ordem.id, 'numeroBoca')}
                                onClick={(e) => e.stopPropagation()}
                              />
                            ) : (
                              <span>{ordem.numeroBoca > 0 ? `Boca ${ordem.numeroBoca}` : 'Sem boca'}</span>
                            )}
                          </div>
                          <span className={`px-2 py-1 rounded text-xs font-bold ${
                            ordem.status === 'EM PRODUÇÃO' 
                              ? 'bg-green-200 text-green-800'
                              : ordem.status === 'AGUARDANDO'
                              ? 'bg-blue-200 text-blue-800'
                              : ordem.status === 'CONCLUÍDO'
                              ? 'bg-green-50 text-green-700 font-semibold'
                              : 'bg-red-200 text-red-800'
                          }`}>
                            {ordem.status}
                          </span>
                        </div>
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => {
                              const ordemDuplicada: Omit<OrdemProducao, 'id' | 'dataLancamento'> = {
                                ...ordem,
                                op: `${ordem.op}-DUP`,
                                sequencia: ordensDoTear.length,
                                status: 'AGUARDANDO',
                                tempoProducaoMinutos: 0,
                                observacoes: '',
                              };
                              adicionarOrdem(ordemDuplicada);
                            }}
                            title="Duplicar"
                            className="h-8 px-2 text-xs"
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => removerOrdenFunc(ordem.id)}
                            title="Remover"
                            className="h-8 px-2 text-xs text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>

                      {/* Grid de Campos */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-2">
                        {/* Cliente */}
                        <div className="space-y-1">
                          <label className="text-xs font-mono font-bold text-gray-600 dark:text-gray-400">CLIENTE</label>
                          <div
                            onClick={() => iniciarEdicaoCelula(ordem.id, 'cliente', ordem.cliente)}
                            className="p-2 bg-gray-100 dark:bg-gray-800 rounded border border-gray-300 dark:border-gray-600 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 transition-all"
                          >
                            {edicaoMap.get(`${ordem.id}-cliente`)?.editando ? (
                              <Input
                                value={edicaoMap.get(`${ordem.id}-cliente`)?.valor || ''}
                                onChange={(e) => atualizarValorEdicao(ordem.id, 'cliente', e.target.value)}
                                className="h-6 text-xs p-1"
                                autoFocus
                                onBlur={() => salvarEdicaoCelula(ordem.id, 'cliente')}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') salvarEdicaoCelula(ordem.id, 'cliente');
                                  if (e.key === 'Escape') cancelarEdicaoCelula(ordem.id, 'cliente');
                                }}
                              />
                            ) : (
                              <p className="text-xs font-mono font-semibold truncate">{ordem.cliente}</p>
                            )}
                          </div>
                        </div>

                        {/* OP */}
                        <div className="space-y-1">
                          <label className="text-xs font-mono font-bold text-gray-600 dark:text-gray-400">OP</label>
                          <div
                            onClick={() => iniciarEdicaoCelula(ordem.id, 'op', ordem.op)}
                            className="p-2 bg-gray-100 dark:bg-gray-800 rounded border border-gray-300 dark:border-gray-600 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 transition-all"
                          >
                            {edicaoMap.get(`${ordem.id}-op`)?.editando ? (
                              <Input
                                value={edicaoMap.get(`${ordem.id}-op`)?.valor || ''}
                                onChange={(e) => atualizarValorEdicao(ordem.id, 'op', e.target.value)}
                                className="h-6 text-xs p-1"
                                autoFocus
                                onBlur={() => salvarEdicaoCelula(ordem.id, 'op')}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') salvarEdicaoCelula(ordem.id, 'op');
                                  if (e.key === 'Escape') cancelarEdicaoCelula(ordem.id, 'op');
                                }}
                              />
                            ) : (
                              <p className="text-xs font-mono font-semibold truncate">{ordem.op}</p>
                            )}
                          </div>
                        </div>

                        {/* Referência */}
                        <div className="space-y-1">
                          <label className="text-xs font-mono font-bold text-gray-600 dark:text-gray-400">REF</label>
                          <div
                            onClick={() => iniciarEdicaoCelula(ordem.id, 'referencia', ordem.referencia)}
                            className="p-2 bg-gray-100 dark:bg-gray-800 rounded border border-gray-300 dark:border-gray-600 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 transition-all"
                          >
                            {edicaoMap.get(`${ordem.id}-referencia`)?.editando ? (
                              <Input
                                value={edicaoMap.get(`${ordem.id}-referencia`)?.valor || ''}
                                onChange={(e) => atualizarValorEdicao(ordem.id, 'referencia', e.target.value)}
                                className="h-6 text-xs p-1"
                                autoFocus
                                onBlur={() => salvarEdicaoCelula(ordem.id, 'referencia')}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') salvarEdicaoCelula(ordem.id, 'referencia');
                                  if (e.key === 'Escape') cancelarEdicaoCelula(ordem.id, 'referencia');
                                }}
                              />
                            ) : (
                              <p className="text-xs font-mono font-semibold truncate">{ordem.referencia}</p>
                            )}
                          </div>
                        </div>

                        {/* Largura */}
                        <div className="space-y-1">
                          <label className="text-xs font-mono font-bold text-gray-600 dark:text-gray-400">LARGURA</label>
                          <div
                            onClick={() => iniciarEdicaoCelula(ordem.id, 'largura', ordem.largura)}
                            className="p-2 bg-gray-100 dark:bg-gray-800 rounded border border-gray-300 dark:border-gray-600 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 transition-all"
                          >
                            {edicaoMap.get(`${ordem.id}-largura`)?.editando ? (
                              <Input
                                type="number"
                                value={edicaoMap.get(`${ordem.id}-largura`)?.valor || ''}
                                onChange={(e) => atualizarValorEdicao(ordem.id, 'largura', e.target.value)}
                                className="h-6 text-xs p-1"
                                autoFocus
                                onBlur={() => salvarEdicaoCelula(ordem.id, 'largura')}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') salvarEdicaoCelula(ordem.id, 'largura');
                                  if (e.key === 'Escape') cancelarEdicaoCelula(ordem.id, 'largura');
                                }}
                              />
                            ) : (
                              <p className="text-xs font-mono font-semibold">{ordem.largura}mm</p>
                            )}
                          </div>
                        </div>

                        {/* Cor */}
                        <div className="space-y-1">
                          <label className="text-xs font-mono font-bold text-gray-600 dark:text-gray-400">COR</label>
                          <div
                            onClick={() => iniciarEdicaoCelula(ordem.id, 'cor', ordem.cor)}
                            className="p-2 bg-gray-100 dark:bg-gray-800 rounded border border-gray-300 dark:border-gray-600 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 transition-all"
                          >
                            {edicaoMap.get(`${ordem.id}-cor`)?.editando ? (
                              <div className="space-y-1">
                                <Input
                                  placeholder="Cor borracha"
                                  value={edicaoMap.get(`${ordem.id}-corBorracha`)?.valor ?? ordem.corBorracha ?? ''}
                                  onChange={(e) => atualizarValorEdicao(ordem.id, 'corBorracha', e.target.value)}
                                  className="h-6 text-xs p-1 bg-gray-50 dark:bg-slate-800"
                                />
                                <Input
                                  value={edicaoMap.get(`${ordem.id}-cor`)?.valor || ''}
                                  onChange={(e) => atualizarValorEdicao(ordem.id, 'cor', e.target.value)}
                                  className="h-6 text-xs p-1"
                                  autoFocus
                                  onBlur={() => salvarEdicaoCelula(ordem.id, 'cor')}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') salvarEdicaoCelula(ordem.id, 'cor');
                                    if (e.key === 'Escape') cancelarEdicaoCelula(ordem.id, 'cor');
                                  }}
                                />
                              </div>
                            ) : (
                              <p className="text-xs font-mono font-semibold truncate">{ordem.cor}</p>
                            )}
                          </div>
                        </div>

                        {/* Metros */}
                        <div className="space-y-1">
                          <label className="text-xs font-mono font-bold text-gray-600 dark:text-gray-400">METROS</label>
                          <div
                            onClick={() => iniciarEdicaoCelula(ordem.id, 'metros', ordem.metros)}
                            className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded border-2 border-blue-400 cursor-pointer hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-all"
                          >
                            {edicaoMap.get(`${ordem.id}-metros`)?.editando ? (
                              <Input
                                type="number"
                                value={edicaoMap.get(`${ordem.id}-metros`)?.valor || ''}
                                onChange={(e) => atualizarValorEdicao(ordem.id, 'metros', e.target.value)}
                                className="h-6 text-xs p-1 font-bold"
                                autoFocus
                                onBlur={() => salvarEdicaoCelula(ordem.id, 'metros')}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') salvarEdicaoCelula(ordem.id, 'metros');
                                  if (e.key === 'Escape') cancelarEdicaoCelula(ordem.id, 'metros');
                                }}
                              />
                            ) : (
                              <p className="text-xs font-mono font-bold text-blue-700 dark:text-blue-300">{ordem.metros}m</p>
                            )}
                          </div>
                        </div>

                        {/* Data Entrada */}
                        <div className="space-y-1">
                          <label className="text-xs font-mono font-bold text-gray-600 dark:text-gray-400">ENTRADA</label>
                          <div
                            onClick={() => iniciarEdicaoCelula(ordem.id, 'dataEntrada', ordem.dataEntrada)}
                            className="p-2 bg-gray-100 dark:bg-gray-800 rounded border border-gray-300 dark:border-gray-600 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 transition-all"
                          >
                            {edicaoMap.get(`${ordem.id}-dataEntrada`)?.editando ? (
                              <Input
                                type="date"
                                value={edicaoMap.get(`${ordem.id}-dataEntrada`)?.valor || ''}
                                onChange={(e) => atualizarValorEdicao(ordem.id, 'dataEntrada', e.target.value)}
                                className="h-6 text-xs p-1"
                                autoFocus
                                onBlur={() => salvarEdicaoCelula(ordem.id, 'dataEntrada')}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') salvarEdicaoCelula(ordem.id, 'dataEntrada');
                                  if (e.key === 'Escape') cancelarEdicaoCelula(ordem.id, 'dataEntrada');
                                }}
                              />
                            ) : (
                              <p className="text-xs font-mono font-semibold">{formatarData(ordem.dataEntrada)}</p>
                            )}
                          </div>
                        </div>

                        {/* Data Saída */}
                        <div className="space-y-1">
                          <label className="text-xs font-mono font-bold text-gray-600 dark:text-gray-400">SAÍDA</label>
                          <div
                            onClick={() => iniciarEdicaoCelula(ordem.id, 'dataSaida', ordem.dataSaida)}
                            className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded border-2 border-blue-400 cursor-pointer hover:bg-blue-200 dark:hover:bg-blue-900/50 transition-all"
                          >
                            {edicaoMap.get(`${ordem.id}-dataSaida`)?.editando ? (
                              <Input
                                type="date"
                                value={edicaoMap.get(`${ordem.id}-dataSaida`)?.valor || ''}
                                onChange={(e) => atualizarValorEdicao(ordem.id, 'dataSaida', e.target.value)}
                                className="h-6 text-xs p-1 font-bold"
                                autoFocus
                                onBlur={() => salvarEdicaoCelula(ordem.id, 'dataSaida')}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') salvarEdicaoCelula(ordem.id, 'dataSaida');
                                  if (e.key === 'Escape') cancelarEdicaoCelula(ordem.id, 'dataSaida');
                                }}
                              />
                            ) : (
                              <p className="text-xs font-mono font-bold text-blue-700 dark:text-blue-300">{formatarData(ordem.dataSaida)}</p>
                            )}
                          </div>
                        </div>

                        {/* Data Entrega */}
                        <div className="space-y-1">
                          <label className="text-xs font-mono font-bold text-gray-600 dark:text-gray-400">ENTREGA</label>
                          <div
                            onClick={() => iniciarEdicaoCelula(ordem.id, 'dataEntrega', ordem.dataEntrega)}
                            className="p-2 bg-gray-100 dark:bg-gray-800 rounded border border-gray-300 dark:border-gray-600 cursor-pointer hover:bg-gray-200 dark:hover:bg-gray-700 transition-all"
                          >
                            {edicaoMap.get(`${ordem.id}-dataEntrega`)?.editando ? (
                              <Input
                                type="date"
                                value={edicaoMap.get(`${ordem.id}-dataEntrega`)?.valor || ''}
                                onChange={(e) => atualizarValorEdicao(ordem.id, 'dataEntrega', e.target.value)}
                                className="h-6 text-xs p-1"
                                autoFocus
                                onBlur={() => salvarEdicaoCelula(ordem.id, 'dataEntrega')}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') salvarEdicaoCelula(ordem.id, 'dataEntrega');
                                  if (e.key === 'Escape') cancelarEdicaoCelula(ordem.id, 'dataEntrega');
                                }}
                              />
                            ) : (
                              <p className="text-xs font-mono font-semibold">{formatarData(ordem.dataEntrega)}</p>
                            )}
                          </div>
                        </div>

                        {/* Status */}
                        <div className="space-y-1">
                          <label className="text-xs font-mono font-bold text-gray-600 dark:text-gray-400">STATUS</label>
                          <Select 
                            value={ordem.status}
                            onValueChange={(novoStatus) => {
                              const statusValidos = ['EM PRODUÇÃO', 'AGUARDANDO', 'CONCLUÍDO', 'CANCELADA'];
                              if (statusValidos.includes(novoStatus)) {
                                atualizarOrdem(ordem.id, { status: novoStatus as any });
                              }
                            }}
                          >
                            <SelectTrigger className="h-8 text-xs">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="EM PRODUÇÃO">EM PRODUÇÃO</SelectItem>
                              <SelectItem value="AGUARDANDO">AGUARDANDO</SelectItem>
                              <SelectItem value="CONCLUÍDO">CONCLUÍDO</SelectItem>
                              <SelectItem value="CANCELADA">CANCELADA</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Resumo de Horas */}
        <Card className="brutalist-card">
          <CardHeader className="pb-3">
            <CardTitle className="font-mono text-sm">RESUMO DE HORAS - {tearSelecionado}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2 md:gap-4">
              <div className="border-2 border-border p-3 text-center">
                <p className="font-mono text-xs text-muted-foreground">TOTAL PROGRAMADO</p>
                <p className="font-mono text-lg font-bold">{totalProgramado.toFixed(1)}h</p>
              </div>
              <div className="border-2 border-border p-3 text-center">
                <p className="font-mono text-xs text-muted-foreground">LIMITE DIÁRIO</p>
                <p className="font-mono text-lg font-bold">{limiteDiario}h</p>
              </div>
              <div className="border-2 border-border p-3 text-center">
                <p className="font-mono text-xs text-muted-foreground">DISPONÍVEL</p>
                <p className="font-mono text-lg font-bold">{disponivel.toFixed(1)}h</p>
              </div>
              <div className="border-2 border-border p-3 text-center">
                <p className="font-mono text-xs text-muted-foreground">DIAS DE PRODUÇÃO</p>
                <p className="font-mono text-lg font-bold">{diasProducaoMaximo} dias</p>
              </div>
              <div className="border-2 border-border p-3 text-center">
                <p className="font-mono text-xs text-muted-foreground">TOTAL AGUARDANDO</p>
                <p className="font-mono text-lg font-bold">{totalAguardando}m</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
