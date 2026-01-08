'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import DashboardLayout from "@/components/DashboardLayout";
import AlertasPanel from "@/components/AlertasPanel";
import { useOrdens, OrdemProducao } from "@/contexts/OrdensContext";
import { useAlertas } from "@/hooks/useAlertas";
import { getTodosTeares } from "@/data/teares";
import { Download, GripVertical, Printer, Save, Trash2, X, Plus, Copy } from "lucide-react";
import { useState, useCallback } from "react";

export default function ProgramacaoDiaria() {
  const { ordens, adicionarOrdem, atualizarOrdem, removerOrdem } = useOrdens();
  
  const teares = getTodosTeares();
  const [tearSelecionado, setTearSelecionado] = useState<string>(teares[0]?.id || '');
  const alertas = useAlertas(ordens, tearSelecionado);
  const [celulaEditando, setCelulaEditando] = useState<string | null>(null);
  const [valorEdicao, setValorEdicao] = useState<string>('');
  const [draggedItem, setDraggedItem] = useState<{ id: string; idx: number } | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);

  const ordensTear = ordens
    .filter((o) => o.tearAtribuido === tearSelecionado)
    .sort((a, b) => {
      if (a.numeroBoca !== b.numeroBoca) {
        return a.numeroBoca - b.numeroBoca;
      }
      return a.sequencia - b.sequencia;
    });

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

  const handleDrop = (toIdx: number) => {
    if (draggedItem && draggedItem.idx !== toIdx) {
      const novasOrdens = [...ordensTear];
      const [ordem] = novasOrdens.splice(draggedItem.idx, 1);
      novasOrdens.splice(toIdx, 0, ordem);
      
      novasOrdens.forEach((o, idx) => {
        atualizarOrdem(o.id, { sequencia: idx });
      });
    }
    setDraggedItem(null);
    setDragOverIdx(null);
  };

  // Função para extrair valor bruto (sem formatação)
  const extrairValorBruto = (campo: string, valor: any): string => {
    if (campo === 'largura' || campo === 'metros') {
      return String(valor).replace(/[^\d.-]/g, '');
    }
    return String(valor || '');
  };

  const iniciarEdicaoCelula = useCallback((ordemId: string, campo: string, valor: any) => {
    const valorBruto = extrairValorBruto(campo, valor);
    setCelulaEditando(`${ordemId}-${campo}`);
    setValorEdicao(valorBruto);
  }, []);

  const salvarEdicaoCelula = useCallback((ordemId: string, campo: string) => {
    if (!valorEdicao.trim()) {
      cancelarEdicaoCelula();
      return;
    }

    const ordem = ordens.find(o => o.id === ordemId);
    if (!ordem) {
      cancelarEdicaoCelula();
      return;
    }

    const atualizacao: any = {};
    
    try {
      if (campo === 'metros' || campo === 'largura' || campo === 'bocasUtilizadas' || campo === 'numeroBoca') {
        const valor = parseInt(valorEdicao);
        if (isNaN(valor) || valor < 0) {
          cancelarEdicaoCelula();
          return;
        }
        atualizacao[campo] = valor;
      } else if (campo === 'status') {
        const statusValidos = ['EM PRODUÇÃO', 'AGUARDANDO', 'CONCLUÍDO', 'CANCELADA'];
        if (!statusValidos.includes(valorEdicao)) {
          cancelarEdicaoCelula();
          return;
        }
        atualizacao[campo] = valorEdicao;
      } else {
        atualizacao[campo] = valorEdicao.trim();
      }
      
      atualizarOrdem(ordemId, atualizacao);
    } catch (erro) {
      console.error(`Erro ao salvar edição de ${campo}:`, erro);
    }
    
    setCelulaEditando(null);
    setValorEdicao('');
  }, [valorEdicao, ordens, atualizarOrdem]);

  const cancelarEdicaoCelula = useCallback(() => {
    setCelulaEditando(null);
    setValorEdicao('');
  }, []);

  const ehPrimeiraDaBoca = (ordem: OrdemProducao, idx: number): boolean => {
    if (idx === 0) return true;
    return ordensTear[idx - 1].numeroBoca !== ordem.numeroBoca;
  };

  const deveSerAzul = (ordem: OrdemProducao): boolean => {
    return ordem.status === 'AGUARDANDO';
  };

  const renderCelula = (ordem: OrdemProducao, campo: string, valor: any, isPrimeira: boolean = true) => {
    const isEditando = celulaEditando === `${ordem.id}-${campo}`;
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
        key={`${ordem.id}-${campo}`}
        className={`border-2 border-border p-1 text-xs cursor-pointer hover:bg-yellow-100 dark:hover:bg-yellow-900/30 ${
          isAzul ? 'text-blue-600 dark:text-blue-400' : 'text-black dark:text-white'
        } ${isAzul ? 'font-normal' : 'font-bold'}`}
        onClick={() => iniciarEdicaoCelula(ordem.id, campo, valor)}
      >
        {isEditando ? (
          <div className="flex gap-1 items-center" onClick={(e) => e.stopPropagation()}>
            {campo === 'status' ? (
              <Select value={valorEdicao} onValueChange={(v) => {
                setValorEdicao(v);
                setTimeout(() => salvarEdicaoCelula(ordem.id, campo), 50);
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
                onChange={(e) => setValorEdicao(e.target.value)}
                className="h-5 text-xs"
                autoFocus
                onClick={(e) => e.stopPropagation()}
              />
            )}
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
                cancelarEdicaoCelula();
              }}
              className="h-5 px-1 text-xs"
            >
              <X className="h-2.5 w-2.5" />
            </Button>
          </div>
        ) : (
          <span>{valorExibicao}</span>
        )}
      </td>
    );
  };

  const criarNovaOrdem = () => {
    const maxSequencia = ordensTear.length > 0 ? Math.max(...ordensTear.map(o => o.sequencia)) + 1 : 0;
    const maxBoca = ordensTear.length > 0 ? Math.max(...ordensTear.map(o => o.numeroBoca)) : 0;
    
    const novaOrdem: Omit<OrdemProducao, 'id' | 'dataLancamento'> = {
      op: `OP-${Date.now()}`,
      cliente: 'NOVO CLIENTE',
      referencia: 'REF',
      largura: 30,
      cor: 'COR',
      metros: 0,
      dataEntrega: new Date().toISOString().split('T')[0],
      tearAtribuido: tearSelecionado,
      bocasUtilizadas: 1,
      numeroBoca: maxBoca + 1,
      sequencia: maxSequencia,
      status: 'AGUARDANDO',
      dataEntrada: new Date().toISOString().split('T')[0],
      dataSaida: new Date().toISOString().split('T')[0],
      tempoProducaoMinutos: 0,
      observacoes: '',
    };
    
    adicionarOrdem(novaOrdem);
  };

  const duplicarOrdem = (ordem: OrdemProducao) => {
    const maxSequencia = ordensTear.length > 0 ? Math.max(...ordensTear.map(o => o.sequencia)) + 1 : 0;
    
    const ordemDuplicada: Omit<OrdemProducao, 'id' | 'dataLancamento'> = {
      ...ordem,
      op: `${ordem.op}-DUP`,
      sequencia: maxSequencia,
      status: 'AGUARDANDO',
    };
    
    adicionarOrdem(ordemDuplicada);
  };

  const removerOrdenFunc = (ordemId: string) => {
    removerOrdem(ordemId);
  };

  const calcularTotalHoras = () => {
    return ordensTear.reduce((total, ordem) => {
      const horas = (ordem.metros / 100) * 0.4;
      return total + horas;
    }, 0);
  };

  const calcularDiasProducao = () => {
    const totalMinutos = calcularTotalHoras() * 60;
    return Math.ceil(totalMinutos / (60 * 12));
  };

  const imprimirTear = () => {
    const html = `
      <html>
        <head>
          <title>Programação ${tearSelecionado}</title>
          <style>
            table { border-collapse: collapse; width: 100%; }
            th, td { border: 1px solid #000; padding: 8px; text-align: left; }
            th { background-color: #f0f0f0; font-weight: bold; }
          </style>
        </head>
        <body>
          <h1>Programação Diária - ${tearSelecionado}</h1>
          <table>
            <thead>
              <tr>
                <th>BOCA</th>
                <th>CLIENTE</th>
                <th>REFERÊNCIA</th>
                <th>LARGURA</th>
                <th>COR</th>
                <th>METROS</th>
                <th>ENTRADA</th>
                <th>SAÍDA</th>
                <th>ENTREGA</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              ${ordensTear.map(ordem => `
                <tr>
                  <td>${ordem.numeroBoca}</td>
                  <td>${ordem.cliente}</td>
                  <td>${ordem.referencia}</td>
                  <td>${ordem.largura}mm</td>
                  <td>${ordem.cor}</td>
                  <td>${ordem.metros}m</td>
                  <td>${ordem.dataEntrada}</td>
                  <td>${ordem.dataSaida}</td>
                  <td>${ordem.dataEntrega}</td>
                  <td>${ordem.status}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </body>
      </html>
    `;
    
    const printWindow = window.open('', '', 'width=900,height=600');
    if (printWindow) {
      printWindow.document.write(html);
      printWindow.document.close();
      setTimeout(() => printWindow.print(), 250);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-4 animate-in fade-in duration-500 p-4">
        <div className="border-b-2 border-border pb-3">
          <h1 className="text-2xl font-mono font-bold tracking-tight">PROGRAMAÇÃO DIÁRIA</h1>
          <p className="text-muted-foreground font-mono text-xs mt-1">
            CLIQUE EM QUALQUER CÉLULA PARA EDITAR | ARRASTE LINHAS PARA REORDENAR | ALTERE STATUS PARA AGUARDANDO PARA MUDAR PARA AZUL
          </p>
        </div>

        {/* Alertas */}
        <AlertasPanel alertas={alertas} titulo={`ALERTAS - ${tearSelecionado}`} />

        {/* Seletor de Tear */}
        <Card className="brutalist-card">
          <CardHeader className="pb-3">
            <CardTitle className="font-mono text-sm">SELECIONAR TEAR</CardTitle>
          </CardHeader>
          <CardContent className="pb-3">
            <div className="flex gap-3 items-end">
              <div className="flex-1">
                <label className="font-mono font-bold text-xs mb-2 block">TEAR</label>
                <Select value={tearSelecionado} onValueChange={setTearSelecionado}>
                  <SelectTrigger className="brutalist-input text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {teares.map((tear) => (
                      <SelectItem key={tear.id} value={tear.id}>
                        {tear.id} - {tear.descricao}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2">
                <Button
                  onClick={criarNovaOrdem}
                  className="brutalist-btn h-9 px-3 text-xs"
                >
                  <Plus className="h-3 w-3 mr-1" />
                  NOVA ORDEM
                </Button>
                <Button
                  onClick={imprimirTear}
                  className="brutalist-btn h-9 px-3 text-xs"
                >
                  <Printer className="h-3 w-3 mr-1" />
                  IMPRIMIR
                </Button>
                <Button
                  variant="outline"
                  className="border-border h-9 px-3 text-xs"
                >
                  <Download className="h-3 w-3 mr-1" />
                  Download
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabela de Ordens */}
        <Card className="brutalist-card">
          <CardHeader className="pb-3">
            <CardTitle className="font-mono text-sm">
              ORDENS PROGRAMADAS - {ordensTear.length} ORDEM(NS)
            </CardTitle>
          </CardHeader>
          <CardContent className="pb-3">
            {ordensTear.length === 0 ? (
              <div className="text-center py-6">
                <p className="font-mono text-muted-foreground text-xs">Nenhuma ordem programada para este tear</p>
                <Button
                  onClick={criarNovaOrdem}
                  className="brutalist-btn mt-4 text-xs"
                >
                  <Plus className="h-3 w-3 mr-1" />
                  Criar Primeira Ordem
                </Button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-primary text-primary-foreground">
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">ARRASTE</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">BOCA</th>
                      <th className="border-2 border-border p-1 text-left font-mono font-bold">CLIENTE</th>
                      <th className="border-2 border-border p-1 text-left font-mono font-bold">REFERÊNCIA</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">LARGURA</th>
                      <th className="border-2 border-border p-1 text-left font-mono font-bold">COR</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">METROS</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">ENTRADA</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">SAÍDA</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">ENTREGA</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">STATUS</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">OK</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">AÇÕES</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ordensTear.map((ordem, idx) => {
                      const isPrimeira = ehPrimeiraDaBoca(ordem, idx);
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
                          onDrop={() => handleDrop(idx)}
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
                          {renderCelula(ordem, 'referencia', ordem.referencia, isPrimeira)}
                          {renderCelula(ordem, 'largura', ordem.largura, isPrimeira)}
                          {renderCelula(ordem, 'cor', ordem.cor, isPrimeira)}
                          {renderCelula(ordem, 'metros', ordem.metros, isPrimeira)}
                          {renderCelula(ordem, 'dataEntrada', ordem.dataEntrada, isPrimeira)}
                          {renderCelula(ordem, 'dataSaida', ordem.dataSaida, isPrimeira)}
                          {renderCelula(ordem, 'dataEntrega', ordem.dataEntrega, isPrimeira)}
                          {renderCelula(ordem, 'status', ordem.status, isPrimeira)}
                          <td className="border-2 border-border p-1 text-center bg-gray-50 dark:bg-gray-900/30">
                            {/* Coluna em branco para assinatura */}
                          </td>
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
            )}
          </CardContent>
        </Card>

        {/* Resumo de Horas */}
        <Card className="brutalist-card">
          <CardHeader className="pb-3">
            <CardTitle className="font-mono text-sm">RESUMO DE HORAS - {tearSelecionado}</CardTitle>
          </CardHeader>
          <CardContent className="pb-3">
            <div className="grid grid-cols-4 gap-4">
              <div>
                <p className="font-mono text-xs text-muted-foreground">TOTAL PROGRAMADO</p>
                <p className="font-mono text-lg font-bold">{calcularTotalHoras().toFixed(1)}h</p>
              </div>
              <div>
                <p className="font-mono text-xs text-muted-foreground">LIMITE DIÁRIO</p>
                <p className="font-mono text-lg font-bold">12h</p>
              </div>
              <div>
                <p className="font-mono text-xs text-muted-foreground">DISPONÍVEL</p>
                <p className="font-mono text-lg font-bold">{(12 - calcularTotalHoras()).toFixed(1)}h</p>
              </div>
              <div>
                <p className="font-mono text-xs text-muted-foreground">DIAS DE PRODUÇÃO</p>
                <p className="font-mono text-lg font-bold">{calcularDiasProducao()} dias</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
