import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useOrdens } from "@/contexts/OrdensContext";
import { getTodosTeares } from "@/data/teares";
import { CheckSquare2, Download, Printer, Square } from "lucide-react";
import { useState } from "react";

export default function Relatorio() {
  const { ordens } = useOrdens();
  const teares = getTodosTeares();
  const [selectedTears, setSelectedTears] = useState<string[]>([]);

  const toggleTear = (tearId: string) => {
    setSelectedTears((prev) =>
      prev.includes(tearId) ? prev.filter((id) => id !== tearId) : [...prev, tearId]
    );
  };

  const selectAllTears = () => {
    setSelectedTears(teares.map((t) => t.id));
  };

  const clearTears = () => {
    setSelectedTears([]);
  };

  const getTearOrdens = (tearId: string) => {
    return ordens.filter((o) => o.tearAtribuido === tearId);
  };

  const printReport = (tearId: string) => {
    const tear = teares.find((t) => t.id === tearId);
    const tearOrdens = getTearOrdens(tearId);

    const html = `
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8">
        <title>Programação ${tearId}</title>
        <style>
          body { font-family: 'Courier New', monospace; margin: 20px; }
          h1 { text-align: center; border-bottom: 3px solid #000; padding-bottom: 10px; font-size: 24px; }
          .tear-info { margin: 10px 0; font-weight: bold; }
          .date { margin: 10px 0; font-size: 12px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th { background-color: #2E75B6; color: white; padding: 12px; text-align: left; border: 2px solid #000; font-weight: bold; }
          td { padding: 10px; border: 1px solid #000; }
          tr:nth-child(even) { background-color: #f5f5f5; }
          .status-em-producao { background-color: #B4C7E7; font-weight: bold; }
          .status-concluido { background-color: #C6EFCE; font-weight: bold; }
          .status-aguardando { background-color: #FFC7CE; font-weight: bold; }
          .status-cancelada { background-color: #E2EFDA; font-weight: bold; }
          .notes { margin-top: 30px; border: 2px solid #000; padding: 15px; min-height: 100px; }
          .signature { margin-top: 40px; display: flex; justify-content: space-between; }
          .sig-line { border-top: 1px solid #000; width: 150px; text-align: center; font-size: 12px; }
        </style>
      </head>
      <body>
        <h1>PROGRAMAÇÃO DE PRODUÇÃO</h1>
        <div class="tear-info">TEAR: ${tearId} - ${tear?.descricao || ''}</div>
        <div class="date">Data: ${new Date().toLocaleDateString('pt-BR')} - Hora: ${new Date().toLocaleTimeString('pt-BR')}</div>
        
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
            ${tearOrdens.map((ordem, idx) => `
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

        <div class="notes">
          <strong>OBSERVAÇÕES:</strong><br><br><br>
        </div>

        <div class="signature">
          <div class="sig-line">Programador</div>
          <div class="sig-line">Supervisor</div>
          <div class="sig-line">Gerente</div>
        </div>
      </body>
      </html>
    `;

    const printWindow = window.open('', '', 'width=1000,height=700');
    if (printWindow) {
      printWindow.document.write(html);
      printWindow.document.close();
      setTimeout(() => printWindow.print(), 250);
    }
  };

  const downloadReport = (tearId: string) => {
    const tear = teares.find((t) => t.id === tearId);
    const tearOrdens = getTearOrdens(tearId);

    const html = `
      <!DOCTYPE html>
      <html lang="pt-BR">
      <head>
        <meta charset="UTF-8">
        <title>Programação ${tearId}</title>
        <style>
          body { font-family: 'Courier New', monospace; margin: 20px; }
          h1 { text-align: center; border-bottom: 3px solid #000; padding-bottom: 10px; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; }
          th { background-color: #2E75B6; color: white; padding: 12px; text-align: left; border: 2px solid #000; }
          td { padding: 10px; border: 1px solid #000; }
          tr:nth-child(even) { background-color: #f5f5f5; }
        </style>
      </head>
      <body>
        <h1>PROGRAMAÇÃO DE PRODUÇÃO - ${tearId}</h1>
        <p><strong>${tear?.descricao}</strong></p>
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
            ${tearOrdens.map((ordem, idx) => `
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
                <td>${ordem.status}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob([html], { type: 'text/html' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Programacao_${tearId}_${new Date().toISOString().split('T')[0]}.html`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  const allSelected = teares.length > 0 && selectedTears.length === teares.length;

  return (
    <DashboardLayout>
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="border-b-2 border-border pb-6">
          <h1 className="text-3xl font-mono font-bold tracking-tight">RELATÓRIO DIÁRIO</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">
            VISUALIZAR E IMPRIMIR PROGRAMAÇÃO DIÁRIA POR TEAR
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Coluna de Seleção */}
          <div className="lg:col-span-1">
            <Card className="brutalist-card sticky top-4">
              <CardHeader>
                <CardTitle className="font-mono text-sm">TEARES</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={selectAllTears}
                    className="h-7 px-2 font-mono text-xs border-border flex-1"
                  >
                    Todas
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={clearTears}
                    className="h-7 px-2 font-mono text-xs border-border flex-1"
                  >
                    Limpar
                  </Button>
                </div>

                <div className="space-y-2 max-h-96 overflow-y-auto">
                  {teares.map((tear) => (
                    <button
                      key={tear.id}
                      onClick={() => toggleTear(tear.id)}
                      className={`w-full flex items-center gap-2 p-3 border-2 transition-all text-sm font-mono text-left ${
                        selectedTears.includes(tear.id)
                          ? 'border-primary bg-primary/10 text-primary font-bold'
                          : 'border-border bg-card text-foreground hover:border-primary/50'
                      }`}
                    >
                      {selectedTears.includes(tear.id) ? (
                        <CheckSquare2 className="h-4 w-4 flex-shrink-0" />
                      ) : (
                        <Square className="h-4 w-4 flex-shrink-0" />
                      )}
                      <span className="truncate">{tear.id}</span>
                    </button>
                  ))}
                </div>

                {selectedTears.length > 0 && (
                  <div className="text-xs font-mono text-muted-foreground bg-secondary/30 p-2 border border-border">
                    {selectedTears.length} tear(s) selecionado(s)
                  </div>
                )}

                {selectedTears.length > 0 && (
                  <div className="flex gap-2 pt-4 border-t-2 border-border">
                    <Button
                      size="sm"
                      className="brutalist-btn flex-1 h-9 text-xs"
                      onClick={() => {
                        selectedTears.forEach((tearId) => {
                          printReport(tearId);
                        });
                      }}
                    >
                      <Printer className="h-4 w-4 mr-1" />
                      Imprimir
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="border-border flex-1 h-9 text-xs"
                      onClick={() => {
                        selectedTears.forEach((tearId) => {
                          downloadReport(tearId);
                        });
                      }}
                    >
                      <Download className="h-4 w-4 mr-1" />
                      Download
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Coluna de Preview */}
          <div className="lg:col-span-3 space-y-6">
            {selectedTears.length === 0 ? (
              <Card className="brutalist-card">
                <CardContent className="p-12 text-center">
                  <p className="text-muted-foreground font-mono mb-4">
                    Selecione um ou mais teares para visualizar a programação
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Você pode imprimir um relatório por tear ou vários de uma vez
                  </p>
                </CardContent>
              </Card>
            ) : (
              selectedTears.map((tearId) => {
                const tear = teares.find((t) => t.id === tearId);
                const tearOrdens = getTearOrdens(tearId);

                return (
                  <Card key={tearId} className="brutalist-card">
                    <CardHeader>
                      <CardTitle className="font-mono flex items-center justify-between">
                        <span>{tearId} - {tear?.descricao}</span>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            className="brutalist-btn h-8 px-3 text-xs"
                            onClick={() => printReport(tearId)}
                          >
                            <Printer className="h-4 w-4 mr-1" />
                            Imprimir
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-border h-8 px-3 text-xs"
                            onClick={() => downloadReport(tearId)}
                          >
                            <Download className="h-4 w-4 mr-1" />
                            Download
                          </Button>
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {/* Info do Tear */}
                        <div className="grid grid-cols-4 gap-3">
                          <div className="border-2 border-border p-3 bg-secondary/20">
                            <div className="text-xs font-mono text-muted-foreground mb-1">TEAR</div>
                            <div className="font-mono font-bold">{tearId}</div>
                          </div>
                          <div className="border-2 border-border p-3 bg-secondary/20">
                            <div className="text-xs font-mono text-muted-foreground mb-1">TIPO</div>
                            <div className="font-mono font-bold text-sm">{tear?.tipo}</div>
                          </div>
                          <div className="border-2 border-border p-3 bg-secondary/20">
                            <div className="text-xs font-mono text-muted-foreground mb-1">BOCAS</div>
                            <div className="font-mono font-bold">{tear?.bocas}</div>
                          </div>
                          <div className="border-2 border-border p-3 bg-secondary/20">
                            <div className="text-xs font-mono text-muted-foreground mb-1">ORDENS</div>
                            <div className="font-mono font-bold">{tearOrdens.length}</div>
                          </div>
                        </div>

                        {/* Tabela de Ordens */}
                        <div className="overflow-x-auto">
                          <table className="w-full text-sm border-collapse">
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
                              </tr>
                            </thead>
                            <tbody>
                              {tearOrdens.length === 0 ? (
                                <tr>
                                  <td colSpan={10} className="border-2 border-border p-4 text-center text-muted-foreground font-mono">
                                    Nenhuma ordem programada para este tear
                                  </td>
                                </tr>
                              ) : (
                                tearOrdens.map((ordem, idx) => {
                                  const statusColors: Record<string, string> = {
                                    'CONCLUÍDO': 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300',
                                    'EM PRODUÇÃO': 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300',
                                    'AGUARDANDO': 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300',
                                    'CANCELADA': 'bg-gray-100 dark:bg-gray-900/30 text-gray-800 dark:text-gray-300',
                                  };

                                  return (
                                    <tr key={ordem.id} className="border-b border-border hover:bg-secondary/30">
                                      <td className="border-2 border-border p-2 font-mono text-xs">{idx + 1}</td>
                                      <td className="border-2 border-border p-2 font-mono text-xs font-bold">{ordem.op}</td>
                                      <td className="border-2 border-border p-2 font-mono text-xs">{ordem.cliente}</td>
                                      <td className="border-2 border-border p-2 font-mono text-xs">{ordem.referencia}</td>
                                      <td className="border-2 border-border p-2 font-mono text-xs text-center">{ordem.largura}mm</td>
                                      <td className="border-2 border-border p-2 font-mono text-xs text-center">{ordem.cor}</td>
                                      <td className="border-2 border-border p-2 font-mono text-xs text-center font-bold">{ordem.bocasUtilizadas}</td>
                                      <td className="border-2 border-border p-2 font-mono text-xs text-center">{ordem.metros}</td>
                                      <td className="border-2 border-border p-2 font-mono text-xs text-center">{ordem.dataEntrega}</td>
                                      <td className={`border-2 border-border p-2 font-mono text-xs text-center font-bold ${statusColors[ordem.status]}`}>
                                        {ordem.status}
                                      </td>
                                    </tr>
                                  );
                                })
                              )}
                            </tbody>
                          </table>
                        </div>

                        {/* Observações */}
                        <div>
                          <label className="text-xs font-mono font-bold text-muted-foreground mb-2 block">
                            OBSERVAÇÕES
                          </label>
                          <div className="border-2 border-border p-4 min-h-20 bg-secondary/10 font-mono text-xs text-muted-foreground">
                            Espaço para anotações de produção, problemas ou observações importantes
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
