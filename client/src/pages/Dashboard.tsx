import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertTriangle, CheckCircle, Clock, Factory, TrendingUp } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

// Dados simulados para o dashboard
const productionData = [
  { name: 'Seg', planejado: 4000, realizado: 3800 },
  { name: 'Ter', planejado: 4200, realizado: 4100 },
  { name: 'Qua', planejado: 4000, realizado: 4300 },
  { name: 'Qui', planejado: 4500, realizado: 4200 },
  { name: 'Sex', planejado: 4300, realizado: 4400 },
  { name: 'Sáb', planejado: 3000, realizado: 2800 },
];

const machineStatus = [
  { id: 'TEAR-01', status: 'Produzindo', product: 'Elástico 30mm', progress: 75, efficiency: 92 },
  { id: 'TEAR-02', status: 'Parado', product: 'Manutenção', progress: 0, efficiency: 0 },
  { id: 'TEAR-03', status: 'Produzindo', product: 'Fita 15mm', progress: 45, efficiency: 88 },
  { id: 'TEAR-04', status: 'Setup', product: 'Troca de Artigo', progress: 20, efficiency: 0 },
  { id: 'TEAR-05', status: 'Produzindo', product: 'Elástico 40mm', progress: 90, efficiency: 95 },
  { id: 'TEAR-06', status: 'Produzindo', product: 'Viés 20mm', progress: 60, efficiency: 85 },
];

const kpiData = [
  { title: "OEE Global", value: "82%", target: "85%", status: "warning", icon: Factory },
  { title: "Entregas no Prazo", value: "94%", target: "95%", status: "success", icon: CheckCircle },
  { title: "Lead Time Médio", value: "12 dias", target: "15 dias", status: "success", icon: Clock },
  { title: "Taxa de Defeitos", value: "3.2%", target: "<3%", status: "danger", icon: AlertTriangle },
];

export default function Dashboard() {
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
                kpi.status === 'warning' ? 'bg-yellow-500' : 'bg-red-500'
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
                  Meta: <span className="font-bold">{kpi.target}</span>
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
                      <span>{machine.product}</span>
                      <span>Eficiência: {machine.efficiency}%</span>
                    </div>
                    <Progress value={machine.progress} className="h-2 rounded-none border border-border bg-secondary [&>div]:bg-primary" />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Detailed Analysis Tabs */}
        <Tabs defaultValue="gantt" className="w-full">
          <TabsList className="w-full justify-start rounded-none border-b-2 border-border bg-transparent p-0 h-auto">
            <TabsTrigger 
              value="gantt" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none font-mono font-bold px-6 py-3"
            >
              GANTT VISUAL
            </TabsTrigger>
            <TabsTrigger 
              value="orders" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none font-mono font-bold px-6 py-3"
            >
              ORDENS EM ABERTO
            </TabsTrigger>
            <TabsTrigger 
              value="materials" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none font-mono font-bold px-6 py-3"
            >
              MATERIAIS
            </TabsTrigger>
          </TabsList>
          
          <TabsContent value="gantt" className="pt-6">
            <Card className="brutalist-card">
              <CardContent className="p-6">
                <div className="flex items-center justify-center h-64 bg-secondary/30 border border-dashed border-border">
                  <div className="text-center">
                    <p className="font-mono text-muted-foreground mb-2">VISUALIZAÇÃO GANTT INTERATIVA</p>
                    <p className="text-xs text-muted-foreground max-w-md">
                      Esta área exibirá o cronograma de produção interativo, permitindo arrastar e soltar ordens para reprogramação.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          
          <TabsContent value="orders" className="pt-6">
            <Card className="brutalist-card">
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm text-left">
                    <thead className="text-xs uppercase bg-secondary font-mono border-b-2 border-border">
                      <tr>
                        <th className="px-6 py-3">OP</th>
                        <th className="px-6 py-3">Cliente</th>
                        <th className="px-6 py-3">Produto</th>
                        <th className="px-6 py-3">Entrega</th>
                        <th className="px-6 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="font-mono">
                      <tr className="bg-card border-b border-border hover:bg-secondary/50">
                        <td className="px-6 py-4 font-bold">14960</td>
                        <td className="px-6 py-4">USAFLEX</td>
                        <td className="px-6 py-4">Elástico 30mm</td>
                        <td className="px-6 py-4">12/01/2026</td>
                        <td className="px-6 py-4"><span className="text-green-600 font-bold">CONCLUÍDO</span></td>
                      </tr>
                      <tr className="bg-card border-b border-border hover:bg-secondary/50">
                        <td className="px-6 py-4 font-bold">14958</td>
                        <td className="px-6 py-4">USAFLEX</td>
                        <td className="px-6 py-4">Elástico 30mm Preto</td>
                        <td className="px-6 py-4">12/01/2026</td>
                        <td className="px-6 py-4"><span className="text-red-600 font-bold">ATRASADO</span></td>
                      </tr>
                      <tr className="bg-card border-b border-border hover:bg-secondary/50">
                        <td className="px-6 py-4 font-bold">14863</td>
                        <td className="px-6 py-4">BEIRA RIO</td>
                        <td className="px-6 py-4">Elástico 9mm</td>
                        <td className="px-6 py-4">05/12/2025</td>
                        <td className="px-6 py-4"><span className="text-blue-600 font-bold">EM PRODUÇÃO</span></td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
