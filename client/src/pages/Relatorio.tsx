import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { useOrdens, OrdemProducao } from "@/contexts/OrdensContext";
import { useDragDrop } from "@/hooks/useDragDrop";
import { getTodosTeares } from "@/data/teares";
import { Download, GripVertical, Printer, Save, Trash2, X } from "lucide-react";
import { useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { ehProducaoAtual } from "@/lib/sequenciadorBocas";

export default function Relatorio() {
  const { ordens, atualizarOrdem, removerOrdem, reordenarOrdensTear } = useOrdens();
  const { draggedItem, handleDragStart, handleDragEnd, handleDragOver, handleDrop } = useDragDrop();
  
  const teares = getTodosTeares();
  const [tearsSelecionados, setTearsSelecionados] = useState<string[]>([teares[0]?.id || '']);
  const [celulaEditando, setCelulaEditando] = useState<string | null>(null);
  const [valorEdicao, setValorEdicao] = useState<string>('');

  const toggleTear = (tearId: string) => {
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

  const reordenarLinhas = (tearId: string, fromIndex: number, toIndex: number) => {
    const ordensTear = ordens
      .filter((o) => o.tearAtribuido === tearId)
      .sort((a, b) => a.sequencia - b.sequencia);
    
    const novaSequencia = [...ordensTear];
    const [removido] = novaSequencia.splice(fromIndex, 1);
    novaSequencia.splice(toIndex, 0, removido);
    
    const novaSequenciaIds = novaSequencia.map((o) => o.id);
    reordenarOrdensTear(tearId, novaSequenciaIds);
  };

  const imprimirTodos = () => {
    tearsSelecionados.forEach((tearId) => {
      const tearInfo = teares.find((t) => t.id === tearId);
      const ordensTear = ordens
        .filter((o) => o.tearAtribuido === tearId)
        .sort((a, b) => a.sequencia - b.sequencia);
      
      const html = `
        <!DOCTYPE html>
        <html lang="pt-BR">
        <head>
          <meta charset="UTF-8">
          <title>Programação ${tearId}</title>
          <style>
            body { font-family: 'Courier New', monospace; margin: 20px; }
            h1 { text-align: center; border-bottom: 3px solid #000; padding-bottom: 10px; font-size: 24px; }
            p { text-align: center; margin: 5px 0; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 12px; }
            th { background-color: #000; color: white; padding: 8px; text-align: left; border: 1px solid #000; font-weight: bold; }
            td { padding: 8px; border: 1px solid #000; }
            tr:nth-child(even) { background-color: #f5f5f5; }
            .seq { text-align: center; width: 30px; }
            .boca { text-align: center; width: 40px; }
            .status { text-align: center; }
            .ok { background-color: #fff; }
            @media print { body { margin: 0; page-break-after: always; } }
          </style>
        </head>
        <body>
          <h1>PROGRAMAÇÃO DE PRODUÇÃO</h1>
          <p><strong>${tearId} - ${tearInfo?.descricao}</strong></p>
          <p>Data: ${new Date().toLocaleDateString('pt-BR')}</p>
          <table>
            <thead>
                      <tr>
                        <th class="boca">BOCA</th>
                <th>CLIENTE</th>
                <th>REFERÊNCIA</th>
                <th>LARGURA</th>
                <th>COR</th>
                <th>ENTRADA</th>
                <th>SAÍDA</th>
                <th>ENTREGA</th>
                <th class="status">STATUS</th>
                <th class="ok">OK</th>
              </tr>
            </thead>
            <tbody>
              ${ordensTear.map((ordem, idx) => `
                <tr>
                  <td class="boca">${ordem.numeroBoca}</td>
                  <td>${ordem.cliente}</td>
                  <td>${ordem.referencia}</td>
                  <td>${ordem.largura}mm</td>
                  <td>${ordem.cor}</td>
                  <td>${ordem.dataEntrada}</td>
                  <td>${ordem.dataSaida}</td>
                  <td>${ordem.dataEntrega}</td>
                  <td class="status">${ordem.status}</td>
                  <td class="ok"></td>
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
    });
  };

  const renderCelula = (ordem: OrdemProducao, campo: string, valor: any) => {
    const celulaId = `${ordem.id}-${campo}`;
    const editando = celulaEditando === celulaId;

    if (editando) {
      if (campo === 'status') {
        return (
          <td key={celulaId} className="border-2 border-border p-1">
            <Select
              value={valorEdicao}
              onValueChange={(value) => setValorEdicao(value)}
            >
              <SelectTrigger className="h-7 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="AGUARDANDO">AGUARDANDO</SelectItem>
                <SelectItem value="EM PRODUÇÃO">EM PRODUÇÃO</SelectItem>
                <SelectItem value="CONCLUÍDO">CONCLUÍDO</SelectItem>
                <SelectItem value="CANCELADA">CANCELADA</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex gap-0.5 mt-0.5">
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
                className="h-5 px-1 text-xs border-border"
              >
                <X className="h-2.5 w-2.5" />
              </Button>
            </div>
          </td>
        );
      }

      return (
        <td key={celulaId} className="border-2 border-border p-1">
          <Input
            type={campo === 'metros' || campo === 'largura' || campo === 'bocasUtilizadas' || campo === 'numeroBoca' ? 'number' : campo === 'dataEntrada' || campo === 'dataSaida' || campo === 'dataEntrega' ? 'date' : 'text'}
            value={valorEdicao}
            onChange={(e) => setValorEdicao(e.target.value)}
            className="h-7 text-xs"
            autoFocus
          />
          <div className="flex gap-0.5 mt-0.5">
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
              className="h-5 px-1 text-xs border-border"
            >
              <X className="h-2.5 w-2.5" />
            </Button>
          </div>
        </td>
      );
    }

    return (
      <td
        key={celulaId}
        className={`border-2 border-border p-1 font-mono text-xs cursor-pointer hover:bg-secondary/50 transition-colors ${
          ehProducaoAtual(ordem, ordens) ? 'text-black dark:text-white font-bold' : 'text-blue-600 dark:text-blue-400'
        }`}
        onClick={() => iniciarEdicaoCelula(ordem.id, campo, valor)}
      >
        {valor}
      </td>
    );
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-in fade-in duration-500 p-6">
      <div className="border-b-2 border-border pb-4">
        <h1 className="text-3xl font-mono font-bold tracking-tight">RELATÓRIO DIÁRIO</h1>
        <p className="text-muted-foreground font-mono text-xs mt-1">
          SELECIONE TEARES | CLIQUE EM CÉLULA PARA EDITAR | ARRASTE PARA REORDENAR
        </p>
      </div>

      {/* Seletor de Teares */}
      <Card className="brutalist-card">
        <CardHeader>
          <CardTitle className="font-mono text-sm">SELECIONAR TEARES</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex gap-2">
              <Button
                size="sm"
                onClick={selecionarTodos}
                className="brutalist-btn text-xs h-8"
              >
                Selecionar Todos
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={limparSelecao}
                className="border-border text-xs h-8"
              >
                Limpar Seleção
              </Button>
              <Button
                size="sm"
                onClick={imprimirTodos}
                className="brutalist-btn text-xs h-8 ml-auto"
              >
                <Printer className="h-3 w-3 mr-1" />
                Imprimir Selecionados
              </Button>
            </div>

            <div className="grid grid-cols-4 gap-3">
              {teares.map((tear) => (
                <label key={tear.id} className="flex items-center gap-2 cursor-pointer p-2 border-2 border-border rounded hover:bg-secondary/30">
                  <Checkbox
                    checked={tearsSelecionados.includes(tear.id)}
                    onCheckedChange={() => toggleTear(tear.id)}
                  />
                  <span className="font-mono text-xs">{tear.id}</span>
                </label>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabelas por Tear */}
      {tearsSelecionados.map((tearId) => {
        const tearInfo = teares.find((t) => t.id === tearId);
        const ordensTear = ordens
          .filter((o) => o.tearAtribuido === tearId)
          .sort((a, b) => a.sequencia - b.sequencia);

        return (
          <Card key={tearId} className="brutalist-card">
            <CardHeader>
              <CardTitle className="font-mono text-sm">
                {tearId} - {tearInfo?.descricao} ({ordensTear.length} ORDEM(NS))
              </CardTitle>
            </CardHeader>
            <CardContent>
              {ordensTear.length === 0 ? (
                <div className="text-center py-6">
                  <p className="font-mono text-muted-foreground text-xs">Nenhuma ordem programada</p>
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
                      {ordensTear.map((ordem, idx) => (
                        <tr
                          key={ordem.id}
                          draggable
                          onDragStart={() => handleDragStart(ordem.id, idx)}
                          onDragEnd={handleDragEnd}
                          onDragOver={handleDragOver}
                          onDrop={() => handleDrop(idx, (from, to) => reordenarLinhas(tearId, from, to))}
                          className={`border-b border-border hover:bg-secondary/20 ${
                            draggedItem?.id === ordem.id ? 'opacity-50 bg-yellow-100 dark:bg-yellow-900/20' : ''
                          } ${
                            ehProducaoAtual(ordem, ordens) ? 'bg-white dark:bg-background' : 'bg-blue-50 dark:bg-blue-950/10'
                          }`}
                        >
                          <td className="border-2 border-border p-1 text-center cursor-move">
                            <GripVertical className="h-3 w-3 mx-auto" />
                          </td>
                          {renderCelula(ordem, 'numeroBoca', ordem.numeroBoca)}
                          {renderCelula(ordem, 'cliente', ordem.cliente)}
                          {renderCelula(ordem, 'referencia', ordem.referencia)}
                          {renderCelula(ordem, 'largura', `${ordem.largura}mm`)}
                          {renderCelula(ordem, 'cor', ordem.cor)}
                          {renderCelula(ordem, 'dataEntrada', ordem.dataEntrada)}
                          {renderCelula(ordem, 'dataSaida', ordem.dataSaida)}
                          {renderCelula(ordem, 'dataEntrega', ordem.dataEntrega)}
                          {renderCelula(ordem, 'status', ordem.status)}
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
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
      </div>
    </DashboardLayout>
  );
}
