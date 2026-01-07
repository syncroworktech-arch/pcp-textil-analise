import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useOrdens, OrdemProducao } from "@/contexts/OrdensContext";
import { getTodosTeares } from "@/data/teares";
import { Download, GripVertical, Printer, Save, Trash2, X } from "lucide-react";
import { useState } from "react";

export default function ProgramacaoDiaria() {
  const { ordens, atualizarOrdem, removerOrdem, reordenarOrdensTear } = useOrdens();
  
  const teares = getTodosTeares();
  const [tearSelecionado, setTearSelecionado] = useState<string>(teares[0]?.id || '');
  const [celulaEditando, setCelulaEditando] = useState<string | null>(null);
  const [valorEdicao, setValorEdicao] = useState<string>('');
  const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

  const ordensTear = ordens
    .filter((o) => o.tearAtribuido === tearSelecionado)
    .sort((a, b) => a.sequencia - b.sequencia);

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

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (targetIndex: number) => {
    if (draggedIndex !== null && draggedIndex !== targetIndex) {
      const novaSequencia = [...ordensTear];
      const [removido] = novaSequencia.splice(draggedIndex, 1);
      novaSequencia.splice(targetIndex, 0, removido);
      
      const novaSequenciaIds = novaSequencia.map((o) => o.id);
      reordenarOrdensTear(tearSelecionado, novaSequenciaIds);
    }
    setDraggedIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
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
          body { font-family: 'Courier New', monospace; margin: 20px; }
          h1 { text-align: center; border-bottom: 3px solid #000; padding-bottom: 10px; font-size: 24px; }
          p { text-align: center; margin: 5px 0; }
          table { width: 100%; border-collapse: collapse; margin-top: 20px; font-size: 11px; }
          th { background-color: #000; color: white; padding: 6px; text-align: left; border: 1px solid #000; font-weight: bold; }
          td { padding: 6px; border: 1px solid #000; }
          tr:nth-child(even) { background-color: #f5f5f5; }
          @media print { body { margin: 0; } }
        </style>
      </head>
      <body>
        <h1>PROGRAMAÇÃO DE PRODUÇÃO</h1>
        <p><strong>${tearSelecionado} - ${tearInfo?.descricao}</strong></p>
        <p>Data: ${new Date().toLocaleDateString('pt-BR')}</p>
        <table>
          <thead>
            <tr>
              <th>SEQ</th>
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
            ${ordensTear.map((ordem, idx) => `
              <tr>
                <td>${idx + 1}</td>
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
              <div className="space-y-2">
                {ordensTear.map((ordem, idx) => (
                  <div
                    key={ordem.id}
                    draggable
                    onDragStart={() => handleDragStart(idx)}
                    onDragEnd={handleDragEnd}
                    onDragOver={handleDragOver}
                    onDrop={() => handleDrop(idx)}
                    className={`border-2 border-border p-3 rounded transition-all ${
                      draggedIndex === idx ? 'opacity-50 bg-yellow-100 dark:bg-yellow-900/20' : 'hover:bg-secondary/20'
                    }`}
                  >
                    <div className="grid grid-cols-12 gap-2 text-xs">
                      {/* Coluna Arraste */}
                      <div className="flex items-center justify-center cursor-move bg-gray-100 dark:bg-gray-800 p-2 rounded">
                        <GripVertical className="h-3 w-3" />
                      </div>

                      {/* SEQ */}
                      <div className="flex flex-col">
                        <span className="font-mono font-bold text-xs text-muted-foreground">SEQ</span>
                        <span className="font-mono font-bold">{idx + 1}</span>
                      </div>

                      {/* BOCA */}
                      <div className="flex flex-col">
                        <span className="font-mono font-bold text-xs text-muted-foreground">BOCA</span>
                        <span 
                          className="font-mono cursor-pointer hover:bg-yellow-100 dark:hover:bg-yellow-900/30 p-1"
                          onClick={() => iniciarEdicaoCelula(ordem.id, 'numeroBoca', ordem.numeroBoca)}
                        >
                          {celulaEditando === `${ordem.id}-numeroBoca` ? (
                            <Input
                              type="number"
                              value={valorEdicao}
                              onChange={(e) => setValorEdicao(e.target.value)}
                              className="h-5 text-xs"
                              autoFocus
                            />
                          ) : (
                            ordem.numeroBoca
                          )}
                        </span>
                      </div>

                      {/* CLIENTE */}
                      <div className="flex flex-col">
                        <span className="font-mono font-bold text-xs text-muted-foreground">CLIENTE</span>
                        <span 
                          className="font-mono cursor-pointer hover:bg-yellow-100 dark:hover:bg-yellow-900/30 p-1 truncate"
                          onClick={() => iniciarEdicaoCelula(ordem.id, 'cliente', ordem.cliente)}
                        >
                          {celulaEditando === `${ordem.id}-cliente` ? (
                            <Input
                              type="text"
                              value={valorEdicao}
                              onChange={(e) => setValorEdicao(e.target.value)}
                              className="h-5 text-xs"
                              autoFocus
                            />
                          ) : (
                            ordem.cliente
                          )}
                        </span>
                      </div>

                      {/* REFERÊNCIA */}
                      <div className="flex flex-col">
                        <span className="font-mono font-bold text-xs text-muted-foreground">REF</span>
                        <span 
                          className="font-mono cursor-pointer hover:bg-yellow-100 dark:hover:bg-yellow-900/30 p-1"
                          onClick={() => iniciarEdicaoCelula(ordem.id, 'referencia', ordem.referencia)}
                        >
                          {celulaEditando === `${ordem.id}-referencia` ? (
                            <Input
                              type="text"
                              value={valorEdicao}
                              onChange={(e) => setValorEdicao(e.target.value)}
                              className="h-5 text-xs"
                              autoFocus
                            />
                          ) : (
                            ordem.referencia
                          )}
                        </span>
                      </div>

                      {/* LARGURA */}
                      <div className="flex flex-col">
                        <span className="font-mono font-bold text-xs text-muted-foreground">LARG</span>
                        <span 
                          className="font-mono cursor-pointer hover:bg-yellow-100 dark:hover:bg-yellow-900/30 p-1"
                          onClick={() => iniciarEdicaoCelula(ordem.id, 'largura', ordem.largura)}
                        >
                          {celulaEditando === `${ordem.id}-largura` ? (
                            <Input
                              type="number"
                              value={valorEdicao}
                              onChange={(e) => setValorEdicao(e.target.value)}
                              className="h-5 text-xs"
                              autoFocus
                            />
                          ) : (
                            `${ordem.largura}mm`
                          )}
                        </span>
                      </div>

                      {/* COR */}
                      <div className="flex flex-col">
                        <span className="font-mono font-bold text-xs text-muted-foreground">COR</span>
                        <span 
                          className="font-mono cursor-pointer hover:bg-yellow-100 dark:hover:bg-yellow-900/30 p-1 truncate"
                          onClick={() => iniciarEdicaoCelula(ordem.id, 'cor', ordem.cor)}
                        >
                          {celulaEditando === `${ordem.id}-cor` ? (
                            <Input
                              type="text"
                              value={valorEdicao}
                              onChange={(e) => setValorEdicao(e.target.value)}
                              className="h-5 text-xs"
                              autoFocus
                            />
                          ) : (
                            ordem.cor
                          )}
                        </span>
                      </div>

                      {/* ENTRADA */}
                      <div className="flex flex-col">
                        <span className="font-mono font-bold text-xs text-muted-foreground">ENTRADA</span>
                        <span 
                          className="font-mono cursor-pointer hover:bg-yellow-100 dark:hover:bg-yellow-900/30 p-1 text-xs"
                          onClick={() => iniciarEdicaoCelula(ordem.id, 'dataEntrada', ordem.dataEntrada)}
                        >
                          {celulaEditando === `${ordem.id}-dataEntrada` ? (
                            <Input
                              type="date"
                              value={valorEdicao}
                              onChange={(e) => setValorEdicao(e.target.value)}
                              className="h-5 text-xs"
                              autoFocus
                            />
                          ) : (
                            ordem.dataEntrada
                          )}
                        </span>
                      </div>

                      {/* SAÍDA */}
                      <div className="flex flex-col">
                        <span className="font-mono font-bold text-xs text-muted-foreground">SAÍDA</span>
                        <span 
                          className="font-mono cursor-pointer hover:bg-yellow-100 dark:hover:bg-yellow-900/30 p-1 text-xs"
                          onClick={() => iniciarEdicaoCelula(ordem.id, 'dataSaida', ordem.dataSaida)}
                        >
                          {celulaEditando === `${ordem.id}-dataSaida` ? (
                            <Input
                              type="date"
                              value={valorEdicao}
                              onChange={(e) => setValorEdicao(e.target.value)}
                              className="h-5 text-xs"
                              autoFocus
                            />
                          ) : (
                            ordem.dataSaida
                          )}
                        </span>
                      </div>

                      {/* ENTREGA */}
                      <div className="flex flex-col">
                        <span className="font-mono font-bold text-xs text-muted-foreground">ENTREGA</span>
                        <span 
                          className="font-mono cursor-pointer hover:bg-yellow-100 dark:hover:bg-yellow-900/30 p-1 text-xs"
                          onClick={() => iniciarEdicaoCelula(ordem.id, 'dataEntrega', ordem.dataEntrega)}
                        >
                          {celulaEditando === `${ordem.id}-dataEntrega` ? (
                            <Input
                              type="date"
                              value={valorEdicao}
                              onChange={(e) => setValorEdicao(e.target.value)}
                              className="h-5 text-xs"
                              autoFocus
                            />
                          ) : (
                            ordem.dataEntrega
                          )}
                        </span>
                      </div>

                      {/* STATUS */}
                      <div className="flex flex-col">
                        <span className="font-mono font-bold text-xs text-muted-foreground">STATUS</span>
                        <span 
                          className="font-mono cursor-pointer hover:bg-yellow-100 dark:hover:bg-yellow-900/30 p-1 text-xs"
                          onClick={() => iniciarEdicaoCelula(ordem.id, 'status', ordem.status)}
                        >
                          {celulaEditando === `${ordem.id}-status` ? (
                            <Select value={valorEdicao} onValueChange={setValorEdicao}>
                              <SelectTrigger className="h-5 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="AGUARDANDO">AGUARDANDO</SelectItem>
                                <SelectItem value="EM PRODUÇÃO">EM PRODUÇÃO</SelectItem>
                                <SelectItem value="CONCLUÍDO">CONCLUÍDO</SelectItem>
                                <SelectItem value="CANCELADA">CANCELADA</SelectItem>
                              </SelectContent>
                            </Select>
                          ) : (
                            ordem.status
                          )}
                        </span>
                      </div>

                      {/* OK */}
                      <div className="flex flex-col bg-gray-50 dark:bg-gray-900/30 p-2 rounded">
                        <span className="font-mono font-bold text-xs text-muted-foreground">OK</span>
                        <span className="font-mono text-xs">&nbsp;</span>
                      </div>

                      {/* REMOVER */}
                      <div className="flex items-center justify-center">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => removerOrdem(ordem.id)}
                          className="h-6 px-1 border-red-300 text-red-600 text-xs"
                        >
                          <Trash2 className="h-2.5 w-2.5" />
                        </Button>
                      </div>
                    </div>

                    {/* Botões de Salvar/Cancelar */}
                    {celulaEditando && celulaEditando.startsWith(ordem.id) && (
                      <div className="flex gap-2 mt-2">
                        <Button
                          size="sm"
                          onClick={() => salvarEdicaoCelula(ordem.id, celulaEditando.split('-')[1])}
                          className="h-5 px-2 text-xs"
                        >
                          <Save className="h-2.5 w-2.5 mr-1" />
                          Salvar
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={cancelarEdicaoCelula}
                          className="h-5 px-2 text-xs border-border"
                        >
                          <X className="h-2.5 w-2.5 mr-1" />
                          Cancelar
                        </Button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
