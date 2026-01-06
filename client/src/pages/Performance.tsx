import DashboardLayout from "@/components/DashboardLayout";
import PerformanceFilters from "@/components/PerformanceFilters";
import PerformanceStats from "@/components/PerformanceStats";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { usePerformanceFilters } from "@/hooks/usePerformanceFilters";
import { BarChart3, TrendingDown, TrendingUp } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export default function Performance() {
  const {
    filters,
    updateFilters,
    toggleMachine,
    selectAllMachines,
    clearMachines,
    machines,
    getAggregatedStats,
    getDataByMachine,
    getTimeSeriesData,
  } = usePerformanceFilters();

  const stats = getAggregatedStats();
  const timeSeriesData = getTimeSeriesData();
  const machineData = getDataByMachine();

  const handleDateChange = (field: 'startDate' | 'endDate', value: string) => {
    updateFilters({ [field]: value });
  };

  return (
    <DashboardLayout>
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="border-b-2 border-border pb-6">
          <h1 className="text-3xl font-mono font-bold tracking-tight">ANÁLISE DE PERFORMANCE</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">
            DETALHAMENTO POR MÁQUINA E PERÍODO
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Filtros - Coluna Lateral */}
          <div className="lg:col-span-1">
            <PerformanceFilters
              machines={machines}
              filters={filters}
              onMachineToggle={toggleMachine}
              onSelectAll={selectAllMachines}
              onClearAll={clearMachines}
              onDateChange={handleDateChange}
            />
          </div>

          {/* Conteúdo Principal */}
          <div className="lg:col-span-3 space-y-8">
            {/* Estatísticas Agregadas */}
            <div>
              <h2 className="font-mono font-bold text-lg mb-4 flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                INDICADORES CONSOLIDADOS
              </h2>
              <PerformanceStats
                avgEfficiency={stats.avgEfficiency}
                avgOEE={stats.avgOEE}
                avgDefectRate={stats.avgDefectRate}
                totalProduction={stats.totalProduction}
                avgSetupTime={stats.avgSetupTime}
                avgDowntime={stats.avgDowntime}
              />
            </div>

            {/* Gráficos Detalhados */}
            <Tabs defaultValue="timeline" className="w-full">
              <TabsList className="w-full justify-start rounded-none border-b-2 border-border bg-transparent p-0 h-auto flex-wrap">
                <TabsTrigger
                  value="timeline"
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none font-mono font-bold px-6 py-3"
                >
                  SÉRIE TEMPORAL
                </TabsTrigger>
                <TabsTrigger
                  value="machines"
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none font-mono font-bold px-6 py-3"
                >
                  POR MÁQUINA
                </TabsTrigger>
                <TabsTrigger
                  value="comparison"
                  className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none font-mono font-bold px-6 py-3"
                >
                  COMPARATIVO
                </TabsTrigger>
              </TabsList>

              {/* Série Temporal */}
              <TabsContent value="timeline" className="pt-6">
                <Card className="brutalist-card">
                  <CardHeader>
                    <CardTitle className="font-mono flex items-center gap-2">
                      <TrendingUp className="h-5 w-5" />
                      EVOLUÇÃO DE OEE AO LONGO DO PERÍODO
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[350px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={timeSeriesData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.3} />
                          <XAxis
                            dataKey="date"
                            stroke="var(--color-foreground)"
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                            tickFormatter={(date) => new Date(date).toLocaleDateString('pt-BR', { month: 'short', day: 'numeric' })}
                          />
                          <YAxis stroke="var(--color-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'var(--color-card)',
                              border: '2px solid var(--color-border)',
                              borderRadius: '0px',
                              fontFamily: 'var(--font-mono)',
                            }}
                            formatter={(value: number) => value.toFixed(1)}
                          />
                          <Legend wrapperStyle={{ fontFamily: 'var(--font-mono)', paddingTop: '20px' }} />
                          <Line
                            type="monotone"
                            dataKey="avgOEE"
                            name="OEE"
                            stroke="var(--color-primary)"
                            strokeWidth={3}
                            dot={false}
                            isAnimationActive={false}
                          />
                          <Line
                            type="monotone"
                            dataKey="avgEfficiency"
                            name="Eficiência"
                            stroke="var(--color-accent)"
                            strokeWidth={2}
                            dot={false}
                            isAnimationActive={false}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                <Card className="brutalist-card mt-6">
                  <CardHeader>
                    <CardTitle className="font-mono flex items-center gap-2">
                      <TrendingDown className="h-5 w-5" />
                      TAXA DE DEFEITOS E TEMPO PARADO
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[350px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={timeSeriesData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.3} />
                          <XAxis
                            dataKey="date"
                            stroke="var(--color-foreground)"
                            fontSize={12}
                            tickLine={false}
                            axisLine={false}
                            tickFormatter={(date) => new Date(date).toLocaleDateString('pt-BR', { month: 'short', day: 'numeric' })}
                          />
                          <YAxis stroke="var(--color-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'var(--color-card)',
                              border: '2px solid var(--color-border)',
                              borderRadius: '0px',
                              fontFamily: 'var(--font-mono)',
                            }}
                            formatter={(value: number) => value.toFixed(2)}
                          />
                          <Legend wrapperStyle={{ fontFamily: 'var(--font-mono)', paddingTop: '20px' }} />
                          <Bar dataKey="avgDefectRate" name="Taxa Defeitos (%)" fill="var(--color-destructive)" radius={[0, 0, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>

              {/* Por Máquina */}
              <TabsContent value="machines" className="pt-6 space-y-6">
                {Object.entries(machineData).map(([machine, data]) => {
                  const machineStats = {
                    avgOEE: data.reduce((sum, d) => sum + d.oee, 0) / data.length,
                    avgEfficiency: data.reduce((sum, d) => sum + d.efficiency, 0) / data.length,
                    avgDefectRate: data.reduce((sum, d) => sum + d.defectRate, 0) / data.length,
                    totalProduction: data.reduce((sum, d) => sum + d.production, 0),
                  };

                  return (
                    <Card key={machine} className="brutalist-card">
                      <CardHeader>
                        <CardTitle className="font-mono text-lg flex items-center justify-between">
                          <span>{machine}</span>
                          <span className="text-sm text-muted-foreground">OEE: {machineStats.avgOEE.toFixed(1)}%</span>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                          <div className="border border-border p-3 bg-secondary/20">
                            <div className="text-xs font-mono text-muted-foreground">OEE</div>
                            <div className="text-2xl font-mono font-bold">{machineStats.avgOEE.toFixed(1)}%</div>
                          </div>
                          <div className="border border-border p-3 bg-secondary/20">
                            <div className="text-xs font-mono text-muted-foreground">EFICIÊNCIA</div>
                            <div className="text-2xl font-mono font-bold">{machineStats.avgEfficiency.toFixed(1)}%</div>
                          </div>
                          <div className="border border-border p-3 bg-secondary/20">
                            <div className="text-xs font-mono text-muted-foreground">DEFEITOS</div>
                            <div className="text-2xl font-mono font-bold">{machineStats.avgDefectRate.toFixed(2)}%</div>
                          </div>
                          <div className="border border-border p-3 bg-secondary/20">
                            <div className="text-xs font-mono text-muted-foreground">PRODUÇÃO</div>
                            <div className="text-2xl font-mono font-bold">{(machineStats.totalProduction / 1000).toFixed(1)}k</div>
                          </div>
                        </div>

                        <div className="h-[200px] w-full">
                          <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={data} margin={{ top: 10, right: 20, left: 20, bottom: 5 }}>
                              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.3} />
                              <XAxis
                                dataKey="date"
                                stroke="var(--color-foreground)"
                                fontSize={10}
                                tickLine={false}
                                axisLine={false}
                                tickFormatter={(date) => new Date(date).toLocaleDateString('pt-BR', { month: 'short', day: 'numeric' })}
                              />
                              <YAxis stroke="var(--color-foreground)" fontSize={10} tickLine={false} axisLine={false} />
                              <Tooltip
                                contentStyle={{
                                  backgroundColor: 'var(--color-card)',
                                  border: '2px solid var(--color-border)',
                                  borderRadius: '0px',
                                  fontFamily: 'var(--font-mono)',
                                  fontSize: '11px',
                                }}
                              />
                              <Line
                                type="monotone"
                                dataKey="oee"
                                stroke="var(--color-primary)"
                                strokeWidth={2}
                                dot={false}
                                isAnimationActive={false}
                              />
                            </LineChart>
                          </ResponsiveContainer>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </TabsContent>

              {/* Comparativo */}
              <TabsContent value="comparison" className="pt-6">
                <Card className="brutalist-card">
                  <CardHeader>
                    <CardTitle className="font-mono flex items-center gap-2">
                      <BarChart3 className="h-5 w-5" />
                      COMPARATIVO DE MÁQUINAS - OEE MÉDIO
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="h-[350px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={Object.entries(machineData).map(([machine, data]) => ({
                            machine,
                            oee: data.reduce((sum, d) => sum + d.oee, 0) / data.length,
                            efficiency: data.reduce((sum, d) => sum + d.efficiency, 0) / data.length,
                            defectRate: data.reduce((sum, d) => sum + d.defectRate, 0) / data.length,
                          }))}
                          margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" opacity={0.3} />
                          <XAxis dataKey="machine" stroke="var(--color-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                          <YAxis stroke="var(--color-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'var(--color-card)',
                              border: '2px solid var(--color-border)',
                              borderRadius: '0px',
                              fontFamily: 'var(--font-mono)',
                            }}
                            formatter={(value: number) => value.toFixed(1)}
                          />
                          <Legend wrapperStyle={{ fontFamily: 'var(--font-mono)', paddingTop: '20px' }} />
                          <Bar dataKey="oee" name="OEE" fill="var(--color-primary)" radius={[0, 0, 0, 0]} />
                          <Bar dataKey="efficiency" name="Eficiência" fill="var(--color-accent)" radius={[0, 0, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
