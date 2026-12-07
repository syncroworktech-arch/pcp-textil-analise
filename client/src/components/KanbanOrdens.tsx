import { useState, type ReactNode } from "react";
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  TouchSensor,
  KeyboardSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  pointerWithin,
  type DragEndEvent,
  type DragStartEvent,
} from "@dnd-kit/core";
import { Dialog } from "@/components/ui/dialog";
import { GripVertical } from "lucide-react";

/** Uma OP agrupada (todas as bocas/linhas da mesma OP) */
export interface GrupoDeOrdem {
  op: string;
  cliente?: string | null;
  referencia?: string | null;
  metrosTotais: number;
  bocasUtilizadas: Set<number>;
  tearesAlocados: Set<number>;
  ordensIndividuais: any[];
}

export type ColunaId = "emProducao" | "aguardando" | "pausadas" | "concluidas" | "canceladas";

interface Coluna {
  id: ColunaId;
  titulo: string;
  /** Status gravado nas ordens quando uma OP é solta nesta coluna */
  status: string;
  /** Texto passado para a janela de detalhes */
  rotulo: string;
  aceitaSoltar: boolean;
  cor: { titulo: string; ponto: string; borda: string; contador: string; cartao: string; alvo: string };
}

const COLUNAS: Coluna[] = [
  {
    id: "emProducao", titulo: "Em Produção", status: "EM PRODUÇÃO", rotulo: "PRODUÇÃO", aceitaSoltar: true,
    cor: { titulo: "text-white", ponto: "bg-white", borda: "border-white/20", contador: "bg-white/10 text-white/80", cartao: "bg-white/5 border-white/10 hover:border-white/30", alvo: "ring-white/60 bg-white/5" },
  },
  {
    id: "aguardando", titulo: "Aguardando", status: "AGUARDANDO", rotulo: "AGUARDANDO", aceitaSoltar: true,
    cor: { titulo: "text-blue-400", ponto: "bg-blue-500", borda: "border-blue-500/20", contador: "bg-blue-500/10 text-blue-400", cartao: "bg-blue-500/5 border-blue-500/20 hover:border-blue-500/50", alvo: "ring-blue-400/70 bg-blue-500/5" },
  },
  {
    id: "pausadas", titulo: "Pausadas", status: "PAUSADO", rotulo: "PAUSADO", aceitaSoltar: true,
    cor: { titulo: "text-amber-400", ponto: "bg-amber-500", borda: "border-amber-500/20", contador: "bg-amber-500/10 text-amber-400", cartao: "bg-amber-500/5 border-amber-500/20 hover:border-amber-500/50", alvo: "ring-amber-400/70 bg-amber-500/5" },
  },
  {
    id: "concluidas", titulo: "Concluídas", status: "CONCLUÍDO", rotulo: "CONCLUÍDO", aceitaSoltar: true,
    cor: { titulo: "text-emerald-400", ponto: "bg-emerald-500", borda: "border-emerald-500/20", contador: "bg-emerald-500/10 text-emerald-400", cartao: "bg-emerald-500/5 border-emerald-500/20 hover:border-emerald-500/50", alvo: "ring-emerald-400/70 bg-emerald-500/5" },
  },
  {
    // Cancelar é só pela planilha: aqui não aceita soltar, para ninguém cancelar uma OP sem querer
    id: "canceladas", titulo: "Canceladas", status: "CANCELADA", rotulo: "CANCELADA", aceitaSoltar: false,
    cor: { titulo: "text-red-400", ponto: "bg-red-500", borda: "border-red-500/20", contador: "bg-red-500/10 text-red-500", cartao: "bg-red-500/5 border-red-500/20 hover:border-red-500/50", alvo: "" },
  },
];

