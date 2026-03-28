import DashboardLayout from "@/components/DashboardLayout";
import { useState } from "react";
import {
  ChevronDown, ChevronUp, Plus, LayoutDashboard, Calendar, Box,
  Flame, MessageSquare, Settings, PauseCircle, AlertTriangle,
  CheckCircle, Clock, BarChart3, User, BookOpen, Zap, Target,
  ArrowRight, Info, Star, Shield, Lightbulb, TrendingUp, Package,
  Home, Bell, Keyboard, Brain, FileText, Printer, Download,
  GripVertical, MousePointer, Eye, RefreshCw, Search
} from "lucide-react";

interface Section {
  id: string;
  icon: React.ElementType;
  color: string;
  title: string;
  subtitle: string;
  badge?: string;
}

const sections: Section[] = [
  { id: "inicio", icon: Home, color: "text-sky-400 border-sky-500/30 bg-sky-500/10", title: "Tela Inicial (Central de Comando)", subtitle: "Visão geral do sistema ao entrar", badge: "Começo" },
  { id: "nova-ordem", icon: Plus, color: "text-blue-400 border-blue-500/30 bg-blue-500/10", title: "Nova Ordem de Produção", subtitle: "Como programar uma ordem no sistema", badge: "Início Rápido" },
  { id: "programacao", icon: Calendar, color: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10", title: "Programação Diária", subtitle: "Gerencie a produção boca a boca no tear" },
  { id: "montagens", icon: Box, color: "text-amber-400 border-amber-500/30 bg-amber-500/10", title: "Planilha de Montagens", subtitle: "Controle de kits, conjuntos e prioridades" },
  { id: "prioridades", icon: Flame, color: "text-red-400 border-red-500/30 bg-red-500/10", title: "Quadro de Prioridades", subtitle: "Painel visual de alertas e urgências do dia" },
  { id: "paradas", icon: PauseCircle, color: "text-orange-400 border-orange-500/30 bg-orange-500/10", title: "Controle de Paradas (OEE)", subtitle: "Registre e monitore paradas de máquinas" },
  { id: "dashboard", icon: LayoutDashboard, color: "text-purple-400 border-purple-500/30 bg-purple-500/10", title: "Dashboard PCP", subtitle: "Visão executiva da operação completa" },
  { id: "notificacoes", icon: Bell, color: "text-pink-400 border-pink-500/30 bg-pink-500/10", title: "Central de Notificações", subtitle: "Alertas automáticos de atrasos e paradas" },
  { id: "copiloto", icon: MessageSquare, color: "text-violet-400 border-violet-500/30 bg-violet-500/10", title: "Co-piloto IA (PCP inteligente)", subtitle: "O assistente autônomo de comando de voz e texto", badge: "IA Avançada" },
  { id: "configuracoes", icon: Settings, color: "text-zinc-400 border-zinc-500/30 bg-zinc-500/10", title: "Configurações e Cadastros", subtitle: "Máquinas, produtos, operadores e sistema" },
  { id: "conceitos", icon: BookOpen, color: "text-cyan-400 border-cyan-500/30 bg-cyan-500/10", title: "Conceitos e Glossário", subtitle: "Terminologia essencial para dominar o sistema" },
  { id: "atalhos", icon: Keyboard, color: "text-teal-400 border-teal-500/30 bg-teal-500/10", title: "Atalhos e Dicas Rápidas", subtitle: "Truques para usar o sistema com velocidade máxima" },
  { id: "faq", icon: Lightbulb, color: "text-yellow-400 border-yellow-500/30 bg-yellow-500/10", title: "Perguntas Frequentes", subtitle: "Dúvidas comuns e respostas objetivas" },
];

function Tip({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 bg-amber-500/5 border border-amber-500/20 rounded p-3 text-sm text-amber-200/80">
      <Lightbulb className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

function Alert({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 bg-red-500/5 border border-red-500/20 rounded p-3 text-sm text-red-200/80">
      <AlertTriangle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

function Step({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-3">
      <div className="w-7 h-7 rounded-full bg-zinc-800 border border-zinc-700 flex items-center justify-center text-xs font-bold text-zinc-300 shrink-0 mt-0.5">{n}</div>
      <p className="text-sm text-zinc-300 leading-relaxed pt-1">{children}</p>
    </div>
  );
}

function CommandExample({ text }: { text: string }) {
  return (
    <div className="flex items-start gap-2 bg-violet-500/5 border-l-2 border-violet-500 pl-3 py-1.5 rounded-r text-sm text-gray-300 italic">
      <MessageSquare className="w-3.5 h-3.5 text-violet-400 mt-0.5 shrink-0" />
      <span>"{text}"</span>
    </div>
  );
}

function StatusBadge({ status }: { status: "AGUARDANDO" | "EM PRODUÇÃO" | "CONCLUÍDO" | "CANCELADA" | "ATRASADO" | "PAUSADO" }) {
  const styles: Record<string, string> = {
    "AGUARDANDO": "bg-blue-900/50 text-blue-300 border-blue-700",
    "EM PRODUÇÃO": "bg-emerald-900/50 text-emerald-300 border-emerald-700",
    "CONCLUÍDO": "bg-zinc-800 text-zinc-300 border-zinc-600",
    "CANCELADA": "bg-red-900/30 text-red-400 border-red-800",
    "ATRASADO": "bg-red-900/50 text-red-300 border-red-700 animate-pulse",
    "PAUSADO": "bg-amber-900/30 text-amber-300 border-amber-800",
  };
  return (
    <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${styles[status]}`}>{status}</span>
  );
}

export default function Analise() {
  const [activeSection, setActiveSection] = useState<string | null>(null);

  const toggle = (id: string) => setActiveSection(prev => prev === id ? null : id);

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto py-4">

        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-10 h-10 rounded bg-zinc-800 border border-zinc-700 flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-zinc-300" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-white tracking-tight">TUTORIAL DO SISTEMA</h1>
              <p className="text-sm text-zinc-500">PCP Co-piloto — Guia completo de uso</p>
            </div>
          </div>
          <div className="mt-4 p-4 bg-zinc-900 border border-zinc-800 rounded grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { icon: Package, label: "11 Módulos", sub: "cobertos neste guia" },
              { icon: Zap, label: "Co-piloto IA", sub: "assistente autônomo" },
              { icon: Target, label: "Tempo real", sub: "dados sincronizados" },
              { icon: Brain, label: "IA Aprendizado", sub: "aprende com suas decisões" },
            ].map(({ icon: Icon, label, sub }) => (
              <div key={label} className="flex items-center gap-2">
                <Icon className="w-4 h-4 text-zinc-500 shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-zinc-200">{label}</p>
                  <p className="text-xs text-zinc-600">{sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Accordion Sections */}
        <div className="space-y-2">
          {sections.map(({ id, icon: Icon, color, title, subtitle, badge }) => {
            const isOpen = activeSection === id;
            return (
              <div key={id} className={`border rounded-sm transition-all ${isOpen ? "border-zinc-700 bg-zinc-900/60" : "border-zinc-800 bg-zinc-900/30 hover:border-zinc-700"}`}>
                <button
                  onClick={() => toggle(id)}
                  className="w-full flex items-center gap-4 p-4 text-left"
                >
                  <div className={`w-9 h-9 rounded border flex items-center justify-center shrink-0 ${color}`}>
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold text-zinc-100">{title}</span>
                      {badge && (
                        <span className="text-xs px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-400 border border-violet-500/30 font-medium">{badge}</span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-500 mt-0.5">{subtitle}</p>
                  </div>
                  {isOpen ? <ChevronUp className="w-4 h-4 text-zinc-500 shrink-0" /> : <ChevronDown className="w-4 h-4 text-zinc-500 shrink-0" />}
                </button>

                {isOpen && (
                  <div className="px-4 pb-5 space-y-5 border-t border-zinc-800 pt-4">

                    {/* TELA INICIAL */}
                    {id === "inicio" && (
                      <>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                          A <strong className="text-zinc-200">Tela Inicial</strong> é a primeira tela que você vê ao fazer login. Funciona como a <em>Central de Comando</em> do sistema, apresentando um panorama executivo da situação atual da fábrica.
                        </p>
                        <div className="space-y-2">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">O que você encontra nesta tela</p>
                          <div className="space-y-3">
                            <Step n={1}><strong>Vídeo de fundo institucional</strong> com overlay escuro profissional e o título <em>"Central de Comando — PCP Co-Piloto"</em>.</Step>
                            <Step n={2}><strong>Indicadores de status</strong> no canto: LED verde pulsante indica que o ambiente está autenticado e operacional.</Step>
                            <Step n={3}><strong>Botão "Acessar Painel de O.E.E"</strong> — atalho direto para o Dashboard PCP com métricas de produtividade.</Step>
                            <Step n={4}><strong>Cards laterais de métricas em tempo real</strong>: mostram dados operacionais atualizados automaticamente (presentes em telas maiores).</Step>
                            <Step n={5}><strong>Seção de funcionalidades</strong> abaixo: apresenta os módulos disponíveis com ícones e descrições rápidas.</Step>
                          </div>
                        </div>
                        <div className="bg-zinc-800/60 rounded border border-zinc-700 p-4 space-y-2">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Menu lateral (Sidebar)</p>
                          <p className="text-sm text-zinc-400">O menu lateral à esquerda dá acesso a todos os módulos do sistema:</p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs text-zinc-400 mt-2">
                            {[
                              ["Início", "Tela inicial com visão geral"],
                              ["Nova Ordem", "Cadastrar nova OP de produção"],
                              ["Dashboard PCP", "Métricas e gráficos executivos"],
                              ["Programação Diária", "Tabela de programação por máquina"],
                              ["Planilha de Montagens", "Controle de kits e montagens"],
                              ["Prioridades", "Quadro de avisos e urgências"],
                              ["Tutorial", "Esta página de ajuda"],
                              ["Controle de Paradas", "Registro de paradas OEE"],
                              ["Configurações", "Cadastros de máquinas/produtos"],
                            ].map(([k, v]) => (
                              <div key={k} className="flex items-center gap-2">
                                <ArrowRight className="w-3 h-3 text-zinc-600 shrink-0" />
                                <span><strong className="text-zinc-300">{k}</strong> — {v}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                        <Tip>No celular, o menu lateral fica escondido. Toque no ícone ☰ no canto superior esquerdo para abri-lo.</Tip>
                      </>
                    )}

                    {/* NOVA ORDEM */}
                    {id === "nova-ordem" && (
                      <>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                          A tela <strong className="text-zinc-200">Nova Ordem</strong> é o ponto de entrada de qualquer pedido de produção no sistema. Ela é responsável por registrar, calcular e alocar automaticamente uma Ordem de Produção (OP) numa máquina específica.
                        </p>
                        <div className="space-y-2">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Passo a passo</p>
                          <div className="space-y-3">
                            <Step n={1}>Clique em <strong>"Nova Ordem"</strong> no menu lateral esquerdo.</Step>
                            <Step n={2}>Preencha o <strong>Nome do Cliente</strong> e o número da <strong>OP (Ordem de Produção)</strong>. Esses campos são identificadores únicos do pedido.</Step>
                            <Step n={3}>Escolha o <strong>Produto</strong> na lista suspensa. O produto já deve estar cadastrado em Configurações → Produtos.</Step>
                            <Step n={4}>Defina a quantidade em <strong>Metros</strong>. O sistema usa velocidade cadastrada (m/h) para calcular automaticamente o tempo necessário.</Step>
                            <Step n={5}>Escolha o <strong>Tipo de Produção</strong>: <em>Reposição</em> (vai para Programação Diária) ou <em>Montagem</em> (vai para Planilha de Montagens).</Step>
                            <Step n={6}>Selecione a <strong>Máquina (Tear)</strong> desejada. A IA analisa o histórico e sugere a mais adequada automaticamente.</Step>
                            <Step n={7}>Defina a <strong>Boca</strong> onde o produto será colocado. Um tear pode ter até 8 bocas simultâneas.</Step>
                            <Step n={8}>Informe a <strong>Data de Entrada</strong>. O sistema calcula a previsão de saída automaticamente, pulando sábados e domingos.</Step>
                            <Step n={9}>Clique em <strong>"Confirmar Programação"</strong> para salvar.</Step>
                          </div>
                        </div>
                        <Tip>A IA aprende com suas escolhas. Quanto mais você usa, mais precisas ficam as sugestões de máquina e boca.</Tip>
                        <Alert>Se o produto ainda não está cadastrado, você precisa ir em Configurações → Produtos antes de criar a ordem. O formulário não permite criar produtos novos diretamente.</Alert>
                        <div className="bg-zinc-800/60 rounded border border-zinc-700 p-4 space-y-2">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Fórmula do cálculo de prazo</p>
                          <div className="bg-zinc-900 rounded p-3 font-mono text-xs text-emerald-400 space-y-1">
                            <p>Horas necessárias = Metros ÷ Metros/Hora</p>
                            <p>Dias úteis = Horas ÷ 8 (jornada diária)</p>
                            <p>Data Saída = Data Entrada + Dias úteis</p>
                            <p className="text-zinc-500 mt-1">↳ Sábados e domingos são pulados automaticamente</p>
                          </div>
                        </div>
                        <div className="bg-zinc-800/60 rounded border border-zinc-700 p-4 space-y-2">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Campos e o que significam</p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                            {[
                              ["OP", "Número único do pedido do cliente. Ex: 10459"],
                              ["Boca", "Posição na máquina (1 a 8). Cada boca produz independente."],
                              ["Referência", "Código do produto. Ex: EL1000, Sport-X"],
                              ["Metros/Hora", "Velocidade de produção. Calculado automaticamente."],
                              ["Cor da Borracha", "Informação obrigatória para produtos do tipo EL."],
                              ["Data de Saída", "Calculada: entrada + dias necessários (úteis)."],
                            ].map(([k, v]) => (
                              <div key={k} className="flex flex-col gap-0.5">
                                <span className="text-xs font-bold text-zinc-300">{k}</span>
                                <span className="text-xs text-zinc-500">{v}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </>
                    )}

                    {/* PROGRAMAÇÃO DIÁRIA */}
                    {id === "programacao" && (
                      <>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                          A <strong className="text-zinc-200">Programação Diária</strong> é o painel operacional principal da fábrica. Exibe todas as ordens de <em>Reposição</em> agrupadas por máquina, organizadas por boca e sequência de produção.
                        </p>
                        <div className="space-y-2">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Como usar</p>
                          <div className="space-y-3">
                            <Step n={1}>Acesse <strong>"Programação Diária"</strong> pelo menu lateral. A tela carrega automaticamente todas as máquinas e suas ordens.</Step>
                            <Step n={2}>Cada aba representa uma <strong>máquina (Tear)</strong>. Clique na aba para ver as ordens daquela máquina.</Step>
                            <Step n={3}><strong>Clique em qualquer célula</strong> para editá-la diretamente — sem popups. O dado é salvo ao confirmar (Enter) ou sair do campo (blur).</Step>
                            <Step n={4}>Para mudar o <strong>status</strong>, clique na célula de status e escolha no dropdown: Aguardando, Em Produção, Concluído, Cancelada.</Step>
                            <Step n={5}>Use <strong>Drag-and-Drop</strong> para reordenar linhas arrastando pelo ícone de gripper (⠿) no início da linha. A sequência é atualizada automaticamente.</Step>
                            <Step n={6}>Use o campo de filtro por <strong>BOCA</strong> para ver somente as ordens de uma boca específica.</Step>
                            <Step n={7}>Clique em <strong>"Imprimir"</strong> para gerar o relatório físico das tabelas de produção do dia.</Step>
                          </div>
                        </div>
                        <div className="space-y-2">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Tabela de status</p>
                          <div className="flex flex-wrap gap-2">
                            <div className="flex items-center gap-2 text-xs text-zinc-400"><StatusBadge status="AGUARDANDO" /> Na fila, ainda não iniciou</div>
                            <div className="flex items-center gap-2 text-xs text-zinc-400"><StatusBadge status="EM PRODUÇÃO" /> Sendo fabricado agora</div>
                            <div className="flex items-center gap-2 text-xs text-zinc-400"><StatusBadge status="CONCLUÍDO" /> Finalizado com sucesso</div>
                            <div className="flex items-center gap-2 text-xs text-zinc-400"><StatusBadge status="CANCELADA" /> Cancelado, não produzido</div>
                            <div className="flex items-center gap-2 text-xs text-zinc-400"><StatusBadge status="ATRASADO" /> Passou da data de entrega</div>
                          </div>
                        </div>
                        <Tip>Ordens com entrega vencida piscam em vermelho automaticamente. Isso facilita a priorização visual no chão de fábrica.</Tip>
                        <Alert>Alterar a sequência não altera as datas de entrada/saída. Se necessário, ajuste as datas manualmente após a reordenação.</Alert>
                        <div className="bg-zinc-800/60 rounded border border-zinc-700 p-4 space-y-2">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Cores das linhas na tabela</p>
                          <div className="space-y-1.5 text-xs text-zinc-400">
                            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm bg-zinc-900 border border-zinc-700" /> <strong className="text-zinc-200">Texto Preto/Branco</strong> — Ordem em produção agora (status EM PRODUÇÃO)</div>
                            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm bg-blue-900 border border-blue-700" /> <strong className="text-blue-300">Texto Azul</strong> — Ordem aguardando na fila (AGUARDANDO)</div>
                            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm bg-emerald-900 border border-emerald-700" /> <strong className="text-emerald-300">Texto Verde</strong> — Ordem finalizada com sucesso (CONCLUÍDO)</div>
                            <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-sm bg-red-900 border border-red-700" /> <strong className="text-red-300">Piscando Vermelho</strong> — Ordem atrasada (data de entrega vencida)</div>
                          </div>
                        </div>
                        <Tip>Use os botões "Download Excel" e "Imprimir" no topo da tabela para exportar ou imprimir a programação do tear selecionado. A impressão é otimizada para papel A4.</Tip>
                      </>
                    )}

                    {/* MONTAGENS */}
                    {id === "montagens" && (
                      <>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                          A <strong className="text-zinc-200">Planilha de Montagens</strong> controla kits, conjuntos e pedidos de tipo <em>Montagem</em>. Diferente da Programação Diária (que é por boca), aqui você gerencia manualmente a prioridade e o andamento de cada montagem.
                        </p>
                        <div className="space-y-3">
                          <Step n={1}>Acesse <strong>"Planilha de Montagens"</strong> no menu lateral.</Step>
                          <Step n={2}>As montagens são exibidas <strong>ordenadas por prioridade</strong> (1° Urgente → 4° Baixa). Você pode reordenar arrastando as linhas.</Step>
                          <Step n={3}>Clique em qualquer célula para editar: cliente, referência, cor, metros, datas de início/fim/entrega e anotações.</Step>
                          <Step n={4}>Para alterar a <strong>prioridade</strong>, clique na célula correspondente e selecione no dropdown. A tabela se reorganiza automaticamente.</Step>
                          <Step n={5}>Use o filtro <strong>"Filtrar por Tear"</strong> no topo para ver somente as montagens de um tear específico.</Step>
                          <Step n={6}>Marque montagens com as caixas de seleção e clique em <strong>"Excluir Selecionadas"</strong> para remover em lote.</Step>
                          <Step n={7}>Clique em <strong>"Download Excel"</strong> para exportar os dados em CSV, ou <strong>"Imprimir"</strong> para gerar o relatório impresso.</Step>
                        </div>
                        <div className="space-y-2 mt-3">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Painel de cronômetro por operador</p>
                          <p className="text-sm text-zinc-400">Cada tear na planilha de montagens tem um painel de controle de tempo onde o operador:</p>
                          <div className="space-y-3 mt-1">
                            <Step n={1}>Seleciona seu <strong>nome no dropdown</strong> de operadores.</Step>
                            <Step n={2}>Clica em <strong className="text-emerald-400">▶ Iniciar Montagem</strong> para iniciar o cronômetro daquela máquina.</Step>
                            <Step n={3}>Pode clicar em <strong className="text-amber-400">⏸ Pausar</strong> e depois <strong className="text-emerald-400">▶ Retomar</strong> se houver interrupção.</Step>
                            <Step n={4}>Ao concluir, clica em <strong className="text-blue-400">✓ Concluir</strong>: o sistema registra o tempo total e marca as ordens da máquina como <em>CONCLUÍDO</em>.</Step>
                          </div>
                        </div>
                        <Tip>O tempo registrado alimenta o Dashboard PCP com métricas de produtividade por operador e média de tempo por boca.</Tip>
                        <Alert>Ao clicar em "Concluir", TODAS as ordens ativas daquele tear na planilha de montagens são marcadas como CONCLUÍDO de uma vez. Certifique-se de que todas as bocas realmente terminaram antes de concluir.</Alert>
                        <div className="bg-zinc-800/60 rounded border border-zinc-700 p-4 space-y-2">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Níveis de prioridade na tabela</p>
                          <div className="space-y-1.5 text-xs text-zinc-400">
                            <div className="flex items-center gap-2"><span className="font-bold text-red-400 w-6">1°</span> URGENTE — Deve ser montado imediatamente, sem exceção</div>
                            <div className="flex items-center gap-2"><span className="font-bold text-orange-400 w-6">2°</span> ALTA — Prioridade elevada, montar logo após as urgentes</div>
                            <div className="flex items-center gap-2"><span className="font-bold text-yellow-400 w-6">3°</span> MÉDIA — Prioridade normal, sequência padrão de fábrica</div>
                            <div className="flex items-center gap-2"><span className="font-bold text-zinc-500 w-6">4°</span> BAIXA — Pode esperar, sem pressão de prazo</div>
                          </div>
                        </div>
                      </>
                    )}

                    {/* PRIORIDADES */}
                    {id === "prioridades" && (
                      <>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                          O <strong className="text-zinc-200">Quadro de Prioridades</strong> é um painel visual de quadros Kanban que funciona como mural de avisos digital da fábrica. Qualquer alteração feita aqui é vista por todos conectados ao sistema em tempo real.
                        </p>
                        <div className="space-y-3">
                          <Step n={1}>Acesse <strong>"Prioridades"</strong> no menu. O quadro exibe todos os cartões adicionados para o dia.</Step>
                          <Step n={2}>Clique em <strong>"+ Adicionar"</strong> para criar um novo cartão de alerta. Preencha: máquina, referência, cliente, observação e status.</Step>
                          <Step n={3}>Os cartões têm 4 categorias de urgência: <strong>Urgente</strong> (vermelho), <strong>Alta</strong> (laranja), <strong>Prioridade</strong> (amarelo) e <strong>Padrão</strong> (cinza).</Step>
                          <Step n={4}>Para editar um cartão, clique diretamente nele e altere os campos. As mudanças são salvas automaticamente.</Step>
                          <Step n={5}>Para remover, clique no <strong>ícone de lixeira</strong> no canto superior direito do cartão.</Step>
                          <Step n={6}>Use <strong>"Limpar Dia"</strong> para remover todos os cartões ao final do expediente e preparar o quadro para o próximo dia.</Step>
                        </div>
                        <div className="bg-zinc-800/60 rounded border border-zinc-700 p-4">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest mb-2">Quando usar o Quadro de Prioridades</p>
                          <div className="space-y-2 text-sm text-zinc-400">
                            {[
                              "Máquina em manutenção emergencial que todos precisam saber",
                              "Pedido urgente de cliente VIP que deve ser atendido primeiro",
                              "Falta de matéria-prima que vai parar a produção",
                              "Comunicados operacionais de turno para os operadores",
                            ].map(t => (
                              <div key={t} className="flex items-start gap-2">
                                <ArrowRight className="w-3.5 h-3.5 text-zinc-600 mt-0.5 shrink-0" />
                                <span>{t}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                        <Tip>O Co-piloto IA também pode adicionar, remover e alterar cartões de prioridade pelo chat. Diga: "Coloque a máquina 4 como URGENTE no quadro."</Tip>
                        <Alert>Ao clicar em "Limpar Dia", todos os cartões são apagados permanentemente. Essa ação não pode ser desfeita.</Alert>
                      </>
                    )}

                    {/* PARADAS */}
                    {id === "paradas" && (
                      <>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                          O módulo de <strong className="text-zinc-200">Controle de Paradas</strong> registra os eventos que interrompem a produção das máquinas. Os dados alimentam o indicador de OEE (Overall Equipment Effectiveness) — a eficiência global do equipamento.
                        </p>
                        <div className="space-y-3">
                          <Step n={1}>Acesse <strong>"Controle de Paradas"</strong> no menu.</Step>
                          <Step n={2}>Para registrar uma parada, clique em <strong>"+ Nova Parada"</strong>.</Step>
                          <Step n={3}>Selecione a <strong>máquina</strong> afetada, informe o <strong>motivo</strong> da parada e a <strong>hora de início</strong>. Clique em "Registrar".</Step>
                          <Step n={4}>Quando a máquina voltar a operar, localize a parada na lista e clique em <strong>"Finalizar Parada"</strong>. O sistema calcula automaticamente a duração total.</Step>
                          <Step n={5}>A lista de paradas registradas fica disponível para consulta com duração, motivo e status (em andamento ou finalizada).</Step>
                        </div>
                        <div className="bg-zinc-800/60 rounded border border-zinc-700 p-4 space-y-2">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Tipos comuns de parada</p>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-sm text-zinc-400">
                            {[
                              "Manutenção preventiva programada",
                              "Quebra mecânica / elétrica",
                              "Falta de matéria-prima",
                              "Setup de máquina (troca de produto)",
                              "Parada por qualidade (retrabalho)",
                              "Falta de operador / absenteísmo",
                            ].map(t => (
                              <div key={t} className="flex items-center gap-2">
                                <PauseCircle className="w-3.5 h-3.5 text-orange-500 shrink-0" />
                                <span className="text-xs">{t}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                        <Tip>Registrar paradas com precisão é essencial para calcular a disponibilidade real das máquinas e planejar manutenções preventivas.</Tip>
                        <Alert>Paradas não finalizadas continuam acumulando tempo. Lembre-se de finalizar a parada assim que a máquina voltar a operar.</Alert>
                        <Tip>Você também pode registrar e finalizar paradas pelo Co-piloto IA sem precisar navegar até esta tela. Diga: "Registre parada na máquina 4, falta de matéria-prima."</Tip>
                      </>
                    )}

                    {/* DASHBOARD */}
                    {id === "dashboard" && (
                      <>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                          O <strong className="text-zinc-200">Dashboard PCP</strong> é a central de inteligência operacional da fábrica. Consolida dados de todas as áreas em métricas visuais para decisões rápidas.
                        </p>
                        <div className="space-y-2">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Painéis disponíveis</p>
                          <div className="grid grid-cols-1 gap-3">
                            {[
                              { icon: TrendingUp, color: "text-emerald-400", title: "Produtividade Geral", desc: "Total de metros produzidos vs. meta diária. Mostra a taxa de conclusão em tempo real." },
                              { icon: BarChart3, color: "text-blue-400", title: "Gestão por Máquina", desc: "Exibe quantas OPs cada tear tem ativa, concluída e atrasada, com uso por boca." },
                              { icon: Clock, color: "text-amber-400", title: "Gestão Setorial — Montagem", desc: "Cards de performance por operador: tempo total por sessão, quantidade de bocas montadas e média de tempo por boca." },
                              { icon: AlertTriangle, color: "text-red-400", title: "Alertas de Atraso", desc: "Ordens que ultrapassaram a data de entrega são destacadas para ação imediata." },
                              { icon: User, color: "text-purple-400", title: "Ranking de Montadores", desc: "Classifica operadores por produtividade com base nos registros de tempo das sessões de montagem." },
                              { icon: Star, color: "text-yellow-400", title: "Histórico de Ordens Concluídas", desc: "Consulta de todas as ordens já finalizadas com filtro por data." },
                            ].map(({ icon: DIcon, color, title, desc }) => (
                              <div key={title} className="flex items-start gap-3 bg-zinc-800/40 border border-zinc-800 rounded p-3">
                                <DIcon className={`w-4 h-4 shrink-0 mt-0.5 ${color}`} />
                                <div>
                                  <p className="text-sm font-medium text-zinc-200">{title}</p>
                                  <p className="text-xs text-zinc-500 mt-0.5">{desc}</p>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="space-y-2">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Como usar o Dashboard</p>
                          <div className="space-y-3">
                            <Step n={1}>Acesse <strong>"Dashboard PCP"</strong> pelo menu lateral.</Step>
                            <Step n={2}>Use os <strong>filtros de data</strong> no topo para definir o período de análise (início e fim).</Step>
                            <Step n={3}>Role a página para ver cada seção: produtividade, gestão por máquina, montagens e histórico.</Step>
                            <Step n={4}>Na seção <strong>"Gestão Setorial"</strong>, os cards mostram cada sessão de montagem concluída com tempo total, bocas montadas e média por boca.</Step>
                            <Step n={5}>Na seção <strong>"Histórico"</strong>, veja todas as ordens finalizadas filtradas pelo período selecionado.</Step>
                          </div>
                        </div>
                        <Tip>O Dashboard é atualizado automaticamente a cada poucos segundos. Não é necessário recarregar a página para ver dados novos.</Tip>
                        <Tip>Os cards de montagem mostram o tempo que cada operador levou por sessão. Use esses dados para identificar gargalos e otimizar a produtividade da equipe.</Tip>
                      </>
                    )}

                    {/* NOTIFICAÇÕES */}
                    {id === "notificacoes" && (
                      <>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                          A <strong className="text-zinc-200">Central de Notificações</strong> é o sistema de alertas inteligentes do PCP. Ela monitora automaticamente todas as ordens e montagens, gerando avisos quando detecta atrasos ou problemas.
                        </p>
                        <div className="space-y-2">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Como funciona</p>
                          <div className="space-y-3">
                            <Step n={1}>O ícone de <strong>sino (🔔)</strong> no canto superior direito mostra o contador de notificações pendentes.</Step>
                            <Step n={2}>Clique no sino para abrir o <strong>painel de Notificações</strong> com todos os alertas ativos.</Step>
                            <Step n={3}>As notificações são <strong>agrupadas por OP</strong> — se uma OP tiver múltiplas bocas atrasadas, elas aparecem consolidadas num único alerta.</Step>
                            <Step n={4}>Pop-ups aparecem automaticamente no canto inferior direito quando um novo alerta é gerado. Quando o pop-up desaparece, ele vai para o <strong>histórico de notificações</strong>.</Step>
                            <Step n={5}>Clique em <strong>"Dispensar"</strong> em cada notificação para removê-la da lista ativa (ela continua salva no histórico).</Step>
                          </div>
                        </div>
                        <div className="bg-zinc-800/60 rounded border border-zinc-700 p-4 space-y-2">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Tipos de notificação gerados</p>
                          <div className="space-y-1.5 text-xs text-zinc-400">
                            <div className="flex items-center gap-2"><AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" /> <strong className="text-red-300">Atraso de Produção</strong> — OP ultrapassou a data de entrega prevista</div>
                            <div className="flex items-center gap-2"><AlertTriangle className="w-3.5 h-3.5 text-orange-400 shrink-0" /> <strong className="text-orange-300">Atraso de Montagem</strong> — Montagem ultrapassou a data de entrega</div>
                            <div className="flex items-center gap-2"><CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" /> <strong className="text-emerald-300">Ação do Sistema</strong> — Confirmações de edições, exclusões e criações</div>
                            <div className="flex items-center gap-2"><Info className="w-3.5 h-3.5 text-blue-400 shrink-0" /> <strong className="text-blue-300">Informativo</strong> — Avisos gerais e mensagens do sistema</div>
                          </div>
                        </div>
                        <Tip>Todas as notificações do sistema (toasts de sucesso, erro e info) são automaticamente salvas no histórico de notificações, mesmo após desaparecerem da tela.</Tip>
                      </>
                    )}

                    {/* COPILOTO */}
                    {id === "copiloto" && (
                      <>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                          O <strong className="text-zinc-200">Co-piloto PCP</strong> é um assistente de inteligência artificial integrado que entende linguagem natural e executa ações reais no sistema. Ele acessa os mesmos dados que você e pode operar em lote com um único comando.
                        </p>
                        <p className="text-sm text-zinc-400">Para abrir o Co-piloto, clique no <strong className="text-violet-400">botão roxo flutuante ✨ AI</strong> no canto inferior direito de qualquer tela do sistema.</p>

                        <div className="space-y-4">

                          <div className="border border-zinc-800 rounded p-4 space-y-3">
                            <h3 className="text-sm font-bold text-yellow-400 flex items-center gap-2">
                              <BarChart3 className="w-4 h-4" />
                              1. Consultas e Análises
                            </h3>
                            <p className="text-xs text-zinc-500">Faça perguntas sobre o estado atual da fábrica. O Co-piloto lê todos os dados em tempo real e responde com tabelas e resumos objetivos.</p>
                            <div className="space-y-1.5">
                              <CommandExample text="Analise a produção atual e me mostre os possíveis gargalos." />
                              <CommandExample text="Temos alguma máquina parada neste exato momento?" />
                              <CommandExample text="Me diga quantas montagens estão ativas para o cliente Dakota." />
                              <CommandExample text="Qual máquina tem mais bocas disponíveis agora?" />
                              <CommandExample text="Me dê um resumo das ordens atrasadas com nome do cliente e data prevista." />
                            </div>
                          </div>

                          <div className="border border-zinc-800 rounded p-4 space-y-3">
                            <h3 className="text-sm font-bold text-yellow-400 flex items-center gap-2">
                              <Flame className="w-4 h-4" />
                              2. Quadro de Prioridades (Comando Direto)
                            </h3>
                            <p className="text-xs text-zinc-500">O Co-piloto interage diretamente com o painel de Prioridades, adicionando, removendo e atualizando cartões pelo chat.</p>
                            <div className="space-y-1.5">
                              <CommandExample text="Coloque a máquina 4 como URGENTE no quadro de prioridades do dia." />
                              <CommandExample text="A máquina 8 quebrou. Remova ela do quadro de prioridades agora." />
                              <CommandExample text="Adicione os tears 1, 2 e 5 no quadro com status Prioridade." />
                              <CommandExample text="Passe o tear 3 e o tear 7 para URGENTE no quadro." />
                            </div>
                          </div>

                          <div className="border border-zinc-800 rounded p-4 space-y-3">
                            <h3 className="text-sm font-bold text-yellow-400 flex items-center gap-2">
                              <PauseCircle className="w-4 h-4" />
                              3. Registro de Paradas (Chão de Fábrica)
                            </h3>
                            <p className="text-xs text-zinc-500">Registre paradas pelo chat no momento exato em que o operador avisar. Dispensa navegação até o módulo de paradas.</p>
                            <div className="space-y-1.5">
                              <CommandExample text="Registre uma parada agora na máquina 4. Motivo: Falta de matéria-prima (Poliuretano)." />
                              <CommandExample text="O tear 2 quebrou. Registre parada por manutenção severa." />
                              <CommandExample text="A máquina 4 voltou a operar. Finalize a parada dela." />
                              <CommandExample text="O tear 1 está parado por falta de fios. Registre no sistema." />
                            </div>
                          </div>

                          <div className="border border-zinc-800 rounded p-4 space-y-3">
                            <h3 className="text-sm font-bold text-yellow-400 flex items-center gap-2">
                              <Plus className="w-4 h-4" />
                              4. Criação em Lote (Clone de OPs)
                            </h3>
                            <p className="text-xs text-zinc-500">Mande o Co-piloto criar dezenas de montagens idênticas com um único comando. Poupa horas de cadastro manual.</p>
                            <div className="space-y-1.5">
                              <CommandExample text="Crie 5 montagens iguais ao último pedido do cliente Olympikus, todas na máquina 3." />
                              <CommandExample text="Duplique a OP 10459 exatamente 8 vezes e coloque todas na máquina 1." />
                              <CommandExample text="Faça 10 cópias da montagem do cliente Beira Rio e mande para o Tear 4." />
                            </div>
                          </div>

                          <div className="border border-zinc-800 rounded p-4 space-y-3">
                            <h3 className="text-sm font-bold text-yellow-400 flex items-center gap-2">
                              <Zap className="w-4 h-4" />
                              5. Realocações e Cancelamentos em Lote
                            </h3>
                            <p className="text-xs text-zinc-500">O Co-piloto pode transferir, alterar status ou excluir dezenas de ordens usando filtros e raciocínio lógico com um único comando.</p>
                            <div className="space-y-1.5">
                              <CommandExample text="Transfira todas as montagens da máquina 10 para a máquina 12. A máquina 10 vai entrar em manutenção." />
                              <CommandExample text="Pause todas as ordens de produção do cliente Usaflex imediatamente (status: AGUARDANDO)." />
                              <CommandExample text="Baixe a prioridade das montagens da Olympikus para 2° e coloque a Puma como 1° urgente." />
                              <CommandExample text="Localize a OP 1492 e preencha nas observações: FALTA MATÉRIA-PRIMA VERDE. Depois pause a ordem." />
                              <CommandExample text="Apague todas as montagens pendentes da OP 10459." />
                            </div>
                          </div>

                          <div className="border border-zinc-800 rounded p-4 space-y-3">
                            <h3 className="text-sm font-bold text-yellow-400 flex items-center gap-2">
                              <Package className="w-4 h-4" />
                              6. Cadastros Administrativos
                            </h3>
                            <p className="text-xs text-zinc-500">Crie e atualize produtos e máquinas pelo chat, sem precisar navegar até as telas de configuração.</p>
                            <div className="space-y-1.5">
                              <CommandExample text="Crie um novo produto com referência SPORT-X, velocidade 20m/h, ativo." />
                              <CommandExample text="Altere a largura padrão do produto EL1000 para 16mm." />
                              <CommandExample text="Apague a máquina 9 do sistema." />
                              <CommandExample text="Atualize o produto TIRAS-Y para ter velocidade de 18 metros por hora." />
                            </div>
                          </div>

                        </div>
                        <Alert>O Co-piloto executa ações reais e permanentes no banco de dados. Revise o que está pedindo antes de confirmar ações destrutivas (apagar, cancelar em lote).</Alert>
                      </>
                    )}

                    {/* CONFIGURAÇÕES */}
                    {id === "configuracoes" && (
                      <>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                          O módulo de <strong className="text-zinc-200">Configurações</strong> centraliza todos os cadastros essenciais do sistema: máquinas, produtos, operadores e dados da empresa.
                        </p>
                        <div className="grid grid-cols-1 gap-4">
                          {[
                            {
                              title: "Cadastro de Máquinas",
                              steps: [
                                "Acesse Configurações → Máquinas.",
                                "Clique em '+ Nova Máquina' e preencha: nome (ex: Tear 01), número de bocas e largura máxima.",
                                "Ative a máquina para que ela apareça nas telas de programação.",
                                "Para desativar temporariamente uma máquina, use o toggle 'Ativa/Inativa'.",
                              ],
                            },
                            {
                              title: "Cadastro de Produtos",
                              steps: [
                                "Acesse Configurações → Produtos.",
                                "Preencha: Referência (código único), Nome do produto, Metros/Hora (velocidade de fabricação).",
                                "Adicione Largura e Cor se aplicável.",
                                "Para produtos de solado (EL), adicione a Cor da Borracha — campo obrigatório para a programação.",
                              ],
                            },
                            {
                              title: "Cadastro de Operadores",
                              steps: [
                                "Acesse Configurações → Operadores de Montagem.",
                                "Adicione o nome de cada operador que vai usar o cronômetro de montagem.",
                                "Os operadores ficam disponíveis no dropdown da Planilha de Montagens.",
                              ],
                            },
                            {
                              title: "Perfil da Empresa",
                              steps: [
                                "Acesse Configurações → Perfil da Empresa.",
                                "Preencha nome da empresa, setor, contato e metas de produtividade diária.",
                                "Essas informações aparecem nos relatórios gerados pelo sistema.",
                              ],
                            },
                          ].map(({ title, steps }) => (
                            <div key={title} className="bg-zinc-800/40 border border-zinc-800 rounded p-4 space-y-2">
                              <p className="text-sm font-bold text-zinc-200 flex items-center gap-2">
                                <Settings className="w-4 h-4 text-zinc-500" />
                                {title}
                              </p>
                              <div className="space-y-2">
                                {steps.map((s, i) => <Step key={i} n={i + 1}>{s}</Step>)}
                              </div>
                            </div>
                          ))}
                        </div>
                        <Tip>Toda alteração feita nos cadastros é refletida imediatamente em todas as telas do sistema. Não precisa recarregar a página.</Tip>
                        <Alert>Ao desativar ou excluir uma máquina, todas as ordens associadas a ela deixam de aparecer nas planilhas ativas. Os dados históricos são preservados.</Alert>
                      </>
                    )}

                    {/* CONCEITOS */}
                    {id === "conceitos" && (
                      <>
                        <p className="text-sm text-zinc-400 mb-4">Glossário completo dos termos usados no sistema PCP Co-piloto.</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {[
                            ["OP", "Ordem de Produção. Identificador único de um pedido. Ex: OP 10459."],
                            ["Boca", "Posição de trabalho num tear. Cada boca produz um fio independente. Um tear pode ter até 8 bocas simultâneas."],
                            ["Reposição", "Tipo de produção para estoque padrão. Aparece na Programação Diária."],
                            ["Montagem", "Tipo de produção de kits específicos por OP. Aparece na Planilha de Montagens."],
                            ["Sequência", "Ordem de produção dentro de um tear. O sistema respeita a sequência no cálculo das datas."],
                            ["OEE", "Overall Equipment Effectiveness — indicador de eficiência da máquina. E(disponibilidade × desempenho × qualidade)."],
                            ["Setup", "Tempo de troca de produto numa máquina. Conta como parada para fins de OEE."],
                            ["Lead Time", "Tempo total entre entrada da OP e entrega ao cliente."],
                            ["Tear", "Máquina de tecelagem. No PCP, toda máquina de produção é chamada de tear."],
                            ["Alimentador", "Indica se o tear possui alimentador de fio (COM) ou não (SEM). Impacta compatibilidade."],
                            ["Metros/Hora", "Velocidade de produção do produto num tear específico. Base do cálculo de prazo."],
                            ["m/h", "Abreviação de Metros por Hora. Velocidade do produto cadastrado."],
                            ["Drag-and-Drop", "Recurso para reordenar linhas arrastando e soltando pelo ícone ⠿ (gripper)."],
                            ["Soft Delete", "Ao excluir um item no sistema, ele é marcado como inativo mas nunca apagado permanentemente do banco."],
                            ["Status", "Estado atual de uma ordem: AGUARDANDO, EM PRODUÇÃO, CONCLUÍDO, CANCELADA ou PAUSADO."],
                            ["Cronômetro", "Timer que registra o tempo de montagem por operador. Pode pausar e retomar."],
                          ].map(([k, v]) => (
                            <div key={k} className="border border-zinc-800 rounded p-3 bg-zinc-900/30">
                              <p className="text-sm font-bold text-cyan-400 mb-1">{k}</p>
                              <p className="text-xs text-zinc-500 leading-relaxed">{v}</p>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {/* ATALHOS */}
                    {id === "atalhos" && (
                      <>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                          Dicas práticas para usar o sistema com eficiência máxima no dia a dia.
                        </p>
                        <div className="grid grid-cols-1 gap-3">
                          {[
                            { icon: MousePointer, title: "Edição Inline", desc: "Em qualquer tabela (Programação, Montagens), clique diretamente numa célula para editá-la. Pressione Enter para salvar ou Esc para cancelar." },
                            { icon: GripVertical, title: "Drag-and-Drop", desc: "Arraste linhas pelo ícone ⠿ no início da linha para reordenar. Funciona na Programação Diária e na Planilha de Montagens." },
                            { icon: Printer, title: "Impressão Otimizada", desc: "Clique em 'Imprimir' em qualquer tabela. O sistema esconde menus e botões e gera um layout limpo para papel A4." },
                            { icon: Download, title: "Exportar para Excel", desc: "Os botões 'Download Excel' geram arquivos CSV que podem ser abertos diretamente no Microsoft Excel ou Google Sheets." },
                            { icon: Search, title: "Filtros de Tear e Boca", desc: "Use os dropdowns de filtro no topo das tabelas para ver somente uma máquina ou boca específica." },
                            { icon: RefreshCw, title: "Atualização Automática", desc: "Os dados são sincronizados automaticamente a cada 2-3 segundos. Não precisa recarregar a página para ver alterações de outros usuários." },
                            { icon: MessageSquare, title: "Co-piloto para Ações em Lote", desc: "Para editar muitas ordens de uma vez, use o Co-piloto IA. Um comando como 'Transfira todas as OPs da máquina 5 para a 7' economiza horas de edição manual." },
                            { icon: Eye, title: "Cores e Indicadores Visuais", desc: "O sistema usa cores para comunicar status: azul = aguardando, verde = concluído, vermelho = atrasado. Itens atrasados piscam para chamar atenção." },
                            { icon: Bell, title: "Notificações Persistentes", desc: "Todos os toasts (popups de sucesso/erro) são salvos no histórico de notificações. Mesmo que saia da tela, você pode consultar depois." },
                          ].map(({ icon: AIcon, title, desc }) => (
                            <div key={title} className="flex items-start gap-3 bg-zinc-800/40 border border-zinc-800 rounded p-3">
                              <AIcon className="w-4 h-4 shrink-0 mt-0.5 text-teal-400" />
                              <div>
                                <p className="text-sm font-medium text-zinc-200">{title}</p>
                                <p className="text-xs text-zinc-500 mt-0.5">{desc}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                        <Tip>A combinação mais poderosa do sistema é: cadastre os dados normalmente usando as planilhas, e para ações em massa ou consultas complexas, use o Co-piloto IA pelo chat.</Tip>
                      </>
                    )}

                    {/* FAQ */}
                    {id === "faq" && (
                      <>
                        <div className="space-y-4">
                          {[
                            {
                              q: "Como a IA recomenda o tear para uma nova ordem?",
                              a: "A IA analisa o histórico de alocações de cada produto, verifica compatibilidade de largura com as bocas disponíveis e escolhe o tear com maior frequência de sucesso para aquela referência. Quanto mais você usa, mais preciso fica."
                            },
                            {
                              q: "Como é calculada a data de saída automaticamente?",
                              a: "Data de saída = Data de entrada + Dias de produção. Os dias são calculados assim: (metros ÷ metros/hora) ÷ horas/dia. O sistema pula automaticamente sábados e domingos no cálculo."
                            },
                            {
                              q: "Posso editar uma ordem depois de confirmar?",
                              a: "Sim. Na Programação Diária basta clicar em qualquer célula da ordem para editar. Na Planilha de Montagens idem. Todas as alterações são salvas automaticamente ao sair do campo."
                            },
                            {
                              q: "O que acontece quando mudo o status para CONCLUÍDO?",
                              a: "A ordem vai para o histórico de ordens concluídas e não é mais exibida na programação ativa. Os dados ficam disponíveis no Dashboard e para consulta do Co-piloto."
                            },
                            {
                              q: "Qual a diferença entre Reposição e Montagem?",
                              a: "Reposição é produção contínua para estoque (aparece na Programação Diária). Montagem é produção de kits específicos por OP, com cronômetro de operador e controle de prioridade (aparece na Planilha de Montagens)."
                            },
                            {
                              q: "Como remover uma ordem que foi cadastrada errado?",
                              a: "Na Programação Diária, mude o status para CANCELADA (fica marcada mas não some). Para apagar definitivamente, use o botão Remover na linha, ou peça ao Co-piloto: 'Apague a OP [número].'"
                            },
                            {
                              q: "O Co-piloto pode agir sem minha confirmação?",
                              a: "Sim. Para consultas, ele responde direto. Para ações (criar, editar, apagar), ele executa imediatamente ao receber o comando. Não há etapa de confirmação. Por isso, seja preciso nos comandos com ações destrutivas."
                            },
                            {
                              q: "O sistema funciona em celular/tablet?",
                              a: "Sim. O sistema tem layout responsivo. Em telas menores, a sidebar fica recolhida e é acessada pelo botão menu (☰) no topo. As tabelas têm scroll horizontal para acomodar todas as colunas."
                            },
                            {
                              q: "Os dados são perdidos se a internet cair?",
                              a: "As alterações em progresso (não salvas) são perdidas. Mas tudo que já foi salvo fica no banco de dados na nuvem e fica disponível assim que a conexão voltar."
                            },
                            {
                              q: "O que é o aprendizado da IA e como funciona?",
                              a: "Toda vez que você programa uma ordem, a IA registra a decisão (máquina, boca, referência). Com o tempo, ela identifica padrões como 'produto X sempre vai na máquina 3, boca 1'. Na próxima vez que você programar o mesmo produto, a IA sugere automaticamente a alocação mais frequente com sucesso."
                            },
                            {
                              q: "Onde vejo o histórico de notificações?",
                              a: "Clique no ícone de sino (🔔) no canto superior direito de qualquer tela. Todas as notificações geradas pelo sistema ficam salvas ali, incluindo toasts que já desapareceram da tela."
                            },
                          ].map(({ q, a }) => (
                            <div key={q} className="border border-zinc-800 rounded p-4 space-y-2">
                              <div className="flex items-start gap-2">
                                <Info className="w-4 h-4 text-yellow-400 mt-0.5 shrink-0" />
                                <p className="text-sm font-semibold text-zinc-200">{q}</p>
                              </div>
                              <p className="text-sm text-zinc-500 leading-relaxed pl-6">{a}</p>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <div className="mt-10 pt-6 border-t border-zinc-900 text-center space-y-1">
          <p className="text-xs text-zinc-600">PCP Co-piloto — Sistema de Controle de Produção Têxtil</p>
          <p className="text-xs text-zinc-700">Desenvolvido por <span className="text-zinc-500">SyncroWork Tech</span></p>
        </div>

      </div>
    </DashboardLayout>
  );
}
