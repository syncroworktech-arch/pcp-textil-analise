import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Copy, Trash2, Download, Printer, GripVertical, Save } from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { toast } from "sonner";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { gerarWordMontagens, baixarWord, abrirWordAutomaticamente } from "@/lib/wordGenerator";

interface Montagem {
  id: number;
  maquinaId: number;
  op: string;
  boca: number | null;
  cliente: string | null;
  referencia: string | null;
  largura: string | null;
  cor: string | null;
  metros: string | null;
  entrada: string | Date | null;
  saida: string | Date | null;
  entrega: string | Date | null;
  status: string;
  prioridade: string;
  anotacoes: string | null;
  tipoProducao?: 'REPOSICAO' | 'MONTAGEM';
  updatedAt?: string | Date | null;
}

export default function Montagens() {
  const [montagens, setMontagens] = useState<Montagem[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [draggedItem, setDraggedItem] = useState<Montagem | null>(null);
  const [dragOverIdx, setDragOverIdx] = useState<number | null>(null);
  const [edicaoMap, setEdicaoMap] = useState<Map<string, string>>(new Map());
  const [montagensAlteradas, setMontagensAlteradas] = useState(false);
  const [filtroTear, setFiltroTear] = useState<string>("todos");
  const [selecionadas, setSelecionadas] = useState<Set<number>>(new Set());
  const [selecionarTodas, setSelecionarTodas] = useState(false);

  // Carregar montagens do banco
  const { data: montagensDb } = trpc.montagens.listar.useQuery();
  const { data: maquinasDb } = trpc.maquinas.listar.useQuery();
  const atualizarMontagem = trpc.montagens.atualizar.useMutation();
  const removerMontagem = trpc.montagens.remover.useMutation();
  const salvarPlanilhaWord = trpc.planilhas.salvarComUpload.useMutation();
  const registrarEdicaoIA = trpc.ia.registrarEdicaoManual.useMutation();

  useEffect(() => {
    if (montagensDb) {
      // Ordenar por prioridade
      const ordenadas = [...montagensDb].sort((a, b) => {
        const prioridades = { "1°": 1, "2°": 2, "3°": 3, "4°": 4 };
        return (prioridades[a.prioridade as keyof typeof prioridades] || 4) - 
               (prioridades[b.prioridade as keyof typeof prioridades] || 4);
      });
      setMontagens(ordenadas);
      setCarregando(false);
    }
  }, [montagensDb]);

  // Formatar data de ISO para DD/MM/YYYY
  const formatarData = (data: string | Date | null | undefined): string => {
    if (!data) return "";
    
    try {
      // Se for string vazia ou apenas espaços
      if (typeof data === "string" && !data.trim()) return "";
      
      // Se já está no formato DD/MM/YYYY, retornar direto
      if (typeof data === "string" && /^\d{2}\/\d{2}\/\d{4}$/.test(data)) {
        return data;
      }
      
      // Se for string no formato YYYY-MM-DD (ISO)
      if (typeof data === "string") {
        const match = data.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (match) {
          const [, ano, mes, dia] = match;
          return `${dia}/${mes}/${ano}`;
        }
      }
      
      // Se for Date object ou qualquer outro formato, tentar converter
      const date = data instanceof Date ? data : new Date(data as string);
      
      // Verificar se é data válida
      if (isNaN(date.getTime())) return "";
      
      // Usar UTC para preservar a data original sem ajustes de timezone
      const dia = String(date.getUTCDate()).padStart(2, '0');
      const mes = String(date.getUTCMonth() + 1).padStart(2, '0');
      const ano = date.getUTCFullYear();
      
      return `${dia}/${mes}/${ano}`;
    } catch (error) {
      console.error('Erro ao formatar data:', data, error);
      return "";
    }
  };

  // Converter DD/MM/YYYY para ISO YYYY-MM-DD
  const converterParaISO = (data: string): string => {
    if (!data || typeof data !== "string") return "";
    
    const trimmed = data.trim();
    if (!trimmed) return "";
    
    // Se já está em ISO
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) return trimmed;
    
    // Converter de DD/MM/YYYY para ISO
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(trimmed)) {
      const [dia, mes, ano] = trimmed.split("/");
      const diaNum = parseInt(dia);
      const mesNum = parseInt(mes);
      if (diaNum < 1 || diaNum > 31 || mesNum < 1 || mesNum > 12) return "";
      const dataISO = `${ano}-${String(mesNum).padStart(2, "0")}-${String(diaNum).padStart(2, "0")}`;
      return dataISO;
    }
    
    return "";
  };

  // Drag and drop
  const handleDragStart = (montagem: Montagem) => {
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

    const draggedIdx = montagens.findIndex((m) => m.id === draggedItem.id);
    if (draggedIdx === -1 || draggedIdx === idx) return;

    const novasMontagens = [...montagens];
    const [removido] = novasMontagens.splice(draggedIdx, 1);
    novasMontagens.splice(idx, 0, removido);

    // Salvar todas as montagens com suas prioridades mantendo a ordem
    novasMontagens.forEach((item) => {
      atualizarMontagem.mutate({ 
        id: item.id, 
        prioridade: item.prioridade as "1°" | "2°" | "3°" | "4°" 
      });
    });

    setMontagens(novasMontagens);
    setMontagensAlteradas(true);
    setDraggedItem(null);
    setDragOverIdx(null);
  };

  // Duplicar montagem
  const duplicarMontagem = (montagem: Montagem) => {
    const novasMontagens = [...montagens];
    const idx = novasMontagens.findIndex((m) => m.id === montagem.id);
    if (idx !== -1) {
      const copia = { 
        ...montagem, 
        id: Math.max(...novasMontagens.map((m) => m.id), 0) + 1 
      };
      novasMontagens.splice(idx + 1, 0, copia);
      setMontagens(novasMontagens);
      setMontagensAlteradas(true);
    }
  };

  // Excluir montagem
  const excluirMontagem = (id: number) => {
    if (confirm("Tem certeza que deseja excluir esta montagem?")) {
      removerMontagem.mutate({ id });
      const novasMontagens = montagens.filter((m) => m.id !== id);
      setMontagens(novasMontagens);
      setMontagensAlteradas(true);
      toast.success("Montagem removida");
    }
  };

  // Toggle seleção de uma linha
  const toggleSelecao = (id: number) => {
    setSelecionadas((prev) => {
      const novas = new Set(prev);
      if (novas.has(id)) {
        novas.delete(id);
      } else {
        novas.add(id);
      }
      return novas;
    });
  };

  // Toggle selecionar todas
  const toggleSelecionarTodas = () => {
    if (selecionarTodas) {
      setSelecionadas(new Set());
      setSelecionarTodas(false);
    } else {
      const montagensFiltradas = filtroTear === "todos" 
        ? montagens 
        : montagens.filter(m => String(m.maquinaId) === filtroTear);
      setSelecionadas(new Set(montagensFiltradas.map(m => m.id)));
      setSelecionarTodas(true);
    }
  };

  // Excluir selecionadas
  const excluirSelecionadas = () => {
    if (selecionadas.size === 0) {
      toast.error("Nenhuma montagem selecionada");
      return;
    }

    if (confirm(`Tem certeza que deseja excluir ${selecionadas.size} montagem(ns)?`)) {
      // Excluir cada uma no banco
      Array.from(selecionadas).forEach(id => {
        removerMontagem.mutate({ id });
      });

      // Atualizar estado local
      const novasMontagens = montagens.filter((m) => !selecionadas.has(m.id));
      setMontagens(novasMontagens);
      setMontagensAlteradas(true);
      toast.success(`${selecionadas.size} montagem(ns) removida(s)`);
      
      // Limpar seleção
      setSelecionadas(new Set());
      setSelecionarTodas(false);
    }
  };

  // Iniciar edição de célula
  const iniciarEdicao = (montagemId: number, campo: string, valor: any) => {
    const chave = `${montagemId}-${campo}`;
    
    let valorInicial = String(valor || "");
    if ((campo === "entrada" || campo === "saida" || campo === "entrega") && valor) {
      if (typeof valor === "string" && /^\d{4}-\d{2}-\d{2}$/.test(valor)) {
        const [ano, mes, dia] = valor.split("-");
        valorInicial = `${dia}/${mes}/${ano}`;
      } else if (valor instanceof Date) {
        const dia = String(valor.getUTCDate()).padStart(2, "0");
        const mes = String(valor.getUTCMonth() + 1).padStart(2, "0");
        const ano = valor.getUTCFullYear();
        valorInicial = `${dia}/${mes}/${ano}`;
      }
    }
    
    setEdicaoMap((prev) => new Map(prev).set(chave, valorInicial));
  };

  // Cancelar edição
  const cancelarEdicao = (montagemId: number, campo: string) => {
    const chave = `${montagemId}-${campo}`;
    setEdicaoMap((prev) => {
      const novo = new Map(prev);
      novo.delete(chave);
      return novo;
    });
  };

  // Salvar edição de célula
  const salvarEdicao = useCallback((montagemId: number, campo: string) => {
    const chave = `${montagemId}-${campo}`;
    const novoValor = edicaoMap.get(chave);

    if (novoValor === undefined) return;

    // Validar valor vazio para campos obrigatórios
    if (!novoValor.trim() && (campo === "cliente" || campo === "referencia")) {
      toast.error(`${campo} não pode estar vazio`);
      return;
    }

    try {
      // Preparar dados para envio (SEM id)
      const updateData: any = {};

      if (campo === "entrada" || campo === "saida" || campo === "entrega") {
        // Converter data para ISO
        const dataISO = converterParaISO(novoValor);
        if (novoValor && !dataISO) {
          toast.error("Formato de data inválido. Use DD/MM/YYYY");
          return;
        }
        updateData[campo] = dataISO || null;
      } else if (campo === "metros" || campo === "largura") {
        // Validar números
        const num = parseFloat(novoValor);
        if (novoValor && isNaN(num)) {
          toast.error(`${campo} deve ser um número`);
          return;
        }
        updateData[campo] = novoValor;
      } else if (campo === "anotacoes") {
        // Anotações podem estar vazias
        updateData[campo] = novoValor || null;
      } else if (campo === "maquinaId" || campo === "boca") {
        // Converter tear ou boca para número
        const num = parseInt(novoValor);
        if (novoValor && isNaN(num)) {
          toast.error(`${campo === 'boca' ? 'Boca' : 'Tear'} deve ser um número`);
          return;
        }
        updateData[campo] = novoValor ? num : null;
      } else {
        updateData[campo] = novoValor;
      }

      // Adicionar id para identificar qual montagem atualizar
      updateData.id = montagemId;

      // Atualizar no banco
      atualizarMontagem.mutate(updateData, {
        onSuccess: () => {
          // Atualizar estado local
          setMontagens((prev) =>
            prev.map((m) =>
              m.id === montagemId ? { ...m, [campo]: novoValor } : m
            )
          );
          setMontagensAlteradas(true);
          toast.success("Campo atualizado");
          
          // Registrar edição manual na IA para aprendizado
          try {
            const montagem = montagens.find(m => m.id === montagemId);
            const tear = maquinasDb?.find(t => t.id === montagem?.maquinaId);
            if (montagem && tear && montagem.referencia) {
              registrarEdicaoIA.mutate({
                maquinaId: montagem.maquinaId,
                tearNome: tear.nome || `TEAR-${tear.id}`,
                bocaAtribuida: montagem.boca || 1,
                totalBocasMaquina: tear.bocas || 8,
                referencia: montagem.referencia,
                largura: montagem.largura || undefined,
                cor: montagem.cor || undefined,
                metros: montagem.metros ? Number(montagem.metros) : undefined,
                tipoProducao: 'MONTAGEM',
                tipoEdicao: `edicao_montagem_${campo}`,
              });
            }
          } catch (e) {
            // Silenciar erro de registro de IA
          }
        },
        onError: (error) => {
          toast.error(`Erro ao atualizar: ${error.message}`);
        },
      });
    } catch (error) {
      toast.error("Erro ao salvar");
    }

    // Limpar edição
    setEdicaoMap((prev) => {
      const novo = new Map(prev);
      novo.delete(chave);
      return novo;
    });
  }, [edicaoMap, atualizarMontagem]);

  // Renderizar célula
  const renderCelula = (montagem: Montagem, campo: string) => {
    const chave = `${montagem.id}-${campo}`;
    const editando = edicaoMap.has(chave);
    let valorEdicao = edicaoMap.get(chave);
    if (valorEdicao === undefined) {
      valorEdicao = String((montagem as any)[campo] || "");
    }
    const valor = (montagem as any)[campo];

    if (editando) {
      if (campo === "status") {
        return (
          <Select
            value={valorEdicao}
            onValueChange={(novoValor) => {
              setEdicaoMap((prev) => new Map(prev).set(chave, novoValor));
              setTimeout(() => salvarEdicao(montagem.id, campo), 100);
            }}
          >
            <SelectTrigger className="w-full h-8">
              <SelectValue />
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

      if (campo === "prioridade") {
        return (
          <Select
            value={valorEdicao}
            onValueChange={(novoValor) => {
              setEdicaoMap((prev) => new Map(prev).set(chave, novoValor));
              setTimeout(() => {
                const updateData: any = { id: montagem.id, [campo]: novoValor };
                if (campo === 'prioridade') {
                  updateData[campo] = novoValor as "1°" | "2°" | "3°" | "4°";
                }
                atualizarMontagem.mutate(updateData, {
                  onSuccess: () => {
                    setMontagens((prev) =>
                      prev.map((m) => m.id === montagem.id ? { ...m, [campo]: novoValor } : m)
                    );
                    setEdicaoMap((prev) => {
                      const novo = new Map(prev);
                      novo.delete(chave);
                      return novo;
                    });
                    toast.success("Prioridade atualizada");
                  },
                });
              }, 50);
            }}
          >
            <SelectTrigger className="w-full h-8">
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

      // Para datas, usar input com máscara automática
      if (campo === "entrada" || campo === "saida" || campo === "entrega") {
        return (
          <input
            type="text"
            value={valorEdicao}
            onChange={(e) => {
              let val = e.target.value.replace(/\D/g, "");
              if (val.length > 2) val = val.slice(0, 2) + "/" + val.slice(2);
              if (val.length > 5) val = val.slice(0, 5) + "/" + val.slice(5, 9);
              setEdicaoMap((prev) => new Map(prev).set(chave, val));
            }}
            onBlur={() => salvarEdicao(montagem.id, campo)}
            onKeyDown={(e) => {
              if (e.key === "Enter") salvarEdicao(montagem.id, campo);
              if (e.key === "Escape") cancelarEdicao(montagem.id, campo);
            }}
            placeholder="DD/MM/YYYY"
            maxLength={10}
            autoFocus
            className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
          />
        );
      }

      return (
        <input
          type="text"
          value={valorEdicao}
          onChange={(e) => {
            setEdicaoMap((prev) => new Map(prev).set(chave, e.target.value));
          }}
          onBlur={() => salvarEdicao(montagem.id, campo)}
          onKeyDown={(e) => {
            if (e.key === "Enter") salvarEdicao(montagem.id, campo);
            if (e.key === "Escape") cancelarEdicao(montagem.id, campo);
          }}
          autoFocus
          className="w-full px-2 py-1 border border-gray-300 rounded text-sm"
        />
      );
    }

    // Exibição normal
    let displayValue = valor;
    if (campo === "entrada" || campo === "saida" || campo === "entrega") {
      // Formatar data: DD/MM/YYYY para tela, DD/MM para impressão
      if (!valor) {
        displayValue = "";
      } else {
        const dataCompleta = formatarData(valor);
        displayValue = dataCompleta;
      }
    }
    // Para OP, exibir apenas o número (remover "BOCA4", etc)
    if (campo === "op" && valor) {
      const opStr = String(valor);
      const match = opStr.match(/^(\d+)/);
      displayValue = match ? match[1] : opStr;
    }
    // Para BOCA, exibir o valor ou vazio + indicador M se for montagem
    if (campo === "boca") {
      const ehMontagem = montagem.tipoProducao === 'MONTAGEM';
      displayValue = (
        <div className="flex items-center gap-1">
          <span>{valor || ""}</span>
          {ehMontagem && (
            <span className="text-red-600 font-bold text-sm">M</span>
          )}
        </div>
      );
    }
    // Para largura, adicionar "mm"
    if (campo === "largura" && valor) {
      displayValue = `${valor} mm`;
    }
    // Para metros, adicionar "m"
    if (campo === "metros" && valor) {
      displayValue = `${valor} m`;
    }
    // Para maquinaId, exibir o ID do tear
    if (campo === "maquinaId") {
      displayValue = valor || "";
    }

    return (
      <span
        onClick={() => iniciarEdicao(montagem.id, campo, valor)}
        className="cursor-pointer hover:bg-yellow-100 px-1 py-0.5 rounded"
      >
        {displayValue}
      </span>
    );
  };

  // Download Word
  const downloadWord = async () => {
    try {
      const montagensFormatadas = montagens.map(m => ({
        id: m.id,
        tear: String(m.maquinaId),
        prioridade: m.prioridade,
        cliente: m.cliente || '',
        op: String(m.op),
        referencia: m.referencia || '',
        largura: m.largura || '',
        cor: m.cor || '',
        metros: m.metros || '',
        entrada: formatarData(m.entrada),
        saida: formatarData(m.saida),
        entrega: formatarData(m.entrega),
      }));
      
      const doc = await gerarWordMontagens(montagensFormatadas);
      const nomeArquivo = `Montagens-${new Date().toISOString().split('T')[0]}.docx`;
      await abrirWordAutomaticamente(doc, nomeArquivo);
      toast.success('Planilha de Montagens aberta no Word');
    } catch (error) {
      console.error('Erro ao gerar Word:', error);
      toast.error('Erro ao gerar planilha');
    }
  };

  // Download Excel
  const downloadExcel = () => {
    const csv = [
      ["TEAR", "PRIORIDADE", "BOCA", "CLIENTE", "OP", "REFERÊNCIA", "LARGURA", "COR", "METROS", "INÍCIO", "FINAL", "ENTREGA", "ANOTAÇÕES"],
      ...montagens.map((m) => {
        const opMatch = String(m.op).match(/^(\d+)/);
        const opNum = opMatch ? opMatch[1] : m.op;
        return [
          m.maquinaId,
          m.prioridade,
          m.boca || "",
          m.cliente,
          opNum,
          m.referencia,
          m.largura,
          m.cor,
          m.metros,
          formatarData(m.entrada),
          formatarData(m.saida),
          formatarData(m.entrega),
          m.anotacoes || "",
        ];
      }),
    ]
      .map((row) => row.map((cell) => `"${cell}"`).join(","))
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `montagens-${new Date().toISOString().split("T")[0]}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Download iniciado");
  };

  if (carregando) {
    return (
      <DashboardLayout>
        <div className="p-6">Carregando montagens...</div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="p-6">
        {/* Cabeçalho para tela */}
        <h1 className="text-3xl font-bold font-mono mb-2 print:hidden">PLANILHA DE MONTAGENS</h1>
        
        {/* Cabeçalho para impressão - Única vez */}
        <div className="hidden print:block text-center mb-4">
          <h1 className="text-lg font-bold font-mono mb-1">PLANILHA DE MONTAGENS</h1>
          <p className="text-xs">
            Última alteração: {montagens.length > 0 && montagens.some(m => m.updatedAt) 
              ? (() => {
                  const maxDate = montagens.reduce((max, m) => {
                    if (!m.updatedAt) return max;
                    const date = new Date(m.updatedAt);
                    return !max || date > max ? date : max;
                  }, null as Date | null);
                  return maxDate ? `${maxDate.getDate().toString().padStart(2, '0')}/${(maxDate.getMonth() + 1).toString().padStart(2, '0')} ${maxDate.getHours().toString().padStart(2, '0')}:${maxDate.getMinutes().toString().padStart(2, '0')}` : '';
                })()
              : ''}
          </p>
          <p className="text-xs">
            {filtroTear === "todos" ? `Total: ${montagens.length} montagens` : `Tear ${filtroTear}: ${montagens.filter(m => String(m.maquinaId) === filtroTear).length} montagens`}
          </p>
        </div>

        <p className="text-sm text-gray-500 mb-2 print:hidden">
          Clique em qualquer célula para editar • Total: {filtroTear === "todos" ? montagens.length : montagens.filter(m => String(m.maquinaId) === filtroTear).length} montagens {filtroTear !== "todos" && `(Tear ${filtroTear})`}
        </p>
        <p className="text-yellow-500 font-mono text-sm mb-4 font-bold print:hidden">
          Última alteração: {montagens.length > 0 && montagens.some(m => m.updatedAt) 
            ? montagens.reduce((max, m) => {
                if (!max) return m.updatedAt ? new Date(m.updatedAt).toLocaleString('pt-BR') : '';
                if (!m.updatedAt) return max;
                return new Date(m.updatedAt) > new Date(max) ? new Date(m.updatedAt).toLocaleString('pt-BR') : max;
              }, '') || new Date().toLocaleString('pt-BR')
            : new Date().toLocaleString('pt-BR')}
        </p>

        <div className="flex gap-2 mb-4 flex-wrap items-center no-print">
          {/* Filtro por Tear */}
          <div className="flex items-center gap-2">
            <span className="text-sm font-mono font-bold text-gray-600">Filtrar por Tear:</span>
            <Select value={filtroTear} onValueChange={setFiltroTear}>
              <SelectTrigger className="w-32 h-8 text-xs">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                {Array.from(new Set(montagens.map(m => m.maquinaId))).sort((a, b) => a - b).map(tearId => (
                  <SelectItem key={tearId} value={String(tearId)}>Tear {tearId}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          
          <div className="flex-1" />
          
          {selecionadas.size > 0 && (
            <Button
              onClick={excluirSelecionadas}
              variant="destructive"
              size="sm"
              className="text-xs font-bold"
            >
              <Trash2 className="w-4 h-4 mr-1" />
              Excluir {selecionadas.size} selecionada(s)
            </Button>
          )}
          
          <Button
            onClick={downloadWord}
            variant="outline"
            size="sm"
            className="text-xs"
          >
            <Download className="w-4 h-4 mr-1" />
            Download Word
          </Button>
          <Button
            onClick={downloadExcel}
            variant="outline"
            size="sm"
            className="text-xs"
          >
            <Download className="w-4 h-4 mr-1" />
            Download Excel
          </Button>
          <Button
            onClick={() => {
              // Abrir visualização de impressão diretamente
              window.print();
              toast.success('Visualização de impressão aberta - Use Ctrl+P para imprimir');
            }}
            variant="outline"
            size="sm"
            className="text-xs"
          >
            <Printer className="w-4 h-4 mr-1" />
            Imprimir
          </Button>
        </div>

        {montagens.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            Nenhuma montagem cadastrada
          </div>
        ) : (
          <div className="overflow-x-auto border border-gray-300 montagens-print-container">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="border-2 border-black px-2 py-1 sm:py-2 text-center font-mono font-bold text-xs whitespace-nowrap no-print">
                    <input
                      type="checkbox"
                      checked={selecionarTodas}
                      onChange={toggleSelecionarTodas}
                      className="w-4 h-4 cursor-pointer"
                      title="Selecionar todas"
                    />
                  </th>
                  <th className="border-2 border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-mono font-bold text-xs whitespace-nowrap">
                    TEAR
                  </th>
                  <th className="border-2 border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-mono font-bold text-xs whitespace-nowrap">
                    PRIORIDADE
                  </th>
                  <th className="border-2 border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-mono font-bold text-xs whitespace-nowrap">
                    BOCA
                  </th>
                  <th className="border-2 border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-mono font-bold text-xs whitespace-nowrap">
                    CLIENTE
                  </th>
                  <th className="border-2 border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-mono font-bold text-xs whitespace-nowrap">
                    OP
                  </th>
                  <th className="border-2 border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-mono font-bold text-xs whitespace-nowrap">
                    REFERÊNCIA
                  </th>
                  <th className="border-2 border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-mono font-bold text-xs whitespace-nowrap">
                    LARGURA
                  </th>
                  <th className="border-2 border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-mono font-bold text-xs whitespace-nowrap">
                    COR
                  </th>
                  <th className="border-2 border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-mono font-bold text-xs whitespace-nowrap">
                    METROS
                  </th>
                  <th className="border-2 border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-mono font-bold text-xs whitespace-nowrap">
                    INÍCIO
                  </th>
                  <th className="border-2 border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-mono font-bold text-xs whitespace-nowrap hide-on-print">
                    FINAL
                  </th>
                  <th className="border-2 border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-mono font-bold text-xs whitespace-nowrap">
                    ENTREGA
                  </th>
                  <th className="border-2 border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-mono font-bold text-xs whitespace-nowrap">
                    ANOTAÇÕES
                  </th>
                  <th className="border-2 border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-center font-mono font-bold text-xs whitespace-nowrap">
                    AÇÕES
                  </th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const montagensFiltradas = montagens.filter(m => filtroTear === "todos" || String(m.maquinaId) === filtroTear);
                  // Ordenar por maquinaId para agrupar teares quando filtro "todos"
                  const montagemsOrdenadas = filtroTear === "todos" 
                    ? [...montagensFiltradas].sort((a, b) => a.maquinaId - b.maquinaId || (a.boca || 0) - (b.boca || 0))
                    : [...montagensFiltradas].sort((a, b) => (a.boca || 0) - (b.boca || 0));
                  
                  return montagemsOrdenadas.map((montagem, idx) => {
                    // Verificar se é o primeiro item de um novo tear (para adicionar linha separadora)
                    const tearAnterior = idx > 0 ? montagemsOrdenadas[idx - 1].maquinaId : null;
                    const isTearDiferente = filtroTear === "todos" && tearAnterior !== null && tearAnterior !== montagem.maquinaId;
                    
                    return (
                  <tr
                    key={montagem.id}
                    draggable
                    onDragStart={() => handleDragStart(montagem)}
                    onDragEnd={handleDragEnd}
                    onDragOver={(e) => handleDragOver(e, idx)}
                    onDrop={() => handleDrop(idx)}
                    className={`${
                      dragOverIdx === idx ? "bg-blue-200" : "hover:bg-gray-100"
                    } ${montagem.status === "AGUARDANDO" ? "bg-blue-50" : ""}${isTearDiferente ? " tear-separator" : ""}`}
                  >
                    <td className="border-2 border-gray-300 px-2 py-1 sm:py-2 text-center no-print">
                      <input
                        type="checkbox"
                        checked={selecionadas.has(montagem.id)}
                        onChange={() => toggleSelecao(montagem.id)}
                        className="w-4 h-4 cursor-pointer"
                        onClick={(e) => e.stopPropagation()}
                      />
                    </td>
                    <td className="border-2 border-gray-300 px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs">
                      {renderCelula(montagem, "maquinaId")}
                    </td>
                    <td className="border-2 border-gray-300 px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs">
                      {renderCelula(montagem, "prioridade")}
                    </td>
                    <td className="border-2 border-gray-300 px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs">
                      {renderCelula(montagem, "boca")}
                    </td>
                    <td className="border-2 border-gray-300 px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs">
                      {renderCelula(montagem, "cliente")}
                    </td>
                    <td className="border-2 border-gray-300 px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs">
                      {renderCelula(montagem, "op")}
                    </td>
                    <td className="border-2 border-gray-300 px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs">
                      {renderCelula(montagem, "referencia")}
                    </td>
                    <td className="border-2 border-gray-300 px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs">
                      {renderCelula(montagem, "largura")}
                    </td>
                    <td className="border-2 border-gray-300 px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs">
                      {renderCelula(montagem, "cor")}
                    </td>
                    <td className="border-2 border-gray-300 px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs">
                      {renderCelula(montagem, "metros")}
                    </td>
                    <td className="border-2 border-gray-300 px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs" data-field="entrada" data-short-date={montagem.entrada ? (() => { const d = formatarData(montagem.entrada); return d ? d.substring(0, 5) : ''; })() : ''}>
                      {renderCelula(montagem, "entrada")}
                    </td>
                    <td className="border-2 border-gray-300 px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs hide-on-print" data-field="saida" data-short-date={montagem.saida ? (() => { const d = formatarData(montagem.saida); return d ? d.substring(0, 5) : ''; })() : ''}>
                      {renderCelula(montagem, "saida")}
                    </td>
                    <td className="border-2 border-gray-300 px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs" data-field="entrega" data-short-date={montagem.entrega ? (() => { const d = formatarData(montagem.entrega); return d ? d.substring(0, 5) : ''; })() : ''}>
                      {renderCelula(montagem, "entrega")}
                    </td>
                    <td className="border-2 border-gray-300 px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs">
                      {renderCelula(montagem, "anotacoes")}
                    </td>
                    <td className="border-2 border-gray-300 px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-center flex gap-0.5 md:gap-2 justify-center">
                      <button
                        onClick={() => duplicarMontagem(montagem)}
                        className="text-blue-500 hover:text-blue-700 p-1"
                        title="Duplicar"
                      >
                        <Copy className="w-3 h-3 md:w-4 md:h-4 inline" />
                      </button>
                      <button
                        onClick={() => excluirMontagem(montagem.id)}
                        className="text-red-500 hover:text-red-700 p-1"
                        title="Excluir"
                      >
                        <Trash2 className="w-3 h-3 md:w-4 md:h-4 inline" />
                      </button>
                    </td>
                  </tr>
                    );
                  });
                })()}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
