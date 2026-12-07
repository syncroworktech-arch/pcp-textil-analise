'use client';

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { useOrdens, OrdemProducao } from "@/contexts/OrdensContext";
import { trpc } from "@/lib/trpc";

import { Download, GripVertical, Printer, Save, Trash2, X, Plus, Copy, ChevronUp, ChevronDown } from "lucide-react";
import { useState, useCallback, useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { alertasDeEntrega } from "@/lib/alertasEntrega";
import DashboardLayout from "@/components/DashboardLayout";
import { toast } from "sonner";
import { motion } from "framer-motion";

/**
 * Ordem das linhas na planilha do tear: por boca e, dentro da boca, a sequência que o PCP arrumou à mão.
 * O status não muda a posição: a linha fica onde foi colocada.
 */
const ordenarLinhasDoTear = <T extends { numeroBoca?: number | null; status: string; sequencia?: number | null }>(linhas: T[]): T[] =>
  [...linhas].sort((a, b) =>
    (a.numeroBoca || 0) - (b.numeroBoca || 0)
    || (a.sequencia || 0) - (b.sequencia || 0));

/** Campos editáveis de cada linha, na ordem da planilha (a tecla Tab anda por eles). */
const CAMPOS_DA_LINHA = ['numeroBoca', 'cliente', 'op', 'referencia', 'largura', 'cor', 'metros', 'dataEntrada', 'dataSaida', 'dataEntrega', 'observacoes'];

/** Largura mínima do campo de digitação, para dar para ler o que se escreve. */
const LARGURA_DO_CAMPO: Record<string, string> = {
  numeroBoca: '64px', cliente: '170px', op: '130px', referencia: '130px', largura: '80px', cor: '150px',
  metros: '90px', dataEntrada: '140px', dataSaida: '140px', dataEntrega: '140px', observacoes: '220px',
};

const DICA_DO_CAMPO: Record<string, string> = {
  numeroBoca: 'Boca', cliente: 'Cliente', op: 'Nº da OP', referencia: 'Referência', largura: 'mm', cor: 'Cor',
  metros: 'Metros', observacoes: 'Anotações',
};

/** Textos provisórios de uma linha recém-criada: ao clicar, o campo já abre vazio. */
const ehTextoProvisorio = (campo: string, valor: any): boolean => {
  const v = String(valor ?? '');
  if (campo === 'cliente') return v === 'NOVO CLIENTE';
  if (campo === 'referencia') return v === 'REF';
  if (campo === 'cor') return v === 'COR';
  if (campo === 'op') return /^OP-\d{10,}$/.test(v);
  return false;
};

// Hook para registrar edições manuais na IA
const useRegistrarEdicaoManual = () => {
  const registrar = trpc.ia.registrarEdicaoManual.useMutation();
  return (dados: {
    maquinaId: number;
    tearNome: string;
    bocaAtribuida: number;
    totalBocasMaquina: number;
    referencia: string;
    largura?: string;
    cor?: string;
    corBorracha?: string;
    metros?: number;
    cliente?: string;
    tipoEdicao: string;
  }) => {
    registrar.mutate(dados);
  };
};

const formatarData = (data: string | Date | null | undefined): string => {
  if (!data) return '';
  try {
    // Se for string no formato YYYY-MM-DD, extrair diretamente sem converter para Date
    if (typeof data === 'string') {
      const match = data.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (match) {
        const [, ano, mes, dia] = match;
        return `${dia}/${mes}`;
      }
    }
    // Para Date objects do banco, usar UTC para preservar a data original
    const d = typeof data === 'string' ? new Date(data) : data;
    const dia = String(d.getUTCDate()).padStart(2, '0');
    const mes = String(d.getUTCMonth() + 1).padStart(2, '0');
    return `${dia}/${mes}`;
  } catch {
    return '';
  }
};

const obterDataLocal = (): string => {
  const hoje = new Date();
  const ano = hoje.getFullYear();
  const mes = String(hoje.getMonth() + 1).padStart(2, '0');
  const dia = String(hoje.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
};

export default function ProgramacaoDiaria() {
  const { ordens, adicionarOrdem, atualizarOrdem, removerOrdem } = useOrdens();
  const { data: maquinas } = trpc.maquinas.listar.useQuery();
  const utils = trpc.useUtils();
  const registrarEdicaoManual = useRegistrarEdicaoManual();
  const criarMontagem = trpc.montagens.criar.useMutation();
  const removerMontagemPorOp = trpc.montagens.removerPorOp.useMutation();
  const atualizarMontagemPorOp = trpc.montagens.atualizarPorOp.useMutation();

  const teares = maquinas || [];
  const [tearsSelecionados, setTearsSelecionados] = useState<number[]>([teares[0]?.id || 0]);

  const [location] = useLocation();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const mId = params.get("maquinaId");
    const oId = params.get("ordemId");
    
    if (mId && teares.length > 0) {
      const parsedId = parseInt(mId);
      if (!isNaN(parsedId) && teares.some(t => t.id === parsedId)) {
        setTearsSelecionados([parsedId]);
      }
    } else if (teares.length > 0 && (tearsSelecionados.length === 0 || tearsSelecionados[0] === 0)) {
      setTearsSelecionados([teares[0].id]);
    }

    if (oId) {
      const timer = setTimeout(() => {
        const el = document.getElementById(`ordem-${oId}`);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          el.style.backgroundColor = "rgba(14, 165, 233, 0.25)";
          const revertTimer = setTimeout(() => {
            el.style.backgroundColor = "";
          }, 3000);
          return () => clearTimeout(revertTimer);
        }
      }, 600);
    }
  }, [teares, location]);

  // Estado de edição: Map com chave "ordemId-campo"
  const [edicaoMap, setEdicaoMap] = useState<Map<string, { valor: string; editando: boolean }>>(new Map());
  const [draggedItem, setDraggedItem] = useState<{ id: number | string; tearId: string } | null>(null);
  const [dragOverItem, setDragOverItem] = useState<{ id: number | string; tearId: string } | null>(null);
  // A linha só pode ser arrastada enquanto se segura a alça (assim dá para selecionar texto nos campos sem arrastar a linha)
  const [linhaArrastavel, setLinhaArrastavel] = useState<number | string | null>(null);

  const toggleTear = (tearId: number) => {
    setTearsSelecionados((prev) =>
      prev.includes(tearId)
        ? prev.filter((t) => t !== tearId)
        : [...prev, tearId]
    );
  };

  const selecionarTodos = () => {
    setTearsSelecionados(teares.map((t) => t.id));
  };

  const limparSelecao = () => {
    setTearsSelecionados([]);
  };

  const handleDragStart = (ordemId: number | string, tearId: string) => {
    setDraggedItem({ id: ordemId, tearId });
  };

  const handleDragEnd = () => {
    setDraggedItem(null);
    setDragOverItem(null);
    setLinhaArrastavel(null);
  };

  const handleDragOver = (e: React.DragEvent, ordemId: number | string, tearId: string) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverItem({ id: ordemId, tearId });
  };

  const handleDrop = (ordemId: number | string, tearId: string) => {
    if (draggedItem && dragOverItem && draggedItem.id !== ordemId) {
      moverLinhaPara(draggedItem.id, ordemId, tearId);
    }
    setDraggedItem(null);
    setDragOverItem(null);
    setLinhaArrastavel(null);
  };

  /** Sobe ou desce uma linha uma posição (para quem prefere botão a arrastar, e para celular/tablet). */
  const moverLinhaUmaPosicao = (ordemId: number | string, tearId: string, direcao: -1 | 1) => {
    const linhas = ordenarLinhasDoTear(ordens.filter(o => String(o.maquinaId) === String(tearId)));
    const i = linhas.findIndex(o => String(o.id) === String(ordemId));
    const vizinha = linhas[i + direcao];
    if (i === -1 || !vizinha) return;
    moverLinhaPara(ordemId, vizinha.id, tearId);
  };

  /** Coloca a linha movida na posição da linha alvo (assume a boca dela) e renumera a sequência do tear. */
  const moverLinhaPara = (movidaId: number | string, alvoId: number | string, tearId: string) => {
    const ordensDoTear = ordenarLinhasDoTear(ordens.filter(o => String(o.maquinaId) === String(tearId)));

    const oldIndex = ordensDoTear.findIndex(o => String(o.id) === String(movidaId));
    const newIndex = ordensDoTear.findIndex(o => String(o.id) === String(alvoId));

    if (oldIndex === -1 || newIndex === -1) {
      return;
    }

    const ordemArrastada = ordensDoTear[oldIndex];
    const ordemAlvo = ordensDoTear[newIndex];
    const targetBoca = ordemAlvo.numeroBoca || 1;

    // Remove do array original e insere na nova posição
    ordensDoTear.splice(oldIndex, 1);
    ordensDoTear.splice(newIndex, 0, ordemArrastada);

    // Reatribui as sequências para manter a ordem visual correta e ajusta a boca da ordem movida
    ordensDoTear.forEach((ordem, idx) => {
      const updates: any = {};
      let changed = false;

      // Se for a ordem que movemos e a boca for diferente do alvo
      if (String(ordem.id) === String(ordemArrastada.id) && ordem.numeroBoca !== targetBoca) {
        updates.numeroBoca = targetBoca;
        changed = true;
      }

      // Se a sequência mudou
      if (ordem.sequencia !== idx + 1) {
        updates.sequencia = idx + 1;
        changed = true;
      }

      if (changed) {
        atualizarOrdem(ordem.id, updates);
      }
    });
  };

  // ── Arrastar a linha com o dedo (celular e tablet) ──
  // O arrastar nativo do navegador não funciona em tela de toque, então aqui o
  // movimento do dedo é acompanhado à mão. Começa na hora pela alça, ou
  // segurando o dedo parado sobre a linha por um instante.
  const moverLinhaRef = useRef(moverLinhaPara);
  moverLinhaRef.current = moverLinhaPara;
  const toqueRef = useRef<{ ativo: boolean } | null>(null);

  const iniciarToque = (e: React.TouchEvent, ordemId: number | string, tearId: string, peloPuxador: boolean) => {
    if (e.touches.length !== 1 || toqueRef.current) return;
    const origem = e.target as HTMLElement;
    // Tocar num campo, botão ou lista é para editar, não para arrastar
    if (!peloPuxador && origem.closest('input, textarea, select, button, [role="button"], [role="combobox"], [data-alca]')) return;

    const linha = origem.closest('tr') as HTMLElement | null;
    // Quem rola a tela: o primeiro bloco com rolagem vertical acima da linha, ou a janela
    let rolador: HTMLElement | null = linha?.parentElement || null;
    while (rolador) {
      const estilo = getComputedStyle(rolador);
      if (/(auto|scroll)/.test(estilo.overflowY) && rolador.scrollHeight > rolador.clientHeight + 4) break;
      rolador = rolador.parentElement;
    }
    const rolar = (dy: number) => (rolador ? rolador.scrollBy(0, dy) : window.scrollBy(0, dy));

    const inicio = e.touches[0];
    const estado = { ativo: false, alvoId: null as string | null, x: inicio.clientX, y: inicio.clientY, timer: 0 };
    toqueRef.current = estado;

    const ativar = () => {
      estado.ativo = true;
      setDraggedItem({ id: ordemId, tearId });
      document.body.style.userSelect = 'none';
      try { navigator.vibrate?.(30); } catch { /* sem vibração */ }
    };

    const encerrar = (soltar: boolean) => {
      window.clearTimeout(estado.timer);
      document.removeEventListener('touchmove', aoMover);
      document.removeEventListener('touchend', aoSoltar);
      document.removeEventListener('touchcancel', aoCancelar);
      if (estado.ativo) {
        document.body.style.userSelect = '';
        if (soltar && estado.alvoId && String(estado.alvoId) !== String(ordemId)) {
          moverLinhaRef.current(ordemId, estado.alvoId, tearId);
        }
        setDraggedItem(null);
        setDragOverItem(null);
      }
      toqueRef.current = null;
    };

    const aoMover = (ev: TouchEvent) => {
      const p = ev.touches[0];
      if (!p) return;
      if (!estado.ativo) {
        // O dedo andou antes de "pegar" a linha: a pessoa está rolando a tela
        if (Math.hypot(p.clientX - estado.x, p.clientY - estado.y) > 10) encerrar(false);
        return;
      }
      ev.preventDefault(); // a tela não rola enquanto a linha está na mão
      const sob = document.elementFromPoint(p.clientX, p.clientY)?.closest('tr[data-ordem-id]') as HTMLElement | null;
      if (sob && sob.dataset.tearId === String(tearId) && sob.dataset.ordemId && sob.dataset.ordemId !== estado.alvoId) {
        estado.alvoId = sob.dataset.ordemId;
        setDragOverItem({ id: sob.dataset.ordemId, tearId });
      }
      // Perto da borda de cima ou de baixo, a tela acompanha
      if (p.clientY < 90) rolar(-14);
      else if (p.clientY > window.innerHeight - 90) rolar(14);
    };
    const aoSoltar = (ev: TouchEvent) => {
      if (estado.ativo && ev.cancelable) ev.preventDefault(); // não abre a edição da célula ao soltar
      encerrar(true);
    };
    const aoCancelar = () => encerrar(false);

    document.addEventListener('touchmove', aoMover, { passive: false });
    document.addEventListener('touchend', aoSoltar, { passive: false });
    document.addEventListener('touchcancel', aoCancelar);

    if (peloPuxador) ativar();
    else estado.timer = window.setTimeout(ativar, 350);
  };

  // Extrair valor bruto sem formatação
  const extrairValorBruto = (campo: string, valor: any): string => {
    if (campo === 'largura' || campo === 'metros') {
      return String(valor).replace(/[^\d.-]/g, '');
    }
    if (campo.includes('data')) {
      // O calendário só aceita AAAA-MM-DD; a data pode vir do banco como Date ou com hora junto
      if (!valor) return '';
      if (valor instanceof Date) return isNaN(valor.getTime()) ? '' : valor.toISOString().slice(0, 10);
      const iso = String(valor).match(/^\d{4}-\d{2}-\d{2}/);
      return iso ? iso[0] : '';
    }
    return String(valor || '');
  };

  // Iniciar edição de célula
  const iniciarEdicaoCelula = useCallback((ordemId: number | string, campo: string, valor: any) => {
    const chave = `${ordemId}-${campo}`;
    const valorBruto = ehTextoProvisorio(campo, valor) ? '' : extrairValorBruto(campo, valor);

    setEdicaoMap((prev) => {
      const novoMap = new Map(prev);
      novoMap.set(chave, { valor: valorBruto, editando: true });
      return novoMap;
    });
  }, []);

  // Salvar edição de célula
  const salvarEdicaoCelula = useCallback((ordemId: number | string, campo: string) => {
    const chave = `${ordemId}-${campo}`;
    const estadoEdicao = edicaoMap.get(chave);

    // Campo vazio não apaga o dado (só as anotações podem ficar em branco)
    if (!estadoEdicao || (!estadoEdicao.valor.trim() && campo !== 'observacoes')) {
      cancelarEdicaoCelula(ordemId, campo);
      return;
    }

    const ordem = ordens.find(o => o.id === ordemId);
    if (!ordem) {
      cancelarEdicaoCelula(ordemId, campo);
      return;
    }

    // Nada mudou: fecha o campo sem gravar
    const borrachaEditada = campo === 'cor' ? edicaoMap.get(`${ordemId}-corBorracha`) : undefined;
    if (!borrachaEditada && estadoEdicao.valor.trim() === extrairValorBruto(campo, (ordem as any)[campo] ?? '').trim()) {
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
        const statusValidos = ['EM PRODUÇÃO', 'AGUARDANDO', 'CONCLUÍDO', 'CANCELADA'];
        if (!statusValidos.includes(estadoEdicao.valor)) {
          cancelarEdicaoCelula(ordemId, campo);
          return;
        }
        atualizacao[campo] = estadoEdicao.valor;
      } else {
        atualizacao[campo] = estadoEdicao.valor.trim();
      }

      // Se editando cor, salvar também cor de borracha se foi informada
      if (campo === 'cor') {
        const corBorrachaChave = `${ordemId}-corBorracha`;
        const corBorrachaEstado = edicaoMap.get(corBorrachaChave);
        if (corBorrachaEstado && corBorrachaEstado.valor.trim()) {
          atualizacao['corBorracha'] = corBorrachaEstado.valor.trim();
        }
      }

      atualizarOrdem(ordemId, atualizacao);

      // Registrar edição manual na IA para aprendizado
      try {
        const tear = teares.find(t => t.id === ordem.maquinaId);
        if (tear && ordem.referencia) {
          registrarEdicaoManual({
            maquinaId: ordem.maquinaId || tear.id,
            tearNome: tear.nome || `TEAR-${tear.id}`,
            bocaAtribuida: ordem.numeroBoca || 1,
            totalBocasMaquina: tear.bocas || 8,
            referencia: ordem.referencia,
            largura: String(ordem.largura || ''),
            cor: ordem.cor || undefined,
            corBorracha: ordem.corBorracha || undefined,
            metros: typeof ordem.metros === 'number' ? ordem.metros : undefined,
            cliente: ordem.cliente || undefined,
            tipoEdicao: 'edicao_campo',
          });
        }
      } catch (e) {
        // Silenciar erro de registro de IA
      }
    } catch (erro) {
      console.error(`Erro ao salvar edição de ${campo}:`, erro);
    }

    cancelarEdicaoCelula(ordemId, campo);
  }, [edicaoMap, ordens, atualizarOrdem, teares, registrarEdicaoManual]);

  // Cancelar edição de célula
  const cancelarEdicaoCelula = useCallback((ordemId: number | string, campo: string) => {
    const chave = `${ordemId}-${campo}`;
    setEdicaoMap((prev) => {
      const novoMap = new Map(prev);
      novoMap.delete(chave);
      if (campo === 'cor') novoMap.delete(`${ordemId}-corBorracha`);
      return novoMap;
    });
  }, []);

  // Atualizar valor de edição
  const atualizarValorEdicao = useCallback((ordemId: number | string, campo: string, novoValor: string) => {
    const chave = `${ordemId}-${campo}`;
    setEdicaoMap((prev) => {
      const novoMap = new Map(prev);
      const estadoAtual = novoMap.get(chave) || { valor: '', editando: true };
      novoMap.set(chave, { ...estadoAtual, valor: novoValor });
      return novoMap;
    });
  }, []);

  const ehPrimeiraDaBoca = (ordem: OrdemProducao, idx: number, ordensAtual: OrdemProducao[]): boolean => {
    if (idx === 0) return true;
    return ordensAtual[idx - 1].numeroBoca !== ordem.numeroBoca;
  };

  const deveSerAzul = (ordem: OrdemProducao): boolean => {
    return ordem.status === 'AGUARDANDO';
  };

  const isOrdemAtrasada = (ordem: OrdemProducao): boolean => {
    if (ordem.status === 'CONCLUÍDO' || ordem.status === 'FINALIZADO' || ordem.status === 'CANCELADA') return false;
    const dataAlvo = ordem.dataEntrega;
    if (!dataAlvo) return false;

    try {
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);

      let dataFinal;
      if (typeof dataAlvo === 'string') {
        const match = dataAlvo.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (match) {
          dataFinal = new Date(parseInt(match[1]), parseInt(match[2]) - 1, parseInt(match[3]));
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

  const renderCelula = (ordem: OrdemProducao, campo: string, valor: any, isPrimeira: boolean = true, classeExtra: string = '') => {
    const chave = `${ordem.id}-${campo}`;
    const estadoEdicao = edicaoMap.get(chave);
    const isEditando = estadoEdicao?.editando ?? false;
    const valorEdicao = estadoEdicao?.valor ?? '';
    const isAzul = deveSerAzul(ordem);

    // Valor formatado para exibição
    let valorExibicao = valor;
    if (campo === 'numeroBoca') {
      // Adicionar "M" para montagem ou "R" para reposição
      const ehMontagem = ordem.tipoProducao === 'MONTAGEM';
      const ehReposicao = ordem.tipoProducao === 'REPOSICAO';
      valorExibicao = (
        <div className="flex items-center gap-2 justify-between">
          <span>{valor}</span>
          <button
            onClick={async (e) => {
              e.stopPropagation();
              const tipoAtual = ordem.tipoProducao || 'REPOSICAO';
              const novoTipo = tipoAtual === 'MONTAGEM' ? 'REPOSICAO' : 'MONTAGEM';

              try {
                // Atualizar tipo de produção
                await atualizarOrdem(ordem.id, { tipoProducao: novoTipo });

                // Sincronizar com Planilha de Montagens
                if (novoTipo === 'MONTAGEM') {
                  // M: adicionar à planilha de montagens
                  // Usar data local ao invés de UTC
                  const hoje = new Date();
                  const dataHoje = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, '0')}-${String(hoje.getDate()).padStart(2, '0')}`;
                  const dataEntrada = ordem.dataEntrada || dataHoje;
                  const dataSaida = ordem.dataSaida || undefined;
                  const dataEntrega = ordem.dataEntrega || undefined;

                  console.log('Criando montagem:', {
                    maquinaId: ordem.maquinaId,
                    op: ordem.op,
                    boca: ordem.numeroBoca,
                  });

                  await criarMontagem.mutateAsync({
                    maquinaId: ordem.maquinaId || 0,
                    op: ordem.op,
                    boca: ordem.numeroBoca || undefined,
                    cliente: ordem.cliente || '',
                    referencia: ordem.referencia || '',
                    largura: ordem.largura?.toString() || '',
                    cor: ordem.cor || '',
                    metros: ordem.metros?.toString() || '',
                    entrada: dataEntrada,
                    saida: dataSaida,
                    entrega: dataEntrega,
                    status: 'AGUARDANDO',
                    prioridade: '4°',
                  });
                  toast.success('Ordem adicionada à Planilha de Montagens');
                } else {
                  // R: remover da planilha de montagens
                  console.log('Removendo montagem por OP + boca:', {
                    op: ordem.op,
                    boca: ordem.numeroBoca,
                  });
                  await removerMontagemPorOp.mutateAsync({
                    op: ordem.op,
                    boca: ordem.numeroBoca
                  });
                  toast.success('Ordem removida da Planilha de Montagens');
                }

                // Invalidar queries para atualizar dados sem recarregar
                await utils.ordens.listar.invalidate();
                await utils.montagens.listar.invalidate();
              } catch (error) {
                console.error('Erro ao sincronizar:', error);
                toast.error(`Erro ao sincronizar: ${error}`);
              }
            }}
            className={
              ehMontagem
                ? "text-red-600 font-bold text-sm border border-red-600 rounded px-2 py-0.5 print:hidden hover:bg-destructive/10 transition-colors"
                : "text-blue-600 font-bold text-sm border border-primary/50 rounded px-2 py-0.5 print:hidden hover:bg-[#0D0D0D]/50 transition-colors"
            }
          >
            {ehMontagem ? 'M' : 'R'}
          </button>
          {/* Mostrar M/R na impressão */}
          <span className="hidden print:inline-block font-bold text-xs">
            {ehMontagem ? 'M' : 'R'}
          </span>
        </div>
      );
    } else if (campo === 'largura') {
      valorExibicao = `${valor}mm`;
    } else if (campo === 'metros') {
      valorExibicao = `${valor}m`;
    } else if (campo.includes('data') && valor) {
      // Mostrar apenas dia/mês
      valorExibicao = formatarData(valor);
    }



    // Cor do texto vem da linha (<tr>) agora, não precisa aplicar aqui
    const isAtrasada = isOrdemAtrasada(ordem);
    const cellAtrasadaClass = isAtrasada && !isEditando && (campo === 'dataEntrega' || campo === 'status')
      ? 'bg-red-100 text-red-700 animate-pulse border-red-500 border-2 scale-[1.02] shadow-sm z-10 relative font-bold'
      : '';

    const provisorio = ehTextoProvisorio(campo, valor);
    const ehNumero = campo === 'numeroBoca' || campo === 'largura' || campo === 'metros';
    // Campo claro, letra escura e grande: dá para ler o que se digita em qualquer tema
    const classeDoCampo = "h-9 w-full rounded border-2 border-blue-600 bg-white px-2 text-sm font-semibold text-black placeholder:font-normal placeholder:text-gray-400 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-blue-300";

    const aoTeclar = (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        salvarEdicaoCelula(ordem.id, campo);
      } else if (e.key === 'Escape') {
        cancelarEdicaoCelula(ordem.id, campo);
      } else if (e.key === 'Tab') {
        // Tab grava e já abre o próximo campo da linha (Shift+Tab volta)
        const i = CAMPOS_DA_LINHA.indexOf(campo);
        const proximo = CAMPOS_DA_LINHA[i + (e.shiftKey ? -1 : 1)];
        if (i === -1 || !proximo) return;
        e.preventDefault();
        salvarEdicaoCelula(ordem.id, campo);
        iniciarEdicaoCelula(ordem.id, proximo, (ordem as any)[proximo] ?? '');
      }
    };

    return (
      <td
        key={chave}
        className={`border border-black p-1 text-xs cursor-text transition-colors duration-150 ${classeExtra} ${cellAtrasadaClass} ${isEditando ? 'bg-blue-50' : 'hover:bg-blue-50'
          } ${isAzul ? 'text-blue-600 font-normal' : (!isAtrasada ? 'font-bold' : '')
          }`}
        title={isEditando ? undefined : 'Clique para editar'}
        onClick={() => { if (!isEditando) iniciarEdicaoCelula(ordem.id, campo, valor); }}
      >
        {isEditando ? (
          <div
            className="flex flex-col gap-1"
            style={{ minWidth: LARGURA_DO_CAMPO[campo] || '120px' }}
            onClick={(e) => e.stopPropagation()}
            // Clicar fora grava. Passar da cor para a cor da borracha (mesma célula) não fecha o campo.
            onBlur={(e) => {
              if (campo !== 'status' && !e.currentTarget.contains(e.relatedTarget as Node | null)) {
                salvarEdicaoCelula(ordem.id, campo);
              }
            }}
          >
            {campo === 'status' ? (
              <Select defaultOpen value={valorEdicao} onOpenChange={(aberto) => { if (!aberto) cancelarEdicaoCelula(ordem.id, campo); }} onValueChange={(novoStatus) => {
                const statusValidos = ['EM PRODUÇÃO', 'AGUARDANDO', 'CONCLUÍDO', 'CANCELADA'];
                if (statusValidos.includes(novoStatus)) {
                  atualizarOrdem(ordem.id, { status: novoStatus } as any);
                }
                cancelarEdicaoCelula(ordem.id, campo);
              }}>
                <SelectTrigger className="h-9 min-w-[150px] border-2 border-blue-600 bg-white text-sm font-semibold text-black">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="EM PRODUÇÃO">EM PRODUÇÃO</SelectItem>
                  <SelectItem value="AGUARDANDO">AGUARDANDO</SelectItem>
                  <SelectItem value="CONCLUÍDO">CONCLUÍDO</SelectItem>
                  <SelectItem value="CANCELADA">CANCELADA</SelectItem>
                </SelectContent>
              </Select>
            ) : (
              <input
                type={campo.includes('data') ? 'date' : 'text'}
                // Datas: abre o calendário sozinho ao clicar na célula
                ref={campo.includes('data') ? (el) => {
                  if (el && !el.dataset.aberto) {
                    el.dataset.aberto = '1';
                    try { el.showPicker(); } catch { /* sem showPicker: o campo já tem o ícone do calendário */ }
                  }
                } : undefined}
                inputMode={ehNumero ? 'numeric' : undefined}
                value={valorEdicao}
                placeholder={DICA_DO_CAMPO[campo] || ''}
                onChange={(e) => atualizarValorEdicao(ordem.id, campo, ehNumero ? e.target.value.replace(/[^\d]/g, '') : e.target.value)}
                onKeyDown={aoTeclar}
                onFocus={(e) => { if (!campo.includes('data')) e.currentTarget.select(); }}
                className={classeDoCampo}
                autoFocus
              />
            )}
            {/* Cor da borracha: fica junto da cor, com nome, para não confundir os dois campos */}
            {campo === 'cor' && (
              <label className="flex items-center gap-1 text-[11px] font-semibold text-gray-600">
                <span className="whitespace-nowrap">Borracha:</span>
                <input
                  type="text"
                  placeholder="cor da borracha"
                  value={edicaoMap.get(`${ordem.id}-corBorracha`)?.valor ?? ordem.corBorracha ?? ''}
                  onChange={(e) => atualizarValorEdicao(ordem.id, 'corBorracha', e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') { e.preventDefault(); salvarEdicaoCelula(ordem.id, campo); }
                    else if (e.key === 'Escape') cancelarEdicaoCelula(ordem.id, campo);
                  }}
                  className="h-7 w-full rounded border border-gray-400 bg-white px-2 text-xs font-semibold text-black placeholder:font-normal placeholder:text-gray-400 outline-none focus-visible:border-blue-600"
                />
              </label>
            )}
            {campo !== 'status' && (
              <span className="text-[10px] font-normal leading-none text-gray-500">Enter grava · Esc cancela · Tab vai ao próximo</span>
            )}
          </div>
        ) : provisorio ? (
          <span className="whitespace-nowrap font-normal italic text-gray-400">{DICA_DO_CAMPO[campo] ? `${DICA_DO_CAMPO[campo]}...` : valorExibicao}</span>
        ) : (
          <span className="block min-h-[1.25rem]">{valorExibicao}</span>
        )}
      </td>
    );
  };

  /** Cria uma linha em branco no tear e já abre o campo do cliente para digitar. */
  const novaLinha = async (maquinaId: number, boca: number = 1) => {
    const doTear = ordens.filter(o => String(o.maquinaId) === String(maquinaId));
    const id = await adicionarOrdem({
      op: `OP-${Date.now()}`,
      cliente: 'NOVO CLIENTE',
      referencia: 'REF',
      largura: 30,
      cor: 'COR',
      metros: 0,
      dataEntrada: obterDataLocal(),
      dataSaida: obterDataLocal(),
      dataEntrega: obterDataLocal(),
      status: 'AGUARDANDO',
      numeroBoca: boca,
      bocasUtilizadas: 1,
      tearAtribuido: `TEAR-${String(maquinaId).padStart(2, '0')}`,
      maquinaId,
      sequencia: doTear.length > 0 ? Math.max(...doTear.map(o => o.sequencia || 0)) + 1 : 1,
      tempoProducaoMinutos: 0,
      observacoes: '',
      metrosPorHora: 16,
      tipoProducao: 'REPOSICAO',
    });
    if (id === null || id === undefined) return;
    setTearsSelecionados(prev => prev.includes(maquinaId) ? prev : [...prev, maquinaId]);
    // Espera a linha aparecer na planilha, rola até ela e abre o cliente para digitar
    setTimeout(() => {
      document.getElementById(`ordem-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      iniciarEdicaoCelula(id, 'cliente', 'NOVO CLIENTE');
    }, 500);
  };

  const duplicarOrdem = (ordem: OrdemProducao) => {
    const maxSequencia = ordens.length > 0 ? Math.max(...ordens.map(o => o.sequencia)) + 1 : 0;

    const ordemDuplicada: Omit<OrdemProducao, 'id' | 'dataLancamento'> = {
      ...ordem,
      op: `${ordem.op}-DUP`,
      sequencia: maxSequencia,
      status: 'AGUARDANDO',
      tipoProducao: 'REPOSICAO',
      tempoProducaoMinutos: 0,
      observacoes: '',
    };

    adicionarOrdem(ordemDuplicada);
  };

  const removerOrdenFunc = (ordemId: number | string) => {
    removerOrdem(ordemId);
  };

  const imprimirRelatorio = async () => {
    try {
      window.print();
      toast.success('Visualização de impressão aberta - Use Ctrl+P para imprimir');
    } catch (error) {
      console.error('Erro ao abrir impressão:', error);
      toast.error('Erro ao abrir impressão');
    }
  };

  const ordensAgrupadas = tearsSelecionados.reduce((acc, tearId) => {
    const ordensDoTear = ordenarLinhasDoTear(ordens.filter(o => String(o.maquinaId) === String(tearId)));

    if (ordensDoTear.length > 0) {
      acc[tearId] = ordensDoTear;
    }
    return acc;
  }, {} as Record<string, any[]>);

  return (
    <DashboardLayout>
      <div className="space-y-4 animate-in fade-in duration-500 p-4 print:space-y-0 print:p-0">
        {/* Aviso enquanto uma linha está sendo arrastada */}
        {draggedItem && (
          <div className="fixed top-3 left-1/2 z-[60] -translate-x-1/2 rounded-full bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-lg print:hidden pointer-events-none whitespace-nowrap">
            Movendo a linha · solte onde ela deve ficar
          </div>
        )}
        {/* Cabeçalho para tela */}
        <div className="border-b-2 border-border pb-3 print:hidden">
          <h1 className="text-2xl font-mono font-bold tracking-tight">PROGRAMAÇÃO DIÁRIA</h1>
          <p className="text-muted-foreground font-mono text-xs mt-1 sm:hidden">
            TOQUE NUMA CÉLULA PARA EDITAR · SEGURE O DEDO NUMA LINHA E ARRASTE PARA MUDAR DE LUGAR
          </p>
          <p className="text-muted-foreground font-mono text-xs mt-1 hidden sm:block">
            CLIQUE EM QUALQUER CÉLULA PARA EDITAR · ENTER GRAVA · TAB VAI AO PRÓXIMO CAMPO · ARRASTE PELA ALÇA OU USE AS SETAS PARA MUDAR A LINHA DE LUGAR
          </p>
          <p className="text-yellow-500 font-mono text-sm mt-2 font-bold">
            Última alteração: {ordens.length > 0 ? ordens.reduce((max, o) => {
              if (!max) return o.dataUltimaAlteracao || new Date().toLocaleString('pt-BR');
              if (!o.dataUltimaAlteracao) return max;
              return new Date(o.dataUltimaAlteracao) > new Date(max) ? o.dataUltimaAlteracao : max;
            }, '') || new Date().toLocaleString('pt-BR') : new Date().toLocaleString('pt-BR')}
          </p>
        </div>

        {/* Cabeçalho global removido - cada tear terá seu próprio cabeçalho */}

        {/* Seletor de Teares */}
        <Card className="brutalist-card print:hidden">
          <CardHeader className="pb-3">
            <CardTitle className="font-mono text-sm">SELECIONAR TEARES</CardTitle>
          </CardHeader>
          <CardContent className="pb-3">
            <div className="space-y-3">
              <div className="flex flex-wrap gap-2 md:gap-3">
                <Button
                  onClick={() => novaLinha(tearsSelecionados[0] || teares[0]?.id || 1)}
                  title="Cria uma linha em branco no primeiro tear selecionado"
                  className="brutalist-btn h-9 md:h-10 px-4 md:px-5 text-xs md:text-sm font-semibold"
                >
                  + NOVA ORDEM
                </Button>
                <Button
                  onClick={selecionarTodos}
                  className="brutalist-btn h-9 md:h-10 px-4 md:px-5 text-xs md:text-sm font-semibold"
                >
                  Selecionar Todos
                </Button>
                <Button
                  onClick={limparSelecao}
                  variant="outline"
                  className="border-border h-9 md:h-10 px-4 md:px-5 text-xs md:text-sm font-semibold"
                >
                  Limpar Seleção
                </Button>
                <Button
                  onClick={async () => {
                    // Abrir visualização de impressão diretamente
                    window.print();
                    toast.success('Visualização de impressão aberta - Use Ctrl+P para imprimir');
                  }}
                  className="brutalist-btn h-9 md:h-10 px-4 md:px-5 text-xs md:text-sm font-semibold ml-auto"
                >
                  <Printer className="h-4 w-4 md:h-5 md:w-5 mr-1" />
                  Imprimir
                </Button>
              </div>

              <div className="w-full">
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                  {teares.map((maq) => (
                    <button
                      key={maq.id}
                      onClick={() => toggleTear(maq.id)}
                      className={`
                      px-2 py-3 sm:px-3 sm:py-4 rounded-sm font-mono font-bold
                      transition-all duration-200 border-2 cursor-pointer flex flex-col items-center justify-center gap-0.5
                      ${tearsSelecionados.includes(maq.id)
                          ? 'bg-blue-600 text-white border-primary/50 shadow-sm scale-105 hover:bg-blue-700'
                          : 'bg-[#192E40]/50 text-foreground border-border/15 hover:bg-[#11AEBF]/15 hover:border-border/40'
                        }
                    `}
                      title={`${maq.nome || (maq.tipo + ' ' + maq.id)}`}
                    >
                      <span className="text-xs sm:text-sm font-bold uppercase line-clamp-2 text-center text-balance w-full" title={maq.nome || String(maq.id).padStart(2, '0')}>{maq.nome || String(maq.id).padStart(2, '0')}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Células Coloridas Pela Condição de Atraso */}
        {(() => {
          const ordensAtrasadas = ordens.filter(isOrdemAtrasada);
          if (ordensAtrasadas.length === 0) return null;
          return (
            <Card className="rounded-sm border border-red-500/50 bg-red-500/5 shadow-[0_0_15px_rgba(239,68,68,0.1)] print:hidden overflow-hidden">
              <CardHeader className="bg-red-500/10 pb-3 p-4">
                <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
                  <span className="relative flex h-3 w-3">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500"></span>
                  </span>
                  <CardTitle className="font-mono text-sm font-bold flex items-center">
                    ATENÇÃO REQUERIDA — Atraso Detectado ({ordensAtrasadas.length})
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-4 space-y-2">
                <p className="text-sm font-semibold text-red-700/80 dark:text-red-300/80 mb-2">As seguintes ordens ultrapassaram a data de entrega previstada e ainda não foram concluídas:</p>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                  {ordensAtrasadas.map(ord => {
                    const maquinaNome = teares.find(t => t.id === ord.maquinaId)?.nome || `Máquina ${ord.maquinaId}`;
                    return (
                      <div key={`atraso-${ord.id}`} className="paleta-original bg-white dark:bg-zinc-900 border border-red-200 dark:border-red-900/50 rounded p-3 flex flex-col gap-1 text-sm shadow-sm transition-all hover:bg-red-50 dark:hover:bg-red-950/15">
                        <div className="flex justify-between items-center w-full">
                          <span className="font-bold text-red-600 truncate">{maquinaNome} - Boca {ord.numeroBoca || 1}</span>
                          <span className="text-xs font-mono px-2 py-0.5 bg-red-100 dark:bg-red-900/50 text-red-700 dark:text-red-300 rounded-full font-bold">{ord.dataEntrega ? formatarData(ord.dataEntrega) : '-'}</span>
                        </div>
                        <div className="flex justify-between items-center mt-1">
                          <span className="font-mono text-zinc-700 dark:text-zinc-300 truncate w-[70%]" title={ord.cliente || ''}>CLI: {ord.cliente || '-'}</span>
                          <span className="font-mono text-zinc-700 dark:text-zinc-300">OP: {ord.op}</span>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>
          );
        })()}

        {/* Tabelas de Ordens por Tear */}
        {Object.entries(ordensAgrupadas).map(([tearId, ordensDoTear], tearIndex) => {
          // Calcular total de metros do tear
          const totalMetros = ordensDoTear.reduce((sum, ordem) => sum + (ordem.metros || 0), 0);

          // Buscar dados da máquina - tentar por nome exato ou por ID
          let maquina = teares.find(t => t.nome === tearId);

          // Se não encontrou por nome, tentar buscar pelo ID extraído do tearId
          if (!maquina) {
            // Extrair número do tearId (ex: "TEAR 01" -> 1, "Tear 5" -> 5)
            const tearNumMatch = tearId.match(/(\d+)/);
            if (tearNumMatch) {
              const tearNum = parseInt(tearNumMatch[1]);
              maquina = teares.find(t => t.id === tearNum);
            }
          }

          return (
            <Card key={tearId} className="brutalist-card folha-por-tear print:shadow-none print:border-0">
              {/* Cabeçalho individual para cada tear - só na impressão */}
              <div className="hidden print:block text-center mb-4">
                <h1 className="text-xl font-bold font-mono mb-2">PROGRAMAÇÃO DIÁRIA - {maquina?.nome || tearId}</h1>

                {/* Configurações da Máquina */}
                <div className="text-sm mb-3 border-2 border-border/50 p-2 bg-[#192E40]/15">
                  <div className="grid grid-cols-4 gap-2 font-mono">
                    <div><strong>TIPO:</strong> {maquina?.tipo || 'N/A'}</div>
                    <div><strong>BOCAS:</strong> {maquina?.bocas || 'N/A'}</div>
                    <div><strong>LARGURA MÁX:</strong> {maquina?.larguraMaxima ? `${maquina.larguraMaxima}mm` : 'N/A'}</div>
                    <div><strong>ALIMENTADOR:</strong> {maquina?.alimentador || 'N/A'}</div>
                  </div>
                  {!maquina && (
                    <div className="text-xs text-red-600 mt-1">
                      (Cadastre esta máquina em Configurações &gt; Máquinas para exibir informações completas)
                    </div>
                  )}
                </div>


                <p className="text-sm font-medium">
                  {ordensDoTear.length} ORDEM(NS) | {totalMetros}m TOTAL | Impresso em: {new Date().toLocaleString('pt-BR')}
                </p>
              </div>

              <CardHeader className="pb-3 print:hidden">
                <CardTitle className="font-mono text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-col gap-1">
                      <div className="text-lg font-bold">{maquina?.nome || tearId}</div>
                      <div className="text-xs text-muted-foreground font-normal">
                        {ordensDoTear.length} ORDEM(NS) | {totalMetros}m TOTAL
                      </div>
                    </div>
                    <Button
                      onClick={() => novaLinha(Number(tearId), ordensDoTear[ordensDoTear.length - 1]?.numeroBoca || 1)}
                      variant="outline"
                      className="h-9 border-border px-3 text-xs font-semibold"
                    >
                      <Plus className="mr-1 h-4 w-4" />
                      Adicionar linha neste tear
                    </Button>
                  </div>
                </CardTitle>
              </CardHeader>
              <CardContent className="pb-3">
                <div className="overflow-x-auto relatorio-print-container">
                  <table className="paleta-original w-full text-xs bg-white text-black border-2 border-black">
                    <thead>
                      <tr className="bg-gray-200 text-black">
                        <th className="border-2 border-black p-1 text-center font-bold print:hidden">ARRASTE</th>
                        <th className="border-2 border-black p-1 text-left font-bold">BOCA</th>
                        <th className="border-2 border-black p-1 text-left font-bold">CLIENTE</th>
                        <th className="border-2 border-black p-1 text-left font-bold">OP</th>
                        <th className="border-2 border-black p-1 text-left font-bold">REFERÊNCIA</th>
                        <th className="border-2 border-black p-1 text-center font-bold">LARGURA</th>
                        <th className="border-2 border-black p-1 text-left font-bold">COR</th>
                        <th className="border-2 border-black p-1 text-center font-bold">METROS</th>
                        <th className="border-2 border-black p-1 text-center font-bold">INÍCIO</th>
                        <th className="border-2 border-black p-1 text-center font-bold">FINAL</th>
                        <th className="border-2 border-black p-1 text-center font-bold">ENTREGA</th>
                        <th className="border-2 border-black p-1 text-center font-bold print:hidden">STATUS</th>
                        <th className="border-2 border-black p-1 text-left font-bold">ANOTAÇÕES</th>
                        <th className="border-2 border-black p-1 text-center font-bold print:hidden">AÇÕES</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ordensDoTear.map((ordem, idx) => {
                        const isPrimeira = ehPrimeiraDaBoca(ordem, idx, ordensDoTear);
                        const isAzul = deveSerAzul(ordem);
                        const isDragging = draggedItem !== null && String(draggedItem.id) === String(ordem.id);
                        const isDragOver = dragOverItem !== null && String(dragOverItem.id) === String(ordem.id) && !isDragging;

                        return (
                          <motion.tr
                            key={ordem.id}
                            id={`ordem-${ordem.id}`}
                            data-ordem-id={ordem.id}
                            data-tear-id={tearId}
                            onTouchStart={(e: React.TouchEvent) => iniciarToque(e, ordem.id, tearId, false)}
                            onContextMenu={(e: React.MouseEvent) => { if (toqueRef.current) e.preventDefault(); }}
                            draggable={linhaArrastavel === ordem.id}
                            onDragStart={() => handleDragStart(ordem.id, tearId)}
                            onDragEnd={handleDragEnd}
                            onDragOver={(e: any) => handleDragOver(e, ordem.id, tearId)}
                            onDrop={() => handleDrop(ordem.id, tearId)}
                            initial={{ opacity: 1, scale: 1 }}
                            animate={
                              (ordem.status === 'FINALIZADO' || ordem.status === 'CONCLUÍDO')
                                ? {
                                  scale: [1, 1.02, 1],
                                  backgroundColor: ["#ffffff", "#dcfce7", "#ffffff"],
                                  transition: { duration: 0.6, ease: "easeOut" }
                                }
                                : { scale: 1, backgroundColor: "#ffffff" }
                            }
                            className={`border-b hover:bg-gray-100 transition-colors ${isDragging ? 'opacity-60 outline outline-2 outline-blue-600' : ''} ${isDragOver ? 'outline outline-4 outline-green-600' : ''} ${ordem.status === 'AGUARDANDO' ? 'text-blue-600 font-bold' : (ordem.status === 'EM PRODUÇÃO' ? 'text-black font-bold' : (ordem.status === 'PAUSADO' ? 'text-orange-600 font-bold' : ((ordem.status === 'FINALIZADO' || ordem.status === 'CONCLUÍDO') ? 'text-green-600 font-bold bg-green-50/15' : (ordem.status === 'CANCELADA' ? 'text-red-600 font-bold' : 'text-black'))))} ${isPrimeira && idx > 0 ? 'border-t-2 border-t-black' : 'border-b-gray-300'}`}
                          >
                            <td className="border border-black p-1 text-center print:hidden">
                              <div className="flex items-center justify-center gap-0.5">
                                <span
                                  title="Segure e arraste para mudar a linha de lugar"
                                  onMouseDown={() => setLinhaArrastavel(ordem.id)}
                                  onMouseUp={() => setLinhaArrastavel(null)}
                                  data-alca
                                  onTouchStart={(e) => iniciarToque(e, ordem.id, tearId, true)}
                                  style={{ touchAction: 'none' }}
                                  className="flex h-9 w-8 sm:h-7 sm:w-6 cursor-grab items-center justify-center rounded text-black hover:bg-gray-200 active:cursor-grabbing"
                                >
                                  <GripVertical className="h-4 w-4" />
                                </span>
                                <span className="flex flex-col">
                                  <span
                                    role="button" title="Subir uma linha"
                                    onClick={() => idx > 0 && moverLinhaUmaPosicao(ordem.id, tearId, -1)}
                                    className={`flex h-3.5 w-5 items-center justify-center rounded text-black ${idx === 0 ? 'opacity-25' : 'cursor-pointer hover:bg-gray-200'}`}
                                  >
                                    <ChevronUp className="h-3.5 w-3.5" />
                                  </span>
                                  <span
                                    role="button" title="Descer uma linha"
                                    onClick={() => idx < ordensDoTear.length - 1 && moverLinhaUmaPosicao(ordem.id, tearId, 1)}
                                    className={`flex h-3.5 w-5 items-center justify-center rounded text-black ${idx === ordensDoTear.length - 1 ? 'opacity-25' : 'cursor-pointer hover:bg-gray-200'}`}
                                  >
                                    <ChevronDown className="h-3.5 w-3.5" />
                                  </span>
                                </span>
                              </div>
                            </td>
                            {renderCelula(ordem, 'numeroBoca', ordem.numeroBoca, isPrimeira)}
                            {renderCelula(ordem, 'cliente', ordem.cliente, isPrimeira)}
                            {renderCelula(ordem, 'op', ordem.op, isPrimeira)}
                            {renderCelula(ordem, 'referencia', ordem.referencia, isPrimeira)}
                            {renderCelula(ordem, 'largura', ordem.largura, isPrimeira)}
                            {renderCelula(ordem, 'cor', ordem.cor, isPrimeira)}
                            {renderCelula(ordem, 'metros', ordem.metros, isPrimeira)}
                            {renderCelula(ordem, 'dataEntrada', ordem.dataEntrada, isPrimeira)}
                            {renderCelula(ordem, 'dataSaida', ordem.dataSaida, isPrimeira)}
                            {renderCelula(ordem, 'dataEntrega', ordem.dataEntrega, isPrimeira)}
                            {renderCelula(ordem, 'status', ordem.status, isPrimeira, 'print:hidden whitespace-nowrap')}
                            {renderCelula(ordem, 'observacoes', ordem.observacoes, isPrimeira)}
                            <td className="border border-black p-1 text-center flex gap-1 justify-center print:hidden">
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => duplicarOrdem(ordem)}
                                title="Duplicar linha"
                                className="h-5 px-1 text-xs"
                              >
                                <Copy className="h-3 w-3" />
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => removerOrdenFunc(ordem.id)}
                                title="Remover linha"
                                className="h-5 px-1 text-xs text-red-600 hover:text-red-700"
                              >
                                <Trash2 className="h-3 w-3" />
                              </Button>
                            </td>
                          </motion.tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </CardContent>

              {/* Rodapé da folha impressa: entregas de hoje, amanhã ou em até 2 dias (e as atrasadas) */}
              {(() => {
                const alertas = alertasDeEntrega(ordensDoTear);
                if (alertas.length === 0) return null;
                return (
                  <div className="alerta-entrega-impressao hidden print:block">
                    <p className="alerta-entrega-titulo">
                      ATENÇÃO: {alertas.length === 1 ? "1 ENTREGA PRÓXIMA NESTE TEAR" : `${alertas.length} ENTREGAS PRÓXIMAS NESTE TEAR`}
                    </p>
                    <ul>
                      {alertas.map(a => (
                        <li key={`${a.op}-${a.cliente}-${a.dataEntrega}`}>
                          <strong>{a.texto}</strong>{" "}
                          <span>
                            {a.referencia ? `${a.referencia}, ` : ""}{a.metros} m
                            {a.bocas.length > 0 ? `, ${a.bocas.length === 1 ? "boca" : "bocas"} ${a.bocas.join(", ")}` : ""}.
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })()}
            </Card>
          );
        })}
      </div>
    </DashboardLayout>
  );
}
