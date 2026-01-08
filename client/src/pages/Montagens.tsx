import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useOrdens } from "@/contexts/OrdensContext";
import { Copy, Trash2, Download, Printer } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";

export default function Montagens() {
  const atualizarMontagem = trpc.montagens.atualizar.useMutation();
  const removerMontagem = trpc.montagens.remover.useMutation();
  const { ordens, atualizarOrdem, removerOrdem, adicionarOrdem } = useOrdens();
  const [edicaoMap, setEdicaoMap] = useState<Map<string, { valor: string; editando: boolean }>>(new Map());
  const [montagens, setMontagens] = useState<any[]>([]);
  const [carregando, setCarregando] = useState(true);

  // Carregar montagens do banco de dados
  const { data: montagensDb } = trpc.montagens.listar.useQuery();

  useEffect(() => {
    if (montagensDb) {
      setMontagens(montagensDb);
      setCarregando(false);
    }
  }, [montagensDb]);

  // Filtrar e ordenar montagens por prioridade
  const montagensOrdenadas = montagens
    .sort((a, b) => {
      const prioridadeOrder = { '1°': 1, '2°': 2, '3°': 3, '4°': 4 };
      const prioridadeA = prioridadeOrder[a.prioridade as keyof typeof prioridadeOrder] || 999;
      const prioridadeB = prioridadeOrder[b.prioridade as keyof typeof prioridadeOrder] || 999;
      return prioridadeA - prioridadeB;
    });

  const extrairValorBruto = (campo: string, valor: any): string => {
    if (campo === 'saida' || campo === 'entrada' || campo === 'entrega') {
      if (typeof valor === 'string') {
        return valor.split('T')[0] || '';
      }
      return '';
    }
    return String(valor || '');
  };

  const iniciarEdicaoCelula = (montagemId: number, campo: string, valor: any) => {
    const chave = `${montagemId}-${campo}`;
    const valorBruto = extrairValorBruto(campo, valor);
    
    setEdicaoMap((prev) => {
      const novoMap = new Map(prev);
      novoMap.set(chave, { valor: valorBruto, editando: true });
      return novoMap;
    });
  };

  const atualizarValorEdicao = (montagemId: number, campo: string, novoValor: string) => {
    const chave = `${montagemId}-${campo}`;
    setEdicaoMap((prev) => {
      const novoMap = new Map(prev);
      novoMap.set(chave, { valor: novoValor, editando: true });
      return novoMap;
    });
  };

  const salvarEdicaoCelula = async (montagemId: number, campo: string) => {
    const chave = `${montagemId}-${campo}`;
    const estadoEdicao = edicaoMap.get(chave);
    
    if (!estadoEdicao || !estadoEdicao.editando) return;

    const novoValor = estadoEdicao.valor.trim();
    if (!novoValor) {
      toast.error("Valor não pode estar vazio");
      return;
    }

    try {
      // Atualizar no banco de dados via tRPC
      const updateData: any = { id: montagemId };
      updateData[campo] = novoValor;
      await atualizarMontagem.mutateAsync(updateData);

      // Atualizar estado local
      setMontagens((prev) =>
        prev.map((m) =>
          m.id === montagemId ? { ...m, [campo]: novoValor } : m
        )
      );

      setEdicaoMap((prev) => {
        const novoMap = new Map(prev);
        novoMap.delete(chave);
        return novoMap;
      });

      toast.success("Montagem atualizada");
    } catch (error) {
      toast.error("Erro ao atualizar montagem");
      console.error(error);
    }
  };

  const cancelarEdicaoCelula = (montagemId: number, campo: string) => {
    const chave = `${montagemId}-${campo}`;
    setEdicaoMap((prev) => {
      const novoMap = new Map(prev);
      novoMap.delete(chave);
      return novoMap;
    });
  };

  const formatarData = (data: any): string => {
    if (!data || typeof data !== 'string') return '';
    try {
      const dataObj = new Date(data);
      if (isNaN(dataObj.getTime())) return '';
      const dia = String(dataObj.getDate()).padStart(2, '0');
      const mes = String(dataObj.getMonth() + 1).padStart(2, '0');
      const ano = dataObj.getFullYear();
      return `${dia}/${mes}/${ano}`;
    } catch (error) {
      return '';
    }
  };

  const renderCelula = (montagem: any, campo: string, valor: any) => {
    const chave = `${montagem.id}-${campo}`;
    const estadoEdicao = edicaoMap.get(chave);
    const estahEditando = estadoEdicao?.editando ?? false;
    const valorEdicao = estadoEdicao?.valor ?? extrairValorBruto(campo, valor);

    // Renderizar data formatada quando não está editando
    if ((campo === 'entrada' || campo === 'saida' || campo === 'entrega') && !estahEditando) {
      return <span className="cursor-pointer hover:bg-yellow-100">{formatarData(valor)}</span>;
    }

    if (campo === 'status') {
      return (
        <Select
          value={valorEdicao}
          onValueChange={(novoValor) => atualizarValorEdicao(montagem.id, campo, novoValor)}
          onOpenChange={(aberto) => {
            if (!aberto && estahEditando) {
              salvarEdicaoCelula(montagem.id, campo);
            }
          }}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Selecione status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="AGUARDANDO">AGUARDANDO</SelectItem>
            <SelectItem value="EM MONTAGEM">EM MONTAGEM</SelectItem>
            <SelectItem value="CONCLUÍDO">CONCLUÍDO</SelectItem>
            <SelectItem value="CANCELADA">CANCELADA</SelectItem>
          </SelectContent>
        </Select>
      );
    }

    if (campo === 'prioridade') {
      return (
        <Select
          value={valorEdicao}
          onValueChange={(novoValor) => atualizarValorEdicao(montagem.id, campo, novoValor)}
          onOpenChange={(aberto) => {
            if (!aberto && estahEditando) {
              salvarEdicaoCelula(montagem.id, campo);
            }
          }}
        >
          <SelectTrigger className="w-full">
            <SelectValue placeholder="Prioridade" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1°">1° (Urgente)</SelectItem>
            <SelectItem value="2°">2° (Alta)</SelectItem>
            <SelectItem value="3°">3° (Média)</SelectItem>
            <SelectItem value="4°">4° (Baixa)</SelectItem>
          </SelectContent>
        </Select>
      );
    }

    return (
      <Input
        value={valorEdicao}
        onChange={(e) => atualizarValorEdicao(montagem.id, campo, e.target.value)}
        onBlur={() => salvarEdicaoCelula(montagem.id, campo)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') salvarEdicaoCelula(montagem.id, campo);
          if (e.key === 'Escape') cancelarEdicaoCelula(montagem.id, campo);
        }}
        onClick={() => iniciarEdicaoCelula(montagem.id, campo, valor)}
        className="w-full"
      />
    );
  };

  const removerMontagemFunc = async (id: number) => {
    try {
      const result = await removerMontagem.mutateAsync({ id });
      setMontagens((prev) => prev.filter((m) => m.id !== id));
      toast.success("Montagem removida");
    } catch (error) {
      toast.error("Erro ao remover montagem");
    }
  };

  const downloadPDF = () => {
    const conteudo = gerarConteudoTabela();
    const blob = new Blob([conteudo], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `montagens-${new Date().toISOString().split('T')[0]}.pdf`;
    a.click();
    toast.success("PDF gerado com sucesso");
  };

  const downloadExcel = () => {
    let csv = "OP,Cliente,Referência,Largura,Cor,Metros,Entrada,Saída,Entrega,Status,Prioridade,Tear\n";
    montagensOrdenadas.forEach((m) => {
      csv += `"${m.op}","${m.cliente}","${m.referencia}","${m.largura}","${m.cor}","${m.metros}","${m.entrada}","${m.saida}","${m.entrega}","${m.status}","${m.prioridade}","${m.maquinaId}"\n`;
    });
    
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `montagens-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    toast.success("Excel gerado com sucesso");
  };

  const imprimir = () => {
    const conteudo = gerarConteudoTabela();
    const janela = window.open('', '', 'height=600,width=800');
    if (janela) {
      janela.document.write(conteudo);
      janela.document.close();
      janela.print();
    }
  };

  const gerarConteudoTabela = () => {
    let html = `
      <html>
        <head>
          <title>Montagens</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #f2f2f2; }
          </style>
        </head>
        <body>
          <h1>Planilha de Montagens</h1>
          <table>
            <thead>
              <tr>
                <th>OP</th>
                <th>Cliente</th>
                <th>Referência</th>
                <th>Largura</th>
                <th>Cor</th>
                <th>Metros</th>
                <th>Entrada</th>
                <th>Saída</th>
                <th>Entrega</th>
                <th>Status</th>
                <th>Prioridade</th>
                <th>Tear</th>
              </tr>
            </thead>
            <tbody>
    `;

    montagensOrdenadas.forEach((m) => {
      html += `
        <tr>
          <td>${m.op}</td>
          <td>${m.cliente}</td>
          <td>${m.referencia}</td>
          <td>${m.largura}</td>
          <td>${m.cor}</td>
          <td>${m.metros}</td>
          <td>${m.entrada?.split('T')[0]}</td>
          <td>${m.saida?.split('T')[0]}</td>
          <td>${m.entrega?.split('T')[0]}</td>
          <td>${m.status}</td>
          <td>${m.prioridade}</td>
          <td>TEAR-${String(m.maquinaId).padStart(2, '0')}</td>
        </tr>
      `;
    });

    html += `
            </tbody>
          </table>
        </body>
      </html>
    `;
    return html;
  };

  if (carregando) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <p>Carregando montagens...</p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">MONTAGENS</h1>
          <p className="text-gray-600">Todas as montagens da empresa - Clique em qualquer célula para editar</p>
        </div>

        <div className="flex gap-2">
          <Button onClick={downloadPDF} variant="outline" className="gap-2">
            <Download className="w-4 h-4" />
            Download PDF
          </Button>
          <Button onClick={downloadExcel} variant="outline" className="gap-2">
            <Download className="w-4 h-4" />
            Download Excel
          </Button>
          <Button onClick={imprimir} variant="outline" className="gap-2">
            <Printer className="w-4 h-4" />
            Imprimir
          </Button>
        </div>

        <div className="overflow-x-auto border rounded-lg">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-100">
                <th className="px-4 py-2 text-left">OP</th>
                <th className="px-4 py-2 text-left">Cliente</th>
                <th className="px-4 py-2 text-left">Referência</th>
                <th className="px-4 py-2 text-left">Largura</th>
                <th className="px-4 py-2 text-left">Cor</th>
                <th className="px-4 py-2 text-left">Metros</th>
                <th className="px-4 py-2 text-left">Entrada</th>
                <th className="px-4 py-2 text-left">Saída</th>
                <th className="px-4 py-2 text-left">Entrega</th>
                <th className="px-4 py-2 text-left">Status</th>
                <th className="px-4 py-2 text-left">Prioridade</th>
                <th className="px-4 py-2 text-left">Tear</th>
                <th className="px-4 py-2 text-center">Ações</th>
              </tr>
            </thead>
            <tbody>
              {montagensOrdenadas.map((montagem) => (
                <tr key={montagem.id} className="border-t hover:bg-gray-50">
                  <td className="px-4 py-2">{renderCelula(montagem, 'op', montagem.op)}</td>
                  <td className="px-4 py-2">{renderCelula(montagem, 'cliente', montagem.cliente)}</td>
                  <td className="px-4 py-2">{renderCelula(montagem, 'referencia', montagem.referencia)}</td>
                  <td className="px-4 py-2">{renderCelula(montagem, 'largura', montagem.largura)}</td>
                  <td className="px-4 py-2">{renderCelula(montagem, 'cor', montagem.cor)}</td>
                  <td className="px-4 py-2">{renderCelula(montagem, 'metros', montagem.metros)}</td>
                  <td className="px-4 py-2">{renderCelula(montagem, 'entrada', montagem.entrada)}</td>
                  <td className="px-4 py-2">{renderCelula(montagem, 'saida', montagem.saida)}</td>
                  <td className="px-4 py-2">{renderCelula(montagem, 'entrega', montagem.entrega)}</td>
                  <td className="px-4 py-2">{renderCelula(montagem, 'status', montagem.status)}</td>
                  <td className="px-4 py-2">{renderCelula(montagem, 'prioridade', montagem.prioridade)}</td>
                  <td className="px-4 py-2">TEAR-{String(montagem.maquinaId).padStart(2, '0')}</td>
                  <td className="px-4 py-2 text-center">
                    <button
                      onClick={() => removerMontagemFunc(montagem.id)}
                      className="text-red-500 hover:text-red-700"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {montagensOrdenadas.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            Nenhuma montagem cadastrada
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
