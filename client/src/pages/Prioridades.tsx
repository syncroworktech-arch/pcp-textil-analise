import { useState, useEffect } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { Printer, Flame, ThermometerSun, AlertTriangle, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";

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
  updatedAt?: string | Date | null;
}

// Componente Termômetro de Prioridade
function TermometroPrioridade({ prioridade }: { prioridade: string }) {
  const niveis = {
    "1°": { nivel: 4, cor: "bg-red-500", label: "URGENTE", icon: Flame },
    "2°": { nivel: 3, cor: "bg-orange-500", label: "ALTA", icon: AlertTriangle },
    "3°": { nivel: 2, cor: "bg-yellow-500", label: "MÉDIA", icon: ThermometerSun },
    "4°": { nivel: 1, cor: "bg-green-500", label: "NORMAL", icon: Clock },
  };

  const config = niveis[prioridade as keyof typeof niveis] || niveis["4°"];
  const IconComponent = config.icon;

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="text-sm font-mono font-bold text-gray-400 uppercase">Prioridade</div>
      <div className="relative w-16 h-40 bg-gray-800 rounded-full overflow-hidden border-4 border-gray-600">
        {/* Fundo do termômetro */}
        <div className="absolute bottom-0 left-0 right-0 bg-gray-700 h-full" />
        
        {/* Nível de preenchimento */}
        <div 
          className={`absolute bottom-0 left-0 right-0 ${config.cor} transition-all duration-500`}
          style={{ height: `${(config.nivel / 4) * 100}%` }}
        />
        
        {/* Marcadores */}
        <div className="absolute inset-0 flex flex-col justify-between py-2">
          {[4, 3, 2, 1].map((n) => (
            <div key={n} className="flex items-center justify-center">
              <div className={`w-3 h-1 ${n <= config.nivel ? 'bg-white' : 'bg-gray-600'} rounded`} />
            </div>
          ))}
        </div>
      </div>
      
      {/* Label e ícone */}
      <div className={`flex items-center gap-2 px-4 py-2 rounded-lg ${config.cor}`}>
        <IconComponent className="w-5 h-5 text-white" />
        <span className="text-white font-bold font-mono text-lg">{config.label}</span>
      </div>
    </div>
  );
}

