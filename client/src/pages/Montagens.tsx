import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useOrdens } from "@/contexts/OrdensContext";
import { Copy, Trash2 } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import DashboardLayout from "@/components/DashboardLayout";

export default function Montagens() {
  const { ordens, atualizarOrdem, removerOrdem, adicionarOrdem } = useOrdens();
  
  const [edicaoMap, setEdicaoMap] = useState<Map<string, { valor: string; editando: boolean }>>(new Map());
  
  // Filtrar apenas ordens de montagem e ordenar por prioridade
  const montagensOrdenadas = ordens
    .filter(o => o.tipoProducao === 'MONTAGEM')
    .sort((a, b) => {
      const prioridadeOrder = { '1°': 1, '2°': 2, '3°': 3, '4°': 4 };
      const prioridadeA = prioridadeOrder[a.prioridade as keyof typeof prioridadeOrder] || 999;
      const prioridadeB = prioridadeOrder[b.prioridade as keyof typeof prioridadeOrder] || 999;
      return prioridadeA - prioridadeB;
    });

  const extrairValorBruto = (campo: string, valor: any): string => {
    if (campo === 'dataSaida' || campo === 'dataEntrada' || campo === 'dataEntrega') {
      return valor?.split('T')[0] || '';
    }
    return String(valor || '');
  };

  const iniciarEdicaoCelula = (ordemId: string, campo: string, valor: any) => {
    const chave = `${ordemId}-${campo}`;
    const valorBruto = extrairValorBruto(campo, valor);
    
    setEdicaoMap((prev) => {
      const novoMap = new Map(prev);
      novoMap.set(chave, { valor: valorBruto, editando: true });
      return novoMap;
    });
  };

  const atualizarValorEdicao = (ordemId: string, campo: string, novoValor: string) => {
    const chave = `${ordemId}-${campo}`;
    setEdicaoMap((prev) => {
      const novoMap = new Map(prev);
      novoMap.set(chave, { valor: novoValor, editando: true });
      return novoMap;
    });
  };

  const salvarEdicaoCelula = (ordemId: string, campo: string) => {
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
        const statusValidos = ['AGUARDANDO', 'EM PRODUÇÃO', 'CONCLUÍDO', 'CANCELADA', 'MONTAGEM'];
        if (!statusValidos.includes(estadoEdicao.valor)) {
          cancelarEdicaoCelula(ordemId, campo);
          return;
        }
        atualizacao[campo] = estadoEdicao.valor;
      } else if (campo === 'prioridade') {
        const prioridadeValidas = ['1°', '2°', '3°', '4°'];
        if (!prioridadeValidas.includes(estadoEdicao.valor)) {
          cancelarEdicaoCelula(ordemId, campo);
          return;
        }
        atualizacao[campo] = estadoEdicao.valor;
      } else if (campo === 'dataEntrada' || campo === 'dataSaida' || campo === 'dataEntrega') {
        const data = new Date(estadoEdicao.valor);
        if (isNaN(data.getTime())) {
          cancelarEdicaoCelula(ordemId, campo);
          return;
        }
        atualizacao[campo] = estadoEdicao.valor;
      } else {
        atualizacao[campo] = estadoEdicao.valor;
      }

      atualizarOrdem(ordemId, atualizacao);
      cancelarEdicaoCelula(ordemId, campo);
      toast.success('Montagem atualizada');
    } catch (erro) {
      cancelarEdicaoCelula(ordemId, campo);
    }
  };

  const cancelarEdicaoCelula = (ordemId: string, campo: string) => {
    const chave = `${ordemId}-${campo}`;
    setEdicaoMap((prev) => {
      const novoMap = new Map(prev);
      novoMap.delete(chave);
      return novoMap;
    });
  };

  const renderCelula = (ordem: any, campo: string, valor: any, isPrimeira: boolean = false) => {
    const chave = `${ordem.id}-${campo}`;
    const estadoEdicao = edicaoMap.get(chave);
    const editando = estadoEdicao?.editando ?? false;

    if (editando && estadoEdicao) {
      if (campo === 'status') {
        return (
          <Select 
            value={estadoEdicao?.valor || ''} 
            onValueChange={(novoValor) => atualizarValorEdicao(ordem.id, campo, novoValor)}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="AGUARDANDO">AGUARDANDO</SelectItem>
              <SelectItem value="MONTAGEM">MONTAGEM</SelectItem>
              <SelectItem value="EM PRODUÇÃO">EM PRODUÇÃO</SelectItem>
              <SelectItem value="CONCLUÍDO">CONCLUÍDO</SelectItem>
              <SelectItem value="CANCELADA">CANCELADA</SelectItem>
            </SelectContent>
          </Select>
        );
      }

      if (campo === 'prioridade') {
        return (
          <Select 
            value={estadoEdicao?.valor || ''} 
            onValueChange={(novoValor) => atualizarValorEdicao(ordem.id, campo, novoValor)}
          >
            <SelectTrigger className="h-8 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="1°">1° - URGENTE</SelectItem>
              <SelectItem value="2°">2° - ALTA</SelectItem>
              <SelectItem value="3°">3° - MÉDIA</SelectItem>
              <SelectItem value="4°">4° - BAIXA</SelectItem>
            </SelectContent>
          </Select>
        );
      }

      return (
        <Input
          type={campo.includes('data') ? 'date' : 'text'}
          value={estadoEdicao?.valor || ''}
          onChange={(e) => atualizarValorEdicao(ordem.id, campo, e.target.value)}
          onBlur={() => salvarEdicaoCelula(ordem.id, campo)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') salvarEdicaoCelula(ordem.id, campo);
            if (e.key === 'Escape') cancelarEdicaoCelula(ordem.id, campo);
          }}
          autoFocus
          className="h-8 text-xs"
        />
      );
    }

    return (
      <div
        onClick={() => iniciarEdicaoCelula(ordem.id, campo, valor)}
        className="p-2 cursor-pointer hover:bg-yellow-50 rounded text-xs font-mono"
      >
        {campo.includes('data') ? extrairValorBruto(campo, valor) : String(valor || '')}
      </div>
    );
  };

  return (
    <DashboardLayout>
      <div className="min-h-screen bg-background p-4">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Header */}
          <div className="space-y-2">
            <h1 className="text-3xl font-mono font-bold">MONTAGENS - TODAS AS UNIDADES</h1>
            <p className="text-sm text-muted-foreground">Planilha centralizada de todas as montagens da empresa ordenadas por prioridade</p>
          </div>

          {/* Tabela de Montagens */}
          <Card className="border-2 border-border">
            <CardHeader className="bg-secondary/50 border-b-2 border-border">
              <CardTitle className="font-mono text-base">
                MONTAGENS - {montagensOrdenadas.length} MONTAGEM(NS)
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              {montagensOrdenadas.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  Nenhuma montagem programada
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs font-mono border-collapse">
                    <thead>
                      <tr className="bg-secondary border-b-2 border-border">
                        <th className="border border-border p-2 text-left">ARRASTE</th>
                        <th className="border border-border p-2 text-left">PRIORIDADE</th>
                        <th className="border border-border p-2 text-left">TEAR</th>
                        <th className="border border-border p-2 text-left">BOCA</th>
                        <th className="border border-border p-2 text-left">CLIENTE</th>
                        <th className="border border-border p-2 text-left">REFERÊNCIA</th>
                        <th className="border border-border p-2 text-left">LARGURA</th>
                        <th className="border border-border p-2 text-left">COR</th>
                        <th className="border border-border p-2 text-left">METROS</th>
                        <th className="border border-border p-2 text-left">ENTRADA</th>
                        <th className="border border-border p-2 text-left">SAÍDA</th>
                        <th className="border border-border p-2 text-left">ENTREGA</th>
                        <th className="border border-border p-2 text-left">STATUS</th>
                        <th className="border border-border p-2 text-left">AÇÕES</th>
                      </tr>
                    </thead>
                    <tbody>
                      {montagensOrdenadas.map((ordem, index) => (
                        <tr key={ordem.id} className="border-b border-border hover:bg-yellow-50">
                          <td className="border border-border p-2">⋮</td>
                          <td className="border border-border p-2 font-bold text-yellow-600">
                            {renderCelula(ordem, 'prioridade', ordem.prioridade || '-')}
                          </td>
                          <td className="border border-border p-2">{ordem.tearAtribuido}</td>
                          <td className="border border-border p-2">{ordem.numeroBoca}</td>
                          <td className="border border-border p-2">{ordem.cliente}</td>
                          <td className="border border-border p-2">{ordem.referencia}</td>
                          <td className="border border-border p-2">{ordem.largura}</td>
                          <td className="border border-border p-2">{ordem.cor}</td>
                          <td className="border border-border p-2">{renderCelula(ordem, 'metros', ordem.metros)}</td>
                          <td className="border border-border p-2">{renderCelula(ordem, 'dataEntrada', ordem.dataEntrada)}</td>
                          <td className="border border-border p-2">{renderCelula(ordem, 'dataSaida', ordem.dataSaida)}</td>
                          <td className="border border-border p-2">{renderCelula(ordem, 'dataEntrega', ordem.dataEntrega)}</td>
                          <td className="border border-border p-2">{renderCelula(ordem, 'status', ordem.status)}</td>
                          <td className="border border-border p-2 space-x-1">
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-6 w-6 p-0"
                              onClick={() => {
                                const ordemDuplicada = { ...ordem };
                                delete (ordemDuplicada as any).id;
                                delete (ordemDuplicada as any).dataLancamento;
                                adicionarOrdem(ordemDuplicada as any);
                                toast.success('Montagem duplicada');
                              }}
                            >
                              <Copy className="h-3 w-3" />
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-6 w-6 p-0 text-red-600"
                              onClick={() => {
                                removerOrdem(ordem.id);
                                toast.success('Montagem removida');
                              }}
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

          {/* Resumo */}
          <Card className="border-2 border-border">
            <CardHeader className="bg-secondary/50 border-b-2 border-border">
              <CardTitle className="font-mono text-base">RESUMO GERAL DE MONTAGENS</CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="grid grid-cols-4 gap-4">
                <div className="text-center">
                  <p className="text-xs text-muted-foreground">TOTAL MONTAGENS</p>
                  <p className="text-2xl font-mono font-bold">{montagensOrdenadas.length}</p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-muted-foreground">TOTAL METROS</p>
                  <p className="text-2xl font-mono font-bold">
                    {montagensOrdenadas.reduce((acc, o) => acc + o.metros, 0)}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-muted-foreground">TEMPO TOTAL (HORAS)</p>
                  <p className="text-2xl font-mono font-bold">
                    {(montagensOrdenadas.reduce((acc, o) => acc + o.tempoProducaoMinutos, 0) / 60).toFixed(1)}
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-xs text-muted-foreground">PRIORIDADE 1° (URGENTE)</p>
                  <p className="text-2xl font-mono font-bold text-red-600">
                    {montagensOrdenadas.filter(o => o.prioridade === '1°').length}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
}
