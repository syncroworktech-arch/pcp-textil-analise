import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useOrdens, OrdemProducao } from "@/contexts/OrdensContext";
import { getTodosTeares } from "@/data/teares";
import { Download, Edit2, Printer, Save, Trash2, X } from "lucide-react";
import { useState } from "react";

export default function ProgramacaoDiaria() {
  const { ordens, atualizarOrdem, removerOrdem } = useOrdens();
  const teares = getTodosTeares();
  const [tearSelecionado, setTearSelecionado] = useState<string>(teares[0]?.id || '');
  const [celulaEditando, setCelulaEditando] = useState<string | null>(null);
  const [valorEdicao, setValorEdicao] = useState<string>('');

  const ordensTear = ordens.filter((o) => o.tearAtribuido === tearSelecionado);

  const iniciarEdicaoCelula = (ordemId: string, campo: string, valor: any) => {
    setCelulaEditando(`${ordemId}-${campo}`);
    setValorEdicao(String(valor || ''));
  };

  const salvarEdicaoCelula = (ordemId: string, campo: string) => {
    const ordem = ordens.find(o => o.id === ordemId);
    if (ordem) {
      const atualizacao: any = {};
      
      if (campo === 'metros' || campo === 'largura' || campo === 'bocasUtilizadas') {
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

  const statusColors: Record<string, string> = {
    'AGUARDANDO': 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300',
    'EM PRODUÇÃO': 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300',
    'CONCLUÍDO': 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300',
    'CANCELADA': 'bg-gray-100 dark:bg-gray-900/30 text-gray-800 dark:text-gray-300',
  };

  const imprimirTear = () => {
    const tearInfo = teares.find((t) => t.id === tearSelecionado);
    const html = `
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8">
        <title>Programação ${tearSelecionado}</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          h1 { text-align: center; border-bottom: 3px solid #000; padding-bottom: 10px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th { background-color: #2E75B6; color: white; padding: 10px; text-align: left; border: 1px solid #000; }
          td { padding: 10px; border: 1px solid #000; }
          tr:nth-child(even) { background-color: #f9f9f9; }
          .status-em-producao { background-color: #B4C7E7; font-weight: bold; }
          .status-concluido { background-color: #C6EFCE; font-weight: bold; }
          .status-aguardando { background-color: #FFC7CE; font-weight: bold; }
        </style>
      </head>
      <body>
        <h1>PROGRAMAÇÃO DE PRODUÇÃO - ${tearSelecionado}</h1>
        <p><strong>${tearInfo?.descricao}</strong></p>
        <p>Data: ${new Date().toLocaleDateString('pt-BR')}</p>
        <table>
          <thead>
            <tr>
              <th>SEQ</th>
              <th>OP</th>
              <th>CLIENTE</th>
              <th>PRODUTO</th>
              <th>LARGURA</th>
              <th>COR</th>
              <th>BOCA</th>
              <th>QTD (m)</th>
              <th>ENTREGA</th>
              <th>STATUS</th>
            </tr>
          </thead>
          <tbody>
            ${ordensTear.map((ordem, idx) => `
              <tr>
                <td>${idx + 1}</td>
                <td>${ordem.op}</td>
                <td>${ordem.cliente}</td>
                <td>${ordem.referencia}</td>
                <td>${ordem.largura}mm</td>
                <td>${ordem.cor}</td>
                <td>${ordem.bocasUtilizadas}</td>
                <td>${ordem.metros}</td>
                <td>${ordem.dataEntrega}</td>
                <td class="status-${ordem.status.toLowerCase().replace(' ', '-')}">${ordem.status}</td>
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

  const renderCelula = (ordem: OrdemProducao, campo: string, valor: any, idx: number) => {
    const celulaId = `${ordem.id}-${campo}`;
    const editando = celulaEditando === celulaId;

    if (editando) {
      if (campo === 'status') {
        return (
          <td key={celulaId} className="border-2 border-border p-2">
            <Select
              value={valorEdicao}
              onValueChange={(value) => setValorEdicao(value)}
            >
              <SelectTrigger className="h-8 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="AGUARDANDO">AGUARDANDO</SelectItem>
                <SelectItem value="EM PRODUÇÃO">EM PRODUÇÃO</SelectItem>
                <SelectItem value="CONCLUÍDO">CONCLUÍDO</SelectItem>
                <SelectItem value="CANCELADA">CANCELADA</SelectItem>
              </SelectContent>
            </Select>
            <div className="flex gap-1 mt-1">
              <Button
                size="sm"
                onClick={() => salvarEdicaoCelula(ordem.id, campo)}
                className="h-6 px-2 text-xs"
              >
                <Save className="h-3 w-3" />
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={cancelarEdicaoCelula}
                className="h-6 px-2 text-xs border-border"
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          </td>
        );
      }

      return (
        <td key={celulaId} className="border-2 border-border p-2">
          <Input
            type={campo === 'metros' || campo === 'largura' || campo === 'bocasUtilizadas' ? 'number' : campo === 'dataEntrega' ? 'date' : 'text'}
            value={valorEdicao}
            onChange={(e) => setValorEdicao(e.target.value)}
            className="h-8 text-xs"
            autoFocus
          />
          <div className="flex gap-1 mt-1">
            <Button
              size="sm"
              onClick={() => salvarEdicaoCelula(ordem.id, campo)}
              className="h-6 px-2 text-xs"
            >
              <Save className="h-3 w-3" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={cancelarEdicaoCelula}
              className="h-6 px-2 text-xs border-border"
            >
              <X className="h-3 w-3" />
            </Button>
          </div>
        </td>
      );
    }

    // Modo visualização
    let conteudo = valor;
    if (campo === 'metros' || campo === 'largura' || campo === 'bocasUtilizadas') {
      conteudo = valor;
    } else if (campo === 'dataEntrega') {
      conteudo = valor;
    }

    return (
      <td
        key={celulaId}
        className="border-2 border-border p-2 font-mono text-xs cursor-pointer hover:bg-secondary/50 transition-colors"
        onClick={() => iniciarEdicaoCelula(ordem.id, campo, valor)}
      >
        {conteudo}
      </td>
    );
  };

  return (
    <DashboardLayout>
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="border-b-2 border-border pb-6">
          <h1 className="text-3xl font-mono font-bold tracking-tight">PROGRAMAÇÃO DIÁRIA</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">
            CLIQUE EM QUALQUER CÉLULA PARA EDITAR - CADA CAMPO É INDEPENDENTE
          </p>
        </div>

        <div className="space-y-6">
          {/* Seletor de Tear */}
          <Card className="brutalist-card">
            <CardHeader>
              <CardTitle className="font-mono">SELECIONAR TEAR</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex gap-4 items-end">
                <div className="flex-1">
                  <label className="font-mono font-bold text-sm mb-2 block">TEAR</label>
                  <Select value={tearSelecionado} onValueChange={setTearSelecionado}>
                    <SelectTrigger className="brutalist-input">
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
                    className="brutalist-btn h-10 px-4"
                  >
                    <Printer className="h-4 w-4 mr-2" />
                    Imprimir
                  </Button>
                  <Button
                    variant="outline"
                    className="border-border h-10 px-4"
                  >
                    <Download className="h-4 w-4 mr-2" />
                    Download
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tabela de Ordens */}
          <Card className="brutalist-card">
            <CardHeader>
              <CardTitle className="font-mono">
                ORDENS PROGRAMADAS - {ordensTear.length} ORDEM(NS)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {ordensTear.length === 0 ? (
                <div className="text-center py-12">
                  <p className="font-mono text-muted-foreground">Nenhuma ordem programada para este tear</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="bg-primary text-primary-foreground">
                        <th className="border-2 border-border p-2 text-left font-mono font-bold text-xs">SEQ</th>
                        <th className="border-2 border-border p-2 text-left font-mono font-bold text-xs">OP</th>
                        <th className="border-2 border-border p-2 text-left font-mono font-bold text-xs">CLIENTE</th>
                        <th className="border-2 border-border p-2 text-left font-mono font-bold text-xs">PRODUTO</th>
                        <th className="border-2 border-border p-2 text-center font-mono font-bold text-xs">LARGURA</th>
                        <th className="border-2 border-border p-2 text-center font-mono font-bold text-xs">COR</th>
                        <th className="border-2 border-border p-2 text-center font-mono font-bold text-xs">BOCA</th>
                        <th className="border-2 border-border p-2 text-center font-mono font-bold text-xs">QTD (m)</th>
                        <th className="border-2 border-border p-2 text-center font-mono font-bold text-xs">ENTREGA</th>
                        <th className="border-2 border-border p-2 text-center font-mono font-bold text-xs">STATUS</th>
                        <th className="border-2 border-border p-2 text-center font-mono font-bold text-xs">REMOVER</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ordensTear.map((ordem, idx) => (
                        <tr key={ordem.id} className="border-b border-border hover:bg-secondary/20">
                          <td className="border-2 border-border p-2 font-mono text-xs">{idx + 1}</td>
                          {renderCelula(ordem, 'op', ordem.op, idx)}
                          {renderCelula(ordem, 'cliente', ordem.cliente, idx)}
                          {renderCelula(ordem, 'referencia', ordem.referencia, idx)}
                          {renderCelula(ordem, 'largura', `${ordem.largura}mm`, idx)}
                          {renderCelula(ordem, 'cor', ordem.cor, idx)}
                          {renderCelula(ordem, 'bocasUtilizadas', ordem.bocasUtilizadas, idx)}
                          {renderCelula(ordem, 'metros', ordem.metros, idx)}
                          {renderCelula(ordem, 'dataEntrega', ordem.dataEntrega, idx)}
                          {renderCelula(ordem, 'status', ordem.status, idx)}
                          <td className="border-2 border-border p-2 text-center">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => removerOrdem(ordem.id)}
                              className="h-7 px-2 border-red-300 text-red-600"
                            >
                              <Trash2 className="h-3 w-3" />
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
        </div>
      </div>
    </DashboardLayout>
  );
}
