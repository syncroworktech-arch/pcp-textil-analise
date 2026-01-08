import DashboardLayout from "@/components/DashboardLayout";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  BookOpen, 
  Zap, 
  Users, 
  Package, 
  Calendar, 
  CheckCircle2, 
  ArrowRight,
  Lightbulb,
  Play,
  Layers,
  Settings
} from "lucide-react";
import { Link } from "wouter";

export default function Tutorial() {
  return (
    <DashboardLayout>
      <div className="space-y-8 animate-in fade-in duration-500">
        {/* Header */}
        <div className="border-b-2 border-border pb-6">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 bg-primary flex items-center justify-center rounded">
              <BookOpen className="h-6 w-6 text-primary-foreground" />
            </div>
            <h1 className="text-3xl font-mono font-bold tracking-tight">TUTORIAL DO SISTEMA</h1>
          </div>
          <p className="text-muted-foreground font-mono text-sm">
            Aprenda passo a passo como usar cada funcionalidade do PCP TEXTIL
          </p>
        </div>

        {/* Quick Start Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="brutalist-card group hover:-translate-y-1 transition-transform duration-300 cursor-pointer">
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center gap-3">
                <div className="w-12 h-12 bg-secondary flex items-center justify-center rounded border-2 border-border group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <Package className="h-6 w-6" />
                </div>
                <h3 className="font-mono font-bold text-sm">NOVA ORDEM</h3>
                <p className="text-xs text-muted-foreground">Criar ordem de produção</p>
              </div>
            </CardContent>
          </Card>

          <Card className="brutalist-card group hover:-translate-y-1 transition-transform duration-300 cursor-pointer">
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center gap-3">
                <div className="w-12 h-12 bg-secondary flex items-center justify-center rounded border-2 border-border group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <Calendar className="h-6 w-6" />
                </div>
                <h3 className="font-mono font-bold text-sm">PROGRAMAÇÃO</h3>
                <p className="text-xs text-muted-foreground">Gerenciar programação diária</p>
              </div>
            </CardContent>
          </Card>

          <Card className="brutalist-card group hover:-translate-y-1 transition-transform duration-300 cursor-pointer">
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center gap-3">
                <div className="w-12 h-12 bg-secondary flex items-center justify-center rounded border-2 border-border group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <Layers className="h-6 w-6" />
                </div>
                <h3 className="font-mono font-bold text-sm">MONTAGENS</h3>
                <p className="text-xs text-muted-foreground">Controlar montagens</p>
              </div>
            </CardContent>
          </Card>

          <Card className="brutalist-card group hover:-translate-y-1 transition-transform duration-300 cursor-pointer">
            <CardContent className="pt-6">
              <div className="flex flex-col items-center text-center gap-3">
                <div className="w-12 h-12 bg-secondary flex items-center justify-center rounded border-2 border-border group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                  <Settings className="h-6 w-6" />
                </div>
                <h3 className="font-mono font-bold text-sm">CONFIGURAÇÕES</h3>
                <p className="text-xs text-muted-foreground">Cadastrar produtos</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Tutorial Sections */}
        <div className="space-y-6">
          <Card className="brutalist-card">
            <CardHeader>
              <CardTitle className="font-mono flex items-center gap-2">
                <Package className="h-5 w-5" />
                1. CRIAR NOVA ORDEM DE PRODUÇÃO
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex gap-4 pb-4 border-b border-border">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground font-mono font-bold text-sm">
                      1
                    </div>
                  </div>
                  <div className="flex-grow">
                    <h4 className="font-mono font-bold text-sm mb-1">Acesse a página "Nova Ordem"</h4>
                    <p className="text-sm text-muted-foreground">Clique no menu lateral em "Nova Ordem" para começar a criar uma nova ordem de produção.</p>
                  </div>
                </div>

                <div className="flex gap-4 pb-4 border-b border-border">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground font-mono font-bold text-sm">
                      2
                    </div>
                  </div>
                  <div className="flex-grow">
                    <h4 className="font-mono font-bold text-sm mb-1">Preencha os dados do cliente</h4>
                    <p className="text-sm text-muted-foreground">Insira o nome do cliente, número da ordem de produção (OP) e selecione o tipo de produção (Reposição ou Montagem).</p>
                  </div>
                </div>

                <div className="flex gap-4 pb-4 border-b border-border">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground font-mono font-bold text-sm">
                      3
                    </div>
                  </div>
                  <div className="flex-grow">
                    <h4 className="font-mono font-bold text-sm mb-1">Selecione o produto</h4>
                    <p className="text-sm text-muted-foreground">Escolha um produto da lista. Se o produto não existir, crie-o em Configurações. O sistema preencherá automaticamente largura, cor e cor da borracha (se EL).</p>
                  </div>
                </div>

                <div className="flex gap-4 pb-4 border-b border-border">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground font-mono font-bold text-sm">
                      4
                    </div>
                  </div>
                  <div className="flex-grow">
                    <h4 className="font-mono font-bold text-sm mb-1">Defina quantidade e tear</h4>
                    <p className="text-sm text-muted-foreground">Insira a quantidade em metros e selecione o tear. O sistema recomendará o tear ideal, mas você pode alterar manualmente.</p>
                  </div>
                </div>

                <div className="flex gap-4 pb-4 border-b border-border last:border-b-0 last:pb-0">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground font-mono font-bold text-sm">
                      5
                    </div>
                  </div>
                  <div className="flex-grow">
                    <h4 className="font-mono font-bold text-sm mb-1">Revise a programação</h4>
                    <p className="text-sm text-muted-foreground">Veja a programação gerada pela IA com a distribuição de bocas e datas estimadas. Clique "CONFIRMAR PROGRAMAÇÃO" para salvar.</p>
                  </div>
                </div>
              </div>

              <Alert className="border-2 border-blue-200 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-900">
                <Lightbulb className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <AlertTitle className="font-mono font-bold text-blue-800 dark:text-blue-300">DICAS IMPORTANTES</AlertTitle>
                <AlertDescription className="text-blue-700 dark:text-blue-400 text-xs font-mono mt-2">
                  <ul className="list-disc pl-4 space-y-1">
                    <li>Produtos com referência "EL" requerem cor da borracha - isso é importante para a qualidade</li>
                    <li>A IA recomenda o tear baseado em compatibilidade de produto, largura e cor</li>
                    <li>Você pode editar o tear manualmente e o sistema recalcula tudo automaticamente</li>
                  </ul>
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>

          <Card className="brutalist-card">
            <CardHeader>
              <CardTitle className="font-mono flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                2. GERENCIAR PROGRAMAÇÃO DIÁRIA
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex gap-4 pb-4 border-b border-border">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground font-mono font-bold text-sm">
                      1
                    </div>
                  </div>
                  <div className="flex-grow">
                    <h4 className="font-mono font-bold text-sm mb-1">Acesse a Programação Diária</h4>
                    <p className="text-sm text-muted-foreground">Clique em "Programação Diária" no menu. Você verá uma lista de teares (TEAR-01 a TEAR-10).</p>
                  </div>
                </div>

                <div className="flex gap-4 pb-4 border-b border-border">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground font-mono font-bold text-sm">
                      2
                    </div>
                  </div>
                  <div className="flex-grow">
                    <h4 className="font-mono font-bold text-sm mb-1">Selecione um tear</h4>
                    <p className="text-sm text-muted-foreground">Clique no tear desejado para ver todas as ordens programadas naquele tear.</p>
                  </div>
                </div>

                <div className="flex gap-4 pb-4 border-b border-border">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground font-mono font-bold text-sm">
                      3
                    </div>
                  </div>
                  <div className="flex-grow">
                    <h4 className="font-mono font-bold text-sm mb-1">Edite campos individuais</h4>
                    <p className="text-sm text-muted-foreground">Clique em qualquer célula da tabela para editar. Você pode alterar metros, datas, status, cor, cliente, etc.</p>
                  </div>
                </div>

                <div className="flex gap-4 pb-4 border-b border-border">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground font-mono font-bold text-sm">
                      4
                    </div>
                  </div>
                  <div className="flex-grow">
                    <h4 className="font-mono font-bold text-sm mb-1">Mude o status da ordem</h4>
                    <p className="text-sm text-muted-foreground">Clique no campo "STATUS" e selecione: EM PRODUÇÃO, AGUARDANDO, CONCLUÍDO ou CANCELADA. A linha ficará azul se AGUARDANDO.</p>
                  </div>
                </div>

                <div className="flex gap-4 pb-4 border-b border-border last:border-b-0 last:pb-0">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground font-mono font-bold text-sm">
                      5
                    </div>
                  </div>
                  <div className="flex-grow">
                    <h4 className="font-mono font-bold text-sm mb-1">Reorganize as ordens</h4>
                    <p className="text-sm text-muted-foreground">Use drag-and-drop (arraste) para reordenar as linhas. Você também pode duplicar ou remover ordens com os botões de ação.</p>
                  </div>
                </div>
              </div>

              <Alert className="border-2 border-blue-200 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-900">
                <Lightbulb className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <AlertTitle className="font-mono font-bold text-blue-800 dark:text-blue-300">DICAS IMPORTANTES</AlertTitle>
                <AlertDescription className="text-blue-700 dark:text-blue-400 text-xs font-mono mt-2">
                  <ul className="list-disc pl-4 space-y-1">
                    <li>Cada boca (posição no tear) produz independentemente</li>
                    <li>Ordens em AGUARDANDO aparecem em azul - são filas de espera</li>
                    <li>O resumo de horas mostra quantos dias de produção faltam</li>
                    <li>Data de saída é calculada automaticamente com +1 dia útil</li>
                  </ul>
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>

          <Card className="brutalist-card">
            <CardHeader>
              <CardTitle className="font-mono flex items-center gap-2">
                <Layers className="h-5 w-5" />
                3. GERENCIAR MONTAGENS
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex gap-4 pb-4 border-b border-border">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground font-mono font-bold text-sm">
                      1
                    </div>
                  </div>
                  <div className="flex-grow">
                    <h4 className="font-mono font-bold text-sm mb-1">Acesse a página Montagens</h4>
                    <p className="text-sm text-muted-foreground">Clique em "Montagens" no menu. Você verá uma tabela com TODAS as montagens de todos os teares da empresa.</p>
                  </div>
                </div>

                <div className="flex gap-4 pb-4 border-b border-border">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground font-mono font-bold text-sm">
                      2
                    </div>
                  </div>
                  <div className="flex-grow">
                    <h4 className="font-mono font-bold text-sm mb-1">Entenda as prioridades</h4>
                    <p className="text-sm text-muted-foreground">Cada montagem tem uma prioridade: 1° (urgente), 2° (alta), 3° (média), 4° (baixa). A tabela está ordenada por prioridade.</p>
                  </div>
                </div>

                <div className="flex gap-4 pb-4 border-b border-border">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground font-mono font-bold text-sm">
                      3
                    </div>
                  </div>
                  <div className="flex-grow">
                    <h4 className="font-mono font-bold text-sm mb-1">Edite a prioridade</h4>
                    <p className="text-sm text-muted-foreground">Clique na coluna "PRIORIDADE" para alterar. Selecione 1°, 2°, 3° ou 4°. A tabela se reordena automaticamente.</p>
                  </div>
                </div>

                <div className="flex gap-4 pb-4 border-b border-border">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground font-mono font-bold text-sm">
                      4
                    </div>
                  </div>
                  <div className="flex-grow">
                    <h4 className="font-mono font-bold text-sm mb-1">Edite outros campos</h4>
                    <p className="text-sm text-muted-foreground">Como na Programação Diária, você pode editar qualquer célula. Clique e altere metros, datas, status, etc.</p>
                  </div>
                </div>

                <div className="flex gap-4 pb-4 border-b border-border last:border-b-0 last:pb-0">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground font-mono font-bold text-sm">
                      5
                    </div>
                  </div>
                  <div className="flex-grow">
                    <h4 className="font-mono font-bold text-sm mb-1">Exporte e imprima</h4>
                    <p className="text-sm text-muted-foreground">Use os botões no topo: "Download PDF" para PDF, "Download Excel" para CSV, ou "Imprimir" para impressão direta.</p>
                  </div>
                </div>
              </div>

              <Alert className="border-2 border-blue-200 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-900">
                <Lightbulb className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <AlertTitle className="font-mono font-bold text-blue-800 dark:text-blue-300">DICAS IMPORTANTES</AlertTitle>
                <AlertDescription className="text-blue-700 dark:text-blue-400 text-xs font-mono mt-2">
                  <ul className="list-disc pl-4 space-y-1">
                    <li>Montagens 1° são as mais urgentes - foco nelas primeiro</li>
                    <li>Você vê qual tear cada montagem está (coluna TEAR)</li>
                    <li>Todos os dados são salvos automaticamente no banco de dados</li>
                    <li>Recarregue a página - os dados continuam lá</li>
                  </ul>
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>

          <Card className="brutalist-card">
            <CardHeader>
              <CardTitle className="font-mono flex items-center gap-2">
                <Settings className="h-5 w-5" />
                4. CONFIGURAR PRODUTOS
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex gap-4 pb-4 border-b border-border">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground font-mono font-bold text-sm">
                      1
                    </div>
                  </div>
                  <div className="flex-grow">
                    <h4 className="font-mono font-bold text-sm mb-1">Acesse Configurações</h4>
                    <p className="text-sm text-muted-foreground">Clique em "Configurações" no menu e selecione a aba "Cadastro de Produtos".</p>
                  </div>
                </div>

                <div className="flex gap-4 pb-4 border-b border-border">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground font-mono font-bold text-sm">
                      2
                    </div>
                  </div>
                  <div className="flex-grow">
                    <h4 className="font-mono font-bold text-sm mb-1">Crie um novo produto</h4>
                    <p className="text-sm text-muted-foreground">Preencha: Referência (código do produto), Nome, Metros/Hora (velocidade de produção), Largura, Cor.</p>
                  </div>
                </div>

                <div className="flex gap-4 pb-4 border-b border-border">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground font-mono font-bold text-sm">
                      3
                    </div>
                  </div>
                  <div className="flex-grow">
                    <h4 className="font-mono font-bold text-sm mb-1">Adicione cor da borracha (se EL)</h4>
                    <p className="text-sm text-muted-foreground">Se a referência começa com "EL", um campo "Cor da Borracha" aparecerá. Preencha com a cor da borracha do produto.</p>
                  </div>
                </div>

                <div className="flex gap-4 pb-4 border-b border-border">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground font-mono font-bold text-sm">
                      4
                    </div>
                  </div>
                  <div className="flex-grow">
                    <h4 className="font-mono font-bold text-sm mb-1">Salve o produto</h4>
                    <p className="text-sm text-muted-foreground">Clique "Salvar". O produto aparecerá na lista abaixo e estará disponível em "Nova Ordem".</p>
                  </div>
                </div>

                <div className="flex gap-4 pb-4 border-b border-border last:border-b-0 last:pb-0">
                  <div className="flex-shrink-0">
                    <div className="flex items-center justify-center h-8 w-8 rounded-full bg-primary text-primary-foreground font-mono font-bold text-sm">
                      5
                    </div>
                  </div>
                  <div className="flex-grow">
                    <h4 className="font-mono font-bold text-sm mb-1">Remova produtos antigos</h4>
                    <p className="text-sm text-muted-foreground">Clique no botão "X" ao lado do produto para remover. O produto desaparece da lista.</p>
                  </div>
                </div>
              </div>

              <Alert className="border-2 border-blue-200 bg-blue-50 dark:bg-blue-900/20 dark:border-blue-900">
                <Lightbulb className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <AlertTitle className="font-mono font-bold text-blue-800 dark:text-blue-300">DICAS IMPORTANTES</AlertTitle>
                <AlertDescription className="text-blue-700 dark:text-blue-400 text-xs font-mono mt-2">
                  <ul className="list-disc pl-4 space-y-1">
                    <li>Metros/Hora é a velocidade de produção (ex: 100m/h)</li>
                    <li>Produtos EL precisam de cor da borracha para qualidade</li>
                    <li>Todos os produtos são salvos no banco de dados</li>
                    <li>Você pode criar quantos produtos precisar</li>
                  </ul>
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </div>

        {/* Key Concepts */}
        <Card className="brutalist-card bg-secondary/50">
          <CardHeader>
            <CardTitle className="font-mono flex items-center gap-2">
              <Zap className="h-5 w-5" />
              CONCEITOS-CHAVE DO SISTEMA
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-mono font-bold mb-2 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-green-600" />
                  REPOSIÇÃO
                </h4>
                <p className="text-sm text-muted-foreground">
                  Produção normal de produtos para reposição de estoque. Aparece na aba "Programação Diária" organizada por tear.
                </p>
              </div>
              <div>
                <h4 className="font-mono font-bold mb-2 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-blue-600" />
                  MONTAGEM
                </h4>
                <p className="text-sm text-muted-foreground">
                  Produção de montagens (kits, conjuntos). Aparece na aba "Montagens" com prioridades (1°, 2°, 3°, 4°).
                </p>
              </div>
              <div>
                <h4 className="font-mono font-bold mb-2 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-purple-600" />
                  BOCA
                </h4>
                <p className="text-sm text-muted-foreground">
                  Cada posição no tear. Um tear de 8 bocas pode produzir 8 produtos diferentes simultaneamente.
                </p>
              </div>
              <div>
                <h4 className="font-mono font-bold mb-2 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-orange-600" />
                  SEQUÊNCIA
                </h4>
                <p className="text-sm text-muted-foreground">
                  Ordem de produção em cada boca. Primeira em preto (atual), fila em azul (aguardando).
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Quick Links */}
        <Card className="brutalist-card border-primary bg-primary/5">
          <CardHeader>
            <CardTitle className="font-mono flex items-center gap-2">
              <Play className="h-5 w-5" />
              COMECE AGORA
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Link href="/nova-ordem">
                <Button className="w-full brutalist-btn h-12 text-base">
                  <ArrowRight className="mr-2 h-5 w-5" />
                  Criar Nova Ordem
                </Button>
              </Link>
              <Link href="/programacao-diaria">
                <Button variant="outline" className="w-full h-12 text-base border-2 border-border font-mono font-bold">
                  <ArrowRight className="mr-2 h-5 w-5" />
                  Ver Programação
                </Button>
              </Link>
              <Link href="/montagens">
                <Button variant="outline" className="w-full h-12 text-base border-2 border-border font-mono font-bold">
                  <ArrowRight className="mr-2 h-5 w-5" />
                  Gerenciar Montagens
                </Button>
              </Link>
              <Link href="/configuracoes">
                <Button variant="outline" className="w-full h-12 text-base border-2 border-border font-mono font-bold">
                  <ArrowRight className="mr-2 h-5 w-5" />
                  Cadastrar Produtos
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>

        {/* FAQ Section */}
        <Card className="brutalist-card">
          <CardHeader>
            <CardTitle className="font-mono flex items-center gap-2">
              <Users className="h-5 w-5" />
              PERGUNTAS FREQUENTES
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              <AccordionItem value="faq-1" className="border-b-2 border-border">
                <AccordionTrigger className="font-mono font-bold hover:no-underline hover:bg-secondary px-4">
                  Como a IA recomenda o tear ideal?
                </AccordionTrigger>
                <AccordionContent className="px-4 py-4 bg-secondary/20 font-mono text-sm">
                  A IA analisa a compatibilidade do produto (referência, largura, cor, cor da borracha) com os teares disponíveis e escolhe o que tem mais bocas livres e compatíveis. Você sempre pode alterar manualmente.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="faq-2" className="border-b-2 border-border">
                <AccordionTrigger className="font-mono font-bold hover:no-underline hover:bg-secondary px-4">
                  Como funciona o cálculo de data de saída?
                </AccordionTrigger>
                <AccordionContent className="px-4 py-4 bg-secondary/20 font-mono text-sm">
                  A data de saída = data de entrada + dias de produção (baseado em metros ÷ velocidade ÷ bocas) + 1 dia útil. O sistema pula automaticamente sábado e domingo.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="faq-3" className="border-b-2 border-border">
                <AccordionTrigger className="font-mono font-bold hover:no-underline hover:bg-secondary px-4">
                  Posso editar uma ordem após confirmar?
                </AccordionTrigger>
                <AccordionContent className="px-4 py-4 bg-secondary/20 font-mono text-sm">
                  Sim! Na Programação Diária, clique em qualquer célula para editar. Você pode alterar metros, datas, status, cliente, etc. Cada edição é isolada e salva automaticamente.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="faq-4" className="border-b-2 border-border">
                <AccordionTrigger className="font-mono font-bold hover:no-underline hover:bg-secondary px-4">
                  O que significa "AGUARDANDO" em azul?
                </AccordionTrigger>
                <AccordionContent className="px-4 py-4 bg-secondary/20 font-mono text-sm">
                  AGUARDANDO significa que a ordem está na fila de espera da boca. Ela será produzida após a ordem atual (em preto). Você pode reordenar com drag-and-drop.
                </AccordionContent>
              </AccordionItem>

              <AccordionItem value="faq-5" className="border-b-2 border-border">
                <AccordionTrigger className="font-mono font-bold hover:no-underline hover:bg-secondary px-4">
                  Como remover uma ordem?
                </AccordionTrigger>
                <AccordionContent className="px-4 py-4 bg-secondary/20 font-mono text-sm">
                  Na Programação Diária ou Montagens, clique no botão "Remover" (ícone de lixeira) na linha. A ordem será deletada. Você também pode mudar o status para CANCELADA.
                </AccordionContent>
              </AccordionItem>
            </Accordion>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="border-t-2 border-border pt-6 text-center">
          <p className="text-sm text-muted-foreground font-mono mb-4">
            Precisa de ajuda? Explore cada seção acima ou clique nos botões "COMECE AGORA" para navegar direto para a funcionalidade.
          </p>
          <div className="flex justify-center gap-2 flex-wrap">
            <Badge className="font-mono">Sistema Completo</Badge>
            <Badge className="font-mono">Dados Persistentes</Badge>
            <Badge className="font-mono">Edição em Tempo Real</Badge>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
