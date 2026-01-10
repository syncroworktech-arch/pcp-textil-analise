import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowRight, Zap, BarChart3, Clock, TrendingUp, Lock, Cpu, AlertCircle } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";

export default function Inicio() {
  return (
    <DashboardLayout>
      <div className="space-y-0 animate-in fade-in duration-700">
        {/* Hero Section com Imagem */}
        <div className="relative h-[600px] overflow-hidden rounded-none border-b-4 border-primary">
          <img 
            src="/hero-teares.jpg" 
            alt="Fábrica de Teares" 
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/50 to-transparent" />
          
          <div className="absolute inset-0 flex flex-col justify-center px-8 md:px-16 py-12">
            <div className="max-w-2xl space-y-6 animate-in slide-in-from-left duration-700">
              <div className="space-y-2">
                <div className="inline-block border-2 border-primary px-4 py-2 rounded-none font-mono text-sm font-bold text-primary bg-black/40">
                  REVOLUÇÃO NA PRODUÇÃO TÊXTIL
                </div>
                <h1 className="text-6xl md:text-7xl font-mono font-black text-white leading-tight tracking-tighter">
                  Controle Total da Sua Produção
                </h1>
              </div>
              
              <p className="text-xl font-mono text-gray-200 max-w-xl leading-relaxed">
                Inteligência Artificial que otimiza cada aspecto da sua fábrica. De forma automática, inteligente e em tempo real.
              </p>

              <div className="flex gap-4 pt-4 flex-wrap">
                <a href="/dashboard">
                  <Button className="brutalist-btn text-base px-8 py-6 h-auto bg-primary hover:bg-primary/90 text-black font-bold">
                    ENTRAR NO SISTEMA
                  </Button>
                </a>
                <a href="#features">
                  <Button variant="outline" className="font-mono border-2 border-white text-white bg-transparent hover:bg-white/10 text-base px-8 py-6 h-auto">
                    SAIBA MAIS
                  </Button>
                </a>
              </div>

              <div className="grid grid-cols-3 gap-4 pt-8 border-t-2 border-white/20 mt-8">
                <div>
                  <div className="text-3xl font-mono font-black text-primary">40%</div>
                  <div className="text-xs font-mono text-gray-300 mt-1">+ Produtividade</div>
                </div>
                <div>
                  <div className="text-3xl font-mono font-black text-primary">60%</div>
                  <div className="text-xs font-mono text-gray-300 mt-1">- Setup</div>
                </div>
                <div>
                  <div className="text-3xl font-mono font-black text-primary">100%</div>
                  <div className="text-xs font-mono text-gray-300 mt-1">Rastreabilidade</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Problema vs Solução */}
        <div className="bg-gradient-to-b from-secondary/20 to-background py-20 px-8 md:px-16">
          <div className="max-w-6xl mx-auto space-y-16">
            <div className="text-center space-y-4 mb-12">
              <h2 className="text-4xl md:text-5xl font-mono font-black">Qual é o seu Desafio?</h2>
              <p className="text-lg font-mono text-muted-foreground">Reconheça os problemas que o sistema resolve</p>
            </div>

            <div className="grid md:grid-cols-2 gap-12">
              {/* Problema */}
              <div className="space-y-6 border-l-4 border-red-500 pl-8">
                <h3 className="text-2xl font-mono font-bold text-red-500">SEM O SISTEMA</h3>
                <ul className="space-y-4">
                  {[
                    "Programação manual e propensa a erros",
                    "Máquinas paradas esperando instruções",
                    "Trocas desnecessárias de artigo",
                    "Prazos imprecisos e atrasos",
                    "Falta de visibilidade em tempo real",
                    "Desperdício de material e tempo"
                  ].map((item, idx) => (
                    <li key={idx} className="flex gap-3 font-mono text-sm">
                      <AlertCircle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Solução */}
              <div className="space-y-6 border-l-4 border-primary pl-8">
                <h3 className="text-2xl font-mono font-bold text-primary">COM O SISTEMA</h3>
                <ul className="space-y-4">
                  {[
                    "Programação automática e otimizada",
                    "Máquinas sempre com trabalho pronto",
                    "Sequência inteligente de artigos",
                    "Prazos precisos e confiáveis",
                    "Dashboard em tempo real",
                    "Máxima eficiência e produtividade"
                  ].map((item, idx) => (
                    <li key={idx} className="flex gap-3 font-mono text-sm">
                      <Zap className="h-5 w-5 text-primary flex-shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Como Funciona - Fluxo Visual */}
        <div className="py-20 px-8 md:px-16">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="text-center space-y-4">
              <h2 className="text-4xl md:text-5xl font-mono font-black">Como Funciona</h2>
              <p className="text-lg font-mono text-muted-foreground">O fluxo inteligente de otimização</p>
            </div>

            <div className="grid md:grid-cols-4 gap-6">
              {[
                {
                  num: "01",
                  title: "Você Cria Ordem",
                  desc: "Insira os dados da ordem: OP, cliente, metros, cores.",
                  icon: "📋"
                },
                {
                  num: "02",
                  title: "IA Recomenda",
                  desc: "Sistema sugere o tear ideal e distribui bocas otimamente.",
                  icon: "🤖"
                },
                {
                  num: "03",
                  title: "Sistema Programa",
                  desc: "Cria sequência automática minimizando trocas.",
                  icon: "⚙️"
                },
                {
                  num: "04",
                  title: "Você Produz",
                  desc: "Máquinas rodam com máxima eficiência e prazos certos.",
                  icon: "✅"
                }
              ].map((step, idx) => (
                <div key={idx} className="relative">
                  <div className="border-2 border-border bg-card p-6 rounded-none space-y-4 h-full hover:border-primary transition-colors">
                    <div className="text-4xl">{step.icon}</div>
                    <div className="text-3xl font-mono font-black text-primary">{step.num}</div>
                    <h3 className="font-mono font-bold text-lg">{step.title}</h3>
                    <p className="font-mono text-sm text-muted-foreground">{step.desc}</p>
                  </div>
                  {idx < 3 && (
                    <div className="hidden md:block absolute -right-3 top-1/2 transform -translate-y-1/2">
                      <ArrowRight className="h-6 w-6 text-primary" />
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Imagem de Otimização */}
        <div className="relative h-[500px] overflow-hidden border-y-4 border-primary">
          <img 
            src="/planning-optimization.jpg" 
            alt="Otimização de Planejamento" 
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/40" />
          
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center space-y-4 max-w-2xl px-8">
              <h2 className="text-4xl md:text-5xl font-mono font-black text-white">
                Algoritmos de Otimização
              </h2>
              <p className="text-lg font-mono text-gray-200">
                Cada decisão é calculada para maximizar eficiência, reduzir desperdício e cumprir prazos
              </p>
            </div>
          </div>
        </div>

        {/* Funcionalidades Principais */}
        <div id="features" className="py-20 px-8 md:px-16 bg-secondary/10">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="text-center space-y-4">
              <h2 className="text-4xl md:text-5xl font-mono font-black">Funcionalidades Principais</h2>
              <p className="text-lg font-mono text-muted-foreground">Tudo que você precisa em um único lugar</p>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {[
                {
                  icon: Cpu,
                  title: "Inteligência Artificial",
                  desc: "Recomendações automáticas de tear, distribuição otimizada de bocas e cálculo de datas baseado em histórico real de produção."
                },
                {
                  icon: Zap,
                  title: "Automação Completa",
                  desc: "Elimina 90% do trabalho manual. Cria sequências, calcula tempos e gera documentos prontos para impressão automaticamente."
                },
                {
                  icon: BarChart3,
                  title: "Dashboard em Tempo Real",
                  desc: "Veja status de todas as máquinas, ordens em produção, concluídas e aguardando em um único lugar, acessível de qualquer dispositivo."
                },
                {
                  icon: Clock,
                  title: "Controle de Prazos",
                  desc: "Calcula automaticamente datas de entrega com precisão baseado em capacidade real de cada tear e histórico de produção."
                },
                {
                  icon: TrendingUp,
                  title: "Aumento de Produtividade",
                  desc: "Reduz tempo de setup em até 60%, minimiza trocas desnecessárias e maximiza ocupação de bocas disponíveis."
                },
                {
                  icon: Lock,
                  title: "Rastreabilidade Total",
                  desc: "Histórico completo de cada ordem: criação, programação, montagem, produção e entrega. Perfeito para auditorias."
                }
              ].map((feature, idx) => (
                <Card key={idx} className="brutalist-card border-2 hover:border-primary transition-all hover:shadow-lg">
                  <CardHeader>
                    <div className="flex items-start gap-4">
                      <div className="bg-primary/10 p-3 rounded-none">
                        <feature.icon className="h-6 w-6 text-primary" />
                      </div>
                      <CardTitle className="font-mono text-base leading-tight">{feature.title}</CardTitle>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground font-mono leading-relaxed">{feature.desc}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>

        {/* Imagem de IA */}
        <div className="relative h-[500px] overflow-hidden border-y-4 border-primary">
          <img 
            src="/automation-ai.jpg" 
            alt="Automação com IA" 
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/50" />
          
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center space-y-4 max-w-2xl px-8">
              <h2 className="text-4xl md:text-5xl font-mono font-black text-white">
                Tecnologia Inteligente
              </h2>
              <p className="text-lg font-mono text-gray-200">
                Machine Learning que aprende com sua produção e melhora continuamente as recomendações
              </p>
            </div>
          </div>
        </div>

        {/* Casos de Uso */}
        <div className="py-20 px-8 md:px-16">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="text-center space-y-4">
              <h2 className="text-4xl md:text-5xl font-mono font-black">Casos de Uso Reais</h2>
              <p className="text-lg font-mono text-muted-foreground">Como o sistema resolve seus problemas</p>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {[
                {
                  title: "Redução de Gargalos",
                  problem: "Máquinas paradas, ordens atrasadas, falta de visibilidade",
                  solution: "Sistema cria sequência otimizada e mostra status em tempo real",
                  result: "60% redução em tempo de parada"
                },
                {
                  title: "Otimização de Setup",
                  problem: "Trocas desnecessárias, cores misturadas, tempo desperdiçado",
                  solution: "IA agrupa produtos similares e recomenda melhor sequência",
                  result: "40% aumento em produtividade"
                },
                {
                  title: "Controle de Prazos",
                  problem: "Dificuldade em cumprir prazos, clientes insatisfeitos",
                  solution: "Cálculo automático baseado em capacidade real",
                  result: "95% entregas no prazo"
                },
                {
                  title: "Rastreabilidade",
                  problem: "Falta de histórico, dificuldade em auditorias",
                  solution: "Sistema registra tudo: criação até entrega",
                  result: "Auditoria completa e melhoria contínua"
                }
              ].map((useCase, idx) => (
                <Card key={idx} className="brutalist-card border-2 bg-card/50">
                  <CardHeader>
                    <CardTitle className="font-mono text-lg">{useCase.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-xs font-mono text-muted-foreground uppercase font-bold mb-1">Problema</p>
                      <p className="text-sm font-mono">{useCase.problem}</p>
                    </div>
                    <div>
                      <p className="text-xs font-mono text-muted-foreground uppercase font-bold mb-1">Solução</p>
                      <p className="text-sm font-mono text-primary">{useCase.solution}</p>
                    </div>
                    <div className="border-t border-border pt-3">
                      <p className="text-xs font-mono text-muted-foreground uppercase font-bold mb-1">Resultado</p>
                      <p className="text-sm font-mono font-bold">{useCase.result}</p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>

        {/* Imagem de Monitoramento */}
        <div className="relative h-[500px] overflow-hidden border-y-4 border-primary">
          <img 
            src="/real-time-monitoring.jpg" 
            alt="Monitoramento em Tempo Real" 
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/40" />
          
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center space-y-4 max-w-2xl px-8">
              <h2 className="text-4xl md:text-5xl font-mono font-black text-white">
                Monitoramento em Tempo Real
              </h2>
              <p className="text-lg font-mono text-gray-200">
                Acompanhe cada máquina, cada ordem, cada metro produzido em tempo real
              </p>
            </div>
          </div>
        </div>

        {/* Números Impressionantes */}
        <div className="bg-gradient-to-r from-primary/10 via-primary/5 to-primary/10 py-20 px-8 md:px-16 border-y-4 border-primary">
          <div className="max-w-6xl mx-auto">
            <div className="text-center mb-12">
              <h2 className="text-4xl md:text-5xl font-mono font-black">Impacto Comprovado</h2>
            </div>

            <div className="grid md:grid-cols-4 gap-8">
              {[
                { num: "40%", label: "Aumento de Produtividade", icon: "📈" },
                { num: "60%", label: "Redução de Setup", icon: "⚡" },
                { num: "95%", label: "Entregas no Prazo", icon: "✅" },
                { num: "100%", label: "Rastreabilidade", icon: "🔍" }
              ].map((stat, idx) => (
                <div key={idx} className="text-center space-y-3 p-6 border-2 border-border rounded-none bg-card/50">
                  <div className="text-4xl">{stat.icon}</div>
                  <div className="text-4xl md:text-5xl font-mono font-black text-primary">{stat.num}</div>
                  <p className="font-mono text-sm">{stat.label}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* CTA Final */}
        <div className="py-20 px-8 md:px-16 bg-black text-white">
          <div className="max-w-4xl mx-auto text-center space-y-8">
            <div className="flex justify-center mb-6">
              <img src="/logo-geracao.png" alt="Geração Têxtil" className="h-16" />
            </div>
            <div className="space-y-4">
              <h2 className="text-5xl md:text-6xl font-mono font-black">Pronto para Revolucionar?</h2>
              <p className="text-xl font-mono text-gray-300">
                Comece agora e veja os resultados em dias, não semanas. Sistema intuitivo e sem necessidade de treinamento extenso.
              </p>
            </div>

            <div className="flex gap-4 justify-center flex-wrap pt-6">
              <a href="/dashboard">
                <Button className="brutalist-btn text-base px-10 py-6 h-auto bg-primary hover:bg-primary/90 text-black font-bold">
                  ACESSAR SISTEMA
                </Button>
              </a>
              <a href="/nova-ordem">
                <Button variant="outline" className="font-mono border-2 border-white text-white bg-transparent hover:bg-white/10 text-base px-10 py-6 h-auto">
                  CRIAR PRIMEIRA ORDEM
                </Button>
              </a>
            </div>

            <div className="border-t border-white/20 pt-8 mt-8">
              <p className="text-sm font-mono text-gray-400">
                Sistema de Planejamento e Controle de Produção (PCP) com Inteligência Artificial<br />
                Desenvolvido para indústria têxtil | Versão 1.0
              </p>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
