import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BookOpen, Cog, LineChart, Users } from "lucide-react";

export default function Praticas() {
  return (
    <DashboardLayout>
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="border-b-2 border-border pb-6">
          <h1 className="text-3xl font-mono font-bold tracking-tight">MELHORES PRÁTICAS</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">
            METODOLOGIAS E CONCEITOS PARA EXCELÊNCIA NO PCP TÊXTIL
          </p>
        </div>

        <Tabs defaultValue="lean" className="w-full">
          <TabsList className="w-full justify-start rounded-none border-b-2 border-border bg-transparent p-0 h-auto flex-wrap">
            <TabsTrigger 
              value="lean" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none font-mono font-bold px-6 py-3"
            >
              LEAN MANUFACTURING
            </TabsTrigger>
            <TabsTrigger 
              value="kpis" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none font-mono font-bold px-6 py-3"
            >
              INDICADORES (KPIs)
            </TabsTrigger>
            <TabsTrigger 
              value="rotina" 
              className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none font-mono font-bold px-6 py-3"
            >
              ROTINA DE GESTÃO
            </TabsTrigger>
          </TabsList>

          <TabsContent value="lean" className="pt-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="brutalist-card">
                <CardHeader>
                  <CardTitle className="font-mono flex items-center gap-2">
                    <Cog className="h-5 w-5" />
                    REDUÇÃO DE DESPERDÍCIOS
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground space-y-4">
                  <p>
                    No contexto têxtil, o Lean foca na eliminação dos 8 desperdícios, com destaque para:
                  </p>
                  <ul className="list-disc pl-4 space-y-2">
                    <li><strong>Superprodução:</strong> Produzir mais ou antes do necessário.</li>
                    <li><strong>Espera:</strong> Máquinas paradas aguardando material ou setup.</li>
                    <li><strong>Defeitos:</strong> Perda de matéria-prima e retrabalho.</li>
                    <li><strong>Estoque:</strong> Material parado que esconde problemas.</li>
                  </ul>
                </CardContent>
              </Card>

              <Card className="brutalist-card">
                <CardHeader>
                  <CardTitle className="font-mono flex items-center gap-2">
                    <Users className="h-5 w-5" />
                    FLUXO CONTÍNUO
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-muted-foreground space-y-4">
                  <p>
                    O objetivo é fazer o produto fluir sem interrupções entre os processos (fiação, tecelagem, acabamento).
                  </p>
                  <div className="bg-secondary p-4 border border-border font-mono text-xs">
                    <p className="font-bold mb-2">DICA PRÁTICA:</p>
                    <p>Reduza o tamanho dos lotes para aumentar a flexibilidade e diminuir o lead time, permitindo respostas mais rápidas às mudanças de demanda.</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="kpis" className="pt-8 space-y-6">
            <Card className="brutalist-card">
              <CardHeader>
                <CardTitle className="font-mono flex items-center gap-2">
                  <LineChart className="h-5 w-5" />
                  OEE (OVERALL EQUIPMENT EFFECTIVENESS)
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <p className="text-muted-foreground">
                  O indicador padrão ouro para medir a eficiência produtiva. É composto por três fatores:
                </p>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="border-2 border-border p-4 bg-secondary/20">
                    <h3 className="font-mono font-bold mb-2 text-primary">DISPONIBILIDADE</h3>
                    <p className="text-xs text-muted-foreground mb-2">Tempo produzindo vs Tempo disponível</p>
                    <div className="text-xs font-mono bg-background p-2 border border-border">
                      Perdas: Quebras, Setup, Ajustes
                    </div>
                  </div>
                  
                  <div className="border-2 border-border p-4 bg-secondary/20">
                    <h3 className="font-mono font-bold mb-2 text-primary">PERFORMANCE</h3>
                    <p className="text-xs text-muted-foreground mb-2">Velocidade real vs Velocidade nominal</p>
                    <div className="text-xs font-mono bg-background p-2 border border-border">
                      Perdas: Pequenas paradas, Velocidade reduzida
                    </div>
                  </div>
                  
                  <div className="border-2 border-border p-4 bg-secondary/20">
                    <h3 className="font-mono font-bold mb-2 text-primary">QUALIDADE</h3>
                    <p className="text-xs text-muted-foreground mb-2">Produtos bons vs Total produzido</p>
                    <div className="text-xs font-mono bg-background p-2 border border-border">
                      Perdas: Refugo, Retrabalho
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="rotina" className="pt-8 space-y-6">
            <Card className="brutalist-card">
              <CardHeader>
                <CardTitle className="font-mono flex items-center gap-2">
                  <BookOpen className="h-5 w-5" />
                  RITUAL DE GESTÃO DIÁRIA
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="flex gap-4 items-start">
                    <div className="w-16 font-mono font-bold text-primary pt-1">08:00</div>
                    <div>
                      <h3 className="font-bold font-mono">Reunião de Bom Dia (DDS)</h3>
                      <p className="text-sm text-muted-foreground">15 min em pé no chão de fábrica. Revisão dos resultados de ontem e prioridades de hoje.</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-4 items-start">
                    <div className="w-16 font-mono font-bold text-primary pt-1">14:00</div>
                    <div>
                      <h3 className="font-bold font-mono">Checagem de Programação</h3>
                      <p className="text-sm text-muted-foreground">Verificação do avanço das OPs. Ajustes na programação do dia seguinte se necessário.</p>
                    </div>
                  </div>
                  
                  <div className="flex gap-4 items-start">
                    <div className="w-16 font-mono font-bold text-primary pt-1">17:00</div>
                    <div>
                      <h3 className="font-bold font-mono">Fechamento de Turno</h3>
                      <p className="text-sm text-muted-foreground">Registro de ocorrências e passagem de bastão para o próximo turno.</p>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
