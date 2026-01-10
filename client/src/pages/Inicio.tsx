import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle, Zap, BarChart3, Clock, Users, Settings } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";

export default function Inicio() {
  return (
    <DashboardLayout>
      <div className="space-y-12 animate-in fade-in duration-500">
        {/* Hero Section */}
        <div className="border-2 border-border bg-gradient-to-br from-primary/5 to-primary/10 p-12 rounded-none">
          <div className="max-w-3xl">
            <h1 className="text-4xl md:text-5xl font-mono font-bold tracking-tight mb-4">
              OTIMIZAÇÃO PCP
            </h1>
            <h2 className="text-2xl md:text-3xl font-mono font-bold text-primary mb-6">
              INDÚSTRIA TÊXTIL
            </h2>
            <p className="text-lg font-mono text-muted-foreground mb-8 leading-relaxed">
              Sistema inteligente de Planejamento e Controle de Produção (PCP) desenvolvido especificamente para otimizar a programação de teares têxteis, automatizar montagens e maximizar a eficiência operacional.
            </p>
            <div className="flex gap-4 flex-wrap">
              <a href="/dashboard">
                <Button className="brutalist-btn text-base px-8 py-6">
                  VER DASHBOARD
                </Button>
              </a>
              <a href="/nova-ordem">
                <Button variant="outline" className="font-mono border-2 border-border text-base px-8 py-6">
                  NOVA ORDEM
                </Button>
              </a>
            </div>
          </div>
        </div>

        {/* What the System Does */}
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-mono font-bold mb-2">O QUE O SISTEMA RESOLVE</h2>
            <p className="text-muted-foreground font-mono">Automatização completa do fluxo de produção têxtil</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[
              {
                icon: Zap,
                title: "Programação Inteligente",
                desc: "Distribui automaticamente ordens nas bocas disponíveis, otimizando ocupação de máquinas e minimizando tempo de setup."
              },
              {
                icon: Clock,
                title: "Controle de Prazos",
                desc: "Calcula automaticamente datas de saída e entrega baseado na produtividade de cada tear e produto."
              },
              {
                icon: BarChart3,
                title: "Dashboard em Tempo Real",
                desc: "Visualiza status de todas as máquinas, ordens em produção, concluídas e aguardando em um único lugar."
              },
              {
                icon: CheckCircle,
                title: "Montagens Organizadas",
                desc: "Gerencia prioridades de montagem, rastreia progresso e garante que máquinas recebem ordens na sequência correta."
              },
              {
                icon: Users,
                title: "Relatórios Detalhados",
                desc: "Gera planilhas impressas com todas as informações necessárias para produção, montagem e controle."
              },
              {
                icon: Settings,
                title: "Configuração Flexível",
                desc: "Adapta-se à sua realidade: número de teares, bocas por tear, velocidades de produção e tipos de produtos."
              }
            ].map((item, idx) => (
              <Card key={idx} className="brutalist-card border-2">
                <CardHeader>
                  <div className="flex items-center gap-3 mb-2">
                    <item.icon className="h-6 w-6 text-primary" />
                    <CardTitle className="font-mono text-base">{item.title}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent>
                  <p className="text-sm text-muted-foreground font-mono leading-relaxed">{item.desc}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Key Features */}
        <div className="space-y-6 border-t-2 border-border pt-12">
          <div>
            <h2 className="text-2xl font-mono font-bold mb-2">FUNCIONALIDADES PRINCIPAIS</h2>
            <p className="text-muted-foreground font-mono">Ferramentas essenciais para gestão completa da produção</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card className="brutalist-card border-2">
              <CardHeader>
                <CardTitle className="font-mono">PROGRAMAÇÃO DIÁRIA</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm font-mono text-muted-foreground">Visualize e organize todas as ordens programadas para cada tear:</p>
                <ul className="space-y-2 text-sm font-mono">
                  <li className="flex gap-2"><span className="text-primary">→</span> Arraste e solte para reordenar produção</li>
                  <li className="flex gap-2"><span className="text-primary">→</span> Edite dados individuais de cada ordem</li>
                  <li className="flex gap-2"><span className="text-primary">→</span> Visualize status em tempo real</li>
                  <li className="flex gap-2"><span className="text-primary">→</span> Imprima planilha para piso de fábrica</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="brutalist-card border-2">
              <CardHeader>
                <CardTitle className="font-mono">NOVA ORDEM</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm font-mono text-muted-foreground">Crie novas ordens de produção com inteligência:</p>
                <ul className="space-y-2 text-sm font-mono">
                  <li className="flex gap-2"><span className="text-primary">→</span> Recomendação automática de tear ideal</li>
                  <li className="flex gap-2"><span className="text-primary">→</span> Distribuição inteligente de bocas</li>
                  <li className="flex gap-2"><span className="text-primary">→</span> Preview editável antes de confirmar</li>
                  <li className="flex gap-2"><span className="text-primary">→</span> Cálculo automático de datas</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="brutalist-card border-2">
              <CardHeader>
                <CardTitle className="font-mono">MONTAGENS</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm font-mono text-muted-foreground">Gerencie todas as montagens de máquinas:</p>
                <ul className="space-y-2 text-sm font-mono">
                  <li className="flex gap-2"><span className="text-primary">→</span> Priorização de montagens</li>
                  <li className="flex gap-2"><span className="text-primary">→</span> Rastreamento de progresso</li>
                  <li className="flex gap-2"><span className="text-primary">→</span> Edição de datas individuais</li>
                  <li className="flex gap-2"><span className="text-primary">→</span> Impressão de planilha de montagem</li>
                </ul>
              </CardContent>
            </Card>

            <Card className="brutalist-card border-2">
              <CardHeader>
                <CardTitle className="font-mono">RELATÓRIO DIÁRIO</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <p className="text-sm font-mono text-muted-foreground">Acompanhe produção em tempo real:</p>
                <ul className="space-y-2 text-sm font-mono">
                  <li className="flex gap-2"><span className="text-primary">→</span> Visualize ordens por tear</li>
                  <li className="flex gap-2"><span className="text-primary">→</span> Cores por status (produção vs aguardando)</li>
                  <li className="flex gap-2"><span className="text-primary">→</span> Campo de anotações para observações</li>
                  <li className="flex gap-2"><span className="text-primary">→</span> Imprima relatório diário</li>
                </ul>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* How It Works */}
        <div className="space-y-6 border-t-2 border-border pt-12">
          <div>
            <h2 className="text-2xl font-mono font-bold mb-2">FLUXO DE TRABALHO</h2>
            <p className="text-muted-foreground font-mono">Como o sistema organiza sua produção</p>
          </div>

          <div className="space-y-4">
            {[
              { step: "1", title: "RECEBER ORDEM", desc: "Cliente solicita produção de artigo específico" },
              { step: "2", title: "CRIAR ORDEM", desc: "Sistema recomenda tear ideal e distribui bocas automaticamente" },
              { step: "3", title: "PROGRAMAR", desc: "Ordem é adicionada à programação diária do tear selecionado" },
              { step: "4", title: "MONTAR", desc: "Equipe de montagem prepara a máquina conforme planilha" },
              { step: "5", title: "PRODUZIR", desc: "Tear executa produção conforme programação" },
              { step: "6", title: "CONTROLAR", desc: "Dashboard mostra progresso em tempo real" },
              { step: "7", title: "ENTREGAR", desc: "Ordem concluída e entregue ao cliente no prazo" }
            ].map((item, idx) => (
              <div key={idx} className="flex gap-4 items-start border-l-2 border-primary pl-6 pb-4">
                <div className="bg-primary text-primary-foreground rounded-full w-8 h-8 flex items-center justify-center font-mono font-bold flex-shrink-0 mt-1">
                  {item.step}
                </div>
                <div>
                  <h3 className="font-mono font-bold text-base">{item.title}</h3>
                  <p className="text-sm text-muted-foreground font-mono mt-1">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Getting Started */}
        <div className="border-2 border-border bg-secondary/20 p-8 rounded-none space-y-6">
          <div>
            <h2 className="text-2xl font-mono font-bold mb-2">COMECE AGORA</h2>
            <p className="text-muted-foreground font-mono">Três passos para começar a otimizar sua produção</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-3">
              <div className="bg-primary text-primary-foreground rounded-full w-12 h-12 flex items-center justify-center font-mono font-bold text-lg">
                1
              </div>
              <h3 className="font-mono font-bold">Acesse o Dashboard</h3>
              <p className="text-sm text-muted-foreground font-mono">Visualize o status atual de todas as máquinas e ordens em produção</p>
            </div>

            <div className="space-y-3">
              <div className="bg-primary text-primary-foreground rounded-full w-12 h-12 flex items-center justify-center font-mono font-bold text-lg">
                2
              </div>
              <h3 className="font-mono font-bold">Crie uma Nova Ordem</h3>
              <p className="text-sm text-muted-foreground font-mono">Clique em "Nova Ordem" e deixe o sistema recomendar a melhor configuração</p>
            </div>

            <div className="space-y-3">
              <div className="bg-primary text-primary-foreground rounded-full w-12 h-12 flex items-center justify-center font-mono font-bold text-lg">
                3
              </div>
              <h3 className="font-mono font-bold">Imprima e Produza</h3>
              <p className="text-sm text-muted-foreground font-mono">Imprima a programação diária e a planilha de montagem para o piso de fábrica</p>
            </div>
          </div>

          <div className="flex gap-4 pt-4">
            <a href="/dashboard">
              <Button className="brutalist-btn">VER DASHBOARD</Button>
            </a>
            <a href="/nova-ordem">
              <Button variant="outline" className="font-mono border-2 border-border">CRIAR ORDEM</Button>
            </a>
          </div>
        </div>

        {/* Footer Info */}
        <div className="border-t-2 border-border pt-8 text-center space-y-2">
          <p className="text-sm font-mono text-muted-foreground">
            Sistema desenvolvido com base em Lean Manufacturing e melhores práticas de PCP
          </p>
          <p className="text-xs font-mono text-muted-foreground">
            Versão 1.0 - Otimização PCP Indústria Têxtil
          </p>
        </div>
      </div>
    </DashboardLayout>
  );
}
