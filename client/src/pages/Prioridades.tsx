import { useEffect, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { Printer, GripVertical, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { getTodosTeares } from "@/data/teares";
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

type StatusPrioridade = "urgente" | "alta" | "media" | "normal";

interface Prioridade {
  id?: number;
  tearId: number;
  observacoes: string;
  ordem: number;
  status: StatusPrioridade;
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
    alta: { label: "ALTA", bg: "bg-orange-500", hover: "hover:bg-orange-600" },
    media: { label: "MÉDIA", bg: "bg-yellow-500", hover: "hover:bg-yellow-600" },
    normal: { label: "NORMAL", bg: "bg-green-500", hover: "hover:bg-green-600" },
  };

  const config = statusConfig[status];

  return (
    <Select value={status} onValueChange={(v) => onChange(v as StatusPrioridade)}>
      <SelectTrigger className={`w-32 ${config.bg} ${config.hover} border-0 text-white font-mono font-bold text-sm h-10 shadow-lg`}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="urgente" className="font-mono font-bold text-red-600">URGENTE</SelectItem>
        <SelectItem value="alta" className="font-mono font-bold text-orange-600">ALTA</SelectItem>
        <SelectItem value="media" className="font-mono font-bold text-yellow-600">MÉDIA</SelectItem>
        <SelectItem value="normal" className="font-mono font-bold text-green-600">NORMAL</SelectItem>
      </SelectContent>
    </Select>
  );
}

// Card de Prioridade Sortable - SIMPLIFICADO
function SortableCardPrioridade({ 
  prioridade, 
  onUpdate,
  onRemover
}: { 
  prioridade: Prioridade;
  onUpdate: (p: Prioridade) => void;
  onRemover: () => void;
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

  const tearNome = `${prioridade.tearId}`;

  const atualizarObservacoes = (valor: string) => {
    onUpdate({ ...prioridade, observacoes: valor });
  };

  // Cores baseadas no status
  const corConfig = {
    urgente: { 
      border: 'border-red-500', 
      bg: 'bg-gradient-to-r from-red-700 to-red-600',
      text: 'text-white',
      printClass: 'prioridade-card-urgente'
    },
    alta: { 
      border: 'border-orange-500', 
      bg: 'bg-gradient-to-r from-orange-600 to-orange-500',
      text: 'text-white',
      printClass: 'prioridade-card-alta'
    },
    media: { 
      border: 'border-yellow-500', 
      bg: 'bg-gradient-to-r from-yellow-600 to-yellow-500',
      text: 'text-white',
      printClass: 'prioridade-card-media'
    },
    normal: { 
      border: 'border-green-500', 
      bg: 'bg-gradient-to-r from-green-600 to-green-500',
      text: 'text-white',
      printClass: 'prioridade-card-normal'
    },
  };

  const config = corConfig[prioridade.status];

  return (
    <div 
      ref={setNodeRef}
      style={style}
      className={`
        relative flex items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-xl border-4 transition-all shadow-xl
        ${config.border} ${config.printClass}
        ${isDragging ? 'shadow-2xl ring-4 ring-white' : ''}
        print:flex print:items-center print:justify-center print:gap-0 print:border-4 print:p-0 print:bg-white print:w-auto print:rounded-xl print:h-32
      `}
    >
      {/* Card Colorido com Número da Máquina */}
      <div className={`
        flex items-center gap-3 sm:gap-4 ${config.bg} p-4 rounded-lg flex-1
        print:w-auto print:justify-center print:rounded-xl print:p-4 print:min-w-[200px]
      `}>
        {/* Grip para arrastar - oculto na impressão */}
        <div 
          {...attributes}
          {...listeners}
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

        {/* NÚMERO DA MÁQUINA */}
        <div className="flex-1 text-center">
          <div className="text-xs font-mono text-white/80 uppercase font-bold">Máquina</div>
          <div className="font-mono font-black text-5xl sm:text-6xl lg:text-7xl text-white drop-shadow-lg">
            {tearNome}
          </div>
        </div>

        {/* Botão Remover - oculto na impressão */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onRemover}
          className="flex-shrink-0 text-white/70 hover:text-white hover:bg-white/20 h-10 w-10 sm:h-12 sm:w-12 print:hidden"
        >
          <Trash2 className="w-5 h-5 sm:w-6 sm:h-6" />
        </Button>
      </div>


    </div>
  );
}

export default function Prioridades() {
  const [prioridades, setPrioridades] = useState<Prioridade[]>([]);
  const [tearSelecionado, setTearSelecionado] = useState<string>("");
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
  const { data: prioridadesDb } = trpc.prioridades.listar.useQuery();
  const criarMutation = trpc.prioridades.criar.useMutation({
    onSuccess: () => {
      utils.prioridades.listar.invalidate();
      toast.success("Prioridade adicionada!");
    }
  });
  const atualizarMutation = trpc.prioridades.atualizar.useMutation({
    onSuccess: () => {
      utils.prioridades.listar.invalidate();
    }
  });
  const removerMutation = trpc.prioridades.remover.useMutation({
    onSuccess: () => {
      utils.prioridades.listar.invalidate();
      toast.success("Prioridade removida!");
    }
  });

  // Carregar prioridades do banco
  useEffect(() => {
    if (prioridadesDb) {
      const sorted = [...prioridadesDb].sort((a, b) => a.ordem - b.ordem);
      setPrioridades(sorted.map(p => ({
        id: p.id,
        tearId: p.tearId,
        observacoes: p.observacoes || "",
        ordem: p.ordem,
        status: p.status,
      })));
    }
  }, [prioridadesDb]);

  // Adicionar nova prioridade
  const adicionarPrioridade = () => {
    if (!tearSelecionado) {
      toast.error("Selecione uma máquina!");
      return;
    }

    const tearId = parseInt(tearSelecionado);
    
    // Verificar se já existe
    if (prioridades.some(p => p.tearId === tearId)) {
      toast.error("Esta máquina já está na lista!");
      return;
    }

    const novaPrioridade: Prioridade = {
      tearId,
      observacoes: "",
      ordem: prioridades.length + 1,
      status: "normal",
    };

    criarMutation.mutate({
      tearId,
      observacoes: "",
      ordem: novaPrioridade.ordem,
      status: "normal",
      data: (() => { const h = new Date(); return `${h.getFullYear()}-${String(h.getMonth()+1).padStart(2,'0')}-${String(h.getDate()).padStart(2,'0')}`; })(),
    });

    setTearSelecionado("");
  };

  // Atualizar prioridade
  const atualizarPrioridade = (prioridadeAtualizada: Prioridade) => {
    setPrioridades(prev => 
      prev.map(p => p.id === prioridadeAtualizada.id ? prioridadeAtualizada : p)
    );
    setUltimaAlteracao(new Date().toLocaleString('pt-BR'));

    if (prioridadeAtualizada.id) {
      atualizarMutation.mutate({
        id: prioridadeAtualizada.id,
        tearId: prioridadeAtualizada.tearId,
        observacoes: prioridadeAtualizada.observacoes,
        ordem: prioridadeAtualizada.ordem,
        status: prioridadeAtualizada.status,
        data: (() => { const h = new Date(); return `${h.getFullYear()}-${String(h.getMonth()+1).padStart(2,'0')}-${String(h.getDate()).padStart(2,'0')}`; })(),
      });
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
          if (item.id) {
            atualizarMutation.mutate({
              id: item.id,
              tearId: item.tearId,
              observacoes: item.observacoes,
              ordem: index + 1,
              status: item.status,
              data: (() => { const h = new Date(); return `${h.getFullYear()}-${String(h.getMonth()+1).padStart(2,'0')}-${String(h.getDate()).padStart(2,'0')}`; })(),
            });
          }
        });

        return newOrder.map((item, index) => ({ ...item, ordem: index + 1 }));
      });

      setUltimaAlteracao(new Date().toLocaleString('pt-BR'));
      toast.success("Ordem atualizada!");
    }
  };

  const teares = getTodosTeares();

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
              <div className="legenda-box alta"></div>
              <span>ALTA</span>
            </div>
            <div className="legenda-item">
              <div className="legenda-box media"></div>
              <span>MÉDIA</span>
            </div>
            <div className="legenda-item">
              <div className="legenda-box normal"></div>
              <span>NORMAL</span>
            </div>
          </div>
        </div>

        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 print:hidden">
          <div>
            <h1 className="text-3xl sm:text-4xl font-mono font-black text-gray-900 tracking-tight">
              <span className="inline-flex items-center gap-2">
                <span className="text-yellow-500">⚡</span>
                PRIORIDADES DO DIA
              </span>
            </h1>
            <p className="text-sm text-gray-600 font-mono mt-2">
              Arraste para reordenar | Última alteração: {ultimaAlteracao}
            </p>
          </div>

          <Button 
            onClick={() => window.print()}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-mono font-bold h-12 px-6 shadow-lg"
          >
            <Printer className="w-5 h-5" />
            IMPRIMIR
          </Button>
        </div>

        {/* Adicionar Nova Prioridade */}
        <div className="flex flex-col sm:flex-row gap-3 p-4 bg-gray-100 rounded-lg border-2 border-gray-300 print:hidden">
          <Select value={tearSelecionado} onValueChange={setTearSelecionado}>
            <SelectTrigger className="w-full sm:w-64 bg-white border-2 border-gray-300 font-mono font-bold">
              <SelectValue placeholder="Selecione uma máquina" />
            </SelectTrigger>
            <SelectContent>
              {teares.map((tear) => (
                <SelectItem 
                  key={tear.id} 
                  value={tear.numero.toString()}
                  className="font-mono font-bold"
                >
                  TEAR {tear.numero.toString().padStart(2, '0')}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button 
            onClick={adicionarPrioridade}
            className="bg-green-600 hover:bg-green-700 text-white font-mono font-bold h-12 px-6"
          >
            + ADICIONAR
          </Button>
        </div>

        {/* Lista de Prioridades */}
        {prioridades.length === 0 ? (
          <div className="text-center py-12 text-gray-500 font-mono print:hidden">
            Nenhuma prioridade cadastrada. Adicione uma máquina acima.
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
              <div className="space-y-4 print:space-y-6">
                {prioridades.map((prioridade) => (
                  <SortableCardPrioridade
                    key={prioridade.id || prioridade.tearId}
                    prioridade={prioridade}
                    onUpdate={atualizarPrioridade}
                    onRemover={() => removerPrioridade(prioridade.id)}
                  />
                ))}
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
            margin: 15mm;
          }

          body {
            print-color-adjust: exact;
            -webkit-print-color-adjust: exact;
          }

          /* Manter cores dos cards na impressão */
          .prioridade-card-urgente {
            background: linear-gradient(to right, #b91c1c, #dc2626) !important;
            border-color: #ef4444 !important;
          }

          .prioridade-card-alta {
            background: linear-gradient(to right, #ea580c, #f97316) !important;
            border-color: #f97316 !important;
          }

          .prioridade-card-media {
            background: linear-gradient(to right, #ca8a04, #eab308) !important;
            border-color: #eab308 !important;
          }

          .prioridade-card-normal {
            background: linear-gradient(to right, #16a34a, #22c55e) !important;
            border-color: #22c55e !important;
          }

          /* Garantir que texto branco apareça */
          .prioridade-card-urgente *,
          .prioridade-card-alta *,
          .prioridade-card-media *,
          .prioridade-card-normal * {
            color: white !important;
          }

          /* Layout em grid para cards menores */
          .space-y-4 {
            display: grid !important;
            grid-template-columns: repeat(3, 1fr) !important;
            gap: 15px !important;
            margin-top: 20px !important;
          }
          
          /* Cabeçalho de impressão */
          .print-header {
            display: block !important;
            text-align: center;
            margin-bottom: 20px;
            padding-bottom: 15px;
            border-bottom: 3px solid #000;
          }
          
          .print-header h1 {
            font-size: 28px;
            font-weight: bold;
            margin-bottom: 8px;
            text-transform: uppercase;
            letter-spacing: 2px;
          }
          
          .print-header .data-alteracao {
            font-size: 14px;
            color: #666;
            font-weight: 600;
            margin-bottom: 15px;
          }
          
          /* Legenda de cores */
          .legenda-cores {
            display: flex !important;
            justify-content: center;
            gap: 20px;
            margin-top: 15px;
            flex-wrap: wrap;
          }
          
          .legenda-item {
            display: flex !important;
            align-items: center;
            gap: 8px;
          }
          
          .legenda-box {
            width: 30px;
            height: 20px;
            border: 2px solid #000;
            border-radius: 4px;
          }
          
          .legenda-box.urgente {
            background-color: #ef4444;
          }
          
          .legenda-box.alta {
            background-color: #f97316;
          }
          
          .legenda-box.media {
            background-color: #eab308;
          }
          
          .legenda-box.normal {
            background-color: #22c55e;
          }
          
          .legenda-item span {
            font-size: 12px;
            font-weight: bold;
            color: #000;
          }
          
          /* Reduzir tamanho do número da máquina na impressão */
          .print\\:min-w-\\[200px\\] .font-black {
            font-size: 2.5rem !important;
          }
        }
      `}</style>
    </DashboardLayout>
  );
}
