import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useOrdens } from "@/contexts/OrdensContext";
import { Copy, Trash2, Download, Printer, GripVertical } from "lucide-react";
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
  const [draggedItem, setDraggedItem] = useState<any>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const [historico, setHistorico] = useState<any[][]>([]);
  const [montagensAlteradas, setMontagensAlteradas] = useState<boolean>(false);

  // Carregar montagens do banco de dados
  const { data: montagensDb } = trpc.montagens.listar.useQuery();

  useEffect(() => {
    if (montagensDb) {
      setMontagens(montagensDb);
      setCarregando(false);
    }
  }, [montagensDb]);

  // Drag and drop handlers
  const handleDragStart = (montagem: any) => {
    setDraggedItem(montagem);
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
    setDragOverIdx(null);
  };

  const handleDragOver = (e: React.DragEvent, idx: number) => {
    e.preventDefault();
    setDragOverIdx(idx);
  };

  const handleDrop = (idx: number) => {
    if (!draggedItem) return;
    const novasMontagens = [...montagens];
    const idxAtual = novasMontagens.findIndex(m => m.id === draggedItem.id);
    if (idxAtual !== -1) {
      novasMontagens.splice(idxAtual, 1);
      novasMontagens.splice(idx, 0, draggedItem);
      setMontagens(novasMontagens);
      setMontagensAlteradas(true);
      toast.success("Ordem alterada (clique em Salvar para confirmar)");
    }
    setDraggedItem(null);
    setDragOverIdx(null);
  };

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
      setMontagensAlteradas(true);

      setEdicaoMap((prev) => {
        const novoMap = new Map(prev);
        novoMap.delete(chave);
        return novoMap;
      });

      toast.success("Campo atualizado (clique em Salvar para confirmar)");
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
    if ((campo === 'entrada' || campo === 'saida' || campo === 'entrega')) {
      if (!estahEditando) {
        return <span className="cursor-pointer hover:bg-yellow-100" onClick={() => iniciarEdicaoCelula(montagem.id, campo, valor)}>{formatarData(valor) || 'Clique'}</span>;
      }
      return (
        <Input
          type="date"
          value={valorEdicao}
          onChange={(e) => atualizarValorEdicao(montagem.id, campo, e.target.value)}
          onBlur={() => salvarEdicaoCelula(montagem.id, campo)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') salvarEdicaoCelula(montagem.id, campo);
            if (e.key === 'Escape') cancelarEdicaoCelula(montagem.id, campo);
          }}
          className="w-full"
          autoFocus
        />
      );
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

  const salvarAlteracoes = async () => {
    try {
      // Salvar todas as alterações no banco de dados
      for (const montagem of montagens) {
        await atualizarMontagem.mutateAsync(montagem);
      }
      // Adicionar ao histórico
      setHistorico((prev) => [...prev, JSON.parse(JSON.stringify(montagens))]);
      setMontagensAlteradas(false);
      toast.success("Alterações salvas com sucesso");
    } catch (error) {
      toast.error("Erro ao salvar alterações");
      console.error(error);
    }
  };

  const desfazerAlteracoes = () => {
    if (historico.length === 0) {
      toast.error("Nenhuma alteração anterior para desfazer");
      return;
    }
    const ultimoEstado = historico[historico.length - 1];
    setMontagens(JSON.parse(JSON.stringify(ultimoEstado)));
    setHistorico((prev) => prev.slice(0, -1));
    setMontagensAlteradas(false);
    toast.success("Alteração desfeita");
  };

  const removerMontagemFunc = async (id: number) => {
    try {
      const result = await removerMontagem.mutateAsync({ id });
      setMontagens((prev) => prev.filter((m) => m.id !== id));
      toast.success("Montagem removida");
      setMontagensAlteradas(true);
    } catch (error) {
      toast.error("Erro ao remover montagem");
    }
  };

  const duplicarMontagem = (montagem: any) => {
    const novasMontagens = [...montagens];
    const idx = novasMontagens.findIndex(m => m.id === montagem.id);
    if (idx !== -1) {
      const copia = { ...montagem };
      delete copia.id;
      novasMontagens.splice(idx + 1, 0, copia);
      setMontagens(novasMontagens);
      setMontagensAlteradas(true);
      toast.success("Montagem duplicada (clique em Salvar para confirmar)");
    }
  };

  const downloadWord = () => {
    try {
      const conteudo = gerarConteudoTabela();
      const blob = new Blob([conteudo], { type: 'application/msword' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `montagens-${new Date().toISOString().split('T')[0]}.doc`;
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("Arquivo Word gerado com sucesso");
    } catch (error) {
      console.error(error);
      toast.error("Erro ao gerar arquivo Word");
    }
  };

  const downloadExcel = () => {
    let csv = "TEAR,Prioridade,Cliente,Referência,Largura,Cor,Metros,Entrada,Saída,Entrega\n";
    montagensOrdenadas.forEach((m) => {
      csv += `"TEAR-${String(m.maquinaId).padStart(2, '0')}","${m.prioridade}","${m.cliente}","${m.referencia}","${m.largura}","${m.cor}","${m.metros}","${m.entrada?.split('T')[0]}","${m.saida?.split('T')[0]}","${m.entrega?.split('T')[0]}"\n`;
    });
    
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `montagens-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Excel gerado com sucesso")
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
          <meta charset="UTF-8">
          <style>
            * { margin: 0; padding: 0; box-sizing: border-box; }
            body { font-family: 'Courier New', monospace; margin: 5px; background-color: #ffffff; }
            h1 { text-align: center; margin-bottom: 10px; font-size: 16px; font-weight: bold; }
            table { width: 100%; border-collapse: collapse; border: 1px solid #000; }
            thead tr { background-color: #000; color: #fff; }
            th { 
              border: 1px solid #000; 
              padding: 4px 3px; 
              text-align: center; 
              font-weight: bold; 
              font-family: 'Courier New', monospace;
              font-size: 9px;
              white-space: nowrap;
            }
            td { 
              border: 1px solid #000; 
              padding: 4px 3px; 
              text-align: center; 
              font-size: 9px;
              font-family: 'Courier New', monospace;
            }
            td:nth-child(2), td:nth-child(3) { text-align: left; }
            tbody tr:nth-child(even) { background-color: #f9f9f9; }
            @media print {
              body { margin: 0; padding: 0; }
              table { page-break-inside: avoid; }
              @page { margin: 5mm; }
            }
          </style>
        </head>
        <body>
          <h1>MONTAGENS</h1>
          <table>
            <thead>
              <tr>
                <th>TEAR</th>
                <th>PRIORIDADE</th>
                <th>CLIENTE</th>
                <th>OP</th>
                <th>REFERENCIA</th>
                <th>LARGURA</th>
                <th>COR</th>
                <th>METROS</th>
                <th>ENTRADA</th>
                <th>SAIDA</th>
                <th>ENTREGA</th>
                <th>ANOTACOES</th>
              </tr>
            </thead>
            <tbody>
    `;

    montagens.forEach((m) => {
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
      
      html += `
        <tr>
          <td>TEAR-${String(m.maquinaId).padStart(2, '0')}</td>
          <td>${m.prioridade}</td>
          <td>${m.cliente}</td>
          <td>${m.op}</td>
          <td>${m.referencia}</td>
          <td>${m.largura}</td>
          <td>${m.cor}</td>
          <td>${m.metros}</td>
          <td>${formatarData(m.entrada)}</td>
          <td>${formatarData(m.saida)}</td>
          <td>${formatarData(m.entrega)}</td>
          <td></td>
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

        <div className="flex gap-2 flex-wrap">
          <Button 
            onClick={salvarAlteracoes} 
            variant={montagensAlteradas ? "default" : "outline"}
            className="gap-2"
            disabled={!montagensAlteradas}
          >
            Salvar Alterações
          </Button>
          <Button 
            onClick={desfazerAlteracoes} 
            variant="outline" 
            className="gap-2"
            disabled={historico.length === 0}
          >
            Desfazer
          </Button>
          <Button onClick={downloadWord} variant="outline" className="gap-2">
            <Download className="w-4 h-4" />
            Download Word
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

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="bg-primary text-primary-foreground">
                <th className="border-2 border-border p-1 text-center font-mono font-bold">TEAR</th>
                <th className="border-2 border-border p-1 text-center font-mono font-bold">PRIORIDADE</th>
                <th className="border-2 border-border p-1 text-left font-mono font-bold">CLIENTE</th>
                <th className="border-2 border-border p-1 text-left font-mono font-bold">OP</th>
                <th className="border-2 border-border p-1 text-left font-mono font-bold">REFERÜNCIA</th>
                <th className="border-2 border-border p-1 text-center font-mono font-bold">LARGURA</th>
                <th className="border-2 border-border p-1 text-left font-mono font-bold">COR</th>
                <th className="border-2 border-border p-1 text-center font-mono font-bold">METROS</th>
                <th className="border-2 border-border p-1 text-center font-mono font-bold">ENTRADA</th>
                <th className="border-2 border-border p-1 text-center font-mono font-bold">SAÍDA</th>
                <th className="border-2 border-border p-1 text-center font-mono font-bold">ENTREGA</th>
                <th className="border-2 border-border p-1 text-center font-mono font-bold">ANOTAÇÕES</th>
              </tr>
            </thead>
            <tbody>
              {montagens.map((montagem, idx) => {
                const isDragging = draggedItem?.id === montagem.id;
                const isDragOver = dragOverIdx === idx;
                return (
                  <tr
                    key={montagem.id}
                    draggable
                    onDragStart={() => handleDragStart(montagem)}
                    onDragEnd={handleDragEnd}
                    onDragOver={(e) => handleDragOver(e, idx)}
                    onDrop={() => handleDrop(idx)}
                    className={`border-b border-border hover:bg-secondary/20 transition-all ${
                      isDragging ? 'opacity-50 bg-yellow-100 dark:bg-yellow-900/20' : ''
                    } ${
                      isDragOver ? 'bg-green-100 dark:bg-green-900/20 border-b-4 border-green-500' : ''
                    } bg-white dark:bg-background`}
                  >
                    <td className="border-2 border-border p-1 text-center">{renderCelula(montagem, 'maquinaId', montagem.maquinaId)}</td>
                    <td className="border-2 border-border p-1 text-center">{renderCelula(montagem, 'prioridade', montagem.prioridade)}</td>
                    <td className="border-2 border-border p-1">{renderCelula(montagem, 'cliente', montagem.cliente)}</td>
                    <td className="border-2 border-border p-1">{renderCelula(montagem, 'op', montagem.op)}</td>
                    <td className="border-2 border-border p-1">{renderCelula(montagem, 'referencia', montagem.referencia)}</td>
                    <td className="border-2 border-border p-1 text-center">{renderCelula(montagem, 'largura', montagem.largura)}</td>
                    <td className="border-2 border-border p-1">{renderCelula(montagem, 'cor', montagem.cor)}</td>
                    <td className="border-2 border-border p-1 text-center">{renderCelula(montagem, 'metros', montagem.metros)}</td>
                    <td className="border-2 border-border p-1 text-center">{renderCelula(montagem, 'entrada', montagem.entrada)}</td>
                    <td className="border-2 border-border p-1 text-center">{renderCelula(montagem, 'saida', montagem.saida)}</td>
                    <td className="border-2 border-border p-1 text-center">{renderCelula(montagem, 'entrega', montagem.entrega)}</td>
                    <td className="border-2 border-border p-1 text-center flex gap-1 justify-center">
                      <button
                        onClick={() => duplicarMontagem(montagem)}
                        className="p-1 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded transition"
                        title="Duplicar linha"
                      >
                        <Copy className="w-4 h-4 text-blue-600" />
                      </button>
                      <button
                        onClick={() => removerMontagemFunc(montagem.id)}
                        className="p-1 hover:bg-red-100 dark:hover:bg-red-900/30 rounded transition"
                        title="Excluir linha"
                      >
                        <Trash2 className="w-4 h-4 text-red-600" />
                      </button>
                    </td>
                  </tr>
                );
              })}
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
