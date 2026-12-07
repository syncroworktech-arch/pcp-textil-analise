import { useEffect, useMemo, useState } from "react";
import { imprimirPagina } from '@/lib/imprimir';
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { Printer, GripVertical, Trash2, Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

type StatusPrioridade = "urgente" | "prioridade";

interface Prioridade {
  id?: number;
  tearId: number;
  /** OP escolhida como prioridade desta máquina */
  op: string | null;
  /** Cópia dos dados da OP no momento da escolha (usada se a OP sair da programação) */
  referencia: string | null;
  cliente: string | null;
  cor: string | null;
  observacoes: string;
  ordem: number;
  status: StatusPrioridade;
}

/** Uma OP em aberto num tear, já somando as bocas dela. */
export interface OpDoTear {
  op: string;
  cliente: string;
  referencia: string;
  largura: string;
  cor: string;
  corBorracha: string;
  metros: number;
  bocas: number[];
  /** AAAA-MM-DD ou "" */
  entrega: string;
  status: string;
}

const ENCERRADAS = ["CONCLUÍDO", "FINALIZADO", "CANCELADA"];
const SEM_OP = "__nenhuma__";

const diaIso = (data: unknown): string => {
  if (!data) return "";
  if (data instanceof Date) return isNaN(data.getTime()) ? "" : data.toISOString().slice(0, 10);
  const iso = String(data).match(/^\d{4}-\d{2}-\d{2}/);
  return iso ? iso[0] : "";
};
const dataBr = (iso: string) => (iso ? iso.split("-").reverse().join("/") : "");
const hojeIso = () => {
  const h = new Date();
  return `${h.getFullYear()}-${String(h.getMonth() + 1).padStart(2, '0')}-${String(h.getDate()).padStart(2, '0')}`;
};

/** Junta as ordens em aberto de um tear por OP (várias bocas da mesma OP viram uma opção só). */
export function opsEmAbertoDoTear(ordens: any[], tearId: number): OpDoTear[] {
  const grupos = new Map<string, OpDoTear>();
  for (const o of ordens) {
    if (o.maquinaId !== tearId || ENCERRADAS.includes(String(o.status || ""))) continue;
    const op = String(o.op || "").trim();
    if (!op) continue;
    const g: OpDoTear = grupos.get(op) || {
      op, cliente: o.cliente || "", referencia: o.referencia || "", largura: String(o.largura || ""),
      cor: o.cor || "", corBorracha: o.corBorracha || "", metros: 0, bocas: [], entrega: "", status: o.status || "",
    };
    g.metros += Number(o.metros) || 0;
    const boca = Number(o.numeroBoca ?? o.boca) || 0;
    if (boca && !g.bocas.includes(boca)) g.bocas.push(boca);
    const entrega = diaIso(o.dataEntrega);
    if (entrega && (!g.entrega || entrega < g.entrega)) g.entrega = entrega;
    if (o.status === "EM PRODUÇÃO") g.status = o.status;
    grupos.set(op, g);
  }
  return Array.from(grupos.values()).map(g => ({ ...g, bocas: g.bocas.sort((a, b) => a - b) }));
}

// Seletor de Status
function SeletorStatus({
  status,
  onChange,
}: {
  status: StatusPrioridade;
  onChange: (s: StatusPrioridade) => void;
}) {
  const statusConfig = {
    urgente: { label: "URGENTE", bg: "bg-red-600", hover: "hover:bg-red-700" },
    prioridade: { label: "PRIORIDADE", bg: "bg-yellow-600", hover: "hover:bg-yellow-700" },
  };

  const config = statusConfig[status] || statusConfig.prioridade;

  return (
    <Select value={status} onValueChange={(v) => onChange(v as StatusPrioridade)}>
      <SelectTrigger className={`w-36 ${config.bg} ${config.hover} border border-white/40 text-white font-mono font-bold text-sm h-10 shadow-sm`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="urgente" className="font-mono font-bold text-red-600">URGENTE</SelectItem>
        <SelectItem value="prioridade" className="font-mono font-bold text-yellow-600">PRIORIDADE</SelectItem>
      </SelectContent>
    </Select>
  );
}

function Dado({ rotulo, valor }: { rotulo: string; valor: string }) {
  if (!valor) return null;
  return (
    <div className="min-w-0">
      <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground dado-rotulo">{rotulo}</div>
      <div className="text-sm font-mono font-bold text-foreground break-words dado-valor">{valor}</div>
    </div>
  );
}

// Card de Prioridade (arrastável)
function SortableCardPrioridade({
  prioridade,
  onUpdate,
  onRemover,
  nomeMaquina,
  opsDoTear,
}: {
  prioridade: Prioridade;
  onUpdate: (p: Prioridade) => void;
  onRemover: () => void;
  nomeMaquina?: string;
  opsDoTear: OpDoTear[];
}) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: prioridade.id || prioridade.tearId });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 1000 : 1,
  };

  const tearNome = nomeMaquina || `${prioridade.tearId}`;

  // Anotação: fica num rascunho local enquanto se digita (a lista é recarregada a cada poucos segundos)
  const [rascunho, setRascunho] = useState(prioridade.observacoes);
  const [digitando, setDigitando] = useState(false);
  useEffect(() => {
    if (!digitando) setRascunho(prioridade.observacoes);
  }, [prioridade.observacoes, digitando]);

  const salvarAnotacao = () => {
    setDigitando(false);
    if (rascunho.trim() !== (prioridade.observacoes || "").trim()) {
      onUpdate({ ...prioridade, observacoes: rascunho.trim() });
    }
  };

  // OP prioritária: dados ao vivo da programação; se a OP saiu de lá, mostra a cópia guardada
  const opAoVivo = prioridade.op ? opsDoTear.find(o => o.op === prioridade.op) : undefined;
  const opForaDaProgramacao = !!prioridade.op && !opAoVivo;

  const escolherOp = (valor: string) => {
    if (valor === SEM_OP) {
      onUpdate({ ...prioridade, op: null, referencia: null, cliente: null, cor: null });
      return;
    }
    const escolhida = opsDoTear.find(o => o.op === valor);
    if (!escolhida) return;
    onUpdate({
      ...prioridade,
      op: escolhida.op,
      referencia: escolhida.referencia || null,
      cliente: escolhida.cliente || null,
      cor: escolhida.cor || null,
    });
  };

  // Cores baseadas no status
  const corConfig = {
    urgente: { border: 'border-red-500', bg: 'bg-red-700', printClass: 'prioridade-card-urgente' },
    prioridade: { border: 'border-yellow-500', bg: 'bg-yellow-600', printClass: 'prioridade-card-prioridade' },
  };

  const config = corConfig[prioridade.status] || corConfig.prioridade;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`
        cartao-prioridade relative rounded-sm border-4 transition-all shadow-sm overflow-hidden bg-card
        ${config.border} ${config.printClass}
        ${isDragging ? 'ring-4 ring-white' : ''}
      `}
    >
      {/* Faixa colorida com o nome da máquina */}
      <div className={`sempre-escuro flex items-center gap-3 sm:gap-4 ${config.bg} p-3 sm:p-4 cartao-prioridade-faixa`}>
        {/* Alça para arrastar - oculta na impressão */}
        <div
          {...attributes}
          {...listeners}
          title="Segure e arraste para mudar a ordem"
          className="flex-shrink-0 text-white/80 cursor-grab active:cursor-grabbing hover:text-white transition-colors print:hidden"
        >
          <GripVertical className="w-6 h-6 sm:w-8 sm:h-8" />
        </div>

        {/* Seletor de Status - oculto na impressão */}
        <div className="flex-shrink-0 print:hidden">
          <SeletorStatus
            status={prioridade.status}
            onChange={(s) => onUpdate({ ...prioridade, status: s })}
          />
        </div>

        {/* NOME DA MÁQUINA */}
        <div className="flex-1 text-center min-w-0">
          <div className="text-xs font-mono text-white/80 uppercase font-bold">
            Máquina <span className="hidden cartao-prioridade-status">· {prioridade.status === "urgente" ? "URGENTE" : "PRIORIDADE"}</span>
          </div>
          <div className="font-mono font-black text-3xl sm:text-5xl lg:text-6xl whitespace-nowrap text-white drop-shadow-sm cartao-prioridade-nome">
            {tearNome}
          </div>
        </div>

        {/* Botão Remover - oculto na impressão */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onRemover}
          title="Tirar esta máquina das prioridades"
          className="flex-shrink-0 text-white/70 hover:text-white hover:bg-white/10 h-10 w-10 sm:h-12 sm:w-12 print:hidden"
        >
          <Trash2 className="w-5 h-5 sm:w-6 sm:h-6" />
        </Button>
      </div>

      {/* Corpo do card: OP prioritária + informações da máquina */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 p-3 sm:p-4 cartao-prioridade-corpo">
        {/* OP prioritária */}
        <div className="space-y-2 min-w-0">
          <label className="block text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground print:hidden">
            OP prioritária desta máquina
          </label>
          <div className="print:hidden">
            <Select value={opAoVivo ? opAoVivo.op : SEM_OP} onValueChange={escolherOp}>
              <SelectTrigger className="w-full bg-background border-2 border-border font-mono font-bold text-foreground h-11">
                <SelectValue placeholder="Escolher a OP" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={SEM_OP} className="font-mono">
                  {opsDoTear.length === 0 ? "Nenhuma OP em aberto nesta máquina" : "Nenhuma OP escolhida"}
                </SelectItem>
                {opsDoTear.map(o => (
                  <SelectItem key={o.op} value={o.op} className="font-mono font-bold">
                    OP {o.op}{o.cliente ? ` · ${o.cliente}` : ""}{o.referencia ? ` · ${o.referencia}` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {prioridade.op ? (
            <div className="rounded-sm border-2 border-border bg-background/60 p-3 cartao-prioridade-op">
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 mb-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground dado-rotulo">Prioridade</span>
                <span className="text-xl font-mono font-black text-foreground dado-valor">OP {prioridade.op}</span>
                {opAoVivo?.status === "EM PRODUÇÃO" && (
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-600 text-white print:hidden">EM PRODUÇÃO</span>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-2">
                <Dado rotulo="Cliente" valor={opAoVivo?.cliente || prioridade.cliente || ""} />
                <Dado rotulo="Referência" valor={opAoVivo?.referencia || prioridade.referencia || ""} />
                <Dado rotulo="Largura" valor={opAoVivo?.largura ? `${opAoVivo.largura} mm` : ""} />
                <Dado rotulo="Cor" valor={opAoVivo?.cor || prioridade.cor || ""} />
                <Dado rotulo="Cor da borracha" valor={opAoVivo?.corBorracha || ""} />
                <Dado rotulo="Metros" valor={opAoVivo ? `${opAoVivo.metros.toLocaleString('pt-BR')} m` : ""} />
                <Dado rotulo={opAoVivo && opAoVivo.bocas.length === 1 ? "Boca" : "Bocas"} valor={opAoVivo ? opAoVivo.bocas.join(", ") : ""} />
                <Dado rotulo="Entrega" valor={opAoVivo ? dataBr(opAoVivo.entrega) : ""} />
              </div>
              {opForaDaProgramacao && (
                <p className="mt-2 text-xs font-mono text-amber-500 print:hidden">
                  Esta OP não está mais em aberto nesta máquina (foi concluída, cancelada ou movida). Escolha outra OP.
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs font-mono text-muted-foreground print:hidden">
              {opsDoTear.length === 0
                ? "Não há ordens em aberto programadas nesta máquina."
                : "Escolha a OP para mostrar aqui cliente, referência, largura, cor, metros e entrega."}
            </p>
          )}
        </div>

        {/* Informações da máquina */}
        <div className="space-y-2 min-w-0">
          <label className="block text-xs font-mono font-bold uppercase tracking-wider text-muted-foreground print:hidden">
            Informações desta máquina
          </label>
          <textarea
            value={rascunho}
            onFocus={() => setDigitando(true)}
            onChange={(e) => setRascunho(e.target.value)}
            onBlur={salvarAnotacao}
            maxLength={2000}
            rows={4}
            placeholder="Escreva aqui o que a equipe precisa saber desta máquina. Grava sozinho ao sair do campo."
            className="w-full rounded-sm border-2 border-border bg-background text-foreground placeholder:text-muted-foreground/70 font-mono text-sm p-3 resize-y min-h-[6.5rem] focus:outline-none focus:border-blue-500 print:hidden"
          />
          {/* Na impressão sai o texto, não a caixa de digitar */}
          {rascunho.trim() && (
            <div className="hidden cartao-prioridade-anotacao">
              <div className="dado-rotulo">Informações</div>
              <div className="dado-valor">{rascunho}</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Prioridades() {
  const [prioridades, setPrioridades] = useState<Prioridade[]>([]);
  const [ultimaAlteracao, setUltimaAlteracao] = useState<string>(new Date().toLocaleString('pt-BR'));

  // Sensores para drag and drop
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  // tRPC hooks
  const utils = trpc.useUtils();
  const { data: prioridadesDb } = trpc.prioridades.listar.useQuery(undefined, { refetchInterval: 2500 });
  const { data: ordensDb } = trpc.ordens.listar.useQuery(undefined, { refetchInterval: 15000 });
  const criarMutation = trpc.prioridades.criar.useMutation({
    onSuccess: () => {
      utils.prioridades.listar.invalidate();
      toast.success("Máquina adicionada às prioridades!");
    },
    onError: (e) => toast.error(`Não foi possível adicionar: ${e.message}`),
  });
  const atualizarMutation = trpc.prioridades.atualizar.useMutation({
    onSuccess: () => {
      utils.prioridades.listar.invalidate();
    },
    onError: (e) => toast.error(`Não foi possível gravar: ${e.message}`),
  });
  const removerMutation = trpc.prioridades.remover.useMutation({
    onSuccess: () => {
      utils.prioridades.listar.invalidate();
      toast.success("Máquina retirada das prioridades!");
    }
  });

  // Carregar prioridades do banco
  useEffect(() => {
    if (prioridadesDb) {
      const sorted = [...prioridadesDb].sort((a, b) => a.ordem - b.ordem);
      setPrioridades(sorted.map(p => ({
        id: p.id,
        tearId: p.tearId,
        op: (p as any).op || null,
        referencia: p.referencia || null,
        cliente: p.cliente || null,
        cor: p.cor || null,
        observacoes: p.observacoes || "",
        ordem: p.ordem,
        status: p.status as StatusPrioridade,
      })));
    }
  }, [prioridadesDb]);

  // Adicionar uma máquina às prioridades (um clique no botão da máquina)
  const adicionarPrioridade = (tearId: number) => {
    if (prioridades.some(p => p.tearId === tearId)) {
      toast.error("Esta máquina já está na lista!");
      return;
    }
    criarMutation.mutate({
      tearId,
      observacoes: "",
      ordem: prioridades.length + 1,
      status: "prioridade",
      data: hojeIso(),
    });
  };

  const dadosParaGravar = (p: Prioridade, ordem = p.ordem) => ({
    id: p.id!,
    tearId: p.tearId,
    op: p.op,
    referencia: p.referencia,
    cliente: p.cliente,
    cor: p.cor,
    observacoes: p.observacoes,
    ordem,
    status: p.status,
    data: hojeIso(),
  });

  // Atualizar prioridade
  const atualizarPrioridade = (prioridadeAtualizada: Prioridade) => {
    setPrioridades(prev =>
      prev.map(p => p.id === prioridadeAtualizada.id ? prioridadeAtualizada : p)
    );
    setUltimaAlteracao(new Date().toLocaleString('pt-BR'));

    if (prioridadeAtualizada.id) {
      atualizarMutation.mutate(dadosParaGravar(prioridadeAtualizada));
    }
  };

  // Remover prioridade
  const removerPrioridade = (id: number | undefined) => {
    if (!id) return;

    removerMutation.mutate({ id });
  };

  // Drag and drop
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setPrioridades((items) => {
        const oldIndex = items.findIndex((item) => (item.id || item.tearId) === active.id);
        const newIndex = items.findIndex((item) => (item.id || item.tearId) === over.id);

        const newOrder = arrayMove(items, oldIndex, newIndex);

        // Atualizar ordem no banco
        newOrder.forEach((item, index) => {
          if (item.id) atualizarMutation.mutate(dadosParaGravar(item, index + 1));
        });

        return newOrder.map((item, index) => ({ ...item, ordem: index + 1 }));
      });

      setUltimaAlteracao(new Date().toLocaleString('pt-BR'));
      toast.success("Ordem atualizada!");
    }
  };

  const { data: maquinasData } = trpc.maquinas.listar.useQuery();
  const teares = maquinasData?.map(m => ({ id: m.id, numero: m.id.toString(), nome: m.nome })) || [];

  const opsPorTear = useMemo(() => {
    const mapa = new Map<number, OpDoTear[]>();
    for (const p of prioridades) mapa.set(p.tearId, opsEmAbertoDoTear(ordensDb || [], p.tearId));
    return mapa;
  }, [ordensDb, prioridades]);

  return (
    <DashboardLayout>
      <div className="space-y-6 print:space-y-4">
        {/* Cabeçalho de Impressão - Visível apenas na impressão */}
        <div className="hidden print-header">
          <h1>PRIORIDADES DA PRODUÇÃO</h1>
          <div className="data-alteracao">
            Última Alteração: {ultimaAlteracao}
          </div>

          {/* Legenda de Cores */}
          <div className="legenda-cores">
            <div className="legenda-item">
              <div className="legenda-box urgente"></div>
              <span>URGENTE</span>
            </div>
            <div className="legenda-item">
              <div className="legenda-box prioridade"></div>
              <span>PRIORIDADE</span>
            </div>
          </div>
        </div>

        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 print:hidden lg:pr-14">
          <div>
            <h1 className="text-3xl sm:text-4xl font-mono font-black text-foreground tracking-tight">
              <span className="inline-flex items-center gap-2">
                <span className="text-yellow-500">⚡</span>
                PRIORIDADES DO DIA
              </span>
            </h1>
            <p className="text-sm text-muted-foreground font-mono mt-2">
              Arraste para reordenar | Última alteração: {ultimaAlteracao}
            </p>
          </div>

          <Button
            onClick={() => imprimirPagina()}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-mono font-bold h-12 px-6 shadow-sm"
          >
            <Printer className="w-5 h-5" />
            IMPRIMIR
          </Button>
        </div>

        {/* Selecionar as máquinas que são prioridade */}
        <div className="p-4 bg-card rounded-sm border-2 border-border print:hidden space-y-3">
          <div>
            <p className="text-xs font-mono font-bold uppercase tracking-wider text-foreground">Selecionar máquinas</p>
            <p className="text-xs font-mono text-muted-foreground mt-0.5">
              Clique numa máquina para colocá-la nas prioridades do dia. Clique de novo para tirar.
            </p>
          </div>
          {teares.length === 0 ? (
            <p className="text-sm font-mono text-muted-foreground">Nenhuma máquina cadastrada. Cadastre em Configurações → Máquinas.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {teares.map((tear) => {
                const naLista = prioridades.find(p => p.tearId === tear.id);
                return (
                  <button
                    key={tear.id}
                    type="button"
                    aria-pressed={!!naLista}
                    disabled={criarMutation.isPending || removerMutation.isPending}
                    onClick={() => (naLista ? removerPrioridade(naLista.id) : adicionarPrioridade(tear.id))}
                    className={`inline-flex items-center gap-2 h-11 px-4 rounded-sm border-2 font-mono font-bold text-sm transition-colors disabled:opacity-60 ${
                      naLista
                        ? "bg-blue-600 border-blue-600 text-white hover:bg-blue-700"
                        : "bg-background border-border text-foreground hover:border-blue-500"
                    }`}
                  >
                    {naLista ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                    {tear.nome || `TEAR ${tear.numero}`}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Lista de Prioridades */}
        {prioridades.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground font-mono print:hidden">
            Nenhuma prioridade cadastrada. Selecione uma máquina acima.
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={prioridades.map(p => p.id || p.tearId)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-4 grade-prioridades">
                {prioridades.map((prioridade) => {
                  const tearInfo = teares?.find(t => t.id === prioridade.tearId);
                  return (
                    <SortableCardPrioridade
                      key={prioridade.id || prioridade.tearId}
                      prioridade={prioridade}
                      nomeMaquina={tearInfo?.nome || `Tear ${tearInfo?.numero || prioridade.tearId}`}
                      opsDoTear={opsPorTear.get(prioridade.tearId) || []}
                      onUpdate={atualizarPrioridade}
                      onRemover={() => removerPrioridade(prioridade.id)}
                    />
                  );
                })}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </div>

      {/* CSS de Impressão */}
      <style>{`
        @media print {
          @page {
            size: A4 portrait;
            margin: 12mm;
          }

          html, body {
            background: #fff !important;
          }

          body {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }

          /* Cabeçalho de impressão */
          .print-header {
            display: block !important;
            text-align: center;
            margin-bottom: 14px;
            padding-bottom: 10px;
            border-bottom: 3px solid #000;
          }

          .print-header h1 {
            font-size: 26px;
            font-weight: bold;
            margin-bottom: 6px;
            text-transform: uppercase;
            letter-spacing: 2px;
            color: #000 !important;
          }

          .print-header .data-alteracao {
            font-size: 13px;
            color: #444;
            font-weight: 600;
            margin-bottom: 10px;
          }

          .legenda-cores {
            display: flex !important;
            justify-content: center;
            gap: 20px;
            flex-wrap: wrap;
          }

          .legenda-item {
            display: flex !important;
            align-items: center;
            gap: 8px;
          }

          .legenda-box {
            width: 30px;
            height: 18px;
            border: 2px solid #000;
            border-radius: 4px;
          }

          .legenda-box.urgente { background-color: #dc2626; }
          .legenda-box.prioridade { background-color: #ca8a04; }

          .legenda-item span {
            font-size: 12px;
            font-weight: bold;
            color: #000;
          }

          /* Cards em duas colunas, cada um com a máquina, a OP e as informações */
          .grade-prioridades {
            display: grid !important;
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 10px !important;
            align-items: start !important;
          }

          .grade-prioridades > * {
            margin: 0 !important;
          }

          .cartao-prioridade {
            background: #fff !important;
            border-width: 3px !important;
            transform: none !important;
            break-inside: avoid !important;
            page-break-inside: avoid !important;
          }

          .cartao-prioridade.prioridade-card-urgente { border-color: #dc2626 !important; }
          .cartao-prioridade.prioridade-card-prioridade { border-color: #ca8a04 !important; }

          .cartao-prioridade-faixa {
            padding: 6px 8px !important;
          }

          .prioridade-card-urgente .cartao-prioridade-faixa { background: #dc2626 !important; }
          .prioridade-card-prioridade .cartao-prioridade-faixa { background: #ca8a04 !important; }

          .cartao-prioridade-faixa * {
            color: #fff !important;
          }

          .cartao-prioridade-status {
            display: inline !important;
          }

          .cartao-prioridade-nome {
            font-size: 30px !important;
            line-height: 1.1 !important;
          }

          .cartao-prioridade-corpo {
            display: block !important;
            padding: 8px !important;
          }

          .cartao-prioridade-op {
            border: 0 !important;
            padding: 0 !important;
            background: transparent !important;
          }

          .cartao-prioridade .dado-rotulo {
            font-size: 9px !important;
            font-weight: 700 !important;
            text-transform: uppercase !important;
            letter-spacing: 0.05em !important;
            color: #444 !important;
          }

          .cartao-prioridade .dado-valor {
            font-size: 13px !important;
            font-weight: 700 !important;
            color: #000 !important;
            white-space: pre-wrap;
          }

          .cartao-prioridade-anotacao {
            display: block !important;
            margin-top: 6px !important;
            padding-top: 6px !important;
            border-top: 1px solid #999 !important;
          }
        }
      `}</style>
    </DashboardLayout>
  );
}