function ConteudoDoCartao({ grupo, nomesDosTeares }: { grupo: GrupoDeOrdem; nomesDosTeares: (ids: Set<number>) => string }) {
  return (
    <>
      <div className="flex flex-wrap justify-between items-center gap-x-2 gap-y-1">
        <span className="font-bold text-sm text-zinc-100 truncate max-w-full" title={grupo.cliente || ""}>{grupo.cliente || "Sem Cliente"}</span>
        <span className="font-semibold text-xs text-zinc-400 bg-zinc-900 px-1.5 py-0.5 rounded-lg shrink-0">{grupo.op}</span>
      </div>
      <div className="text-xs text-zinc-400 truncate mt-1">Ref: {grupo.referencia}</div>
      <div className="flex flex-wrap justify-between items-center gap-x-2 gap-y-0.5 mt-2 pt-2 sm:mt-3 sm:pt-3 border-t border-zinc-900/50">
        <span className="text-[11px] font-medium text-zinc-400 uppercase truncate">{nomesDosTeares(grupo.tearesAlocados)}</span>
        <span className="text-[11px] font-medium text-zinc-500 uppercase shrink-0">
          {grupo.bocasUtilizadas.size} {grupo.bocasUtilizadas.size === 1 ? "boca" : "bocas"} · {grupo.metrosTotais.toLocaleString("pt-BR")} m
        </span>
      </div>
    </>
  );
}

function Cartao({ grupo, coluna, podeArrastar, nomesDosTeares, onAbrir }: {
  grupo: GrupoDeOrdem; coluna: Coluna; podeArrastar: boolean;
  nomesDosTeares: (ids: Set<number>) => string; onAbrir: () => void;
}) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `${coluna.id}::${grupo.op}`,
    data: { grupo, colunaId: coluna.id },
    disabled: !podeArrastar,
  });
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onClick={onAbrir}
      onContextMenu={e => e.preventDefault()}
      data-op={grupo.op}
      data-coluna={coluna.id}
      className={`relative border rounded-lg p-2.5 pl-6 sm:p-4 sm:pl-7 transition-colors flex flex-col select-none ${coluna.cor.cartao} ${podeArrastar ? "cursor-grab active:cursor-grabbing" : "cursor-pointer"} ${isDragging ? "opacity-30" : ""}`}
      style={{ WebkitTouchCallout: "none" }}
    >
      {podeArrastar && <GripVertical className="absolute left-1 sm:left-1.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" aria-hidden />}
      <ConteudoDoCartao grupo={grupo} nomesDosTeares={nomesDosTeares} />
    </div>
  );
}

