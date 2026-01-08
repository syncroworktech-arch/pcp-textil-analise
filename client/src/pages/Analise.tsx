import DashboardLayout from "@/components/DashboardLayout";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertCircle, CheckCircle2, FileText, Search, XCircle } from "lucide-react";

export default function Analise() {
  return (
    <DashboardLayout>
      <div className="space-y-8 animate-in fade-in duration-500">
        <div className="border-b-2 border-border pb-6">
          <h1 className="text-3xl font-mono font-bold tracking-tight">ANÁLISE TÉCNICA</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">
            DIAGNÓSTICO DA PLANILHA ATUAL E OPORTUNIDADES DE MELHORIA
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Coluna Principal - Relatório */}
          <div className="lg:col-span-2 space-y-8">
            <Card className="brutalist-card">
              <CardHeader>
                <CardTitle className="font-mono flex items-center gap-2">
                  <Search className="h-5 w-5" />
                  DIAGNÓSTICO INICIAL
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <p className="text-muted-foreground">
                  A análise da planilha "PROGRAMAÇÃODAPRODUÇÃO.docx" revelou uma estrutura básica funcional, mas com limitações críticas para o escalonamento e controle preciso da produção têxtil moderna.
                </p>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                  <Alert className="border-2 border-red-200 bg-red-50 dark:bg-red-900/20 dark:border-red-900">
                    <XCircle className="h-4 w-4 text-red-600 dark:text-red-400" />
                    <AlertTitle className="font-mono font-bold text-red-800 dark:text-red-300">PONTOS CRÍTICOS</AlertTitle>
                    <AlertDescription className="text-red-700 dark:text-red-400 text-xs font-mono mt-2">
                      <ul className="list-disc pl-4 space-y-1">
                        <li>Ausência de indicadores de performance (KPIs)</li>
                        <li>Falta de controle visual de status</li>
                        <li>Rastreabilidade limitada (sem lote/operador)</li>
                        <li>Cálculo manual de datas e prazos</li>
                      </ul>
                    </AlertDescription>
                  </Alert>

                  <Alert className="border-2 border-green-200 bg-green-50 dark:bg-green-900/20 dark:border-green-900">
                    <CheckCircle2 className="h-4 w-4 text-green-600 dark:text-green-400" />
                    <AlertTitle className="font-mono font-bold text-green-800 dark:text-green-300">PONTOS FORTES</AlertTitle>
                    <AlertDescription className="text-green-700 dark:text-green-400 text-xs font-mono mt-2">
                      <ul className="list-disc pl-4 space-y-1">
                        <li>Estrutura lógica por máquina</li>
                        <li>Informações essenciais de produto presentes</li>
                        <li>Identificação clara de clientes</li>
                        <li>Datas de entrega definidas</li>
                      </ul>
                    </AlertDescription>
                  </Alert>
                </div>
              </CardContent>
            </Card>

            <Card className="brutalist-card">
              <CardHeader>
                <CardTitle className="font-mono flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  DETALHAMENTO DAS MELHORIAS PROPOSTAS
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Accordion type="single" collapsible className="w-full">
                  <AccordionItem value="item-1" className="border-b-2 border-border">
                    <AccordionTrigger className="font-mono font-bold hover:no-underline hover:bg-secondary px-4">
                      1. CONTROLE DE STATUS E PRIORIDADE
                    </AccordionTrigger>
                    <AccordionContent className="px-4 py-4 bg-secondary/20 font-mono text-sm">
                      <p className="mb-2">Adição de colunas para gestão visual do fluxo:</p>
                      <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                        <li><strong>Status:</strong> Em montagem / Em produção / Concluído / Atrasado</li>
                        <li><strong>Prioridade:</strong> Alta / Média / Baixa (com formatação condicional)</li>
                        <li><strong>% Concluído:</strong> Barra de progresso visual para cada OP</li>
                      </ul>
                    </AccordionContent>
                  </AccordionItem>
                  
                  <AccordionItem value="item-2" className="border-b-2 border-border">
                    <AccordionTrigger className="font-mono font-bold hover:no-underline hover:bg-secondary px-4">
                      2. TEMPOS E EFICIÊNCIA (OEE)
                    </AccordionTrigger>
                    <AccordionContent className="px-4 py-4 bg-secondary/20 font-mono text-sm">
                      <p className="mb-2">Métricas para cálculo automático de eficiência:</p>
                      <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                        <li><strong>Tempo de Setup:</strong> Monitoramento de paradas para troca</li>
                        <li><strong>Tempo Estimado vs Real:</strong> Comparativo automático</li>
                        <li><strong>Lead Time:</strong> Cálculo do tempo total do pedido à entrega</li>
                      </ul>
                    </AccordionContent>
                  </AccordionItem>

                  <AccordionItem value="item-3" className="border-b-2 border-border">
                    <AccordionTrigger className="font-mono font-bold hover:no-underline hover:bg-secondary px-4">
                      3. RASTREABILIDADE E QUALIDADE
                    </AccordionTrigger>
                    <AccordionContent className="px-4 py-4 bg-secondary/20 font-mono text-sm">
                      <p className="mb-2">Controle total sobre materiais e responsáveis:</p>
                      <ul className="list-disc pl-4 space-y-1 text-muted-foreground">
                        <li><strong>Lote de Matéria-Prima:</strong> Rastreio em caso de defeitos</li>
                        <li><strong>Responsável/Operador:</strong> Identificação de quem executou</li>
                        <li><strong>Taxa de Defeitos:</strong> Percentual de perda por OP</li>
                      </ul>
                    </AccordionContent>
                  </AccordionItem>
                </Accordion>
              </CardContent>
            </Card>
          </div>

          {/* Coluna Lateral - Resumo */}
          <div className="space-y-6">
            <Card className="brutalist-card bg-primary text-primary-foreground border-primary">
              <CardHeader>
                <CardTitle className="font-mono text-lg">IMPACTO ESTIMADO</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <div className="text-4xl font-mono font-bold mb-1">-30%</div>
                  <div className="text-xs font-mono uppercase opacity-80">Tempo de Planejamento</div>
                </div>
                <div>
                  <div className="text-4xl font-mono font-bold mb-1">+15%</div>
                  <div className="text-xs font-mono uppercase opacity-80">Utilização de Máquinas</div>
                </div>
                <div>
                  <div className="text-4xl font-mono font-bold mb-1">-40%</div>
                  <div className="text-xs font-mono uppercase opacity-80">Atrasos de Entrega</div>
                </div>
              </CardContent>
            </Card>

            <Card className="brutalist-card">
              <CardHeader>
                <CardTitle className="font-mono text-sm flex items-center gap-2">
                  <AlertCircle className="h-4 w-4" />
                  RECOMENDAÇÃO IMEDIATA
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground mb-4">
                  Sugerimos a migração imediata para o novo modelo de planilha para iniciar a coleta de dados históricos.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Badge variant="outline" className="font-mono rounded-none border-border">Lean Manufacturing</Badge>
                  <Badge variant="outline" className="font-mono rounded-none border-border">Six Sigma</Badge>
                  <Badge variant="outline" className="font-mono rounded-none border-border">PDCA</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
