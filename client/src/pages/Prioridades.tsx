import { useState, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { Printer, Flame, GripVertical, Check, X, Edit3, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { getTodosTeares } from "@/data/teares";

interface Prioridade {
  id?: number;
  tearId: number;
  referencia: string;
  cliente: string;
  cor: string;
  ordem: number;
}

// Campo Editável Inline
function CampoEditavel({
  valor,
  onChange,
  placeholder = "",
  className = ""
}: {
  valor: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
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
          className="bg-gray-700 border-primary text-white font-mono h-10 text-lg"
          autoFocus
          onKeyDown={(e) => {
            if (e.key === 'Enter') salvar();
            if (e.key === 'Escape') cancelar();
          }}
        />
        <Button size="icon" variant="ghost" onClick={salvar} className="text-green-500 hover:text-green-400 h-8 w-8">
          <Check className="w-4 h-4" />
        </Button>
        <Button size="icon" variant="ghost" onClick={cancelar} className="text-red-500 hover:text-red-400 h-8 w-8">
          <X className="w-4 h-4" />
        </Button>
      </div>
    );
  }

  return (
    <div 
      className={`group cursor-pointer hover:bg-gray-700/50 rounded px-2 py-1 -mx-2 transition-all flex items-center gap-2 ${className}`}
      onClick={() => setEditando(true)}
    >
      <span className="font-mono font-bold text-xl lg:text-2xl">
        {valor || <span className="text-gray-500 italic">{placeholder}</span>}
      </span>
      <Edit3 className="w-4 h-4 opacity-0 group-hover:opacity-100 transition-opacity text-gray-400" />
    </div>
  );
}

// Card de Prioridade Simplificado
function CardPrioridade({ 
  prioridade, 
  posicao,
  onUpdate,
  onRemover
}: { 
  prioridade: Prioridade;
  posicao: number;
  onUpdate: (p: Prioridade) => void;
  onRemover: () => void;
}) {
  const tearNome = `TEAR ${prioridade.tearId.toString().padStart(2, '0')}`;

  const atualizarCampo = (campo: keyof Prioridade, valor: string) => {
    onUpdate({ ...prioridade, [campo]: valor });
  };

  // Cores baseadas na posição
  const corPosicao = posicao === 1 ? 'border-red-500 bg-red-500/10' 
                   : posicao === 2 ? 'border-orange-500 bg-orange-500/10'
                   : posicao === 3 ? 'border-yellow-500 bg-yellow-500/10'
                   : 'border-green-500 bg-green-500/10';

  const corBadge = posicao === 1 ? 'bg-red-500' 
                 : posicao === 2 ? 'bg-orange-500'
                 : posicao === 3 ? 'bg-yellow-500'
                 : 'bg-green-500';

  return (
    <div className={`
      relative flex items-center gap-4 lg:gap-8 p-4 lg:p-6 rounded-xl border-2 transition-all
      ${corPosicao}
    `}>
      {/* Posição */}
      <div className={`
        flex-shrink-0 w-12 h-12 lg:w-16 lg:h-16 rounded-full flex items-center justify-center
        ${corBadge} text-white font-mono font-black text-2xl lg:text-3xl
      `}>
        {posicao}°
      </div>

      {/* Grip para arrastar (visual) */}
      <div className="flex-shrink-0 text-gray-500 cursor-grab active:cursor-grabbing hidden lg:block">
        <GripVertical className="w-6 h-6" />
      </div>

      {/* TEAR */}
      <div className="flex-shrink-0 w-32 lg:w-40">
        <div className="text-xs font-mono text-gray-400 uppercase mb-1">Máquina</div>
        <div className="font-mono font-black text-2xl lg:text-4xl text-primary">
          {tearNome}
        </div>
      </div>

      {/* Separador */}
      <div className="hidden lg:block w-px h-16 bg-gray-600" />

      {/* REFERÊNCIA */}
      <div className="flex-1 min-w-0">
        <div className="text-xs font-mono text-gray-400 uppercase mb-1">Referência</div>
        <CampoEditavel
          valor={prioridade.referencia}
          onChange={(v) => atualizarCampo('referencia', v)}
          placeholder="Clique para editar"
          className="text-white"
        />
      </div>

      {/* Separador */}
      <div className="hidden lg:block w-px h-16 bg-gray-600" />

      {/* CLIENTE */}
      <div className="flex-1 min-w-0">
        <div className="text-xs font-mono text-gray-400 uppercase mb-1">Cliente</div>
        <CampoEditavel
          valor={prioridade.cliente}
          onChange={(v) => atualizarCampo('cliente', v)}
          placeholder="Clique para editar"
          className="text-gray-200"
        />
      </div>

      {/* Separador */}
      <div className="hidden lg:block w-px h-16 bg-gray-600" />

      {/* COR */}
      <div className="flex-1 min-w-0">
        <div className="text-xs font-mono text-gray-400 uppercase mb-1">Cor</div>
        <CampoEditavel
          valor={prioridade.cor}
          onChange={(v) => atualizarCampo('cor', v)}
          placeholder="Clique para editar"
          className="text-gray-200"
        />
      </div>

      {/* Botão Remover */}
      <Button
        variant="ghost"
        size="icon"
        onClick={onRemover}
        className="flex-shrink-0 text-gray-500 hover:text-red-500 h-10 w-10"
      >
        <Trash2 className="w-5 h-5" />
      </Button>
    </div>
  );
}

export default function Prioridades() {
  const [prioridades, setPrioridades] = useState<Prioridade[]>([]);
  const [tearSelecionado, setTearSelecionado] = useState<string>("");
  const [ultimaAlteracao, setUltimaAlteracao] = useState<string>(new Date().toLocaleString('pt-BR'));

  // tRPC hooks
  const utils = trpc.useUtils();
  const { data: prioridadesDb } = trpc.prioridades.listar.useQuery();
  const criarMutation = trpc.prioridades.criar.useMutation({
    onSuccess: () => {
      utils.prioridades.listar.invalidate();
      toast.success("Prioridade salva no banco!");
    }
  });
  const atualizarMutation = trpc.prioridades.atualizar.useMutation({
    onSuccess: () => {
      utils.prioridades.listar.invalidate();
      toast.success("Alteração salva!");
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
      setPrioridades(prioridadesDb.map(p => ({
        id: p.id,
        tearId: p.tearId,
        referencia: p.referencia || "",
        cliente: p.cliente || "",
        cor: p.cor || "",
        ordem: p.ordem
      })));
      if (prioridadesDb.length > 0) {
        const ultima = prioridadesDb.reduce((a, b) => 
          new Date(a.updatedAt) > new Date(b.updatedAt) ? a : b
        );
        setUltimaAlteracao(new Date(ultima.updatedAt).toLocaleString('pt-BR'));
      }
    }
  }, [prioridadesDb]);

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
        ordem: novaPrioridade.ordem
      });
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
              <Button onClick={adicionarPrioridade} className="bg-primary hover:bg-primary/90" disabled={criarMutation.isPending}>
                <Plus className="w-4 h-4 mr-2" />
                Adicionar
              </Button>
            </div>

            <Button
              onClick={() => window.print()}
              variant="outline"
              className="font-mono"
            >
              <Printer className="w-4 h-4 mr-2" />
              Imprimir
            </Button>
          </div>
        </div>

        {/* Legenda */}
        <div className="flex flex-wrap gap-4 mb-6 text-sm font-mono print:hidden">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-500 rounded-full" />
            <span className="text-gray-300">1° Urgente</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-orange-500 rounded-full" />
            <span className="text-gray-300">2° Alta</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-yellow-500 rounded-full" />
            <span className="text-gray-300">3° Média</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-green-500 rounded-full" />
            <span className="text-gray-300">4°+ Normal</span>
          </div>
        </div>
        
        {/* Lista de Prioridades */}
        {prioridades.length === 0 ? (
          <div className="text-center py-16 bg-gray-800/30 rounded-2xl border-2 border-dashed border-gray-700">
            <Flame className="w-16 h-16 mx-auto mb-4 text-gray-600" />
            <p className="text-xl font-mono text-gray-500">Nenhuma prioridade definida</p>
            <p className="text-sm mt-2 text-gray-600">Selecione um tear acima e clique em "Adicionar"</p>
          </div>
        ) : (
          <div className="space-y-4 print:space-y-2">
            {prioridades.map((prioridade, index) => (
              <CardPrioridade 
                key={prioridade.id || `${prioridade.tearId}-${index}`}
                prioridade={prioridade}
                posicao={index + 1}
                onUpdate={(p) => atualizarPrioridade(index, p)}
                onRemover={() => removerPrioridade(index)}
              />
            ))}
          </div>
        )}

        {/* Instruções */}
        <div className="mt-8 bg-gray-800/50 border border-gray-700 rounded-lg p-4 print:hidden">
          <div className="flex items-start gap-3">
            <Edit3 className="w-5 h-5 text-primary mt-0.5" />
            <div>
              <p className="text-sm text-gray-300 font-mono">
                <strong>Clique em qualquer campo</strong> para editar • Alterações são salvas automaticamente no banco de dados
              </p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
