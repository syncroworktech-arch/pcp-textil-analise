import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import DashboardLayout from "@/components/DashboardLayout";
import AlertasPanel from "@/components/AlertasPanel";
import { useOrdens, OrdemProducao } from "@/contexts/OrdensContext";
import { useAlertas } from "@/hooks/useAlertas";
import { getTodosTeares } from "@/data/teares";
import { Download, GripVertical, Printer, Save, Trash2, X } from "lucide-react";
import { useState } from "react";
import { ehProducaoAtual } from "@/lib/sequenciadorBocas";

export default function ProgramacaoDiaria() {
  const { ordens, atualizarOrdem, removerOrdem, reordenarOrdensTear } = useOrdens();
  
  const teares = getTodosTeares();
  const [tearSelecionado, setTearSelecionado] = useState<string>(teares[0]?.id || '');
  const alertas = useAlertas(ordens, tearSelecionado);
  const [celulaEditando, setCelulaEditando] = useState<string | null>(null);
  const [valorEdicao, setValorEdicao] = useState<string>('');
  const [draggedItem, setDraggedItem] = useState<{ id: string; idx: number } | null>(null);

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
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (toIdx: number) => {
    if (draggedItem && draggedItem.idx !== toIdx) {
      // Reordenar as ordens do tear selecionado
      const novasOrdens = [...ordensTear];
      const [ordem] = novasOrdens.splice(draggedItem.idx, 1);
      novasOrdens.splice(toIdx, 0, ordem);
      
      // Atualizar sequência de cada ordem
      novasOrdens.forEach((o, idx) => {
        atualizarOrdem(o.id, { sequencia: idx });
      });
    }
    setDraggedItem(null);
  };

  const iniciarEdicaoCelula = (ordemId: string, campo: string, valor: any) => {
    setCelulaEditando(`${ordemId}-${campo}`);
    setValorEdicao(String(valor || ''));
  };

  const salvarEdicaoCelula = (ordemId: string, campo: string) => {
    const ordem = ordens.find(o => o.id === ordemId);
    if (ordem) {
      const atualizacao: any = {};
      
      if (campo === 'metros' || campo === 'largura' || campo === 'bocasUtilizadas' || campo === 'numeroBoca') {
        atualizacao[campo] = parseInt(valorEdicao) || 0;
      } else {
        atualizacao[campo] = valorEdicao;
      }
      
      atualizarOrdem(ordemId, atualizacao);
    }
    setCelulaEditando(null);
    setValorEdicao('');
  };

  const cancelarEdicaoCelula = () => {
    setCelulaEditando(null);
    setValorEdicao('');
  };

  const ehPrimeiraDaBoca = (ordem: OrdemProducao, idx: number): boolean => {
    if (idx === 0) return true;
    return ordensTear[idx - 1].numeroBoca !== ordem.numeroBoca;
  };

  const renderCelula = (ordem: OrdemProducao, campo: string, valor: any, isPrimeira: boolean = true) => {
    const isEditando = celulaEditando === `${ordem.id}-${campo}`;
    
    return (
      <td
        key={`${ordem.id}-${campo}`}
        className={`border-2 border-border p-1 text-xs cursor-pointer hover:bg-yellow-100 dark:hover:bg-yellow-900/30 ${
          isPrimeira ? 'text-black dark:text-white font-bold' : 'text-blue-600 dark:text-blue-400'
        }`}
        onClick={() => iniciarEdicaoCelula(ordem.id, campo, valor)}
      >
        {isEditando ? (
          <div className="flex gap-1">
            <Input
              type={campo.includes('data') ? 'date' : campo === 'numeroBoca' || campo === 'largura' ? 'number' : 'text'}
              value={valorEdicao}
              onChange={(e) => setValorEdicao(e.target.value)}
              className="h-5 text-xs"
              autoFocus
            />
            <Button
              size="sm"
              onClick={() => salvarEdicaoCelula(ordem.id, campo)}
              className="h-5 px-1 text-xs"
            >
              <Save className="h-2.5 w-2.5" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={cancelarEdicaoCelula}
              className="h-5 px-1 text-xs"
            >
              <X className="h-2.5 w-2.5" />
            </Button>
          </div>
        ) : (
          <span className={ehProducaoAtual(ordem, ordens) ? 'text-black dark:text-white font-bold' : 'text-blue-600 dark:text-blue-400'}>
            {valor}
          </span>
        )}
      </td>
    );
  };

  const imprimirTear = () => {
    const html = `
      <html>
      <head>
        <style>
          body { font-family: monospace; margin: 10px; }
          table { border-collapse: collapse; width: 100%; }
          th, td { border: 1px solid black; padding: 5px; text-align: left; }
          th { background-color: #f0f0f0; font-weight: bold; }
          .seq { width: 30px; }
          .boca { width: 40px; }
        </style>
      </head>
      <body>
        <h2>${tearSelecionado}</h2>
        <p>Data: ${new Date().toLocaleDateString('pt-BR')}</p>
        <table>
          <thead>
            <tr>
              <th>BOCA</th>
              <th>CLIENTE</th>
              <th>REFERÊNCIA</th>
              <th>LARGURA</th>
              <th>COR</th>
              <th>ENTRADA</th>
              <th>SAÍDA</th>
              <th>ENTREGA</th>
              <th>STATUS</th>
              <th>OK</th>
            </tr>
          </thead>
          <tbody>
            ${ordensTear.map((ordem) => `
              <tr>
                <td>${ordem.numeroBoca}</td>
                <td>${ordem.cliente}</td>
                <td>${ordem.referencia}</td>
                <td>${ordem.largura}mm</td>
                <td>${ordem.cor}</td>
                <td>${ordem.dataEntrada}</td>
                <td>${ordem.dataSaida}</td>
                <td>${ordem.dataEntrega}</td>
                <td>${ordem.status}</td>
                <td></td>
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
            CLIQUE EM QUALQUER CÉLULA PARA EDITAR | ARRASTE LINHAS PARA REORDENAR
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
                  onClick={imprimirTear}
                  className="brutalist-btn h-9 px-3 text-xs"
                >
                  <Printer className="h-3 w-3 mr-1" />
                  Imprimir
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
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">ENTRADA</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">SAÍDA</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">ENTREGA</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">STATUS</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">OK</th>
                      <th className="border-2 border-border p-1 text-center font-mono font-bold">REMOVER</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ordensTear.map((ordem, idx) => {
                      const isPrimeira = ehPrimeiraDaBoca(ordem, idx);
                      return (
                      <tr
                        key={ordem.id}
                        draggable
                        onDragStart={() => handleDragStart(ordem.id, idx)}
                        onDragEnd={handleDragEnd}
                        onDragOver={handleDragOver}
                        onDrop={() => handleDrop(idx)}
                        className={`border-b border-border hover:bg-secondary/20 ${
                          draggedItem?.id === ordem.id ? 'opacity-50 bg-yellow-100 dark:bg-yellow-900/20' : ''
                        } ${
                          ehProducaoAtual(ordem, ordens) ? 'bg-white dark:bg-background' : 'bg-blue-50 dark:bg-blue-950/10'
                        }`}
                      >
                        <td className="border-2 border-border p-1 text-center cursor-move">
                          <GripVertical className="h-3 w-3 mx-auto" />
                        </td>
                        {renderCelula(ordem, 'numeroBoca', ordem.numeroBoca, isPrimeira)}
                        {renderCelula(ordem, 'cliente', ordem.cliente, isPrimeira)}
                        {renderCelula(ordem, 'referencia', ordem.referencia, isPrimeira)}
                        {renderCelula(ordem, 'largura', `${ordem.largura}mm`, isPrimeira)}
                        {renderCelula(ordem, 'cor', ordem.cor, isPrimeira)}
                        {renderCelula(ordem, 'dataEntrada', ordem.dataEntrada, isPrimeira)}
                        {renderCelula(ordem, 'dataSaida', ordem.dataSaida, isPrimeira)}
                        {renderCelula(ordem, 'dataEntrega', ordem.dataEntrega, isPrimeira)}
                        {renderCelula(ordem, 'status', isPrimeira ? 'EM PRODUÇÃO' : 'AGUARDANDO', isPrimeira)}
                        <td className="border-2 border-border p-1 text-center bg-gray-50 dark:bg-gray-900/30">
                          {/* Coluna em branco para assinatura */}
                        </td>
                        <td className="border-2 border-border p-1 text-center">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => removerOrdem(ordem.id)}
                            className="h-6 px-1 border-red-300 text-red-600 text-xs"
                          >
                            <Trash2 className="h-2.5 w-2.5" />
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
          <CardContent>
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center">
                <p className="font-mono text-xs text-muted-foreground mb-1">TOTAL PROGRAMADO</p>
                <p className="font-mono text-lg font-bold">
                  {(ordensTear.reduce((total, o) => total + (o.metros / 1200), 0)).toFixed(1)}h
                </p>
              </div>
              <div className="text-center">
                <p className="font-mono text-xs text-muted-foreground mb-1">LIMITE DIARIO</p>
                <p className="font-mono text-lg font-bold">12h</p>
              </div>
              <div className="text-center">
                <p className="font-mono text-xs text-muted-foreground mb-1">DISPONIVEL</p>
                <p className="font-mono text-lg font-bold">
                  {Math.max(0, 12 - (ordensTear.reduce((total, o) => total + (o.metros / 1200), 0))).toFixed(1)}h
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
