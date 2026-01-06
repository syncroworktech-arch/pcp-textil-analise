import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useProgramacaoRelatorio } from "@/hooks/useProgramacaoRelatorio";
import { CheckSquare2, Download, Printer, Square } from "lucide-react";
import { useState } from "react";

export default function Relatorio() {
  const {
    machines,
    selectedMachines,
    toggleMachine,
    selectAllMachines,
    clearMachines,
    getMachineInfo,
    printReport,
    downloadReport,
  } = useProgramacaoRelatorio();

  const [previewMachine, setPreviewMachine] = useState<string | null>(null);

  const allSelected = machines.length > 0 && selectedMachines.length === machines.length;
  const someSelected = selectedMachines.length > 0 && !allSelected;

  const previewData = previewMachine ? getMachineInfo(previewMachine) : null;

  return (
    <DashboardLayout>
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="border-b-2 border-border pb-6">
          <h1 className="text-3xl font-mono font-bold tracking-tight">RELATÓRIO DE PROGRAMAÇÃO</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">
            GERAR E IMPRIMIR PROGRAMAÇÃO DIÁRIA POR MÁQUINA
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Coluna de Seleção */}
          <div className="lg:col-span-1">
            <Card className="brutalist-card sticky top-4">
              <CardHeader>
                <CardTitle className="font-mono text-sm flex items-center gap-2">
                  MÁQUINAS
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={selectAllMachines}
                    className="h-7 px-2 font-mono text-xs border-border flex-1"
                  >
                    Todas
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={clearMachines}
                    className="h-7 px-2 font-mono text-xs border-border flex-1"
                  >
                    Limpar
                  </Button>
                </div>

                <div className="space-y-2">
                  {machines.map((machine) => (
                    <button
                      key={machine}
                      onClick={() => toggleMachine(machine)}
                      className={`w-full flex items-center gap-2 p-3 border-2 transition-all text-sm font-mono text-left ${
                        selectedMachines.includes(machine)
                          ? 'border-primary bg-primary/10 text-primary font-bold'
                          : 'border-border bg-card text-foreground hover:border-primary/50'
                      }`}
                    >
                      {selectedMachines.includes(machine) ? (
                        <CheckSquare2 className="h-4 w-4 flex-shrink-0" />
                      ) : (
                        <Square className="h-4 w-4 flex-shrink-0" />
                      )}
                      <span className="truncate">{machine}</span>
                    </button>
                  ))}
                </div>

                {selectedMachines.length > 0 && (
                  <div className="text-xs font-mono text-muted-foreground bg-secondary/30 p-2 border border-border">
                    {selectedMachines.length} máquina(s) selecionada(s)
                  </div>
                )}

                {selectedMachines.length > 0 && (
                  <div className="flex gap-2 pt-4 border-t-2 border-border">
                    <Button
                      size="sm"
                      className="brutalist-btn flex-1 h-9 text-xs"
                      onClick={() => {
                        selectedMachines.forEach((machineId) => {
                          const machineInfo = getMachineInfo(machineId);
                          if (machineInfo) {
                            printReport(machineInfo);
                          }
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
                        selectedMachines.forEach((machineId) => {
                          const machineInfo = getMachineInfo(machineId);
                          if (machineInfo) {
                            downloadReport(machineInfo);
                          }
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
            {selectedMachines.length === 0 ? (
              <Card className="brutalist-card">
                <CardContent className="p-12 text-center">
                  <p className="text-muted-foreground font-mono mb-4">
                    Selecione uma ou mais máquinas para visualizar a programação
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Você pode imprimir um relatório por máquina ou vários de uma vez
                  </p>
                </CardContent>
              </Card>
            ) : (
              selectedMachines.map((machineId) => {
                const machineInfo = getMachineInfo(machineId);
                if (!machineInfo) return null;

                return (
                  <Card key={machineId} className="brutalist-card">
                    <CardHeader>
                      <CardTitle className="font-mono flex items-center justify-between">
                        <span>{machineId} - {machineInfo.name}</span>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            className="brutalist-btn h-8 px-3 text-xs"
                            onClick={() => printReport(machineInfo)}
                          >
                            <Printer className="h-4 w-4 mr-1" />
                            Imprimir
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="border-border h-8 px-3 text-xs"
                            onClick={() => downloadReport(machineInfo)}
                          >
                            <Download className="h-4 w-4 mr-1" />
                            Download
                          </Button>
                        </div>
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {/* Info da Máquina */}
                        <div className="grid grid-cols-4 gap-3">
                          <div className="border-2 border-border p-3 bg-secondary/20">
                            <div className="text-xs font-mono text-muted-foreground mb-1">MÁQUINA</div>
                            <div className="font-mono font-bold">{machineInfo.id}</div>
                          </div>
                          <div className="border-2 border-border p-3 bg-secondary/20">
                            <div className="text-xs font-mono text-muted-foreground mb-1">TIPO</div>
                            <div className="font-mono font-bold text-sm">{machineInfo.type}</div>
                          </div>
                          <div className="border-2 border-border p-3 bg-secondary/20">
                            <div className="text-xs font-mono text-muted-foreground mb-1">CAPACIDADE</div>
                            <div className="font-mono font-bold">{machineInfo.capacity}</div>
                          </div>
                          <div className="border-2 border-border p-3 bg-secondary/20">
                            <div className="text-xs font-mono text-muted-foreground mb-1">STATUS</div>
                            <div className="font-mono font-bold text-green-600">DISPONÍVEL</div>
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
                                <th className="border-2 border-border p-2 text-center font-mono font-bold text-xs">QTD (m)</th>
                                <th className="border-2 border-border p-2 text-center font-mono font-bold text-xs">PERÍODO</th>
                                <th className="border-2 border-border p-2 text-center font-mono font-bold text-xs">STATUS</th>
                              </tr>
                            </thead>
                            <tbody>
                              {machineInfo.orders.map((order, idx) => {
                                const statusColors: Record<string, string> = {
                                  'CONCLUÍDO': 'bg-green-100 dark:bg-green-900/30 text-green-800 dark:text-green-300',
                                  'EM PRODUÇÃO': 'bg-blue-100 dark:bg-blue-900/30 text-blue-800 dark:text-blue-300',
                                  'MONTAGEM': 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-800 dark:text-yellow-300',
                                  'AGUARDANDO': 'bg-red-100 dark:bg-red-900/30 text-red-800 dark:text-red-300',
                                };

                                return (
                                  <tr key={idx} className="border-b border-border hover:bg-secondary/30">
                                    <td className="border-2 border-border p-2 font-mono text-xs">{idx + 1}</td>
                                    <td className="border-2 border-border p-2 font-mono text-xs font-bold">{order.op}</td>
                                    <td className="border-2 border-border p-2 font-mono text-xs">{order.client}</td>
                                    <td className="border-2 border-border p-2 font-mono text-xs">{order.product}</td>
                                    <td className="border-2 border-border p-2 font-mono text-xs text-center">{order.qty}</td>
                                    <td className="border-2 border-border p-2 font-mono text-xs text-center">
                                      {order.startDate} a {order.endDate}
                                    </td>
                                    <td className={`border-2 border-border p-2 font-mono text-xs text-center font-bold ${statusColors[order.status]}`}>
                                      {order.status}
                                    </td>
                                  </tr>
                                );
                              })}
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
