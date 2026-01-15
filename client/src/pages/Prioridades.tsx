import { useState, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { Printer, Flame, ThermometerSun, AlertTriangle, Clock, Check, X, Star, Edit3, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { teares, getTodosTeares } from "@/data/teares";

interface Prioridade {
  id?: number;
  tearId: number;
  referencia: string;
  cliente: string;
  cor: string;
  metros: string;
  saida: string;
  entrega: string;
  prioridade: string;
  op: string;
  ativo: boolean;
}

// Componente Termômetro de Prioridade Interativo
function TermometroPrioridade({ 
  prioridade, 
  onChange,
  editavel = true 
}: { 
  prioridade: string; 
  onChange?: (p: string) => void;
  editavel?: boolean;
}) {
  const niveis = [
    { valor: "1°", nivel: 4, cor: "bg-red-500", corHover: "hover:bg-red-600", label: "URGENTE", icon: Flame },
    { valor: "2°", nivel: 3, cor: "bg-orange-500", corHover: "hover:bg-orange-600", label: "ALTA", icon: AlertTriangle },
    { valor: "3°", nivel: 2, cor: "bg-yellow-500", corHover: "hover:bg-yellow-600", label: "MÉDIA", icon: ThermometerSun },
    { valor: "4°", nivel: 1, cor: "bg-green-500", corHover: "hover:bg-green-600", label: "NORMAL", icon: Clock },
  ];

  const config = niveis.find(n => n.valor === prioridade) || niveis[3];

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="text-xs font-mono text-gray-400 uppercase">Prioridade</div>
      
      {/* Botões de seleção de prioridade */}
      <div className="flex flex-col gap-2">
        {niveis.map((n) => {
          const IconComponent = n.icon;
          const isSelected = n.valor === prioridade;
          return (
            <button
              key={n.valor}
              onClick={() => editavel && onChange?.(n.valor)}
              disabled={!editavel}
              className={`
                flex items-center gap-2 px-4 py-2 rounded-lg font-mono text-sm font-bold transition-all
                ${isSelected ? `${n.cor} text-white scale-105 shadow-lg` : 'bg-gray-700 text-gray-400'}
                ${editavel ? `cursor-pointer ${n.corHover}` : 'cursor-default'}
              `}
            >
              <IconComponent className="w-4 h-4" />
              <span>{n.label}</span>
              {isSelected && <Check className="w-4 h-4 ml-auto" />}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Campo Editável
function CampoEditavel({
  label,
  valor,
  onChange,
  tipo = "text",
  tamanho = "grande",
  corTexto = "text-white"
}: {
  label: string;
  valor: string;
  onChange: (v: string) => void;
  tipo?: "text" | "date" | "number";
  tamanho?: "grande" | "medio" | "pequeno";
  corTexto?: string;
}) {
  const [editando, setEditando] = useState(false);
  const [valorTemp, setValorTemp] = useState(valor);

  const salvar = () => {
    onChange(valorTemp);
    setEditando(false);
    toast.success("Campo atualizado!");
  };

  const cancelar = () => {
    setValorTemp(valor);
    setEditando(false);
  };

  const tamanhoClasses = {
    grande: "text-4xl lg:text-6xl",
    medio: "text-2xl lg:text-3xl",
    pequeno: "text-xl lg:text-2xl"
  };

  if (editando) {
    return (
      <div className="space-y-1">
        <div className="text-xs font-mono text-gray-400 uppercase tracking-wider">{label}</div>
        <div className="flex items-center gap-2">
          <Input
            type={tipo}
            value={valorTemp}
            onChange={(e) => setValorTemp(e.target.value)}
            className="bg-gray-700 border-primary text-white font-mono text-lg h-12"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter') salvar();
              if (e.key === 'Escape') cancelar();
            }}
          />
          <Button size="icon" variant="ghost" onClick={salvar} className="text-green-500 hover:text-green-400">
            <Check className="w-5 h-5" />
          </Button>
          <Button size="icon" variant="ghost" onClick={cancelar} className="text-red-500 hover:text-red-400">
            <X className="w-5 h-5" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div 
      className="group cursor-pointer hover:bg-gray-700/50 rounded-lg p-2 -m-2 transition-all"
      onClick={() => setEditando(true)}
    >
      <div className="text-xs font-mono text-gray-400 uppercase tracking-wider mb-1 flex items-center gap-2">
        {label}
        <Edit3 className="w-3 h-3 opacity-0 group-hover:opacity-100 transition-opacity" />
      </div>
      <div className={`font-mono font-bold ${tamanhoClasses[tamanho]} ${corTexto}`}>
        {valor || "-"}
      </div>
    </div>
  );
}

// Card de Prioridade Editável
function CardPrioridadeEditavel({ 
  prioridade, 
  onUpdate,
  onRemover,
  destaque = false
}: { 
  prioridade: Prioridade;
  onUpdate: (p: Prioridade) => void;
  onRemover: () => void;
  destaque?: boolean;
}) {
  const tearInfo = teares[`TEAR-${prioridade.tearId.toString().padStart(2, '0')}`];
  const tearNome = tearInfo ? `TEAR ${prioridade.tearId.toString().padStart(2, '0')}` : `TEAR ${prioridade.tearId}`;

  const atualizarCampo = (campo: keyof Prioridade, valor: string) => {
    onUpdate({ ...prioridade, [campo]: valor });
  };

  return (
    <div className={`
      relative bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-6 lg:p-8 transition-all duration-300
      ${destaque 
        ? 'border-4 border-yellow-500 shadow-[0_0_30px_rgba(234,179,8,0.3)]' 
        : 'border-2 border-gray-700 hover:border-primary'}
    `}>
      {/* Badge de Destaque */}
      {destaque && (
        <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-yellow-500 text-black px-4 py-1 rounded-full font-mono font-bold text-sm flex items-center gap-2">
          <Star className="w-4 h-4" />
          PRIORIDADE DO DIA
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6 lg:gap-8">
        {/* Informações principais */}
        <div className="flex-1 space-y-4">
          {/* Máquina */}
          <div className="text-5xl lg:text-7xl font-mono font-black text-primary">
            {tearNome}
          </div>
          
          {/* Referência */}
          <CampoEditavel
            label="Referência"
            valor={prioridade.referencia}
            onChange={(v) => atualizarCampo('referencia', v)}
            tamanho="grande"
          />
          
          {/* Cliente e Cor */}
          <div className="grid grid-cols-2 gap-4">
            <CampoEditavel
              label="Cliente"
              valor={prioridade.cliente}
              onChange={(v) => atualizarCampo('cliente', v)}
              tamanho="medio"
              corTexto="text-gray-200"
            />
            <CampoEditavel
              label="Cor"
              valor={prioridade.cor}
              onChange={(v) => atualizarCampo('cor', v)}
              tamanho="medio"
              corTexto="text-gray-200"
            />
          </div>
          
          {/* Metros e Datas */}
          <div className="grid grid-cols-3 gap-4">
            <CampoEditavel
              label="Metros"
              valor={prioridade.metros}
              onChange={(v) => atualizarCampo('metros', v)}
              tipo="number"
              tamanho="pequeno"
              corTexto="text-blue-400"
            />
            <CampoEditavel
              label="Saída"
              valor={prioridade.saida}
              onChange={(v) => atualizarCampo('saida', v)}
              tamanho="pequeno"
              corTexto="text-yellow-400"
            />
            <CampoEditavel
              label="Entrega"
              valor={prioridade.entrega}
              onChange={(v) => atualizarCampo('entrega', v)}
              tamanho="pequeno"
              corTexto="text-green-400"
            />
          </div>

          {/* OP */}
          <div className="pt-2 border-t border-gray-700">
            <CampoEditavel
              label="OP"
              valor={prioridade.op}
              onChange={(v) => atualizarCampo('op', v)}
              tamanho="pequeno"
              corTexto="text-gray-300"
            />
          </div>
        </div>
        
        {/* Termômetro de Prioridade */}
        <div className="flex justify-center lg:justify-end">
          <TermometroPrioridade 
            prioridade={prioridade.prioridade} 
            onChange={(p) => atualizarCampo('prioridade', p)}
          />
        </div>
      </div>

      {/* Botão Remover */}
      <Button
        variant="ghost"
        size="sm"
        onClick={onRemover}
        className="absolute top-4 right-4 text-gray-500 hover:text-red-500"
      >
        <X className="w-5 h-5" />
      </Button>
    </div>
  );
}

export default function Prioridades() {
  const [prioridades, setPrioridades] = useState<Prioridade[]>([]);
  const [tearSelecionado, setTearSelecionado] = useState<string>("");
  const [ultimaAlteracao, setUltimaAlteracao] = useState<string>(new Date().toLocaleString('pt-BR'));

  // Carregar montagens do banco
  const { data: montagensDb, refetch } = trpc.montagens.listar.useQuery();
  const atualizarMontagem = trpc.montagens.atualizar.useMutation();

  useEffect(() => {
    if (montagensDb && montagensDb.length > 0) {
      // Converter montagens para prioridades
      const prioridadesConvertidas: Prioridade[] = montagensDb
        .filter(m => m.prioridade === "1°") // Apenas prioridade 1
        .map(m => ({
          id: m.id,
          tearId: m.maquinaId,
          referencia: m.referencia || "",
          cliente: m.cliente || "",
          cor: m.cor || "",
          metros: m.metros || "",
          saida: m.saida ? new Date(m.saida).toLocaleDateString('pt-BR') : "",
          entrega: m.entrega ? new Date(m.entrega).toLocaleDateString('pt-BR') : "",
          prioridade: m.prioridade,
          op: m.op,
          ativo: true
        }));
      
      setPrioridades(prioridadesConvertidas);
      
      // Calcular última alteração
      const ultimaData = montagensDb.reduce((max, m) => {
        if (!m.updatedAt) return max;
        const dataM = new Date(m.updatedAt);
        return dataM > max ? dataM : max;
      }, new Date(0));
      
      if (ultimaData.getTime() > 0) {
        setUltimaAlteracao(ultimaData.toLocaleString('pt-BR'));
      }
    }
  }, [montagensDb]);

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

    const novaPrioridade: Prioridade = {
      tearId,
      referencia: "",
      cliente: "",
      cor: "",
      metros: "",
      saida: "",
      entrega: "",
      prioridade: "1°",
      op: "",
      ativo: true
    };

    setPrioridades([...prioridades, novaPrioridade]);
    setTearSelecionado("");
    setUltimaAlteracao(new Date().toLocaleString('pt-BR'));
    toast.success(`Prioridade adicionada para Tear ${tearId}!`);
  };

  const atualizarPrioridade = async (index: number, novaPrioridade: Prioridade) => {
    const novasPrioridades = [...prioridades];
    novasPrioridades[index] = novaPrioridade;
    setPrioridades(novasPrioridades);
    setUltimaAlteracao(new Date().toLocaleString('pt-BR'));

    // Se tem ID, atualizar no banco
    if (novaPrioridade.id) {
      try {
        await atualizarMontagem.mutateAsync({
          id: novaPrioridade.id,
          referencia: novaPrioridade.referencia,
          cliente: novaPrioridade.cliente,
          cor: novaPrioridade.cor,
          metros: novaPrioridade.metros,
          prioridade: novaPrioridade.prioridade as "1°" | "2°" | "3°" | "4°",
          op: novaPrioridade.op
        });
      } catch (error) {
        console.error("Erro ao atualizar:", error);
      }
    }
  };

  const removerPrioridade = (index: number) => {
    const novasPrioridades = prioridades.filter((_, i) => i !== index);
    setPrioridades(novasPrioridades);
    setUltimaAlteracao(new Date().toLocaleString('pt-BR'));
    toast.success("Prioridade removida!");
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
              <Button onClick={adicionarPrioridade} className="bg-primary hover:bg-primary/90">
                <Star className="w-4 h-4 mr-2" />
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

        {/* Instruções */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 mb-6 print:hidden">
          <div className="flex items-start gap-3">
            <Edit3 className="w-5 h-5 text-primary mt-0.5" />
            <div>
              <p className="text-sm text-gray-300 font-mono">
                <strong>Clique em qualquer campo</strong> para editar • Selecione um tear e clique em "Adicionar" para criar nova prioridade
              </p>
            </div>
          </div>
        </div>
        
        {/* Cards de Prioridades */}
        {prioridades.length === 0 ? (
          <div className="text-center py-16 bg-gray-800/30 rounded-2xl border-2 border-dashed border-gray-700">
            <Star className="w-16 h-16 mx-auto mb-4 text-gray-600" />
            <p className="text-xl font-mono text-gray-500">Nenhuma prioridade definida</p>
            <p className="text-sm mt-2 text-gray-600">Selecione um tear acima e clique em "Adicionar"</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 print:grid-cols-1 print:gap-4">
            {prioridades.map((prioridade, index) => (
              <CardPrioridadeEditavel 
                key={`${prioridade.tearId}-${index}`}
                prioridade={prioridade}
                onUpdate={(p) => atualizarPrioridade(index, p)}
                onRemover={() => removerPrioridade(index)}
                destaque={index === 0}
              />
            ))}
          </div>
        )}

        {/* Legenda */}
        <div className="mt-8 bg-gray-800/50 border border-gray-700 rounded-lg p-4 print:hidden">
          <div className="text-sm font-mono text-gray-400 mb-3">LEGENDA DE PRIORIDADES:</div>
          <div className="flex flex-wrap gap-4">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-red-500 rounded" />
              <span className="text-sm font-mono text-gray-300">1° URGENTE</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-orange-500 rounded" />
              <span className="text-sm font-mono text-gray-300">2° ALTA</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-yellow-500 rounded" />
              <span className="text-sm font-mono text-gray-300">3° MÉDIA</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 bg-green-500 rounded" />
              <span className="text-sm font-mono text-gray-300">4° NORMAL</span>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
