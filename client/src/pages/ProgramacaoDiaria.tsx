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
  const [ordemEditando, setOrdemEditando] = useState<string | null>(null);
  const [dadosEdicao, setDadosEdicao] = useState<Partial<OrdemProducao>>({});

  const ordensTear = ordens.filter((o) => o.tearAtribuido === tearSelecionado);

  const iniciarEdicao = (ordem: OrdemProducao) => {
    setOrdemEditando(ordem.id);
    setDadosEdicao(ordem);
  };

  const salvarEdicao = () => {
    if (ordemEditando) {
      atualizarOrdem(ordemEditando, dadosEdicao);
      setOrdemEditando(null);
      setDadosEdicao({});
    }
  };

  const cancelarEdicao = () => {
    setOrdemEditando(null);
    setDadosEdicao({});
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
                <td>${ordem.referencia} - ${ordem.cor}</td>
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

  return (
    <DashboardLayout>
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="border-b-2 border-border pb-6">
          <h1 className="text-3xl font-mono font-bold tracking-tight">PROGRAMAÇÃO DIÁRIA</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">
            VISUALIZAR E EDITAR PROGRAMAÇÃO DE CADA TEAR - TODOS OS CAMPOS EDITÁVEIS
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
                        <th className="border-2 border-border p-2 text-center font-mono font-bold text-xs">AÇÕES</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ordensTear.map((ordem, idx) => (
                        <tr key={ordem.id} className="border-b border-border hover:bg-secondary/30">
                          {ordemEditando === ordem.id ? (
                            <>
                              <td className="border-2 border-border p-2 font-mono text-xs">{idx + 1}</td>
                              <td className="border-2 border-border p-2">
                                <Input
                                  value={dadosEdicao.op || ''}
                                  onChange={(e) => setDadosEdicao({ ...dadosEdicao, op: e.target.value })}
                                  className="h-8 text-xs"
                                />
                              </td>
                              <td className="border-2 border-border p-2">
                                <Input
                                  value={dadosEdicao.cliente || ''}
                                  onChange={(e) => setDadosEdicao({ ...dadosEdicao, cliente: e.target.value })}
                                  className="h-8 text-xs"
                                />
                              </td>
                              <td className="border-2 border-border p-2">
                                <Input
                                  value={dadosEdicao.referencia || ''}
                                  onChange={(e) => setDadosEdicao({ ...dadosEdicao, referencia: e.target.value })}
                                  className="h-8 text-xs"
                                />
                              </td>
                              <td className="border-2 border-border p-2">
                                <Input
                                  type="number"
                                  value={dadosEdicao.largura || ''}
                                  onChange={(e) => setDadosEdicao({ ...dadosEdicao, largura: parseInt(e.target.value) })}
                                  className="h-8 text-xs text-center"
                                />
                              </td>
                              <td className="border-2 border-border p-2">
                                <Input
                                  value={dadosEdicao.cor || ''}
                                  onChange={(e) => setDadosEdicao({ ...dadosEdicao, cor: e.target.value })}
                                  className="h-8 text-xs"
                                />
                              </td>
                              <td className="border-2 border-border p-2">
                                <Input
                                  type="number"
                                  value={dadosEdicao.bocasUtilizadas || ''}
                                  onChange={(e) => setDadosEdicao({ ...dadosEdicao, bocasUtilizadas: parseInt(e.target.value) })}
                                  className="h-8 text-xs text-center"
                                />
                              </td>
                              <td className="border-2 border-border p-2">
                                <Input
                                  type="number"
                                  value={dadosEdicao.metros || ''}
                                  onChange={(e) => setDadosEdicao({ ...dadosEdicao, metros: parseInt(e.target.value) })}
                                  className="h-8 text-xs text-center"
                                />
                              </td>
                              <td className="border-2 border-border p-2">
                                <Input
                                  type="date"
                                  value={dadosEdicao.dataEntrega || ''}
                                  onChange={(e) => setDadosEdicao({ ...dadosEdicao, dataEntrega: e.target.value })}
                                  className="h-8 text-xs"
                                />
                              </td>
                              <td className="border-2 border-border p-2">
                                <Select
                                  value={dadosEdicao.status || 'EM PRODUÇÃO'}
                                  onValueChange={(value) => setDadosEdicao({ ...dadosEdicao, status: value as any })}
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
                              </td>
                              <td className="border-2 border-border p-2 text-center space-x-1">
                                <Button size="sm" onClick={salvarEdicao} className="h-7 px-2">
                                  <Save className="h-3 w-3" />
                                </Button>
                                <Button size="sm" variant="outline" onClick={cancelarEdicao} className="h-7 px-2 border-border">
                                  <X className="h-3 w-3" />
                                </Button>
                              </td>
                            </>
                          ) : (
                            <>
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
                              <td className="border-2 border-border p-2 text-center space-x-1">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => iniciarEdicao(ordem)}
                                  className="h-7 px-2 border-border"
                                >
                                  <Edit2 className="h-3 w-3" />
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => removerOrdem(ordem.id)}
                                  className="h-7 px-2 border-red-300 text-red-600"
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </td>
                            </>
                          )}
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
