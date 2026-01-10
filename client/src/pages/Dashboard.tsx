import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertTriangle, CheckCircle, Clock, Factory, TrendingUp } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useOrdens } from "@/contexts/OrdensContext";
import { getTodosTeares } from "@/data/teares";
import { useMemo } from "react";
import DashboardLayout from "@/components/DashboardLayout";

export default function Dashboard() {
  const { ordens } = useOrdens();
  const teares = getTodosTeares();
  
  // Calcular dados dinâmicos
  const stats = useMemo(() => {
    const total = ordens.length;
    const concluidas = ordens.filter(o => o.status === 'CONCLUÍDO').length;
    const emProducao = ordens.filter(o => o.status === 'EM PRODUÇÃO').length;
    const aguardando = ordens.filter(o => o.status === 'AGUARDANDO').length;
    const totalMetros = ordens.reduce((sum, o) => sum + o.metros, 0);
    const taxaEntrega = total > 0 ? Math.round((concluidas / total) * 100) : 0;
    
    return { total, concluidas, emProducao, aguardando, totalMetros, taxaEntrega };
  }, [ordens]);
  
  // Dados de produção por tear
  const productionData = useMemo(() => {
    return teares.map(tear => {
      const ordensDoTear = ordens.filter(o => o.tearAtribuido === tear.id);
      const metrosDoTear = ordensDoTear.reduce((sum, o) => sum + o.metros, 0);
      return {
        name: `TEAR-${tear.numero}`,
        planejado: tear.bocas * 500,
        realizado: Math.round(metrosDoTear)
      };
    });
  }, [ordens, teares]);
  
  // Status das máquinas
  const machineStatus = useMemo(() => {
    return teares.map(tear => {
      const ordensDoTear = ordens.filter(o => o.tearAtribuido === tear.id);
      const emProducao = ordensDoTear.filter(o => o.status === 'EM PRODUÇÃO').length;
      const total = ordensDoTear.length;
      const progress = total > 0 ? Math.round((emProducao / total) * 100) : 0;
      const primeiraOrdem = ordensDoTear[0];
      
      return {
        id: `TEAR-${tear.numero}`,
        status: emProducao > 0 ? 'Produzindo' : total > 0 ? 'Aguardando' : 'Parado',
        product: primeiraOrdem ? `${primeiraOrdem.referencia} - ${primeiraOrdem.cliente}` : 'Sem ordens',
        progress: progress,
        efficiency: emProducao > 0 ? 85 + Math.random() * 15 : 0
      };
    });
  }, [ordens, teares]);
  
  const kpiData = [
    { title: "Total de Ordens", value: stats.total.toString(), target: "Em Sistema", status: "info", icon: Factory },
    { title: "Em Produção", value: stats.emProducao.toString(), target: `${stats.aguardando} aguardando`, status: "success", icon: TrendingUp },
    { title: "Concluídas", value: stats.concluidas.toString(), target: `${stats.taxaEntrega}% taxa`, status: "success", icon: CheckCircle },
    { title: "Total Metros", value: `${Math.round(stats.totalMetros)}m`, target: "Produção", status: "info", icon: Clock },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b-2 border-border pb-6">
          <div>
            <h1 className="text-3xl font-mono font-bold tracking-tight">DASHBOARD PCP</h1>
            <p className="text-muted-foreground font-mono text-sm mt-1">
              VISÃO GERAL DA PRODUÇÃO EM TEMPO REAL
            </p>
          </div>
          <div className="flex gap-3">
            <Button variant="outline" className="font-mono border-2 border-border">
              Exportar Relatório
            </Button>
            <Button className="brutalist-btn">
              Nova Ordem
            </Button>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {kpiData.map((kpi, index) => (
            <Card key={index} className="brutalist-card relative overflow-hidden">
              <div className={`absolute top-0 right-0 w-16 h-16 -mr-8 -mt-8 rotate-45 ${
                kpi.status === 'success' ? 'bg-green-500' : 
                kpi.status === 'info' ? 'bg-blue-500' : 'bg-red-500'
              }`} />
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-mono font-medium text-muted-foreground">
                  {kpi.title.toUpperCase()}
                </CardTitle>
                <kpi.icon className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-mono font-bold">{kpi.value}</div>
                <p className="text-xs font-mono text-muted-foreground mt-1">
                  {kpi.target}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Main Charts Area */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Production Chart */}
          <Card className="brutalist-card lg:col-span-2">
            <CardHeader>
              <CardTitle className="font-mono flex items-center gap-2">
                <TrendingUp className="h-5 w-5" />
                PRODUÇÃO: PLANEJADO vs REALIZADO
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={productionData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.3} />
                    <XAxis dataKey="name" stroke="var(--color-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                    <YAxis stroke="var(--color-foreground)" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `${value}m`} />
                    <Tooltip 
                      contentStyle={{ 
                        backgroundColor: 'var(--color-card)', 
                        border: '2px solid var(--color-border)',
                        borderRadius: '0px',
                        fontFamily: 'var(--font-mono)'
                      }}
                    />
                    <Legend wrapperStyle={{ fontFamily: 'var(--font-mono)', paddingTop: '20px' }} />
                    <Bar dataKey="planejado" name="Planejado" fill="var(--color-muted-foreground)" radius={[0, 0, 0, 0]} />
                    <Bar dataKey="realizado" name="Realizado" fill="var(--color-primary)" radius={[0, 0, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Machine Status List */}
          <Card className="brutalist-card">
            <CardHeader>
              <CardTitle className="font-mono flex items-center gap-2">
                <Factory className="h-5 w-5" />
                STATUS MÁQUINAS
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-6">
                {machineStatus.map((machine) => (
                  <div key={machine.id} className="space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-mono font-bold text-sm">{machine.id}</span>
                      <span className={`text-xs font-mono px-2 py-0.5 border border-border ${
                        machine.status === 'Produzindo' ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-100' :
                        machine.status === 'Parado' ? 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-100' :
                        'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-100'
                      }`}>
                        {machine.status.toUpperCase()}
                      </span>
                    </div>
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span className="truncate">{machine.product}</span>
                      <span>Eficiência: {Math.round(machine.efficiency)}%</span>
                    </div>
                    <Progress value={machine.progress} className="h-2 rounded-none border border-border bg-secondary [&>div]:bg-primary" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Status Summary */}
        <Card className="brutalist-card">
          <CardHeader>
            <CardTitle className="font-mono">RESUMO DE STATUS</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-4 border border-border">
                <div className="text-2xl font-mono font-bold text-green-600">{stats.concluidas}</div>
                <div className="text-xs font-mono text-muted-foreground mt-1">CONCLUÍDAS</div>
              </div>
              <div className="text-center p-4 border border-border">
                <div className="text-2xl font-mono font-bold text-blue-600">{stats.emProducao}</div>
                <div className="text-xs font-mono text-muted-foreground mt-1">EM PRODUÇÃO</div>
              </div>
              <div className="text-center p-4 border border-border">
                <div className="text-2xl font-mono font-bold text-yellow-600">{stats.aguardando}</div>
                <div className="text-xs font-mono text-muted-foreground mt-1">AGUARDANDO</div>
              </div>
              <div className="text-center p-4 border border-border">
                <div className="text-2xl font-mono font-bold text-purple-600">{stats.total}</div>
                <div className="text-xs font-mono text-muted-foreground mt-1">TOTAL</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
