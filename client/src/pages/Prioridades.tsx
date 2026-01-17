import { useState, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { Printer, Flame, GripVertical, Check, X, Edit3, Plus, Trash2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { getTodosTeares } from "@/data/teares";
import { gerarWordPrioridades, baixarWord, abrirWordAutomaticamente } from "@/lib/wordGenerator";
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
  referencia: string;
  cliente: string;
  cor: string;
  ordem: number;
  status: StatusPrioridade;
}

// Campo Editável Inline
function CampoEditavel({
  valor,
  onChange,
  placeholder = "",
}: {
  valor: string;
  onChange: (v: string) => void;
  placeholder?: string;
}) {
  const [editando, setEditando] = useState(false);
  const [valorTemp, setValorTemp] = useState(valor);

  useEffect(() => {
    setValorTemp(valor);
  }, [valor]);

  const salvar = () => {
    onChange(valorTemp);
    setEditando(false);
  };

  const cancelar = () => {
    setValorTemp(valor);
    setEditando(false);
  };

  if (editando) {
    return (
      <div className="flex items-center gap-2">
        <Input
          value={valorTemp}
          onChange={(e) => setValorTemp(e.target.value)}
          className="bg-white border-2 border-blue-500 text-gray-900 font-mono h-10 text-lg font-bold"
          autoFocus
          onKeyDown={(e) => {
            if (e.key === 'Enter') salvar();
            if (e.key === 'Escape') cancelar();
          }}
        />
        <Button size="icon" variant="ghost" onClick={salvar} className="text-green-600 hover:text-green-500 hover:bg-green-100 h-8 w-8">
          <Check className="w-5 h-5" />
        </Button>
        <Button size="icon" variant="ghost" onClick={cancelar} className="text-red-600 hover:text-red-500 hover:bg-red-100 h-8 w-8">
          <X className="w-5 h-5" />
        </Button>
      </div>
    );
  }

  return (
    <div 
      className="group cursor-pointer hover:bg-white/20 rounded px-2 py-1 -mx-2 transition-all flex items-center gap-2"
      onClick={() => setEditando(true)}
    >
      <span className="font-mono font-black text-xl lg:text-2xl text-white drop-shadow-lg">
        {valor || <span className="text-white/60 italic font-normal">{placeholder}</span>}
      </span>
      <Edit3 className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity text-white" />
    </div>
  );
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

// Card de Prioridade Sortable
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

  const tearNome = `TEAR ${prioridade.tearId.toString().padStart(2, '0')}`;

  const atualizarCampo = (campo: keyof Prioridade, valor: string | StatusPrioridade) => {
    onUpdate({ ...prioridade, [campo]: valor });
  };

  // Cores baseadas no status - fundos mais vibrantes para melhor contraste
  // Classes de impressão adicionadas para manter cores ao imprimir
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
        relative flex flex-col sm:flex-row items-stretch sm:items-center gap-3 sm:gap-4 lg:gap-6 p-3 sm:p-4 lg:p-6 rounded-xl border-4 transition-all shadow-xl
        ${config.border} ${config.bg} ${config.printClass}
        ${isDragging ? 'shadow-2xl ring-4 ring-white' : ''}
      `}
    >
      {/* Header Mobile: Grip + Status + Tear + Remover */}
      <div className="flex items-center gap-2 sm:gap-4">
        {/* Grip para arrastar */}
        <div 
          {...attributes}
          {...listeners}
          className="flex-shrink-0 text-white/80 cursor-grab active:cursor-grabbing hover:text-white transition-colors p-1 sm:p-2"
        >
          <GripVertical className="w-6 h-6 sm:w-8 sm:h-8" />
        </div>

        {/* Seletor de Status */}
        <div className="flex-shrink-0">
          <SeletorStatus
            status={prioridade.status}
            onChange={(s) => atualizarCampo('status', s)}
          />
        </div>

        {/* TEAR */}
        <div className="flex-shrink-0">
          <div className="text-[10px] sm:text-xs font-mono text-white/80 uppercase font-bold">Máquina</div>
          <div className="font-mono font-black text-xl sm:text-3xl lg:text-5xl text-white drop-shadow-lg">
            {tearNome}
          </div>
        </div>

        {/* Botão Remover - Mobile */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onRemover}
          className="sm:hidden ml-auto flex-shrink-0 text-white/70 hover:text-white hover:bg-white/20 h-10 w-10"
        >
          <Trash2 className="w-5 h-5" />
        </Button>
      </div>

      {/* Separador */}
      <div className="hidden lg:block w-1 h-20 bg-white/30 rounded-full" />

      {/* Campos Editáveis - Grid em Mobile */}
      <div className="flex-1 grid grid-cols-3 sm:flex sm:items-center gap-2 sm:gap-4 lg:gap-6">
        {/* REFERÊNCIA */}
        <div className="min-w-0">
          <div className="text-[10px] sm:text-xs font-mono text-white/80 uppercase font-bold">Ref.</div>
          <CampoEditavel
            valor={prioridade.referencia}
            onChange={(v) => atualizarCampo('referencia', v)}
            placeholder="Editar"
          />
        </div>

        {/* Separador */}
        <div className="hidden lg:block w-1 h-20 bg-white/30 rounded-full" />

        {/* CLIENTE */}
        <div className="min-w-0">
          <div className="text-[10px] sm:text-xs font-mono text-white/80 uppercase font-bold">Cliente</div>
          <CampoEditavel
            valor={prioridade.cliente}
            onChange={(v) => atualizarCampo('cliente', v)}
            placeholder="Editar"
          />
        </div>

        {/* Separador */}
        <div className="hidden lg:block w-1 h-20 bg-white/30 rounded-full" />

        {/* COR */}
        <div className="min-w-0">
          <div className="text-[10px] sm:text-xs font-mono text-white/80 uppercase font-bold">Cor</div>
          <CampoEditavel
            valor={prioridade.cor}
            onChange={(v) => atualizarCampo('cor', v)}
            placeholder="Editar"
          />
        </div>
      </div>

      {/* Botão Remover - Desktop */}
      <Button
        variant="ghost"
        size="icon"
        onClick={onRemover}
        className="hidden sm:flex flex-shrink-0 text-white/70 hover:text-white hover:bg-white/20 h-12 w-12"
      >
        <Trash2 className="w-6 h-6" />
      </Button>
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
  const salvarPlanilhaWord = trpc.planilhas.salvarComUpload.useMutation();

  // Carregar prioridades do banco
  useEffect(() => {
    if (prioridadesDb) {
      const sorted = [...prioridadesDb].sort((a, b) => a.ordem - b.ordem);
      setPrioridades(sorted.map(p => ({
        id: p.id,
        tearId: p.tearId,
        referencia: p.referencia || "",
        cliente: p.cliente || "",
        cor: p.cor || "",
        ordem: p.ordem,
        status: (p.status as StatusPrioridade) || "normal"
      })));
      if (prioridadesDb.length > 0) {
        const ultima = prioridadesDb.reduce((a, b) => 
          new Date(a.updatedAt) > new Date(b.updatedAt) ? a : b
        );
        setUltimaAlteracao(new Date(ultima.updatedAt).toLocaleString('pt-BR'));
      }
    }
  }, [prioridadesDb]);

  // Handler para drag end
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      setPrioridades((items) => {
        const oldIndex = items.findIndex((i) => (i.id || i.tearId) === active.id);
        const newIndex = items.findIndex((i) => (i.id || i.tearId) === over.id);

        const newItems = arrayMove(items, oldIndex, newIndex);
        
        // Atualizar ordem no banco para todos os itens
        newItems.forEach((item, index) => {
          if (item.id) {
            atualizarMutation.mutate({
              id: item.id,
              tearId: item.tearId,
              referencia: item.referencia,
              cliente: item.cliente,
              cor: item.cor,
              ordem: index + 1,
              status: item.status
            });
          }
        });

        toast.success("Ordem atualizada!");
        setUltimaAlteracao(new Date().toLocaleString('pt-BR'));
        
        return newItems;
      });
    }
  };

  const adicionarPrioridade = () => {
    if (!tearSelecionado) {
      toast.error("Selecione um tear primeiro!");
      return;
    }

    const tearId = parseInt(tearSelecionado);
    
    // Verificar se já existe prioridade para este tear
    if (prioridades.some(p => p.tearId === tearId)) {
      toast.error("Este tear já tem uma prioridade definida!");
      return;
    }

    const hoje = new Date().toISOString().split('T')[0];
    
    criarMutation.mutate({
      tearId,
      referencia: "",
      cliente: "",
      cor: "",
      ordem: prioridades.length + 1,
      status: "normal",
      data: hoje
    });

    setTearSelecionado("");
    setUltimaAlteracao(new Date().toLocaleString('pt-BR'));
  };

  const atualizarPrioridade = (index: number, novaPrioridade: Prioridade) => {
    // Atualizar estado local imediatamente
    const novasPrioridades = [...prioridades];
    novasPrioridades[index] = novaPrioridade;
    setPrioridades(novasPrioridades);
    setUltimaAlteracao(new Date().toLocaleString('pt-BR'));
    
    // Salvar no banco
    if (novaPrioridade.id) {
      atualizarMutation.mutate({
        id: novaPrioridade.id,
        tearId: novaPrioridade.tearId,
        referencia: novaPrioridade.referencia,
        cliente: novaPrioridade.cliente,
        cor: novaPrioridade.cor,
        ordem: novaPrioridade.ordem,
        status: novaPrioridade.status
      });
      toast.success("Alteração salva!");
    }
  };

  const removerPrioridade = (index: number) => {
    const prioridade = prioridades[index];
    if (prioridade.id) {
      removerMutation.mutate({ id: prioridade.id });
    }
    setUltimaAlteracao(new Date().toLocaleString('pt-BR'));
  };

  // Teares disponíveis (que não têm prioridade ainda)
  const todosTeares = getTodosTeares();
  const tearesDisponiveis = todosTeares.filter(t => !prioridades.some(p => p.tearId === t.numero));

  // Ordenar por status (urgente primeiro) e depois por ordem
  const prioridadesOrdenadas = [...prioridades].sort((a, b) => {
    const statusOrder = { urgente: 0, alta: 1, media: 2, normal: 3 };
    if (statusOrder[a.status] !== statusOrder[b.status]) {
      return statusOrder[a.status] - statusOrder[b.status];
    }
    return a.ordem - b.ordem;
  });

  return (
    <DashboardLayout>
      <div className="p-4 lg:p-6 print:p-2">
        {/* Header */}
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 mb-6">
          <div>
            <h1 className="text-3xl lg:text-4xl font-bold font-mono mb-2 flex items-center gap-3">
              <Flame className="w-8 h-8 text-orange-500" />
              PRIORIDADES DO DIA
            </h1>
            <p className="text-yellow-500 font-mono text-sm font-bold print:block">
              Última alteração: {ultimaAlteracao}
            </p>
          </div>
          
          <div className="flex flex-wrap gap-3 print:hidden">
            {/* Seletor de Tear */}
            <div className="flex items-center gap-2 bg-gray-800 rounded-lg p-2">
              <Select value={tearSelecionado} onValueChange={setTearSelecionado}>
                <SelectTrigger className="w-40 bg-gray-700 border-gray-600">
                  <SelectValue placeholder="Selecionar Tear" />
                </SelectTrigger>
                <SelectContent>
                  {tearesDisponiveis.map((t) => (
                    <SelectItem key={t.id} value={String(t.numero)}>
                      Tear {t.numero.toString().padStart(2, '0')}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button onClick={adicionarPrioridade} className="bg-primary hover:bg-primary/80">
                <Plus className="w-4 h-4 mr-2" />
                Adicionar
              </Button>
            </div>
            
            <Button 
              onClick={async () => {
                try {
                  const prioridadesParaWord = prioridades.map(p => ({
                    id: p.id || 0,
                    tear: `Tear ${p.tearId}`,
                    referencia: p.referencia,
                    cliente: p.cliente,
                    cor: p.cor,
                    status: p.status,
                  }));
                  const blob = await gerarWordPrioridades(prioridadesParaWord);
                  const nomeArquivo = `Prioridades-${new Date().toISOString().split('T')[0]}.docx`;
                  
                  // Converter blob para base64
                  const arrayBuffer = await blob.arrayBuffer();
                  const buffer = Buffer.from(arrayBuffer);
                  const arquivoBase64 = buffer.toString('base64');
                  
                  // Salvar no banco de dados com upload para S3
                  await salvarPlanilhaWord.mutateAsync({
                    tipo: 'prioridades',
                    nomeArquivo,
                    arquivoBase64,
                  });
                  
                  toast.success('Planilha salva com sucesso em Configurações > Planilhas em Word');
                } catch (erro) {
                  console.error('Erro ao salvar planilha:', erro);
                  toast.error('Erro ao salvar planilha');
                }
              }} 
              className="bg-green-600 hover:bg-green-700"
            >
              <Save className="w-4 h-4 mr-2" />
              Salvar Alterações
            </Button>
            <Button 
              onClick={async () => {
                try {
                  const prioridadesParaWord = prioridades.map(p => ({
                    id: p.id || 0,
                    tear: `Tear ${p.tearId}`,
                    referencia: p.referencia,
                    cliente: p.cliente,
                    cor: p.cor,
                    status: p.status,
                  }));
                  const doc = await gerarWordPrioridades(prioridadesParaWord);
                  const nomeArquivo = `Prioridades-${new Date().toISOString().split('T')[0]}.docx`;
                  await abrirWordAutomaticamente(doc, nomeArquivo);
                  toast.success('Planilha de Prioridades aberta no Word');
                } catch (erro) {
                  console.error('Erro ao gerar Word:', erro);
                  toast.error('Erro ao gerar documento Word');
                }
              }} 
              className="border-gray-600"
            >
              <Printer className="w-4 h-4 mr-2" />
              Imprimir
            </Button>
          </div>
        </div>

        {/* Legenda de Status */}
        <div className="flex flex-wrap gap-4 mb-6 text-sm font-mono print:hidden">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-red-600 shadow" />
            <span className="text-gray-300 font-bold">Urgente</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-orange-500 shadow" />
            <span className="text-gray-300 font-bold">Alta</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-yellow-500 shadow" />
            <span className="text-gray-300 font-bold">Média</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 rounded bg-green-500 shadow" />
            <span className="text-gray-300 font-bold">Normal</span>
          </div>
        </div>

        {/* Lista de Prioridades com Drag and Drop */}
        {prioridades.length === 0 ? (
          <div className="bg-gray-800/50 rounded-xl p-12 text-center">
            <Flame className="w-16 h-16 mx-auto mb-4 text-gray-600 animate-pulse" />
            <h3 className="text-xl font-mono text-gray-400 mb-2">Nenhuma prioridade definida</h3>
            <p className="text-gray-500">Selecione um tear acima e clique em "Adicionar"</p>
          </div>
        ) : (
          <DndContext
            sensors={sensors}
            collisionDetection={closestCenter}
            onDragEnd={handleDragEnd}
          >
            <SortableContext
              items={prioridadesOrdenadas.map(p => p.id || p.tearId)}
              strategy={verticalListSortingStrategy}
            >
              <div className="space-y-4">
                {prioridadesOrdenadas.map((prioridade, index) => (
                  <SortableCardPrioridade
                    key={prioridade.id || prioridade.tearId}
                    prioridade={prioridade}
                    onUpdate={(p) => atualizarPrioridade(prioridades.findIndex(pr => pr.id === p.id), p)}
                    onRemover={() => removerPrioridade(prioridades.findIndex(pr => pr.id === prioridade.id))}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}

        {/* Dica */}
        <div className="mt-6 p-4 bg-gray-800/50 rounded-lg border border-gray-700 print:hidden">
          <p className="text-gray-400 text-sm font-mono flex items-center gap-2">
            <GripVertical className="w-4 h-4" />
            Arraste os cards para reordenar • Clique no status para alterar a prioridade • Clique em qualquer campo para editar
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
}
