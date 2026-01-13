'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useOrdens, OrdemProducao } from '@/contexts/OrdensContext';
import { getTodosTeares } from '@/data/teares';
import { calcularDataSaidaPorHoras } from '@/lib/dateUtils';
import { programacaoInteligente } from '@/lib/programacaoIA';
import { GripVertical, Save, Trash2, X, Copy, Zap } from "lucide-react";
import { useState, useCallback, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";

export default function ProgramacaoDiaria() {
  const { ordens, adicionarOrdem, atualizarOrdem, removerOrdem } = useOrdens();
  
  const teares = getTodosTeares();
  const [tearSelecionado, setTearSelecionado] = useState<string>(teares[0]?.id || '');
  
  // Estado de edição: Map com chave "ordemId-campo"
  const [edicaoMap, setEdicaoMap] = useState<Map<string, { valor: string; editando: boolean }>>(new Map());
  const [draggedItem, setDraggedItem] = useState<{ id: string; idx: number } | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  
  // Estado de seleção de linhas
  const [linhasSelecionadas, setLinhasSelecionadas] = useState<Set<string>>(new Set());
  const [filtroStatus, setFiltroStatus] = useState<string>('TODOS');

  const handleDragStart = (ordemId: string, idx: number) => {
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
  const iniciarEdicaoCelula = useCallback((ordemId: string, campo: string, valor: any) => {
    const chave = `${ordemId}-${campo}`;
    const valorBruto = extrairValorBruto(campo, valor);
    
    setEdicaoMap((prev) => {
      const novoMap = new Map(prev);
      novoMap.set(chave, { valor: valorBruto, editando: true });
      return novoMap;
    });
  }, []);

  // Salvar edição de célula
  const salvarEdicaoCelula = useCallback((ordemId: string, campo: string) => {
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
      } else if (campo === 'dataEntrada' || campo === 'dataSaida' || campo === 'dataEntrega') {
        const dataRegex = /^\d{4}-\d{2}-\d{2}$/;
        if (!dataRegex.test(estadoEdicao.valor)) {
          cancelarEdicaoCelula(ordemId, campo);
          return;
        }
        atualizacao[campo] = estadoEdicao.valor;
      } else {
        atualizacao[campo] = estadoEdicao.valor.trim();
      }
      
      atualizarOrdem(ordemId, atualizacao);
    } catch (erro) {
      console.error(`Erro ao salvar edição de ${campo}:`, erro);
    }
    
    cancelarEdicaoCelula(ordemId, campo);
  }, [edicaoMap, ordens, atualizarOrdem]);

  // Limpar edições de ordens que não estão mais no tear selecionado
  useEffect(() => {
    const ordensDoTearIds = new Set(ordensDoTear.map(o => o.id));
    const edicoesPorLimpar: string[] = [];
    
    edicaoMap.forEach((_, chave) => {
      const ordemId = chave.split('-')[0];
      if (!ordensDoTearIds.has(ordemId)) {
        edicoesPorLimpar.push(chave);
      }
    });
    
    if (edicoesPorLimpar.length > 0) {
      setEdicaoMap((prev) => {
        const novoMap = new Map(prev);
        edicoesPorLimpar.forEach(chave => novoMap.delete(chave));
        return novoMap;
      });
    }
  }, [tearSelecionado]);

  // Cancelar edição de célula
  const cancelarEdicaoCelula = useCallback((ordemId: string, campo: string) => {
    const chave = `${ordemId}-${campo}`;
    setEdicaoMap((prev) => {
      const novoMap = new Map(prev);
      novoMap.delete(chave);
      return novoMap;
    });
  }, []);

  // Atualizar valor de edição
  const atualizarValorEdicao = useCallback((ordemId: string, campo: string, novoValor: string) => {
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

  const formatarData = (data: string): string => {
    if (!data) return '';
    const [ano, mes, dia] = data.split('-');
    return `${dia}/${mes}/${ano}`;
  };

  const renderCelula = (ordem: OrdemProducao, campo: string, valor: any, isPrimeira: boolean = true) => {
    const chave = `${ordem.id}-${campo}`;
    const estadoEdicao = edicaoMap.get(chave);
    const isEditando = estadoEdicao?.editando ?? false;
    const valorEdicao = estadoEdicao?.valor ?? '';
    const isAzul = deveSerAzul(ordem);
    

    
    // Valor formatado para exibição
    let valorExibicao = valor;
    if (campo === 'largura') {
      valorExibicao = `${valor}mm`;
    } else if (campo === 'metros') {
      valorExibicao = `${valor}m`;
    } else if (campo === 'dataEntrada' || campo === 'dataSaida' || campo === 'dataEntrega') {
      valorExibicao = formatarData(valor);
    }
    
    const handleStatusChange = (novoStatus: string) => {
      atualizarValorEdicao(ordem.id, campo, novoStatus);
      
      const atualizacao: any = {};
      const statusValidos = ['EM PRODUÇÃO', 'AGUARDANDO', 'CONCLUÍDO', 'CANCELADA'];
      if (statusValidos.includes(novoStatus)) {
        atualizacao[campo] = novoStatus;
        atualizarOrdem(ordem.id, atualizacao);
      }
      
      cancelarEdicaoCelula(ordem.id, campo);
    };
    
    // Determinar se o campo deve ter borda (apenas campos importantes)
    const camposComBorda = ['dataSaida', 'dataEntrega', 'status', 'metros', 'dataEntrada'];
    const temBorda = camposComBorda.includes(campo);
    
    return (
      <td
        key={chave}
        className={`${
          temBorda ? 'border-2 border-border' : 'border-b border-border'
        } p-1 text-xs cursor-pointer transition-all duration-150 ${
          isEditando ? 'bg-yellow-50 dark:bg-yellow-900/20' : 'hover:bg-yellow-50 dark:hover:bg-yellow-900/20'
        } ${
          isAzul ? 'text-blue-600 dark:text-blue-400' : 'text-black dark:text-white'
        } ${isAzul ? 'font-normal' : 'font-bold'}`}
        onClick={() => iniciarEdicaoCelula(ordem.id, campo, valor)}
      >
        {isEditando ? (
          <div className="flex gap-1 items-center" onClick={(e) => e.stopPropagation()}>
            {campo === 'status' ? (
              <Select value={valorEdicao || ordem.status} onValueChange={handleStatusChange}>
                <SelectTrigger className="h-5 text-xs">
                  <SelectValue placeholder="Selecione status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EM PRODUÇÃO">EM PRODUÇÃO</SelectItem>
                  <SelectItem value="AGUARDANDO">AGUARDANDO</SelectItem>
                  <SelectItem value="CONCLUÍDO">CONCLUÍDO</SelectItem>
                  <SelectItem value="CANCELADA">CANCELADA</SelectItem>
                </SelectContent>
              </Select>
            ) : campo === 'numeroBoca' ? (
              <Select value={valorEdicao || String(valor)} onValueChange={(novaBoca) => {
                const bocaNum = parseInt(novaBoca);
                if (!isNaN(bocaNum) && bocaNum > 0) {
                  const atualizacao: any = {};
                  atualizacao[campo] = bocaNum;
                  atualizarOrdem(ordem.id, atualizacao);
                  cancelarEdicaoCelula(ordem.id, campo);
                }
              }}>
                <SelectTrigger className="h-6 text-xs">
                  <SelectValue placeholder="Selecione boca" />
                </SelectTrigger>
                <SelectContent>
                  {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => (
                    <SelectItem key={num} value={String(num)}>
                      Boca {num}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <Input
                type={campo.includes('data') ? 'date' : campo === 'largura' || campo === 'metros' ? 'number' : 'text'}
                value={valorEdicao}
                onChange={(e) => atualizarValorEdicao(ordem.id, campo, e.target.value)}
                className="h-8 text-sm px-2 py-1 bg-white dark:bg-slate-900 border-2 border-blue-500 rounded text-black dark:text-white font-semibold"
                autoFocus
                onClick={(e) => e.stopPropagation()}
              />
            )
            }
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
        ) : (
          <span>{valorExibicao}</span>
        )}
      </td>
    );
  };

  const adicionarNovaOrdem = () => {
    const novaOrdem: Omit<OrdemProducao, 'id' | 'dataLancamento'> = {
      op: `OP-${Date.now()}`,
      cliente: 'NOVO CLIENTE',
      referencia: 'REF',
      largura: 30,
      cor: 'COR',
      metros: 0,
      dataEntrada: new Date().toISOString().split('T')[0],
      dataSaida: new Date().toISOString().split('T')[0],
      dataEntrega: new Date().toISOString().split('T')[0],
      status: 'AGUARDANDO',
      numeroBoca: 1,
      bocasUtilizadas: 1,
      tearAtribuido: tearSelecionado,
      sequencia: ordens.length,
      tempoProducaoMinutos: 0,
      observacoes: '',
      metrosPorHora: 16,
      tipoProducao: 'REPOSICAO',
    };
    adicionarOrdem(novaOrdem);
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

  const removerOrdenFunc = (ordemId: string) => {
    removerOrdem(ordemId);
  };

  const aplicarProgramacaoInteligente = () => {
    if (!tear || ordensAguardando.length === 0) return;
    
    const atualizacoes = programacaoInteligente(
      ordensAguardando,
      { id: tear.id, bocas: tear.bocas, descricao: tear.descricao },
      ordensEmProducao
    );
    
    atualizacoes.forEach((dados, ordemId) => {
      atualizarOrdem(ordemId, {
        numeroBoca: dados.numeroBoca,
        status: 'EM PRODUCAO' as any,
        sequencia: dados.sequencia
      });
    });
  };

  const ordensDoTear = ordens
    .filter(o => o.tearAtribuido === tearSelecionado)
    .sort((a, b) => {
      if (a.numeroBoca !== b.numeroBoca) {
        return a.numeroBoca - b.numeroBoca;
      }
      return a.sequencia - b.sequencia;
    });

  const tear = teares.find(t => t.id === tearSelecionado);

  // Calcular resumo de horas - SEPARADO POR STATUS E BOCA
  // Apenas ordens EM PRODUÇÃO
  const ordensEmProducao = ordensDoTear.filter(o => o.status === 'EM PRODUÇÃO');
  const ordensAguardando = ordensDoTear.filter(o => o.status === 'AGUARDANDO');
  
  // Total programado (apenas EM PRODUÇÃO) em horas
  const totalProgramado = ordensEmProducao.reduce((acc, o) => acc + o.tempoProducaoMinutos, 0) / 60;
  const limiteDiario = 12;
  const disponivel = limiteDiario - totalProgramado;
  
  // Calcular dias de produção por BOCA (cada boca produz independentemente)
  // Velocidade média: 100 metros/hora (ajustável conforme sua máquina)
  const velocidadeProducaoMetrosPorHora = 100;
  const horasPorDia = 12;
  
  // Agrupar ordens em produção por boca
  const metrosPorBoca = new Map<number, number>();
  ordensEmProducao.forEach(o => {
    const boca = o.numeroBoca;
    const metrosAtuais = metrosPorBoca.get(boca) || 0;
    metrosPorBoca.set(boca, metrosAtuais + o.metros);
  });
  
  // Calcular dias máximo entre todas as bocas
  let diasProducaoMaximo = 0;
  metrosPorBoca.forEach((metros) => {
    const horasNecessarias = metros / velocidadeProducaoMetrosPorHora;
    const dias = Math.ceil(horasNecessarias / horasPorDia);
    diasProducaoMaximo = Math.max(diasProducaoMaximo, dias);
  });
  
  // Total de ordens aguardando
  const totalAguardando = ordensAguardando.reduce((acc, o) => acc + o.metros, 0);

  return (
    <DashboardLayout>
      <div className="space-y-4 animate-in fade-in duration-500 p-4">
        <div className="border-b-2 border-border pb-3">
          <h1 className="text-2xl font-mono font-bold tracking-tight">PROGRAMAÇÃO DIÁRIA</h1>
          <p className="text-muted-foreground font-mono text-xs mt-1">
            CLIQUE EM QUALQUER CÉLULA PARA EDITAR | ARRASTE LINHAS PARA REORDENAR | ALTERE STATUS PARA AGUARDANDO PARA MUDAR PARA AZUL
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
                  onClick={adicionarNovaOrdem}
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
              
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
                {teares.map((tear) => (
                  <button
                    key={tear.id}
                    onClick={() => setTearSelecionado(tear.id)}
                    className={`px-3 py-3 md:px-4 md:py-4 rounded-lg font-mono font-bold text-sm md:text-base transition-all duration-200 border-2 cursor-pointer ${
                        tearSelecionado === tear.id
                          ? 'bg-blue-600 text-white border-blue-700 shadow-lg scale-105 hover:bg-blue-700'
                          : 'bg-gray-100 text-gray-800 border-gray-300 hover:bg-gray-200 hover:border-gray-400'
                      }`}
                    title={tear.id}
                  >
                    {tear.id.replace('TEAR-', '')}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabela de Ordens */}
        <Card className="brutalist-card">
          <CardHeader className="pb-3">
            <CardTitle className="font-mono text-sm">
              ORDENS PROGRAMADAS - {ordensDoTear.length} ORDEM(NS)
            </CardTitle>
          </CardHeader>
          <CardContent className="pb-3 p-2 md:p-6">
            <div className="overflow-x-auto -mx-2 md:mx-0">
              <table className="w-full text-xs md:text-sm">
                <thead>
                  <tr className="bg-primary text-primary-foreground">
                    <th className="border-2 border-border p-1 md:p-2 text-center font-mono font-bold">ARRASTE</th>
                    <th className="border-2 border-border p-1 md:p-2 text-left font-mono font-bold">BOCA</th>
                    <th className="border-2 border-border p-1 md:p-2 text-left font-mono font-bold hidden sm:table-cell">CLIENTE</th>
                    <th className="border-2 border-border p-1 md:p-2 text-left font-mono font-bold">OP</th>
                    <th className="border-2 border-border p-1 md:p-2 text-left font-mono font-bold hidden lg:table-cell">REFERÊNCIA</th>
                    <th className="border-2 border-border p-1 md:p-2 text-center font-mono font-bold hidden md:table-cell">LARGURA</th>
                    <th className="border-2 border-border p-1 md:p-2 text-left font-mono font-bold">COR</th>
                    <th className="border-2 border-border p-1 md:p-2 text-center font-mono font-bold">METROS</th>
                    <th className="border-2 border-border p-1 md:p-2 text-center font-mono font-bold hidden md:table-cell">ENTRADA</th>
                    <th className="border-2 border-border p-1 md:p-2 text-center font-mono font-bold">SAÍDA</th>
                    <th className="border-2 border-border p-1 md:p-2 text-center font-mono font-bold hidden md:table-cell">ENTREGA</th>
                    <th className="border-2 border-border p-1 md:p-2 text-center font-mono font-bold">STATUS</th>
                    <th className="border-2 border-border p-1 md:p-2 text-center font-mono font-bold">AÇÕES</th>
                  </tr>
                </thead>
                <tbody>
                  {ordensDoTear.map((ordem, idx) => {
                    const isPrimeira = ehPrimeiraDaBoca(ordem, idx, ordensDoTear);
                    const isAzul = deveSerAzul(ordem);
                    const isDragging = draggedItem?.id === ordem.id;
                    const isDragOver = dragOverIdx === idx;
                    
                    return (
                      <tr
                        key={ordem.id}
                        draggable
                        onDragStart={() => handleDragStart(ordem.id, idx)}
                        onDragEnd={handleDragEnd}
                        onDragOver={(e) => handleDragOver(e, idx)}
                        onDrop={() => handleDrop(idx, ordensDoTear)}
                        className={`border-b border-border hover:bg-secondary/20 transition-all ${
                          isDragging ? 'opacity-50 bg-yellow-100 dark:bg-yellow-900/20' : ''
                        } ${
                          isDragOver ? 'bg-green-100 dark:bg-green-900/20 border-b-4 border-green-500' : ''
                        } ${
                          isAzul ? 'bg-blue-50 dark:bg-blue-950/10' : 'bg-white dark:bg-background'
                        }`}
                      >
                        <td className="border-2 border-border p-1 md:p-2 text-center cursor-move hover:bg-gray-200 dark:hover:bg-gray-700">
                          <GripVertical className="h-3 w-3 md:h-4 md:w-4 mx-auto" />
                        </td>
                        {renderCelula(ordem, 'numeroBoca', ordem.numeroBoca, isPrimeira)}
                        <td className="border-2 border-border p-1 md:p-2 text-left hidden sm:table-cell">{renderCelula(ordem, 'cliente', ordem.cliente, isPrimeira)}</td>
                        {renderCelula(ordem, 'op', ordem.op, isPrimeira)}
                        <td className="border-2 border-border p-1 md:p-2 text-left hidden lg:table-cell">{renderCelula(ordem, 'referencia', ordem.referencia, isPrimeira)}</td>
                        <td className="border-2 border-border p-1 md:p-2 text-center hidden md:table-cell">{renderCelula(ordem, 'largura', ordem.largura, isPrimeira)}</td>
                        {renderCelula(ordem, 'cor', ordem.cor, isPrimeira)}
                        {renderCelula(ordem, 'metros', ordem.metros, isPrimeira)}
                        <td className="border-2 border-border p-1 md:p-2 text-center hidden md:table-cell">{renderCelula(ordem, 'dataEntrada', ordem.dataEntrada, isPrimeira)}</td>
                        {renderCelula(ordem, 'dataSaida', ordem.dataSaida, isPrimeira)}
                        <td className="border-2 border-border p-1 md:p-2 text-center hidden md:table-cell">{renderCelula(ordem, 'dataEntrega', ordem.dataEntrega, isPrimeira)}</td>
                        {renderCelula(ordem, 'status', ordem.status, isPrimeira)}
                        <td className="border-2 border-border p-1 md:p-2 text-center flex gap-0.5 md:gap-1 justify-center">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => duplicarOrdem(ordem)}
                            title="Duplicar"
                            className="h-6 md:h-5 px-1 text-xs"
                          >
                            <Copy className="h-3 w-3 md:h-3 md:w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => removerOrdenFunc(ordem.id)}
                            title="Remover"
                            className="h-6 md:h-5 px-1 text-xs text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-3 w-3 md:h-3 md:w-3" />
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

        {/* Resumo de Horas */}
        <Card className="brutalist-card">
          <CardHeader className="pb-3">
            <CardTitle className="font-mono text-sm">RESUMO DE HORAS - {tearSelecionado}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-4 gap-4">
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
                <p className="font-mono text-xs text-muted-foreground">DIAS DE PRODUÇÃO (EM PRODUÇÃO)</p>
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
