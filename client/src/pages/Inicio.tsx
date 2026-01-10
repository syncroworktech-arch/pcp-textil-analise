import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Zap, BarChart3, Clock, Users, Cpu, TrendingUp, Lock, Smartphone } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";

export default function Inicio() {
  return (
    <DashboardLayout>
      <div className="space-y-16 animate-in fade-in duration-500">
        {/* Hero Section - Premium */}
        <div className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-primary/20 via-transparent to-primary/10 pointer-events-none" />
          <div className="relative border-2 border-border bg-card p-16 md:p-24 rounded-none">
            <div className="max-w-4xl mx-auto text-center space-y-8">
              <div className="space-y-4">
                <div className="inline-block border-2 border-primary px-4 py-2 rounded-none font-mono text-sm font-bold text-primary">
                  SOLUÇÃO INTELIGENTE DE PCP
                </div>
                <h1 className="text-5xl md:text-6xl font-mono font-bold tracking-tight leading-tight">
                  Revolucione sua Produção Têxtil
                </h1>
                <p className="text-xl font-mono text-muted-foreground max-w-2xl mx-auto leading-relaxed">
                  Automatização completa com Inteligência Artificial. Otimize programação, elimine gargalos e aumente produtividade em até 40%.
                </p>
              </div>
              
              <div className="flex gap-4 justify-center flex-wrap pt-4">
                <a href="/dashboard">
                  <Button className="brutalist-btn text-base px-10 py-6 h-auto">
                    ACESSAR SISTEMA
                  </Button>
                </a>
                <a href="/nova-ordem">
                  <Button variant="outline" className="font-mono border-2 border-border text-base px-10 py-6 h-auto">
                    CRIAR PRIMEIRA ORDEM
                  </Button>
                </a>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-8 border-t-2 border-border mt-8">
                <div className="text-center">
                  <div className="text-3xl font-mono font-bold text-primary">40%</div>
                  <div className="text-xs font-mono text-muted-foreground mt-1">Aumento de Produtividade</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-mono font-bold text-primary">60%</div>
                  <div className="text-xs font-mono text-muted-foreground mt-1">Redução de Setup</div>
                </div>
                <div className="text-center">
                  <div className="text-3xl font-mono font-bold text-primary">100%</div>
                  <div className="text-xs font-mono text-muted-foreground mt-1">Rastreabilidade</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Core Benefits */}
        <div className="space-y-8">
          <div className="space-y-3">
            <h2 className="text-3xl font-mono font-bold">Por que escolher nosso sistema?</h2>
            <p className="text-lg font-mono text-muted-foreground">Qualidades que transformam sua produção</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: Cpu,
                title: "Inteligência Artificial",
                desc: "Algoritmos de IA recomendam automaticamente o tear ideal, distribuem bocas de forma otimizada e calculam datas com precisão baseado em histórico de produção."
              },
              {
                icon: Zap,
                title: "Automação Completa",
                desc: "Elimina 90% do trabalho manual de programação. Cria automaticamente sequências otimizadas, calcula tempos e gera documentos prontos para impressão."
              },
              {
                icon: TrendingUp,
                title: "Aumento de Produtividade",
                desc: "Reduz tempo de setup em até 60%, minimiza trocas desnecessárias de artigo e maximiza ocupação de bocas disponíveis em cada tear."
              },
              {
                icon: Clock,
                title: "Controle de Prazos",
                desc: "Calcula automaticamente datas de entrega com base em capacidade real de cada tear, histórico de produção e prioridades de cliente."
              },
              {
                icon: BarChart3,
                title: "Visibilidade em Tempo Real",
                desc: "Dashboard integrado mostra status de todas as máquinas, ordens em produção, concluídas e aguardando em um único lugar, acessível de qualquer dispositivo."
              },
              {
                icon: Lock,
                title: "Rastreabilidade Total",
                desc: "Histórico completo de cada ordem: quando foi criada, programada, montada, produzida e entregue. Perfeito para auditorias e análise de performance."
              }
            ].map((item, idx) => (
              <Card key={idx} className="brutalist-card border-2 hover:border-primary transition-colors">
                <CardHeader>
                  <div className="flex items-start gap-4">
                    <div className="bg-primary/10 p-3 rounded-none">
                      <item.icon className="h-6 w-6 text-primary" />
                    </div>
                    <CardTitle className="font-mono text-base leading-tight">{item.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground font-mono leading-relaxed">{item.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* AI & Automation Features */}
        <div className="border-2 border-border bg-secondary/30 p-12 rounded-none space-y-8">
          <div className="space-y-3">
            <h2 className="text-3xl font-mono font-bold">Tecnologia Inteligente</h2>
            <p className="text-lg font-mono text-muted-foreground">Como a IA otimiza sua produção</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-6">
              <div className="space-y-3">
                <h3 className="font-mono font-bold text-lg flex items-center gap-2">
                  <Cpu className="h-5 w-5 text-primary" />
                  Recomendação Inteligente de Tear
                </h3>
                <p className="font-mono text-muted-foreground text-sm leading-relaxed">
                  Ao criar uma nova ordem, o sistema analisa: largura do produto, tipo de artigo, bocas disponíveis em cada tear, histórico de produtividade e prazos. Recomenda automaticamente o tear que oferece melhor custo-benefício e menor tempo de setup.
                </p>
              </div>

              <div className="space-y-3">
                <h3 className="font-mono font-bold text-lg flex items-center gap-2">
                  <Zap className="h-5 w-5 text-primary" />
                  Distribuição Otimizada de Bocas
                </h3>
                <p className="font-mono text-muted-foreground text-sm leading-relaxed">
                  Quando você seleciona 4 bocas em um tear com 6 disponíveis, o sistema distribui automaticamente nas bocas do meio (2, 3, 4, 5) para facilitar montagem e reduzir tempo de preparação da máquina.
                </p>
              </div>

              <div className="space-y-3">
                <h3 className="font-mono font-bold text-lg flex items-center gap-2">
                  <Clock className="h-5 w-5 text-primary" />
                  Cálculo Automático de Datas
                </h3>
                <p className="font-mono text-muted-foreground text-sm leading-relaxed">
                  Sistema calcula automaticamente data de saída baseado em: metros a produzir, velocidade média do tear para aquele artigo, e histórico de produtividade. Garante prazos realistas e viáveis.
                </p>
              </div>
            </div>

            <div className="space-y-6">
              <div className="space-y-3">
                <h3 className="font-mono font-bold text-lg flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  Otimização de Sequência
                </h3>
                <p className="font-mono text-muted-foreground text-sm leading-relaxed">
                  Reordena automaticamente ordens para minimizar trocas de cor/artigo. Agrupa produtos similares, reduzindo tempo de setup e desperdício de material. Você pode ajustar manualmente quando necessário.
                </p>
              </div>

              <div className="space-y-3">
                <h3 className="font-mono font-bold text-lg flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-primary" />
                  Dashboard Inteligente
                </h3>
                <p className="font-mono text-muted-foreground text-sm leading-relaxed">
                  Monitora em tempo real: status de cada tear, ordens em produção, concluídas, atrasadas. Alertas automáticos quando máquina fica parada ou ordem está em risco de atraso.
                </p>
              </div>

              <div className="space-y-3">
                <h3 className="font-mono font-bold text-lg flex items-center gap-2">
                  <Users className="h-5 w-5 text-primary" />
                  Relatórios Automáticos
                </h3>
                <p className="font-mono text-muted-foreground text-sm leading-relaxed">
                  Gera automaticamente planilhas formatadas e prontas para impressão: programação diária, planilha de montagem, relatório de produção. Tudo com dados atualizados em tempo real.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Use Cases */}
        <div className="space-y-8">
          <div className="space-y-3">
            <h2 className="text-3xl font-mono font-bold">Casos de Uso</h2>
            <p className="text-lg font-mono text-muted-foreground">Como o sistema resolve problemas reais</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="brutalist-card border-2">
              <CardHeader>
                <CardTitle className="font-mono text-base">Redução de Gargalos</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 font-mono text-sm text-muted-foreground">
                <p>Problema: Máquinas paradas esperando programação, ordens atrasadas, falta de visibilidade.</p>
                <p className="text-primary font-bold">Solução: Sistema cria automaticamente sequência otimizada, elimina esperas e mostra status em tempo real.</p>
                <p>Resultado: Redução de 60% em tempo de parada de máquinas.</p>
              </CardContent>
            </Card>

            <Card className="brutalist-card border-2">
              <CardHeader>
                <CardTitle className="font-mono text-base">Otimização de Setup</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 font-mono text-sm text-muted-foreground">
                <p>Problema: Trocas desnecessárias de artigo, cores misturadas, tempo desperdiçado em montagem.</p>
                <p className="text-primary font-bold">Solução: IA agrupa produtos similares, recomenda melhor sequência, distribui bocas otimamente.</p>
                <p>Resultado: Aumento de 40% em produtividade, redução de desperdício.</p>
              </CardContent>
            </Card>

            <Card className="brutalist-card border-2">
              <CardHeader>
                <CardTitle className="font-mono text-base">Controle de Prazos</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 font-mono text-sm text-muted-foreground">
                <p>Problema: Dificuldade em cumprir prazos, clientes insatisfeitos, falta de previsibilidade.</p>
                <p className="text-primary font-bold">Solução: Cálculo automático de datas baseado em capacidade real, histórico e prioridades.</p>
                <p>Resultado: 95% de entregas no prazo, confiança do cliente aumentada.</p>
              </CardContent>
            </Card>

            <Card className="brutalist-card border-2">
              <CardHeader>
                <CardTitle className="font-mono text-base">Rastreabilidade Completa</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 font-mono text-sm text-muted-foreground">
                <p>Problema: Falta de histórico, dificuldade em auditorias, impossível analisar performance.</p>
                <p className="text-primary font-bold">Solução: Sistema registra tudo: criação, programação, montagem, produção, entrega.</p>
                <p>Resultado: Auditoria completa, análise de performance, melhoria contínua.</p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Features Overview */}
        <div className="space-y-8 border-t-2 border-border pt-12">
          <div className="space-y-3">
            <h2 className="text-3xl font-mono font-bold">Funcionalidades Completas</h2>
            <p className="text-lg font-mono text-muted-foreground">Tudo que você precisa para gerenciar produção</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="brutalist-card border-2">
              <CardHeader>
                <CardTitle className="font-mono text-base">Programação Diária</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 font-mono text-sm text-muted-foreground">
                <ul className="space-y-2">
                  <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" /> Visualize todas as ordens por tear</li>
                  <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" /> Arraste e solte para reordenar</li>
                  <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" /> Edite dados individuais</li>
                  <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" /> Imprima planilha formatada</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="brutalist-card border-2">
              <CardHeader>
                <CardTitle className="font-mono text-base">Nova Ordem</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 font-mono text-sm text-muted-foreground">
                <ul className="space-y-2">
                  <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" /> Recomendação automática de tear</li>
                  <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" /> Distribuição inteligente de bocas</li>
                  <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" /> Preview editável</li>
                  <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" /> Cálculo automático de datas</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="brutalist-card border-2">
              <CardHeader>
                <CardTitle className="font-mono text-base">Montagens</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 font-mono text-sm text-muted-foreground">
                <ul className="space-y-2">
                  <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" /> Priorização automática</li>
                  <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" /> Rastreamento de progresso</li>
                  <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" /> Edição de datas</li>
                  <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" /> Impressão de planilha</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="brutalist-card border-2">
              <CardHeader>
                <CardTitle className="font-mono text-base">Dashboard</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 font-mono text-sm text-muted-foreground">
                <ul className="space-y-2">
                  <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" /> Status em tempo real</li>
                  <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" /> Gráficos de produção</li>
                  <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" /> KPIs principais</li>
                  <li className="flex gap-2"><CheckCircle className="h-4 w-4 text-primary flex-shrink-0 mt-0.5" /> Alertas automáticos</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* CTA Section */}
        <div className="border-2 border-primary bg-primary/5 p-12 rounded-none space-y-6">
          <div className="text-center space-y-4">
            <h2 className="text-3xl font-mono font-bold">Pronto para transformar sua produção?</h2>
            <p className="text-lg font-mono text-muted-foreground max-w-2xl mx-auto">
              Comece agora e veja os resultados em dias, não semanas. Sistema intuitivo, sem necessidade de treinamento extenso.
            </p>
          </div>

          <div className="flex gap-4 justify-center flex-wrap">
            <a href="/dashboard">
              <Button className="brutalist-btn text-base px-10 py-6 h-auto">
                ACESSAR DASHBOARD
              </Button>
            </a>
            <a href="/nova-ordem">
              <Button variant="outline" className="font-mono border-2 border-border text-base px-10 py-6 h-auto">
                CRIAR PRIMEIRA ORDEM
              </Button>
            </a>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t-2 border-border pt-8 text-center space-y-2">
          <p className="text-sm font-mono text-muted-foreground">
            Sistema de Planejamento e Controle de Produção (PCP) com Inteligência Artificial
          </p>
          <p className="text-xs font-mono text-muted-foreground">
            Desenvolvido para indústria têxtil | Versão 1.0
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
}
