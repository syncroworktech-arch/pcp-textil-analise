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

const formatarData = (data: string | Date | null | undefined): string => {
  if (!data) return '';
  try {
    const d = typeof data === 'string' ? new Date(data) : data;
    return d.toLocaleDateString('pt-BR');
  } catch {
    return '';
  }
};

export default function Relatorio() {
  const { ordens, adicionarOrdem, atualizarOrdem, removerOrdem } = useOrdens();
  const { data: maquinas } = trpc.maquinas.listar.useQuery();
  const salvarPlanilhaWord = trpc.planilhas.salvarComUpload.useMutation();
  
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
      
      atualizarOrdem(ordemId, atualizacao);
    } catch (erro) {
      console.error(`Erro ao salvar edição de ${campo}:`, erro);
    }
    
    cancelarEdicaoCelula(ordemId, campo);
  }, [edicaoMap, ordens, atualizarOrdem]);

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
    if (campo === 'largura') {
      valorExibicao = `${valor}mm`;
    } else if (campo === 'metros') {
      valorExibicao = `${valor}m`;
    }
    

    
    return (
      <td
        key={chave}
        className={`border border-border p-1 text-xs cursor-pointer transition-all duration-150 ${
          isEditando ? 'bg-yellow-50 dark:bg-yellow-900/20' : 'hover:bg-yellow-50 dark:hover:bg-yellow-900/20'
        } ${
          isAzul ? 'text-blue-600 dark:text-blue-400' : 'text-black dark:text-white'
        } ${isAzul ? 'font-normal' : 'font-bold'}`}
        onClick={() => iniciarEdicaoCelula(ordem.id, campo, valor)}
      >
        {isEditando ? (
          <div className="flex gap-1 items-center" onClick={(e) => e.stopPropagation()}>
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
                className="h-8 text-sm px-2 py-1 bg-white dark:bg-slate-900 border-2 border-blue-500 rounded text-black dark:text-white font-semibold"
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
      await abrirWordAutomaticamente(doc, nomeArquivo);
      toast.success('Relatório Diário aberto no Word');
    } catch (error) {
      console.error('Erro ao gerar Word:', error);
      toast.error('Erro ao gerar relatório');
    }
  };

  const ordensAgrupadas = tearsSelecionados.reduce((acc, tearId) => {
    const ordensDoTear = ordens
      .filter(o => String(o.maquinaId) === String(tearId))
      .sort((a, b) => {
        if (a.numeroBoca !== b.numeroBoca) {
          return a.numeroBoca - b.numeroBoca;
        }
        return a.sequencia - b.sequencia;
      });
    
    if (ordensDoTear.length > 0) {
      acc[tearId] = ordensDoTear;
    }
    return acc;
  }, {} as Record<string, any[]>);

  return (
    <DashboardLayout>
      <div className="space-y-4 animate-in fade-in duration-500 p-4">
        <div className="border-b-2 border-border pb-3">
          <h1 className="text-2xl font-mono font-bold tracking-tight">RELATÓRIO DIÁRIO</h1>
          <p className="text-muted-foreground font-mono text-xs mt-1">
            CLIQUE EM QUALQUER CÉLULA PARA EDITAR | SELECIONE TEARES PARA VISUALIZAR
          </p>
          <p className="text-yellow-500 font-mono text-sm mt-2 print:block font-bold">
            Última alteração: {ordens.length > 0 ? ordens.reduce((max, o) => {
              if (!max) return o.dataUltimaAlteracao || new Date().toLocaleString('pt-BR');
              if (!o.dataUltimaAlteracao) return max;
              return new Date(o.dataUltimaAlteracao) > new Date(max) ? o.dataUltimaAlteracao : max;
            }, '') || new Date().toLocaleString('pt-BR') : new Date().toLocaleString('pt-BR')}
          </p>
        </div>

        {/* Seletor de Teares */}
        <Card className="brutalist-card">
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
                    try {
                      const ordensParaWord = ordens.map(o => ({
                        id: typeof o.id === 'number' ? o.id : parseInt(String(o.id), 10),
                        tear: String(o.maquinaId || ''),
                        boca: o.numeroBoca || 0,
                        cliente: o.cliente,
                        op: o.op,
                        referencia: o.referencia,
                        largura: `${String(o.largura)}mm`,
                        cor: o.cor,
                        metros: `${String(o.metros)}m`,
                        entrada: o.dataEntrada ? new Date(o.dataEntrada).toLocaleDateString('pt-BR') : '',
                        saida: o.dataSaida ? new Date(o.dataSaida).toLocaleDateString('pt-BR') : '',
                        entrega: o.dataEntrega ? new Date(o.dataEntrega).toLocaleDateString('pt-BR') : '',
                        status: o.status,
                      }));
                      const blob = await gerarWordRelatorio(ordensParaWord, tearsSelecionados.map(String));
                      const nomeArquivo = `Relatorio-${new Date().toISOString().split('T')[0]}.docx`;
                      
                      // Converter blob para base64
                      const arrayBuffer = await blob.arrayBuffer();
                      const buffer = Buffer.from(arrayBuffer);
                      const arquivoBase64 = buffer.toString('base64');
                      
                      // Salvar no banco de dados com upload para S3
                      await salvarPlanilhaWord.mutateAsync({
                        tipo: 'relatorio',
                        nomeArquivo,
                        arquivoBase64,
                      });
                      
                      toast.success('Relatório salvo com sucesso em Configurações > Planilhas em Word');
                    } catch (erro) {
                      console.error('Erro ao salvar relatório:', erro);
                      toast.error('Erro ao salvar relatório');
                    }
                  }}
                  className="h-9 md:h-10 px-4 md:px-5 text-xs md:text-sm font-semibold bg-green-600 hover:bg-green-700"
                >
                  <Save className="h-4 w-4 md:h-5 md:w-5 mr-1" />
                  Salvar Alterações
                </Button>
                <Button
                  onClick={async () => {
                    try {
                      const ordensParaWord = ordens.map(o => ({
                        id: typeof o.id === 'number' ? o.id : parseInt(String(o.id), 10),
                        tear: String(o.maquinaId || ''),
                        boca: o.numeroBoca || 0,
                        cliente: o.cliente,
                        op: o.op,
                        referencia: o.referencia,
                        largura: `${String(o.largura)}mm`,
                        cor: o.cor,
                        metros: `${String(o.metros)}m`,
                        entrada: o.dataEntrada ? new Date(o.dataEntrada).toLocaleDateString('pt-BR') : '',
                        saida: o.dataSaida ? new Date(o.dataSaida).toLocaleDateString('pt-BR') : '',
                        entrega: o.dataEntrega ? new Date(o.dataEntrega).toLocaleDateString('pt-BR') : '',
                        status: o.status,
                      }));
                      const blob = await gerarWordRelatorio(ordensParaWord, tearsSelecionados.map(String));
                      const nomeArquivo = `Relatorio-${new Date().toISOString().split('T')[0]}.docx`;
                      await abrirWordAutomaticamente(blob, nomeArquivo);
                      toast.success('Documento Word gerado com sucesso!');
                    } catch (erro) {
                      console.error('Erro ao gerar Word:', erro);
                      toast.error('Erro ao gerar documento Word');
                    }
                  }}
                  className="brutalist-btn h-9 md:h-10 px-4 md:px-5 text-xs md:text-sm font-semibold ml-auto"
                >
                  <Printer className="h-4 w-4 md:h-5 md:w-5 mr-1" />
                  Imprimir
                </Button>
              </div>
              
              <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-2">
                {teares.map((tear) => (
                  <button
                    key={tear.id}
                    onClick={() => toggleTear(tear.id)}
                    className={`
                      px-3 py-3 md:px-4 md:py-4 rounded-lg font-mono font-bold text-sm md:text-base
                      transition-all duration-200 border-2 cursor-pointer
                      ${
                        tearsSelecionados.includes(tear.id)
                          ? 'bg-blue-600 text-white border-blue-700 shadow-lg scale-105 hover:bg-blue-700'
                          : 'bg-gray-100 text-gray-800 border-gray-300 hover:bg-gray-200 hover:border-gray-400'
                      }
                    `}
                    title={String(tear.id)}
                  >
                    {String(tear.id).replace('TEAR-', '')}
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabelas de Ordens por Tear */}
        {Object.entries(ordensAgrupadas).map(([tearId, ordensDoTear]) => (
          <Card key={tearId} className="brutalist-card">
            <CardHeader className="pb-3">
              <CardTitle className="font-mono text-sm">
                {tearId} - {ordensDoTear.length} ORDEM(NS)
              </CardTitle>
            </CardHeader>
            <CardContent className="pb-3">
              <div className="overflow-x-auto relatorio-print-container">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-primary text-primary-foreground">
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">ARRASTE</th>
                      <th className="border-2 border-border p-1 text-left font-mono font-bold">BOCA</th>
                      <th className="border-2 border-border p-1 text-left font-mono font-bold">CLIENTE</th>
                      <th className="border-2 border-border p-1 text-left font-mono font-bold">OP</th>
                      <th className="border-2 border-border p-1 text-left font-mono font-bold">REFERÊNCIA</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">LARGURA</th>
                      <th className="border-2 border-border p-1 text-left font-mono font-bold">COR</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">METROS</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">ENTRADA</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">SAÍDA</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">ENTREGA</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">STATUS</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">AÇÕES</th>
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
                          className={`border-b border-border hover:bg-secondary/20 transition-all ${
                            isDragging ? 'opacity-50 bg-yellow-100 dark:bg-yellow-900/20' : ''
                          } ${
                            isDragOver ? 'bg-green-100 dark:bg-green-900/20 border-b-4 border-green-500' : ''
                          } ${
                            isAzul ? 'bg-blue-50 dark:bg-blue-950/10' : 'bg-white dark:bg-background'
                          }`}
                        >
                          <td className="border-2 border-border p-1 text-center cursor-move hover:bg-gray-200 dark:hover:bg-gray-700">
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
                          {renderCelula(ordem, 'status', ordem.status, isPrimeira)}
                          <td className="border-2 border-border p-1 text-center flex gap-1 justify-center">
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
        ))}
      </div>
    </DashboardLayout>
  );
}
