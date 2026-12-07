import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Copy, Trash2, Download, Printer, GripVertical, Save, Play, Pause, RotateCw, CheckCircle2, Clock } from "lucide-react";
import React, { useState, useEffect, useCallback, Fragment } from "react";
import { toast } from "sonner";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { motion } from "framer-motion";
import { alertasDeInicio, hojeIsoLocal } from "@/lib/alertasEntrega";

const ENCERRADAS = ["CONCLUÍDO", "FINALIZADO", "CANCELADA"];

/** Dia (AAAA-MM-DD) de uma data de calendário, venha ela como texto ou como Date. */
function diaIso(data: string | Date | null | undefined): string {
  if (!data) return "";
  if (data instanceof Date) return isNaN(data.getTime()) ? "" : data.toISOString().slice(0, 10);
  const iso = data.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return `${iso[1]}-${iso[2]}-${iso[3]}`;
  const br = data.trim().match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  return br ? `${br[3]}-${br[2]}-${br[1]}` : "";
}

/**
 * Dias de calendário até o INÍCIO DA PRODUÇÃO (0 = hoje, negativo = já devia ter começado).
 * Na montagem o que manda é o início: o tear precisa estar montado antes dele.
 * null quando a montagem já foi concluída/cancelada ou não tem data de início.
 */
function diasAteInicio(m: { entrada: string | Date | null; status: string }, hoje: string): number | null {
  if (ENCERRADAS.includes(m.status)) return null;
  const dia = diaIso(m.entrada);
  if (!dia) return null;
  const utc = (s: string) => { const [a, mes, d] = s.split("-").map(Number); return Date.UTC(a, mes - 1, d); };
  return Math.round((utc(dia) - utc(hoje)) / 86400000);
}

function textoDoPrazo(dias: number | null): string {
  if (dias === null) return "";
  if (dias < 0) return `ATRASADA ${Math.abs(dias)} d`;
  if (dias === 0) return "HOJE";
  if (dias === 1) return "AMANHÃ";
  return `em ${dias} dias`;
}

const PESO_DA_PRIORIDADE: Record<string, number> = { "1°": 1, "2°": 2, "3°": 3, "4°": 4 };

/** Identifica o "serviço" de uma linha: mesma OP (pelo número, como aparece na planilha) e mesmo produto */
export function chaveDoServico(m: { op?: any; referencia?: any }): string {
  const op = String(m.op ?? "").trim();
  const numero = op.match(/^(d+)/)?.[1] ?? op;
  return `${numero}|${String(m.referencia ?? "").trim().toUpperCase()}`;
}

/**
 * Ordem das linhas na planilha de montagens.
 * Dentro de cada tear, as linhas da mesma OP/produto ficam JUNTAS (nunca intercaladas
 * com as de outra OP). O bloco com a prioridade mais alta vem em cima; depois os de
 * prioridade menor. Dentro do bloco, a ordem é pela boca.
 */
