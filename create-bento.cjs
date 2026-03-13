const fs = require('fs');

const content = `import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { AlertTriangle, CheckCircle, Clock, Factory, TrendingUp, Activity, PauseCircle } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Area, AreaChart } from "recharts";
import { useOrdens } from "@/contexts/OrdensContext";
import { trpc } from "@/lib/trpc";
import { useMemo } from "react";
import DashboardLayout from "@/components/DashboardLayout";

export default function Dashboard() {
  const { ordens } = useOrdens();
  const { data: maquinasDb } = trpc.maquinas.listar.useQuery();
  const teares = maquinasDb || [];

  // Calcular dados dinâmicos
  const stats = useMemo(() => {
    const total = ordens.length;
    const concluidas = ordens.filter(o => o.status === 'CONCLUÍDO' || o.status === 'FINALIZADO').length;
    const emProducao = ordens.filter(o => o.status === 'EM PRODUÇÃO').length;
    const aguardando = ordens.filter(o => o.status === 'AGUARDANDO').length;
    const pausadas = ordens.filter(o => o.status === 'PAUSADO').length;
    const totalMetros = ordens.reduce((sum, o) => sum + o.metros, 0);
    const taxaEntrega = total > 0 ? Math.round((concluidas / total) * 100) : 0;

    return { total, concluidas, emProducao, aguardando, pausadas, totalMetros, taxaEntrega };
  }, [ordens]);

  // Dados de produção por tear
  const productionData = useMemo(() => {
    return teares.map(tear => {
      const ordensDoTear = ordens.filter(o => o.tearAtribuido === tear.id);
      const metrosDoTear = ordensDoTear.reduce((sum, o) => sum + o.metros, 0);
      return {
        name: tear.nome ? tear.nome.substring(0,6) : \`T-\${String(tear.id).padStart(2, '0')}\`,
        planejado: tear.bocas * 500,
        realizado: Math.round(metrosDoTear)
      };
    });
  }, [ordens, teares]);

  // Gráfico de tendência (Mock baseado nos dados atuais para efeito visual)
  const trendData = useMemo(() => {
    return [
      { day: 'Seg', prod: Math.max(0, stats.totalMetros * 0.1) },
      { day: 'Ter', prod: Math.max(0, stats.totalMetros * 0.15) },
      { day: 'Qua', prod: Math.max(0, stats.totalMetros * 0.2) },
      { day: 'Qui', prod: Math.max(0, stats.totalMetros * 0.25) },
      { day: 'Sex', prod: Math.max(0, stats.totalMetros * 0.3) },
    ];
  }, [stats]);

  // Status das máquinas
  const machineStatus = useMemo(() => {
    return teares.map(tear => {
      const ordensDoTear = ordens.filter(o => o.tearAtribuido === tear.id);
      const emProducao = ordensDoTear.filter(o => o.status === 'EM PRODUÇÃO').length;
      const pausadas = ordensDoTear.filter(o => o.status === 'PAUSADO').length;
      const total = ordensDoTear.length;
      const progress = total > 0 ? Math.round((emProducao / total) * 100) : 0;
      const primeiraOrdem = ordensDoTear[0];

      let statusRaw = 'Parado';
      if (emProducao > 0) statusRaw = 'Produzindo';
      else if (pausadas > 0) statusRaw = 'Manutencao';
      else if (total > 0) statusRaw = 'Aguardando';

      return {
        id: tear.nome || \`Tear \${String(tear.id).padStart(2, '0')}\`,
        status: statusRaw,
        product: primeiraOrdem ? \`\${primeiraOrdem.referencia} - \${primeiraOrdem.cliente}\` : 'Sem ordens',
        progress: progress,
        efficiency: emProducao > 0 ? 85 + Math.random() * 15 : 0
      };
    });
  }, [ordens, teares]);

  const idleMachines = machineStatus.filter(m => m.status === 'Parado' || m.status === 'Manutencao');

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500 pb-10">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-3xl font-sans font-bold tracking-tight text-foreground">Visão Geral</h1>
            <p className="text-muted-foreground font-sans text-sm mt-1">
              Painel de controle com indicadores de produção
            </p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" className="rounded-full px-6 shadow-sm">
              Relatório Completo
            </Button>
          </div>
        </div>

        {/* BENTO BOX GRID LAYOUT */}
        <div className="grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-6 auto-rows-min">
          
          {/* Card Gigante - Produção Total (Ocupa 4 colunas em telas grandes) */}
          <Card className="col-span-1 md:col-span-6 lg:col-span-4 row-span-2 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.08)] border-0 bg-gradient-to-br from-[#192E40] to-[#0D0D0D] overflow-hidden relative">
            <div className="absolute -right-10 -top-10 w-40 h-40 bg-[#05F2DB] opacity-10 rounded-full blur-3xl"></div>
            <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-[#11AEBF] opacity-20 rounded-full blur-3xl"></div>
            <CardContent className="p-8 flex flex-col justify-between h-full relative z-10">
              <div>
                <p className="text-[#11AEBF] font-medium text-sm mb-1 uppercase tracking-wider">Metragem Acumulada no Mês</p>
                <div className="text-5xl lg:text-6xl font-black text-white tracking-tighter mt-2">
                  {Math.round(stats.totalMetros).toLocaleString('pt-BR')} <span className="text-2xl text-muted-foreground font-medium">m</span>
                </div>
              </div>
              
              <div className="mt-8">
                <div className="flex justify-between items-end mb-2">
                  <div className="space-y-1">
                    <p className="text-xs text-muted-foreground uppercase tracking-widest">Ordens Entregues</p>
                    <p className="text-2xl font-bold text-[#05F2DB]">{stats.concluidas} <span className="text-sm text-muted-foreground">/ {stats.total}</span></p>
                  </div>
                  <div className="text-right">
                    <div className="inline-flex items-center gap-1 bg-[#05F2DB]/20 text-[#05F2DB] px-2 py-1 rounded-md text-xs font-bold">
                      <TrendingUp className="w-3 h-3" />
                      +{stats.taxaEntrega}%
                    </div>
                  </div>
                </div>
                <Progress 
                  value={stats.taxaEntrega} 
                  className="h-1.5 mt-3 bg-white/10"
                  indicatorClassName="bg-gradient-to-r from-[#11AEBF] to-[#05F2DB]"
                />
              </div>
            </CardContent>
          </Card>

          {/* Cards Menores KPI */}
          <Card className="col-span-1 md:col-span-2 lg:col-span-2 rounded-3xl shadow-[0_4px_20px_rgb(0,0,0,0.05)] border-transparent bg-card hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all">
            <CardContent className="p-6 flex flex-col justify-center h-full">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                  <Activity className="w-5 h-5" />
                </div>
                <span className="text-xs font-medium text-blue-500 bg-blue-500/10 px-2 py-1 rounded-full">Rodando</span>
              </div>
              <p className="text-3xl font-bold text-foreground">{stats.emProducao}</p>
              <p className="text-xs text-muted-foreground mt-1 font-medium">Ordens em produção</p>
            </CardContent>
          </Card>

          <Card className="col-span-1 md:col-span-2 lg:col-span-2 rounded-3xl shadow-[0_4px_20px_rgb(0,0,0,0.05)] border-transparent bg-card hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all">
            <CardContent className="p-6 flex flex-col justify-center h-full">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-2xl bg-yellow-500/10 flex items-center justify-center text-yellow-500">
                  <Clock className="w-5 h-5" />
                </div>
                <span className="text-xs font-medium text-yellow-500 bg-yellow-500/10 px-2 py-1 rounded-full">Fila</span>
              </div>
              <p className="text-3xl font-bold text-foreground">{stats.aguardando}</p>
              <p className="text-xs text-muted-foreground mt-1 font-medium">Aguardando início</p>
            </CardContent>
          </Card>

          <Card className="col-span-1 md:col-span-2 lg:col-span-4 rounded-3xl shadow-[0_4px_20px_rgb(0,0,0,0.05)] border-transparent bg-card hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)] transition-all overflow-hidden flex flex-col">
            <CardHeader className="pb-0 pt-6 px-6">
              <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Tendência de Produção</CardTitle>
            </CardHeader>
            <CardContent className="p-0 flex-1 mt-2">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorProd" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#11AEBF" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#11AEBF" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)' }} />
                  <Area type="monotone" dataKey="prod" stroke="#11AEBF" strokeWidth={3} fillOpacity={1} fill="url(#colorProd)" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Gráfico Minimalista (Realizado vs Planejado) */}
          <Card className="col-span-1 md:col-span-6 lg:col-span-8 rounded-3xl shadow-[0_4px_20px_rgb(0,0,0,0.05)] border-transparent bg-card">
            <CardHeader className="px-8 pt-8 pb-2">
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="text-lg font-bold">Performance das Máquinas</CardTitle>
                  <p className="text-sm text-muted-foreground mt-1">Comparativo de planejamento vs metros realizados</p>
                </div>
                <div className="flex gap-4">
                  <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-[#05F2DB]"></div><span className="text-xs text-muted-foreground">Realizado</span></div>
                  <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-border"></div><span className="text-xs text-muted-foreground">Planejado</span></div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="px-4 pb-8 h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={productionData} margin={{ top: 20, right: 20, left: 0, bottom: 0 }} barSize={20} barGap={4}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="var(--color-border)" opacity={0.4} />
                  <XAxis dataKey="name" stroke="var(--color-muted-foreground)" fontSize={11} tickLine={false} axisLine={false} dy={10} />
                  <YAxis stroke="var(--color-muted-foreground)" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(val) => \`\${val/1000}k\`} />
                  <Tooltip
                    cursor={{fill: 'var(--color-secondary)', opacity: 0.4}}
                    contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 20px rgba(0,0,0,0.1)', fontWeight: 'bold' }}
                  />
                  <Bar dataKey="planejado" name="Planejado" fill="var(--color-border)" radius={[4, 4, 4, 4]} />
                  <Bar dataKey="realizado" name="Realizado" fill="#05F2DB" radius={[4, 4, 4, 4]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Máquinas Ociosas/Manutenção */}
          <Card className="col-span-1 md:col-span-6 lg:col-span-4 rounded-3xl shadow-[0_4px_20px_rgb(0,0,0,0.05)] border-transparent bg-card flex flex-col">
            <CardHeader className="px-8 pt-8 pb-4">
              <CardTitle className="text-lg font-bold flex items-center justify-between">
                <span>Atenção Sugerida</span>
                {idleMachines.length > 0 && (
                  <span className="bg-red-500/10 text-red-500 px-2 py-0.5 rounded-full text-xs animate-pulse">
                    {idleMachines.length} Máquina(s)
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="px-8 pb-8 flex-1 overflow-y-auto max-h-[280px]">
              {idleMachines.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center opacity-70">
                  <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mb-4 text-green-500">
                    <CheckCircle className="w-8 h-8" />
                  </div>
                  <p className="font-medium text-foreground">Tudo em Operação</p>
                  <p className="text-xs text-muted-foreground mt-1">Nenhuma máquina parada ou ociosa no momento.</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {idleMachines.map((m, i) => (
                    <div key={i} className="flex items-center gap-4 p-4 rounded-2xl bg-secondary/50 border border-border/50">
                      <div className={\`w-10 h-10 rounded-full flex items-center justify-center shrink-0 \${m.status === 'Manutencao' ? 'bg-red-500/10 text-red-500' : 'bg-yellow-500/10 text-yellow-500'}\`}>
                        {m.status === 'Manutencao' ? <AlertTriangle className="w-5 h-5" /> : <PauseCircle className="w-5 h-5" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-foreground truncate">{m.id}</p>
                        <p className="text-xs text-muted-foreground mt-0.5 truncate">{m.status === 'Manutencao' ? 'Em Manutenção' : 'Ociosa / Parada'}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

        </div>
      </div>
    </DashboardLayout>
  );
}
`;
fs.writeFileSync('client/src/pages/Dashboard.tsx', content);