function ColunaKanban({ coluna, grupos, arrastandoDe, children }: {
  coluna: Coluna; grupos: GrupoDeOrdem[]; arrastandoDe: ColunaId | null; children: ReactNode;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: coluna.id, disabled: !coluna.aceitaSoltar });
  const eAlvo = arrastandoDe !== null && arrastandoDe !== coluna.id && coluna.aceitaSoltar;
  return (
    <div
      ref={setNodeRef}
      data-coluna-kanban={coluna.id}
      className={`bg-zinc-950/60 rounded-lg border border-zinc-800/80 p-2.5 sm:p-4 flex flex-col w-[44vw] min-w-[158px] sm:w-[250px] lg:w-auto lg:flex-1 lg:min-w-[200px] shrink-0 h-[70vh] min-h-[420px] max-h-[760px] transition-shadow ${eAlvo ? "ring-1 ring-dashed ring-zinc-600" : ""} ${eAlvo && isOver ? `ring-2 ${coluna.cor.alvo}` : ""} ${arrastandoDe !== null && !eAlvo && arrastandoDe !== coluna.id ? "opacity-40" : ""}`}
    >
      <div className={`flex justify-between items-center gap-2 mb-3 sm:mb-4 border-b pb-2 sm:pb-3 ${coluna.cor.borda}`}>
        <h3 className={`font-semibold text-xs sm:text-sm uppercase tracking-wide flex items-center gap-2 min-w-0 ${coluna.cor.titulo}`}>
          <span className={`w-2 h-2 rounded-full shrink-0 ${coluna.cor.ponto}`}></span>
          {coluna.titulo}
        </h3>
        <span className={`px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-lg text-xs font-bold shrink-0 ${coluna.cor.contador}`}>{grupos.length}</span>
      </div>
      <div className="flex-1 overflow-y-auto space-y-3 pr-1 custom-scrollbar">
        {children}
        {grupos.length === 0 && (
          <p className="text-zinc-600 text-sm py-6 text-center border border-dashed border-zinc-800 rounded-lg">
            {eAlvo ? "Solte aqui" : "Nenhuma ordem"}
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Quadro de ordens em colunas lado a lado (Kanban).
 * Arrastar uma OP de uma coluna para outra muda o status de todas as linhas dela.
 */
export default function KanbanOrdens({ listas, nomesDosTeares, podeMover, onMover, renderDetalhe }: {
  listas: Record<ColunaId, GrupoDeOrdem[]>;
  nomesDosTeares: (ids: Set<number>) => string;
  /** Diz se a OP pode sair da coluna onde está (ex.: concluída que já saiu da planilha não volta) */
  podeMover: (grupo: GrupoDeOrdem, de: ColunaId) => boolean;
  onMover: (grupo: GrupoDeOrdem, de: ColunaId, novoStatus: string, tituloDestino: string) => void;
  renderDetalhe: (grupo: GrupoDeOrdem, rotulo: string) => ReactNode;
}) {
  const [arrastando, setArrastando] = useState<{ grupo: GrupoDeOrdem; de: ColunaId } | null>(null);
  const [aberto, setAberto] = useState<{ grupo: GrupoDeOrdem; rotulo: string } | null>(null);

  const sensores = useSensors(
    // Mouse: só vira arrasto depois de mexer 8 px (um clique simples continua abrindo os detalhes)
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    // Dedo: segurar um instante para arrastar; deslizar rápido continua rolando a tela
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
    useSensor(KeyboardSensor)
  );

  const colunasVisiveis = COLUNAS.filter(c => c.id !== "pausadas" || listas.pausadas.length > 0 || arrastando !== null);

  const aoComecar = (e: DragStartEvent) => {
    const d = e.active.data.current as { grupo: GrupoDeOrdem; colunaId: ColunaId } | undefined;
    if (d) {
      setArrastando({ grupo: d.grupo, de: d.colunaId });
      try { navigator.vibrate?.(15); } catch { /* sem vibração */ }
    }
  };

  const aoSoltar = (e: DragEndEvent) => {
    const atual = arrastando;
    setArrastando(null);
    if (!atual || !e.over) return;
    const destino = COLUNAS.find(c => c.id === e.over!.id);
    if (!destino || !destino.aceitaSoltar || destino.id === atual.de) return;
    onMover(atual.grupo, atual.de, destino.status, destino.titulo);
  };

  return (
    <>
      <p className="text-xs text-zinc-500 mt-4 mb-2">
        <span className="hidden sm:inline">Arraste uma ordem de uma coluna para outra para mudar a situação dela. Clique para ver os detalhes.</span>
        <span className="sm:hidden">Segure o dedo numa ordem e arraste para outra coluna. Deslize para o lado para ver as outras.</span>
      </p>
      <DndContext
        sensors={sensores}
        collisionDetection={pointerWithin}
        onDragStart={aoComecar}
        onDragEnd={aoSoltar}
        onDragCancel={() => setArrastando(null)}
      >
        <div className="flex gap-2 sm:gap-4 overflow-x-auto pb-3 custom-scrollbar" data-kanban-ordens>
          {colunasVisiveis.map(coluna => {
            const grupos = listas[coluna.id];
            return (
              <ColunaKanban key={coluna.id} coluna={coluna} grupos={grupos} arrastandoDe={arrastando?.de ?? null}>
                {grupos.map(grupo => (
                  <Cartao
                    key={`${coluna.id}-${grupo.op}`}
                    grupo={grupo}
                    coluna={coluna}
                    podeArrastar={podeMover(grupo, coluna.id)}
                    nomesDosTeares={nomesDosTeares}
                    onAbrir={() => setAberto({ grupo, rotulo: coluna.rotulo })}
                  />
                ))}
              </ColunaKanban>
            );
          })}
        </div>
        <DragOverlay dropAnimation={null}>
          {arrastando && (
            <div className="border border-sky-400 bg-zinc-900 rounded-lg p-4 flex flex-col shadow-2xl shadow-black/60 rotate-2 w-[260px] cursor-grabbing">
              <ConteudoDoCartao grupo={arrastando.grupo} nomesDosTeares={nomesDosTeares} />
            </div>
          )}
        </DragOverlay>
      </DndContext>

      <Dialog open={aberto !== null} onOpenChange={v => { if (!v) setAberto(null); }}>
        {aberto && renderDetalhe(aberto.grupo, aberto.rotulo)}
      </Dialog>
    </>
  );
}