// Card de Prioridade Grande
function CardPrioridade({ montagem, tearNome }: { montagem: Montagem; tearNome: string }) {
  const formatarData = (data: string | Date | null | undefined) => {
    if (!data) return "-";
    const d = new Date(data);
    return d.toLocaleDateString('pt-BR');
  };

  return (
    <div className="bg-gradient-to-br from-gray-900 to-gray-800 border-4 border-primary rounded-2xl p-8 shadow-[8px_8px_0px_0px_var(--color-primary)] hover:shadow-[12px_12px_0px_0px_var(--color-primary)] transition-all duration-300">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Informações principais */}
        <div className="flex-1 space-y-6">
          {/* Máquina */}
          <div>
            <div className="text-sm font-mono text-gray-400 uppercase tracking-wider mb-1">Máquina</div>
            <div className="text-6xl lg:text-8xl font-mono font-black text-primary">
              {tearNome}
            </div>
          </div>
          
          {/* Referência */}
          <div>
            <div className="text-sm font-mono text-gray-400 uppercase tracking-wider mb-1">Referência</div>
            <div className="text-4xl lg:text-6xl font-mono font-bold text-white">
              {montagem.referencia || "-"}
            </div>
          </div>
          
          {/* Cliente e Cor */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="text-sm font-mono text-gray-400 uppercase tracking-wider mb-1">Cliente</div>
              <div className="text-2xl lg:text-3xl font-mono font-bold text-gray-200">
                {montagem.cliente || "-"}
              </div>
            </div>
            <div>
              <div className="text-sm font-mono text-gray-400 uppercase tracking-wider mb-1">Cor</div>
              <div className="text-2xl lg:text-3xl font-mono font-bold text-gray-200">
                {montagem.cor || "-"}
              </div>
            </div>
          </div>
          
          {/* Metros e Datas */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <div className="text-sm font-mono text-gray-400 uppercase tracking-wider mb-1">Metros</div>
              <div className="text-xl lg:text-2xl font-mono font-bold text-blue-400">
                {montagem.metros || "0"}m
              </div>
            </div>
            <div>
              <div className="text-sm font-mono text-gray-400 uppercase tracking-wider mb-1">Saída</div>
              <div className="text-xl lg:text-2xl font-mono font-bold text-yellow-400">
                {formatarData(montagem.saida)}
              </div>
            </div>
            <div>
              <div className="text-sm font-mono text-gray-400 uppercase tracking-wider mb-1">Entrega</div>
              <div className="text-xl lg:text-2xl font-mono font-bold text-green-400">
                {formatarData(montagem.entrega)}
              </div>
            </div>
          </div>
        </div>
        
        {/* Termômetro de Prioridade */}
        <div className="flex justify-center lg:justify-end">
          <TermometroPrioridade prioridade={montagem.prioridade} />
        </div>
      </div>
      
      {/* OP no rodapé */}
      <div className="mt-6 pt-4 border-t border-gray-700">
        <span className="text-sm font-mono text-gray-500">OP: </span>
        <span className="text-lg font-mono font-bold text-gray-300">{montagem.op}</span>
      </div>
    </div>
  );
}

export default function Prioridades() {
  const [prioridadesPorTear, setPrioridadesPorTear] = useState<Map<number, Montagem>>(new Map());
  const [ultimaAlteracao, setUltimaAlteracao] = useState<string>("");

  // Carregar montagens do banco
  const { data: montagensDb } = trpc.montagens.listar.useQuery();

  useEffect(() => {
    if (montagensDb && montagensDb.length > 0) {
      // Agrupar por tear e pegar a de maior prioridade
      const porTear = new Map<number, Montagem>();
      
      montagensDb.forEach((m) => {
        const atual = porTear.get(m.maquinaId);
        if (!atual) {
          porTear.set(m.maquinaId, m);
        } else {
          // Comparar prioridades (1° > 2° > 3° > 4°)
          const prioridades = { "1°": 1, "2°": 2, "3°": 3, "4°": 4 };
          const prioridadeAtual = prioridades[atual.prioridade as keyof typeof prioridades] || 4;
          const prioridadeNova = prioridades[m.prioridade as keyof typeof prioridades] || 4;
          
          if (prioridadeNova < prioridadeAtual) {
            porTear.set(m.maquinaId, m);
          }
        }
      });
      
      setPrioridadesPorTear(porTear);
      
      // Calcular última alteração
      const ultimaData = montagensDb.reduce((max, m) => {
        if (!m.updatedAt) return max;
        const dataM = new Date(m.updatedAt);
        return dataM > max ? dataM : max;
      }, new Date(0));
      
      if (ultimaData.getTime() > 0) {
        setUltimaAlteracao(ultimaData.toLocaleString('pt-BR'));
      } else {
        setUltimaAlteracao(new Date().toLocaleString('pt-BR'));
      }
    }
  }, [montagensDb]);

  const teares = Array.from(prioridadesPorTear.entries()).sort((a, b) => a[0] - b[0]);

  return (
    <DashboardLayout>
      <div className="p-6 print:p-2">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
          <div>
            <h1 className="text-4xl font-bold font-mono mb-2">PRIORIDADES DO DIA</h1>
            <p className="text-yellow-500 font-mono text-sm font-bold print:block">
              Última alteração: {ultimaAlteracao}
            </p>
          </div>
          
          <Button
            onClick={() => window.print()}
            variant="outline"
            size="lg"
            className="text-base font-mono print:hidden"
          >
            <Printer className="w-5 h-5 mr-2" />
            Imprimir
          </Button>
        </div>
        
        {/* Legenda do Termômetro */}
        <div className="bg-gray-800/50 border border-gray-700 rounded-lg p-4 mb-6 print:hidden">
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
        
        {/* Cards de Prioridades */}
        {teares.length === 0 ? (
          <div className="text-center py-16 text-gray-500">
            <ThermometerSun className="w-16 h-16 mx-auto mb-4 opacity-50" />
            <p className="text-xl font-mono">Nenhuma prioridade cadastrada</p>
            <p className="text-sm mt-2">Adicione montagens para ver as prioridades aqui</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-8 print:grid-cols-1 print:gap-4">
            {teares.map(([tearId, montagem]) => (
              <CardPrioridade 
                key={tearId} 
                montagem={montagem} 
                tearNome={`TEAR ${tearId.toString().padStart(2, '0')}`}
              />
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