export function ordenarMontagens<T extends { maquinaId: number; op?: any; referencia?: any; prioridade?: string; boca?: number | null }>(lista: T[]): T[] {
  const blocos = new Map<string, { peso: number; menorBoca: number }>();
  for (const m of lista) {
    const chave = `${m.maquinaId}#${chaveDoServico(m)}`;
    const peso = PESO_DA_PRIORIDADE[m.prioridade ?? ""] ?? 4;
    const boca = m.boca || 0;
    const atual = blocos.get(chave);
    if (!atual) blocos.set(chave, { peso, menorBoca: boca });
    else { atual.peso = Math.min(atual.peso, peso); atual.menorBoca = Math.min(atual.menorBoca, boca); }
  }
  return [...lista].sort((a, b) => {
    if (a.maquinaId !== b.maquinaId) return a.maquinaId - b.maquinaId;
    const ca = chaveDoServico(a), cb = chaveDoServico(b);
    if (ca !== cb) {
      const ba = blocos.get(`${a.maquinaId}#${ca}`)!, bb = blocos.get(`${b.maquinaId}#${cb}`)!;
      return ba.peso - bb.peso || ba.menorBoca - bb.menorBoca || ca.localeCompare(cb, "pt-BR", { numeric: true });
    }
    return (a.boca || 0) - (b.boca || 0)
      || (PESO_DA_PRIORIDADE[a.prioridade ?? ""] ?? 4) - (PESO_DA_PRIORIDADE[b.prioridade ?? ""] ?? 4);
  });
}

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
  // Add React Query's short-polling interval for live sync (2.5 seconds)
  const { data: montagensDb, refetch: refetchMontagens } = trpc.montagens.listar.useQuery(undefined, { refetchInterval: 2500 });
  const { data: maquinasDb } = trpc.maquinas.listar.useQuery(undefined, { refetchInterval: 10000 });
  
  // Controle de Montagem por Operador
  const { data: operadores = [] } = trpc.montagemOperadores.listarOperadores.useQuery();
  const { data: montagensAtivas = [], refetch: refetchMontagensAtivas } = trpc.montagemOperadores.getMontagensAtivas.useQuery(undefined, { refetchInterval: 2000 });
  const [operadoresSelecionados, setOperadoresSelecionados] = useState<Record<number, string>>({});
  const [now, setNow] = useState(new Date().getTime());

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date().getTime()), 1000);
    return () => clearInterval(interval);
  }, []);

  const mutIniciar = trpc.montagemOperadores.iniciarMontagem.useMutation({ onSuccess: () => { refetchMontagensAtivas(); toast.success("Montagem iniciada!"); } });
  const mutPausar = trpc.montagemOperadores.pausarMontagem.useMutation({ onSuccess: () => { refetchMontagensAtivas(); toast.success("Montagem pausada."); } });
  const mutRetomar = trpc.montagemOperadores.retomarMontagem.useMutation({ onSuccess: () => { refetchMontagensAtivas(); toast.success("Montagem retomada."); } });
  const mutConcluir = trpc.montagemOperadores.concluirMontagem.useMutation({ 
    onSuccess: (_, variables) => { 
      refetchMontagensAtivas(); 
      setTimeout(() => refetchMontagens(), 400); 
      setOperadoresSelecionados(prev => {
        const novo = { ...prev };
        delete novo[variables.id];
        return novo;
      }); 
      toast.success("Montagem do tear finalizada! Ordens marcadas como concluídas na tabela."); 
    } 
  });

  const timerDisplayParaTear = useCallback((montagemAtiva: any) => {
    if (!montagemAtiva) return "00:00:00";
    let secs = montagemAtiva.tempoDecorridoSegundos || 0;
    if (montagemAtiva.status === "EM_ANDAMENTO" && montagemAtiva.ultimoInicio) {
       secs += Math.floor((now - new Date(montagemAtiva.ultimoInicio).getTime()) / 1000);
    }
    const h = Math.floor(secs / 3600);
    const m = Math.floor((secs % 3600) / 60);
    const s = secs % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }, [now]);

  const atualizarMontagem = trpc.montagens.atualizar.useMutation();
  const removerMontagem = trpc.montagens.remover.useMutation();
  const registrarEdicaoIA = trpc.ia.registrarEdicaoManual.useMutation();

  useEffect(() => {
    if (montagensDb && maquinasDb !== undefined) {
      // Ordenar por prioridade e enriquecer com nome da máquina já resolvido
      const ordenadas = [...montagensDb].sort((a, b) => {
        const prioridades = { "1°": 1, "2°": 2, "3°": 3, "4°": 4 };
        return (prioridades[a.prioridade as keyof typeof prioridades] || 4) -
          (prioridades[b.prioridade as keyof typeof prioridades] || 4);
      }).map(m => ({
        ...m,
        _nomeMaquina: (maquinasDb as any[]).find(t => t.id === m.maquinaId)?.nome || null,
      }));
      setMontagens(ordenadas as any);
      setCarregando(false);
    }
  }, [montagensDb, maquinasDb]);

  // Formatar data de ISO para DD/MM
  const formatarData = (data: string | Date | null | undefined): string => {
    if (!data) return "";

    try {
      // Se for string vazia ou apenas espaços
      if (typeof data === "string" && !data.trim()) return "";

      // Se já está no formato DD/MM (ou se ainda houver resquícios de DD/MM/YYYY, o regex pode pegar a parte do início)
      if (typeof data === "string" && /^\d{2}\/\d{2}(\/\d{4})?$/.test(data)) {
        return data.substring(0, 5); // retorna sempre DD/MM
      }

      // Se for string no formato YYYY-MM-DD (ISO)
      if (typeof data === "string") {
        const match = data.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (match) {
          const [, ano, mes, dia] = match;
          return `${dia}/${mes}`;
        }
      }

      // Se for Date object ou qualquer outro formato, tentar converter
      const date = data instanceof Date ? data : new Date(data as string);

      // Verificar se é data válida
      if (isNaN(date.getTime())) return "";

      // Usar UTC para preservar a data original sem ajustes de timezone
      const dia = String(date.getUTCDate()).padStart(2, '0');
      const mes = String(date.getUTCMonth() + 1).padStart(2, '0');

      return `${dia}/${mes}`;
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

  const isMontagemAtrasada = (montagem: Montagem): boolean => {
    if (montagem.status === 'CONCLUÍDO' || montagem.status === 'FINALIZADO' || montagem.status === 'CANCELADA') return false;
    // Montagem atrasada = a produção já devia ter começado e o tear ainda não foi montado
    const dataAlvo = montagem.entrada;
    if (!dataAlvo) return false;

    try {
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);

      let dataFinal;
      if (typeof dataAlvo === 'string') {
        const isoStr = converterParaISO(dataAlvo);
        if (isoStr) {
          const match = isoStr.match(/^(\d{4})-(\d{2})-(\d{2})/);
          if (match) {
            dataFinal = new Date(parseInt(match[1]), parseInt(match[2]) - 1, parseInt(match[3]));
          } else {
            dataFinal = new Date(isoStr);
          }
        } else {
          dataFinal = new Date(dataAlvo);
        }
      } else {
        dataFinal = new Date(dataAlvo);
      }
      dataFinal.setHours(0, 0, 0, 0);
      return dataFinal.getTime() < hoje.getTime();
    } catch (e) {
      return false;
    }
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
    // Datas são editadas no calendário, que trabalha sempre com AAAA-MM-DD
    if (campo === "entrada" || campo === "saida" || campo === "entrega") {
      valorInicial = diaIso(valor);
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
          toast.error("Data inválida. Escolha a data no calendário.");
          cancelarEdicao(montagemId, campo);
          return;
        }
        // Nada mudou, ou o campo ficou vazio (não apaga a data): fecha sem gravar
        const atual = montagens.find(m => m.id === montagemId);
        if (!dataISO || (atual && diaIso((atual as any)[campo]) === dataISO)) {
          cancelarEdicao(montagemId, campo);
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
              m.id === montagemId ? { ...m, [campo]: updateData[campo] } : m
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
  }, [edicaoMap, atualizarMontagem, montagens]);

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
            type="date"
            value={valorEdicao}
            // Abre o calendário sozinho: a data é escolhida, não digitada
            ref={(el) => {
              if (el && !el.dataset.aberto) {
                el.dataset.aberto = "1";
                try { el.showPicker(); } catch { /* sem showPicker: o campo já tem o ícone do calendário */ }
              }
            }}
            onChange={(e) => {
              const val = e.target.value;
              setEdicaoMap((prev) => new Map(prev).set(chave, val));
            }}
            onBlur={() => salvarEdicao(montagem.id, campo)}
            onKeyDown={(e) => {
              if (e.key === "Enter") salvarEdicao(montagem.id, campo);
              if (e.key === "Escape") cancelarEdicao(montagem.id, campo);
            }}
            autoFocus
            className="w-full min-w-[9.5rem] px-2 py-1 border-2 border-blue-500 rounded text-sm bg-white text-black font-semibold [color-scheme:light]"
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
          className="w-full px-2 py-1 border border-border/15 rounded text-sm"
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
    if (campo === "maquinaId") {
      // Usar nome já resolvido no carregamento (prioridade) ou fallback via lookup
      const nomeResolvido = (montagem as any)._nomeMaquina;
      const nomeFallback = (maquinasDb as any[])?.find(t => t.id === Number(valor))?.nome;
      displayValue = nomeResolvido || nomeFallback || (valor ? String(valor) : "");
    }

    const isAtrasada = isMontagemAtrasada(montagem);
    const cellAtrasadaClass = isAtrasada && (campo === 'entrada' || campo === 'status')
      ? 'bg-red-100 text-red-700 animate-pulse border-red-500 border font-bold shadow-sm'
      : '';

    return (
      <span
        onClick={() => iniciarEdicao(montagem.id, campo, valor)}
        className={`cursor-pointer hover:bg-accent/10 px-1 py-0.5 rounded block w-full ${cellAtrasadaClass}`}
      >
        {displayValue}
      </span>
    );
  };


  // Download Excel
  const downloadExcel = () => {
    const csv = [
      ["TEAR", "PRIORIDADE", "BOCA", "CLIENTE", "OP", "REFERÊNCIA", "LARGURA", "COR", "METROS", "INÍCIO", "FINAL", "ENTREGA", "ANOTAÇÕES"],
      ...ordenarMontagens(montagens).map((m) => {
        const opMatch = String(m.op).match(/^(\d+)/);
        const opNum = opMatch ? opMatch[1] : m.op;
        const nomeMaquinaExportado = maquinasDb?.find(t => t.id === m.maquinaId)?.nome || m.maquinaId;
        return [
          nomeMaquinaExportado,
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

  // ── Dados da folha impressa (o que está filtrado na tela é o que sai no papel) ──
  const hojeImpressao = hojeIsoLocal();
  const nomeDoTear = (id: number | string) => maquinasDb?.find(m => String(m.id) === String(id))?.nome || `Tear ${id}`;
  const montagensDaFolha = montagens.filter(m => filtroTear === "todos" || String(m.maquinaId) === filtroTear);
  const abertasDaFolha = montagensDaFolha.filter(m => !ENCERRADAS.includes(m.status));
  const metrosDaFolha = montagensDaFolha.reduce((s, m) => s + (Number(m.metros) || 0), 0);
  const tearesDaFolha = new Set(montagensDaFolha.map(m => m.maquinaId)).size;
  const urgentesDaFolha = abertasDaFolha.filter(m => m.prioridade === "1°").length;
  const atrasadasDaFolha = abertasDaFolha.filter(m => (diasAteInicio(m, hojeImpressao) ?? 0) < 0).length;
  const ultimaAlteracaoDaFolha = montagensDaFolha.reduce((max, m) => {
    if (!m.updatedAt) return max;
    const d = new Date(m.updatedAt);
    return !max || d > max ? d : max;
  }, null as Date | null);
  const paraAlerta = (m: Montagem) => ({
    op: m.op, cliente: m.cliente, referencia: m.referencia, status: m.status,
    dataInicio: diaIso(m.entrada), numeroBoca: m.boca, metros: Number(m.metros) || 0,
  });
  // Alertas de montagem: pelo início da produção (atrasado, hoje, amanhã ou em até 2 dias)
  const alertasDaFolha = alertasDeInicio(montagensDaFolha.map(paraAlerta), hojeImpressao);
  const alertasDaTela = alertasDeInicio(montagens.map(paraAlerta), hojeImpressao);
  const tearesDaOp = (op: string) =>
    Array.from(new Set(montagensDaFolha.filter(m => String(m.op) === op).map(m => nomeDoTear(m.maquinaId)))).join(", ");

  return (
    <DashboardLayout>
      <div className="p-6 folha-montagens">
        {/* Cabeçalho para tela */}
        <h1 className="text-3xl font-bold font-mono mb-2 print:hidden">PLANILHA DE MONTAGENS</h1>

        {/* Cabeçalho da folha impressa */}
        <div className="hidden montagens-cabecalho-impressao">
          <div>
            <h1>PLANILHA DE MONTAGENS{filtroTear !== "todos" ? ` · ${String(nomeDoTear(filtroTear)).toUpperCase()}` : ""}</h1>
            <p>
              Impresso em {new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
              {" · "}{montagensDaFolha.length} {montagensDaFolha.length === 1 ? "montagem" : "montagens"}
              {" · "}{tearesDaFolha} {tearesDaFolha === 1 ? "tear" : "teares"}
              {" · "}{metrosDaFolha.toLocaleString('pt-BR')} m
            </p>
          </div>
        </div>

        <p className="text-sm text-muted-foreground mb-2 print:hidden">
          Clique em qualquer célula para editar • Total: {filtroTear === "todos" ? montagens.length : montagens.filter(m => String(m.maquinaId) === filtroTear).length} montagens {filtroTear !== "todos" && `(${maquinasDb?.find(m => String(m.id) === filtroTear)?.nome || `Tear ${filtroTear}`})`}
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
            <span className="text-sm font-mono font-bold text-muted-foreground">Filtrar por Tear:</span>
            <Select value={filtroTear} onValueChange={setFiltroTear}>
              <SelectTrigger className="w-32 h-8 text-xs">
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todos">Todos</SelectItem>
                {Array.from(new Set(montagens.map(m => m.maquinaId))).sort((a, b) => a - b).map(tearId => (
                  <SelectItem key={tearId} value={String(tearId)}>{maquinasDb?.find(m => m.id === tearId)?.nome || `Tear ${tearId}`}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Ocultando o bloco superior condicional. O painel de operador irá para antes dos registros de cada máquina. */}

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

        {/* Alertas de montagem na tela: pelo início da produção */}
        {alertasDaTela.length > 0 && (
          <div className="rounded-sm border border-red-500/50 bg-red-500/5 shadow-[0_0_15px_rgba(239,68,68,0.1)] print:hidden overflow-hidden mb-4 p-4">
            <div className="bg-red-500/10 pb-3 mb-2 rounded p-2">
              <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
                <span className="relative flex h-3 w-3">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                </span>
                <h3 className="font-mono text-sm font-bold flex items-center">
                  MONTAR LOGO — início da produção próximo ({alertasDaTela.length})
                </h3>
              </div>
            </div>
            <div>
              <p className="text-sm font-semibold text-red-700/80 dark:text-red-300/80 mb-2">
                Estas produções começam em até 2 dias (ou já deviam ter começado) e a montagem ainda não foi concluída:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {alertasDaTela.map(a => {
                  const teares = Array.from(new Set(montagens.filter(m => String(m.op) === a.op).map(m => nomeDoTear(m.maquinaId)))).join(", ");
                  const etiqueta = a.dias < 0 ? `ATRASADA ${Math.abs(a.dias)} d` : a.dias === 0 ? "INICIA HOJE" : a.dias === 1 ? "INICIA AMANHÃ" : `em ${a.dias} dias`;
                  return (
                    <div key={`inicio-${a.op}-${a.cliente}-${a.dataInicio}`} className="paleta-original bg-white dark:bg-zinc-900 border border-red-200 dark:border-red-900/50 rounded p-3 flex flex-col gap-1 text-sm shadow-sm">
                      <div className="flex justify-between items-center gap-2 w-full">
                        <span className="font-bold text-red-600 truncate">
                          {teares}{a.bocas.length > 0 ? ` - ${a.bocas.length === 1 ? "Boca" : "Bocas"} ${a.bocas.join(", ")}` : ""}
                        </span>
                        <span className={`text-xs font-mono px-2 py-0.5 rounded-full font-bold whitespace-nowrap ${a.dias <= 0 ? "bg-red-600 text-white" : "bg-amber-100 text-amber-800"}`}>{etiqueta}</span>
                      </div>
                      <div className="flex justify-between items-center mt-1">
                        <span className="font-mono text-zinc-700 dark:text-zinc-300 truncate w-[60%]" title={a.cliente}>CLI: {a.cliente}</span>
                        <span className="font-mono text-zinc-700 dark:text-zinc-300">OP: {a.op}</span>
                      </div>
                      <span className="text-xs font-mono text-zinc-600 dark:text-zinc-400">Início da produção: {a.dataInicio.split("-").reverse().join("/")}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {montagens.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            Nenhuma montagem cadastrada
          </div>
        ) : (
          <div className="overflow-x-auto border-2 border-black montagens-print-container bg-white paleta-original">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="border-2 border-black bg-gray-100 text-black px-2 py-1 sm:py-2 text-center font-bold text-xs whitespace-nowrap no-print">
                    <input
                      type="checkbox"
                      checked={selecionarTodas}
                      onChange={toggleSelecionarTodas}
                      className="w-4 h-4 cursor-pointer"
                      title="Selecionar todas"
                    />
                  </th>
                  <th className="border-2 border-black bg-gray-100 text-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-bold text-xs whitespace-nowrap no-print">
                    TEAR
                  </th>
                  <th className="border-2 border-black bg-gray-100 text-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-bold text-xs whitespace-nowrap">
                    <span className="print:hidden">PRIORIDADE</span><span className="hidden print:inline">PRIOR.</span>
                  </th>
                  <th className="border-2 border-black bg-gray-100 text-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-bold text-xs whitespace-nowrap">
                    BOCA
                  </th>
                  <th className="border-2 border-black bg-gray-100 text-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-bold text-xs whitespace-nowrap">
                    CLIENTE
                  </th>
                  <th className="border-2 border-black bg-gray-100 text-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-bold text-xs whitespace-nowrap">
                    OP
                  </th>
                  <th className="border-2 border-black bg-gray-100 text-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-bold text-xs whitespace-nowrap">
                    <span className="print:hidden">REFERÊNCIA</span><span className="hidden print:inline">REF.</span>
                  </th>
                  <th className="border-2 border-black bg-gray-100 text-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-bold text-xs whitespace-nowrap">
                    <span className="print:hidden">LARGURA</span><span className="hidden print:inline">LARG.</span>
                  </th>
                  <th className="border-2 border-black bg-gray-100 text-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-bold text-xs whitespace-nowrap">
                    COR
                  </th>
                  <th className="border-2 border-black bg-gray-100 text-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-bold text-xs whitespace-nowrap">
                    METROS
                  </th>
                  <th className="border-2 border-black bg-gray-100 text-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-bold text-xs whitespace-nowrap">
                    INÍCIO
                  </th>
                  <th className="border-2 border-black bg-gray-100 text-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-bold text-xs whitespace-nowrap">
                    FINAL
                  </th>
                  <th className="border-2 border-black bg-gray-100 text-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-bold text-xs whitespace-nowrap">
                    ENTREGA
                  </th>
                  <th className="border-2 border-black bg-gray-100 text-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-left font-bold text-xs whitespace-nowrap">
                    ANOTAÇÕES
                  </th>
                  <th className="border-2 border-black bg-gray-100 text-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-center font-bold text-xs whitespace-nowrap no-print">
                    AÇÕES
                  </th>
                </tr>
              </thead>
              <tbody>
                {(() => {
                  const montagensFiltradas = montagens.filter(m => filtroTear === "todos" || String(m.maquinaId) === filtroTear);
                  // Por tear; dentro do tear, cada OP/produto fica junta e a de maior prioridade vem em cima
                  const montagemsOrdenadas = ordenarMontagens(montagensFiltradas);

                  return montagemsOrdenadas.map((montagem, idx) => {
                    const tearAnterior = idx > 0 ? montagemsOrdenadas[idx - 1].maquinaId : null;
                    const isTearDiferente = filtroTear === "todos" && tearAnterior !== null && tearAnterior !== montagem.maquinaId;
                    const isPrimeiroDoTear = idx === 0 || tearAnterior !== montagem.maquinaId;
                    const mId = montagem.maquinaId;
                    // Começo de outra OP/produto dentro do mesmo tear: ganha uma linha divisória mais forte
                    const mudouDeServico = !isPrimeiroDoTear && idx > 0 && chaveDoServico(montagemsOrdenadas[idx - 1]) !== chaveDoServico(montagem);
                    const montagemAtivaDesseTear = montagensAtivas.find(m => m.maquinaId === mId) || null;
                    const opSelecionado = operadoresSelecionados[mId] || "";

                    const diasInicio = diasAteInicio(montagem, hojeImpressao);
                    const linhaUrgente = diasInicio !== null && diasInicio <= 2;
                    const doTear = isPrimeiroDoTear ? montagemsOrdenadas.filter(m => m.maquinaId === mId) : [];
                    const proximoInicioDoTear = doTear
                      .filter(m => !ENCERRADAS.includes(m.status))
                      .map(m => diaIso(m.entrada)).filter(Boolean).sort()[0];

                    return (
                      <Fragment key={montagem.id + "-wrap"}>
                        {isPrimeiroDoTear && (
                          <tr className="hidden so-impressao linha-tear-impressao">
                            <td colSpan={16}>
                              {String(nomeDoTear(mId)).toUpperCase()}
                            </td>
                          </tr>
                        )}
                        {isPrimeiroDoTear && (
                          <tr className="bg-zinc-200 border-b-2 border-zinc-300 print:hidden shadow-inner">
                            <td colSpan={15} className="py-2 px-3 text-sm text-left align-middle font-mono font-bold">
                              <div className="flex items-center gap-4">
                                <span className="text-zinc-800 text-base uppercase">
                                  {maquinasDb?.find(m => m.id === Number(mId))?.nome || `Tear ${mId}`}
                                </span>
                                
                                <div className="flex items-center gap-3">
                                  {!montagemAtivaDesseTear ? (
                                    <>
                                      <Select value={opSelecionado} onValueChange={(val) => setOperadoresSelecionados(prev => ({...prev, [mId]: val}))}>
                                        <SelectTrigger className="w-48 h-8 text-xs bg-white border-zinc-300 text-zinc-800">
                                          <SelectValue placeholder="Selecionar Montador" />
                                        </SelectTrigger>
                                        <SelectContent className="bg-white border-zinc-300 text-zinc-800">
                                          {operadores.length === 0 ? (
                                            <SelectItem value="none" disabled>Nenhum cadastrado</SelectItem>
                                          ) : (
                                            operadores.map(op => <SelectItem key={op.id} value={String(op.id)}>{op.nome}</SelectItem>)
                                          )}
                                        </SelectContent>
                                      </Select>
                                      <Button 
                                        size="sm" 
                                        className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3 text-xs"
                                        disabled={!opSelecionado || mutIniciar.isPending}
                                        onClick={() => mutIniciar.mutate({ maquinaId: mId, operadorId: parseInt(opSelecionado) })}
                                      >
                                        <Play className="w-3.5 h-3.5 mr-1" /> Montar
                                      </Button>
                                    </>
                                  ) : (
                                    <>
                                      <div className="flex items-center gap-1.5 bg-zinc-900 px-3 py-1 rounded text-xs border border-zinc-700">
                                        <Clock className={`w-4 h-4 ${montagemAtivaDesseTear.status === "EM_ANDAMENTO" ? "text-emerald-500 animate-pulse" : "text-amber-500"}`} />
                                        <span className="text-zinc-300 font-semibold mr-1 px-1 border-r border-zinc-700 truncate max-w-[120px]" title={operadores.find(op => op.id === montagemAtivaDesseTear.operadorId)?.nome || "Operador"}>
                                          {operadores.find(op => op.id === montagemAtivaDesseTear.operadorId)?.nome || "Operador"}
                                        </span>
                                        <span className={`font-mono font-bold text-sm tracking-widest ${montagemAtivaDesseTear.status === "EM_ANDAMENTO" ? "text-emerald-400" : "text-amber-400"}`}>
                                          {timerDisplayParaTear(montagemAtivaDesseTear)}
                                        </span>
                                      </div>
                                      {montagemAtivaDesseTear.status === "EM_ANDAMENTO" ? (
                                        <Button size="sm" variant="outline" className="h-8 text-xs text-amber-600 border-amber-500/50 hover:bg-amber-200 hover:text-amber-800 font-bold px-3 py-1" onClick={() => mutPausar.mutate({ id: montagemAtivaDesseTear.id })}>
                                          <Pause className="w-3.5 h-3.5 mr-1" /> Pausar
                                        </Button>
                                      ) : (
                                        <Button size="sm" variant="outline" className="h-8 text-xs text-indigo-600 border-indigo-500/50 hover:bg-indigo-200 hover:text-indigo-800 font-bold px-3 py-1" onClick={() => mutRetomar.mutate({ id: montagemAtivaDesseTear.id })}>
                                          <RotateCw className="w-3.5 h-3.5 mr-1" /> Retomar
                                        </Button>
                                      )}
                                      <Button size="sm" className="h-8 text-xs bg-red-600 hover:bg-red-700 text-white font-bold px-3 py-1" onClick={() => confirm("Encerrar montagem deste tear?") && mutConcluir.mutate({ id: montagemAtivaDesseTear.id })}>
                                        <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Concluir
                                      </Button>
                                    </>
                                  )}
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                        <motion.tr
                          key={montagem.id}
                        draggable
                        onDragStart={() => handleDragStart(montagem)}
                        onDragEnd={handleDragEnd}
                        onDragOver={(e: any) => handleDragOver(e, idx)}
                        onDrop={() => handleDrop(idx)}
                        initial={{ opacity: 1, scale: 1 }}
                        animate={
                          (montagem.status === 'FINALIZADO' || montagem.status === 'CONCLUÍDO')
                            ? {
                              scale: [1, 1.02, 1],
                              backgroundColor: ["#ffffff", "#dcfce7", "#ffffff"],
                              transition: { duration: 0.6, ease: "easeOut" }
                            }
                            : { scale: 1, backgroundColor: "#ffffff" }
                        }
                        className={`hover:bg-gray-100 transition-colors ${montagem.status === 'AGUARDANDO' ? 'text-blue-600 font-bold' : (montagem.status === 'EM PRODUÇÃO' ? 'text-black font-bold' : (montagem.status === 'PAUSADO' ? 'text-orange-600 font-bold' : ((montagem.status === 'FINALIZADO' || montagem.status === 'CONCLUÍDO') ? 'text-green-600 font-bold bg-green-50/15' : (montagem.status === 'CANCELADA' ? 'text-red-600 font-bold' : 'text-black'))))} ${dragOverIdx === idx ? 'bg-blue-50' : ''} border-b border-gray-300 ${linhaUrgente ? 'linha-urgente' : ''} ${mudouDeServico ? '[&>td]:!border-t-[3px] [&>td]:!border-t-zinc-700' : ''} ${isPrimeiroDoTear && idx > 0 ? 'not-print:[&>td]:!border-t-[4px] not-print:[&>td]:!border-t-red-600' : ''}`}
                      >
                        <td className="border border-black px-2 py-1 sm:py-2 text-center no-print">
                          <input
                            type="checkbox"
                            checked={selecionadas.has(montagem.id)}
                            onChange={() => toggleSelecao(montagem.id)}
                            className="w-4 h-4 cursor-pointer"
                            onClick={(e) => e.stopPropagation()}
                          />
                        </td>
                        <td className="border border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs no-print">
                          {renderCelula(montagem, "maquinaId")}
                        </td>
                        <td className="border border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs col-centro">
                          {renderCelula(montagem, "prioridade")}
                        </td>
                        <td className="border border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs col-centro">
                          {renderCelula(montagem, "boca")}
                        </td>
                        <td className="border border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs col-cliente">
                          {renderCelula(montagem, "cliente")}
                        </td>
                        <td className="border border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs">
                          {renderCelula(montagem, "op")}
                        </td>
                        <td className="border border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs">
                          {renderCelula(montagem, "referencia")}
                        </td>
                        <td className="border border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs">
                          {renderCelula(montagem, "largura")}
                        </td>
                        <td className="border border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs">
                          {renderCelula(montagem, "cor")}
                        </td>
                        <td className="border border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs">
                          {renderCelula(montagem, "metros")}
                        </td>
                        <td className="border border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs" data-field="entrada" data-short-date={montagem.entrada ? (() => { const d = formatarData(montagem.entrada); return d ? d.substring(0, 5) : ''; })() : ''}>
                          {renderCelula(montagem, "entrada")}
                        </td>
                        <td className="border border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs" data-field="saida" data-short-date={montagem.saida ? (() => { const d = formatarData(montagem.saida); return d ? d.substring(0, 5) : ''; })() : ''}>
                          {renderCelula(montagem, "saida")}
                        </td>
                        <td className="border border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs" data-field="entrega" data-short-date={montagem.entrega ? (() => { const d = formatarData(montagem.entrega); return d ? d.substring(0, 5) : ''; })() : ''}>
                          {renderCelula(montagem, "entrega")}
                        </td>
                        <td className="border border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-xs col-anotacoes">
                          {renderCelula(montagem, "anotacoes")}
                        </td>
                        <td className="border border-black px-1 sm:px-2 md:px-3 py-1 sm:py-2 text-center flex gap-0.5 md:gap-2 justify-center no-print">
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
                      </motion.tr>
                    </Fragment>
                    );
                  });
                })()}
              </tbody>
            </table>
          </div>
        )}

        {/* Rodapé da folha impressa: produções que começam hoje, amanhã ou em até 2 dias (ou já deviam ter começado) */}
        <div className="hidden montagens-fim-impressao">
          {alertasDaFolha.length > 0 && (
            <div className="alerta-entrega-impressao">
              <p className="alerta-entrega-titulo">Montar logo · início da produção próximo</p>
              <ul>
                {alertasDaFolha.map(a => (
                  <li key={`${a.op}-${a.cliente}-${a.dataInicio}`}>
                    <strong>{a.dias < 0 ? "ATRASADA" : a.dias === 0 ? "HOJE" : a.dias === 1 ? "AMANHÃ" : `EM ${a.dias} DIAS`}</strong>
                    <span>
                      {tearesDaOp(a.op)} · OP {a.op} · {a.cliente}
                      {a.bocas.length > 0 ? ` · ${a.bocas.length === 1 ? "boca" : "bocas"} ${a.bocas.join(", ")}` : ""}
                      {a.dataInicio ? ` · início ${a.dataInicio.slice(8, 10)}/${a.dataInicio.slice(5, 7)}` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="montagens-rodape-impressao">
            <span>PCP OS · Planilha de Montagens</span>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
