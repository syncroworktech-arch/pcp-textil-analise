import DashboardLayout from "@/components/DashboardLayout";
import { useState } from "react";
import {
  ChevronDown, ChevronUp, Plus, LayoutDashboard, Calendar, Box,
  Flame, MessageSquare, Settings, PauseCircle, AlertTriangle,
  CheckCircle, Clock, BarChart3, User, BookOpen, Zap, Target,
  ArrowRight, Info, Star, Shield, Lightbulb, TrendingUp, Package,
  Home, Bell, Keyboard, Brain, FileText, Printer, Download,
  GripVertical, MousePointer, Eye, RefreshCw, Search, Sparkles, SunMoon, Camera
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
  { id: "novidades", icon: Sparkles, color: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10", title: "O que há de novo", subtitle: "Resumo das melhorias mais recentes do PCP OS", badge: "Novo" },
  { id: "inicio", icon: Home, color: "text-sky-400 border-sky-500/30 bg-sky-500/10", title: "Tela Inicial (Central de Comando)", subtitle: "Entrada no sistema e visão geral", badge: "Começo" },
  { id: "nova-ordem", icon: Plus, color: "text-blue-400 border-blue-500/30 bg-blue-500/10", title: "Nova Ordem de Produção", subtitle: "Leitura da OP por foto ou PDF, recomendação de tear e bocas, histórico", badge: "Início Rápido" },
  { id: "programacao", icon: Calendar, color: "text-emerald-400 border-emerald-500/30 bg-emerald-500/10", title: "Programação Diária", subtitle: "Gerencie a produção boca a boca no tear" },
  { id: "montagens", icon: Box, color: "text-amber-400 border-amber-500/30 bg-amber-500/10", title: "Planilha de Montagens", subtitle: "Controle de kits, conjuntos e prioridades" },
  { id: "prioridades", icon: Flame, color: "text-red-400 border-red-500/30 bg-red-500/10", title: "Quadro de Prioridades", subtitle: "Painel visual de alertas e urgências do dia" },
  { id: "paradas", icon: PauseCircle, color: "text-orange-400 border-orange-500/30 bg-orange-500/10", title: "Controle de Paradas (OEE)", subtitle: "Registre e monitore paradas de máquinas" },
  { id: "dashboard", icon: LayoutDashboard, color: "text-purple-400 border-purple-500/30 bg-purple-500/10", title: "Dashboard PCP", subtitle: "Visão executiva da operação completa" },
  { id: "notificacoes", icon: Bell, color: "text-pink-400 border-pink-500/30 bg-pink-500/10", title: "Alertas inteligentes (sino)", subtitle: "O que precisa de atenção agora, com o que fazer em cada caso" },
  { id: "copiloto", icon: MessageSquare, color: "text-violet-400 border-violet-500/30 bg-violet-500/10", title: "PCP OS IA (assistente)", subtitle: "Pergunte, peça simulações, programe ordens e envie foto de uma OP", badge: "IA Avançada" },
  { id: "tema", icon: SunMoon, color: "text-indigo-400 border-indigo-500/30 bg-indigo-500/10", title: "Tema claro e tema escuro", subtitle: "Escolha a aparência que cansa menos a vista" },
  { id: "configuracoes", icon: Settings, color: "text-zinc-400 border-zinc-500/30 bg-zinc-500/10", title: "Configurações e Cadastros", subtitle: "Máquinas, produtos, operadores e sistema" },
  { id: "conceitos", icon: BookOpen, color: "text-cyan-400 border-cyan-500/30 bg-cyan-500/10", title: "Conceitos e Glossário", subtitle: "Terminologia essencial para dominar o sistema" },
  { id: "atalhos", icon: Keyboard, color: "text-teal-400 border-teal-500/30 bg-teal-500/10", title: "Atalhos e Dicas Rápidas", subtitle: "Truques para usar o sistema com velocidade máxima" },
  { id: "faq", icon: Lightbulb, color: "text-yellow-400 border-yellow-500/30 bg-yellow-500/10", title: "Perguntas Frequentes", subtitle: "Dúvidas comuns e respostas objetivas" },
];

function Tip({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 bg-amber-500/5 border border-amber-500/20 rounded p-3 text-sm text-amber-300/90">
      <Lightbulb className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
      <span>{children}</span>
    </div>
  );
}

function Alert({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-start gap-2 bg-red-500/5 border border-red-500/20 rounded p-3 text-sm text-red-300/90">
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
    <div className="flex items-start gap-2 bg-violet-500/5 border-l-2 border-violet-500 pl-3 py-1.5 rounded-r text-sm text-zinc-300 italic">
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
              <p className="text-sm text-zinc-500">PCP OS — Guia completo de uso</p>
            </div>
          </div>
          <div className="mt-4 p-4 bg-zinc-900 border border-zinc-800 rounded grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { icon: Package, label: `${sections.length} capítulos`, sub: "cobertos neste guia" },
              { icon: Zap, label: "PCP OS IA", sub: "assistente que lê até foto de OP" },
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

                    {/* NOVIDADES */}
                    {id === "novidades" && (
                      <>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                          Um resumo do que mudou no <strong className="text-zinc-200">PCP OS</strong>. Cada item é explicado com calma no capítulo correspondente, mais abaixo.
                        </p>
                        <div className="grid grid-cols-1 gap-3">
                          {[
                            { icon: Camera, color: "text-blue-400", title: "Nova Ordem lê a OP por foto ou PDF", desc: "Envie a foto ou o PDF da ordem: o sistema preenche os campos e já analisa. Você só confere e confirma." },
                            { icon: Brain, color: "text-emerald-400", title: "Recomendação mais esperta de tear e bocas", desc: "Reposição só entra em tear que já está com o mesmo produto. As bocas são calculadas para a produção ficar entre 3 e 6 horas, e o sistema aprende o seu jeito de programar." },
                            { icon: FileText, color: "text-amber-400", title: "Histórico de programações", desc: "Tudo o que foi lançado pela Nova Ordem fica guardado: dados, instruções, como a programação foi feita e o que mudou depois." },
                            { icon: Bell, color: "text-pink-400", title: "Alertas inteligentes no sino", desc: "O sino mostra o que precisa de atenção agora (atraso, entrega chegando, tear parado, tear livre) e diz o que fazer em cada caso." },
                            { icon: Printer, color: "text-orange-400", title: "Aviso de entrega na folha impressa", desc: "A Programação Diária impressa traz, no rodapé, as entregas atrasadas e as que vencem em até 2 dias." },
                            { icon: AlertTriangle, color: "text-red-400", title: "Alerta de montagem pelo início da produção", desc: "Na Planilha de Montagens o alerta avisa quando a produção está para começar (ou já devia ter começado) e o tear ainda não foi montado." },
                            { icon: FileText, color: "text-sky-400", title: "Cadastro de produto pela ficha técnica", desc: "Em Configurações → Produtos, envie o PDF ou tire uma foto da ficha técnica e a IA preenche o cadastro para você conferir." },
                            { icon: MessageSquare, color: "text-violet-400", title: "Assistente PCP OS IA renovado", desc: "Novo ícone, diagnóstico do dia, simulação de onde encaixar uma ordem, programação com confirmação e leitura de foto de OP." },
                            { icon: LayoutDashboard, color: "text-purple-400", title: "Dashboard revisado", desc: "Os números contam ordens (OPs), não linhas: uma OP em 6 bocas conta como uma ordem só." },
                            { icon: SunMoon, color: "text-indigo-400", title: "Tema claro e tema escuro", desc: "Troque a aparência no botão que fica no rodapé do menu lateral." },
                            { icon: Shield, color: "text-sky-400", title: "Entrada por e-mail e senha", desc: "O acesso ao sistema é feito com o e-mail e a senha cadastrados." },
                          ].map(({ icon: NIcon, color, title, desc }) => (
                            <div key={title} className="flex items-start gap-3 bg-zinc-800/40 border border-zinc-800 rounded p-3">
                              <NIcon className={`w-4 h-4 shrink-0 mt-0.5 ${color}`} />
                              <div>
                                <p className="text-sm font-medium text-zinc-200">{title}</p>
                                <p className="text-xs text-zinc-500 mt-0.5">{desc}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}

                    {/* TEMA */}
                    {id === "tema" && (
                      <>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                          O sistema pode ser usado no <strong className="text-zinc-200">tema escuro</strong> (o padrão) ou no <strong className="text-zinc-200">tema claro</strong>. Muda só a aparência: os dados e as funções são os mesmos.
                        </p>
                        <div className="space-y-3">
                          <Step n={1}>No <strong>rodapé do menu lateral</strong>, logo acima do nome do usuário, fica o botão <strong>"Tema escuro / Tema claro"</strong>.</Step>
                          <Step n={2}>Clique nele para trocar. A mudança é na hora, em todas as telas.</Step>
                          <Step n={3}>A escolha fica <strong>guardada neste aparelho</strong>: na próxima vez que você abrir o sistema, ele já vem no tema escolhido.</Step>
                        </div>
                        <Tip>O tema claro costuma ser melhor em ambiente muito iluminado, como o chão de fábrica de dia. O escuro cansa menos em sala com pouca luz.</Tip>
                        <Tip>A impressão sai sempre igual, em fundo branco, seja qual for o tema. A página de apresentação e as telas de entrada e cadastro ficam sempre escuras.</Tip>
                      </>
                    )}

                    {/* TELA INICIAL */}
                    {id === "inicio" && (
                      <>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                          Para entrar no sistema, informe o <strong className="text-zinc-200">e-mail e a senha</strong> cadastrados. A <strong className="text-zinc-200">Tela Inicial</strong> é a primeira tela que você vê depois de entrar. Funciona como a <em>Central de Comando</em> do sistema, apresentando um panorama executivo da situação atual da fábrica.
                        </p>
                        <div className="space-y-2">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">O que você encontra nesta tela</p>
                          <div className="space-y-3">
                            <Step n={1}><strong>Vídeo de fundo institucional</strong> com overlay escuro profissional e o título <em>"Central de Comando — PCP OS"</em>.</Step>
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
                        <Tip>No celular, o menu lateral fica escondido. Toque no ícone ☰ no canto superior para abri-lo.</Tip>
                        <Tip>Em todas as telas você tem três ajudas sempre à mão: o <strong>sino</strong> de alertas (canto superior direito), o botão redondo do <strong>PCP OS IA</strong> (canto inferior direito) e o botão de <strong>tema claro/escuro</strong> (rodapé do menu lateral).</Tip>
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
                            <Step n={2}><strong>Jeito rápido:</strong> em <strong>"Preencher pela ordem de produção"</strong>, envie o <strong>PDF</strong> ou uma <strong>foto</strong> da OP (no celular dá para fotografar na hora). O sistema lê o documento, preenche os campos e já faz a análise.</Step>
                            <Step n={3}><strong>Jeito manual:</strong> preencha cliente, OP, referência, largura, cor, cor da borracha (quando houver), metros, tipo de produção, data de entrada e data de entrega.</Step>
                            <Step n={4}>Escolha o <strong>Tipo de Produção</strong>: <em>Reposição</em> (vai para a Programação Diária) ou <em>Montagem</em> (vai para a Planilha de Montagens).</Step>
                            <Step n={5}>Se quiser, escreva <strong>Instruções de programação</strong> (por exemplo, um tear obrigatório ou uma observação do cliente). Elas ficam guardadas no histórico.</Step>
                            <Step n={6}>Clique em <strong>"Analisar ordem"</strong>. A recomendação aparece ao lado: tear indicado, bocas, horas de produção, data de saída estimada e a explicação do porquê.</Step>
                            <Step n={7}>Confira a <strong>prévia</strong> de como a ordem vai ficar na máquina. Se preferir, troque o tear ou ajuste as bocas à mão: ao reanalisar, o sistema mantém o que você ajustou.</Step>
                            <Step n={8}>Confirme a programação. A ordem é lançada, uma linha por boca, e entra no histórico.</Step>
                          </div>
                        </div>
                        <Alert>Na leitura por foto ou PDF, <strong>nada é lançado sozinho</strong>. Os campos preenchidos pela leitura ficam marcados para você conferir com o documento antes de confirmar. Foto tremida ou escura pode ser lida errado.</Alert>
                        <div className="bg-zinc-800/60 rounded border border-zinc-700 p-4 space-y-3">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Como o sistema escolhe o tear e as bocas</p>
                          <div className="space-y-2 text-sm text-zinc-400">
                            {[
                              ["Reposição só em tear com o produto", "Uma reposição só entra em tear que já está com a mesma referência e largura. Se não existir nenhum, o sistema avisa que não há onde repor e mostra o melhor tear para montar."],
                              ["Meta de 3 a 6 horas", "A quantidade de bocas é calculada para a produção ficar entre 3 e 6 horas: mais bocas quando a ordem é grande, menos quando é pequena."],
                              ["Prazo de entrega", "Se a data de entrega não fecha com a fila do tear, o sistema avisa antes de você confirmar."],
                              ["Seu jeito de trabalhar", "O sistema observa o que você deixa valendo (inclusive quando troca o tear ou as bocas sugeridas) e passa a sugerir do seu jeito."],
                            ].map(([k, v]) => (
                              <div key={k} className="flex items-start gap-2">
                                <ArrowRight className="w-3.5 h-3.5 text-zinc-600 mt-1 shrink-0" />
                                <span><strong className="text-zinc-300">{k}:</strong> {v}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="bg-zinc-800/60 rounded border border-zinc-700 p-4 space-y-2">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Abaixo do formulário</p>
                          <div className="space-y-2 text-sm text-zinc-400">
                            <div className="flex items-start gap-2"><Brain className="w-3.5 h-3.5 text-emerald-400 mt-1 shrink-0" /><span><strong className="text-zinc-300">O que o sistema aprendeu com você:</strong> o tear que você costuma usar para cada referência, quantas horas costuma deixar por programação e quantas vezes a sugestão da IA foi mantida. Começa a valer a partir de 3 programações da mesma referência, e as mais recentes pesam mais.</span></div>
                            <div className="flex items-start gap-2"><FileText className="w-3.5 h-3.5 text-amber-400 mt-1 shrink-0" /><span><strong className="text-zinc-300">Histórico de programações:</strong> tudo o que foi lançado por esta tela, com os dados da ordem, as instruções, como a programação foi feita, o que a IA considerou e as alterações feitas depois do lançamento.</span></div>
                          </div>
                        </div>
                        <Tip>O aprendizado não é "caixa preta": é contagem e média do seu próprio histórico. Quando uma sugestão é influenciada por ele, a explicação da recomendação diz isso.</Tip>
                        <Alert>Se o produto ainda não está cadastrado, cadastre em Configurações → Produtos (com a velocidade em metros por hora) para o cálculo de horas e de prazo sair certo.</Alert>
                        <div className="bg-zinc-800/60 rounded border border-zinc-700 p-4 space-y-2">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Fórmula do cálculo de prazo</p>
                          <div className="bg-zinc-900 rounded p-3 font-mono text-xs text-emerald-400 space-y-1">
                            <p>Horas necessárias = Metros ÷ Metros/Hora ÷ Bocas</p>
                            <p>Dias úteis = Horas ÷ jornada diária</p>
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
                            <Step n={7}>Clique em <strong>"Imprimir"</strong> para gerar a folha dos teares selecionados. No <strong>rodapé da folha</strong> sai um aviso com as entregas <strong>atrasadas</strong> e as que vencem <strong>hoje, amanhã ou em 2 dias</strong>, com OP, cliente e tear. Se não houver nenhuma nesse prazo, o aviso não aparece.</Step>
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
                          <Step n={7}>Clique em <strong>"Download Excel"</strong> para exportar os dados em CSV, ou <strong>"Imprimir"</strong> para gerar a folha. Sai o que estiver filtrado na tela.</Step>
                        </div>
                        <div className="bg-zinc-800/60 rounded border border-zinc-700 p-4 space-y-2">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">A folha impressa</p>
                          <div className="space-y-2 text-sm text-zinc-400">
                            {[
                              "Sai com a folha de pé (A4) e letra maior, para ler de longe.",
                              "No topo: data e hora da impressão e um resumo com total de montagens, teares, metros, prioridades 1° e montagens com início atrasado.",
                              "Cada tear ganha uma faixa com o nome, a quantidade de bocas, os metros e o início de produção mais próximo.",
                              "Além das colunas da tela, saem FINAL e INICIA (a produção começa hoje, amanhã, em quantos dias, ou há quantos dias já devia ter começado).",
                              "Na montagem o alerta olha o INÍCIO DA PRODUÇÃO, não a entrega: se a produção começa em até 2 dias (ou já devia ter começado) e a montagem não foi concluída, a linha sai destacada em cinza.",
                              "No rodapé sai o aviso das montagens que precisam ser feitas logo (início hoje, amanhã, em até 2 dias ou já atrasado), com OP, cliente, tear e bocas. O mesmo aviso aparece em vermelho no topo da tela. Sem nada nesse prazo, o aviso não aparece.",
                            ].map(t => (
                              <div key={t} className="flex items-start gap-2">
                                <ArrowRight className="w-3.5 h-3.5 text-zinc-600 mt-1 shrink-0" />
                                <span>{t}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                        <div className="hidden">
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
                          <Step n={2}>Em <strong>"Selecionar máquinas"</strong>, clique na máquina para colocá-la nas prioridades do dia. Clique de novo para tirar.</Step>
                          <Step n={3}>No cartão da máquina, escolha se ela é <strong>Urgente</strong> (vermelho) ou <strong>Prioridade</strong> (amarelo).</Step>
                          <Step n={4}>Em <strong>"OP prioritária desta máquina"</strong>, escolha a OP entre as ordens em aberto daquele tear. O cartão passa a mostrar OP, cliente, referência, largura, cor, cor da borracha, metros, bocas e entrega, sempre atualizados pela programação.</Step>
                          <Step n={5}>Em <strong>"Informações desta máquina"</strong>, escreva o recado para a equipe. Grava sozinho ao sair do campo.</Step>
                          <Step n={6}>Arraste o cartão pela alça para mudar a ordem, use a <strong>lixeira</strong> para tirar a máquina e <strong>"Imprimir"</strong> para gerar a folha com a OP e as informações de cada máquina.</Step>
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
                        <Tip>O PCP OS IA também pode adicionar, remover e alterar cartões de prioridade pelo chat. Diga: "Coloque a máquina 4 como URGENTE no quadro."</Tip>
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
                        <Tip>Você também pode registrar e finalizar paradas pelo PCP OS IA sem precisar navegar até esta tela. Diga: "Registre parada na máquina 4, falta de matéria-prima."</Tip>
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
                              { icon: TrendingUp, color: "text-emerald-400", title: "Visão geral", desc: "Ordens finalizadas no período, quantas foram entregues no prazo e a situação de agora: em produção, aguardando e canceladas." },
                              { icon: BarChart3, color: "text-blue-400", title: "Metros por tear", desc: "Quanto cada tear tem programado, para enxergar de relance qual está carregado e qual tem folga." },
                              { icon: Target, color: "text-sky-400", title: "Teares", desc: "A situação de cada tear e das ordens que estão nele. Clique para ver o detalhe da operação." },
                              { icon: Clock, color: "text-amber-400", title: "Montagens concluídas", desc: "Cada sessão de montagem com o montador, o tempo total e a média de tempo por boca." },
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
                            <Step n={3}>Role a página para ver cada seção: visão geral, metros por tear, teares e montagens concluídas.</Step>
                            <Step n={4}>Em <strong>"Montagens concluídas"</strong>, os cards mostram cada sessão com tempo total e média por boca.</Step>
                          </div>
                        </div>
                        <Alert>Os números do Dashboard contam <strong>ordens (OPs)</strong>, não linhas. Uma OP lançada em 6 bocas conta como <strong>uma</strong> ordem; a quantidade de bocas aparece à parte.</Alert>
                        <Tip>O Dashboard é atualizado automaticamente a cada poucos segundos. Não é necessário recarregar a página para ver dados novos.</Tip>
                        <Tip>Os cards de montagem mostram o tempo que cada operador levou por sessão. Use esses dados para identificar gargalos e otimizar a produtividade da equipe.</Tip>
                      </>
                    )}

                    {/* NOTIFICAÇÕES */}
                    {id === "notificacoes" && (
                      <>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                          O <strong className="text-zinc-200">sino</strong> no canto superior direito é o seu ajudante ao longo do dia. Ele olha as ordens, as paradas e os teares o tempo todo e mostra só o que precisa de atenção <em>agora</em>, já dizendo o que fazer.
                        </p>
                        <div className="space-y-2">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">Como funciona</p>
                          <div className="space-y-3">
                            <Step n={1}>O número no sino mostra quantos alertas estão abertos. Clique nele para abrir o painel.</Step>
                            <Step n={2}>A aba <strong>"Agora"</strong> começa com um <strong>resumo do dia</strong> (quantos casos críticos e de atenção, e por onde começar) e lista os alertas do mais urgente para o menos urgente.</Step>
                            <Step n={3}>Cada alerta traz a OP, o cliente, o tear e um quadro <strong>"O que fazer"</strong> com a ação sugerida. Há um atalho para abrir a tela onde aquilo se resolve.</Step>
                            <Step n={4}>Existe <strong>um alerta por OP</strong>: se a mesma ordem tem mais de um problema, aparece o mais grave e os outros vêm como observações.</Step>
                            <Step n={5}>Clique em <strong>"Já vi"</strong> para tirar um alerta da lista. Ele só volta se a situação piorar ou mudar de dia.</Step>
                            <Step n={6}>A aba <strong>"Histórico"</strong> guarda os avisos do sistema (confirmações, erros e mensagens que já sumiram da tela).</Step>
                            <Step n={7}>Uma vez por dia, ao abrir o sistema, aparece o <strong>resumo do dia</strong> em destaque. Alertas novos também surgem em um aviso no canto inferior direito.</Step>
                          </div>
                        </div>
                        <div className="bg-zinc-800/60 rounded border border-zinc-700 p-4 space-y-2">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest">O que o sino avisa</p>
                          <div className="space-y-1.5 text-xs text-zinc-400">
                            <div className="flex items-start gap-2"><AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" /> <span><strong className="text-red-300">Crítico</strong>: ordem com entrega atrasada, entrega para hoje, ordem que não vai dar tempo de terminar até a entrega e tear parado.</span></div>
                            <div className="flex items-start gap-2"><Clock className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" /> <span><strong className="text-amber-300">Atenção</strong>: entrega amanhã ou em 2 dias, ordem que já devia ter começado, ordem que já devia ter terminado, ordem pausada, ordem sem data e tear com paradas repetidas.</span></div>
                            <div className="flex items-start gap-2"><Info className="w-3.5 h-3.5 text-blue-400 shrink-0 mt-0.5" /> <span><strong className="text-blue-300">Informativo</strong>: teares livres, sem nada programado (aparecem juntos em um aviso só).</span></div>
                          </div>
                        </div>
                        <Tip>Se o navegador perguntar se pode mostrar notificações e você permitir, os alertas críticos também aparecem como aviso do computador, mesmo com o sistema em outra aba.</Tip>
                        <Tip>O "Já vi" fica guardado neste aparelho. Em outro computador ou celular, os alertas aparecem de novo.</Tip>
                        <Alert>O sino avisa, mas não muda nada sozinho. A decisão e a ação continuam com você.</Alert>
                      </>
                    )}

{/* COPILOTO */}
                    {id === "copiloto" && (
                      <>
                        <p className="text-sm text-zinc-400 leading-relaxed">
                          O <strong className="text-zinc-200">PCP OS IA</strong> é o assistente do sistema. Ele entende o que você escreve em linguagem do dia a dia, consulta os mesmos dados que você vê nas telas e pode executar ações de verdade, sempre pedindo a sua confirmação antes das que mexem em muita coisa.
                        </p>
                        <p className="text-sm text-zinc-400">Para abrir, clique no <strong className="text-violet-400">botão redondo no canto inferior direito</strong> de qualquer tela. O desenho dentro dele vai mudando de forma: uma <em>fita</em>, depois um <em>tear</em>, depois uma <em>ordem de produção</em>. Quando o assistente está pensando, a animação acelera.</p>

                        <div className="space-y-4">

                          <div className="border border-zinc-800 rounded p-4 space-y-3">
                            <h3 className="text-sm font-bold text-yellow-400 flex items-center gap-2">
                              <Target className="w-4 h-4" />
                              1. Diagnóstico do dia
                            </h3>
                            <p className="text-xs text-zinc-500">Peça um retrato da fábrica. O assistente cruza os alertas com a carga de cada tear e diz por onde começar.</p>
                            <div className="space-y-1.5">
                              <CommandExample text="O que eu faço primeiro hoje?" />
                              <CommandExample text="Alguma ordem vai atrasar se nada mudar?" />
                              <CommandExample text="Qual tear libera antes e onde tem folga?" />
                              <CommandExample text="Quantos metros cada cliente tem na fila?" />
                              <CommandExample text="Quanto tempo cada tear ficou parado este mês?" />
                            </div>
                          </div>

                          <div className="border border-zinc-800 rounded p-4 space-y-3">
                            <h3 className="text-sm font-bold text-yellow-400 flex items-center gap-2">
                              <Camera className="w-4 h-4" />
                              2. Foto ou arquivo de uma ordem
                            </h3>
                            <p className="text-xs text-zinc-500">Ao lado do campo de texto ficam dois botões: o <strong className="text-zinc-300">clipe</strong> (anexar foto ou PDF) e a <strong className="text-zinc-300">câmera</strong> (tirar a foto na hora, no celular). Envie a ordem e pergunte o que quiser sobre ela.</p>
                            <div className="space-y-2 text-xs text-zinc-400">
                              <div className="flex items-start gap-2"><ArrowRight className="w-3 h-3 text-zinc-600 shrink-0 mt-0.5" /><span>O assistente diz o que <strong className="text-zinc-300">leu no anexo</strong> (OP, cliente, referência, metros, entrega).</span></div>
                              <div className="flex items-start gap-2"><ArrowRight className="w-3 h-3 text-zinc-600 shrink-0 mt-0.5" /><span>Procura essa ordem no sistema e responde: <strong className="text-zinc-300">quando foi programada, em que tear e bocas está, e se está em produção, aguardando, pausada ou concluída</strong>.</span></div>
                              <div className="flex items-start gap-2"><ArrowRight className="w-3 h-3 text-zinc-600 shrink-0 mt-0.5" /><span>Aponta as <strong className="text-zinc-300">diferenças entre o papel e o sistema</strong> (metros, data, cor), quando existem.</span></div>
                              <div className="flex items-start gap-2"><ArrowRight className="w-3 h-3 text-zinc-600 shrink-0 mt-0.5" /><span>Se a ordem não estiver no sistema, avisa e mostra as ordens parecidas.</span></div>
                            </div>
                            <div className="space-y-1.5">
                              <CommandExample text="(foto da OP) Em que tear está essa ordem e quando ela termina?" />
                              <CommandExample text="(foto da OP) Essa ordem já foi programada? Está em produção?" />
                            </div>
                          </div>

                          <div className="border border-zinc-800 rounded p-4 space-y-3">
                            <h3 className="text-sm font-bold text-yellow-400 flex items-center gap-2">
                              <Brain className="w-4 h-4" />
                              3. Simular e programar ordens
                            </h3>
                            <p className="text-xs text-zinc-500">O assistente usa as mesmas regras da tela Nova Ordem: reposição só em tear com o produto, meta de 3 a 6 horas e o aprendizado do seu jeito de programar. Simular não grava nada. Programar grava, depois que você confirmar.</p>
                            <div className="space-y-1.5">
                              <CommandExample text="Onde eu colocaria 400 m de EL389 para entregar em 10 dias?" />
                              <CommandExample text="Programe a OP 55120 do cliente Dakota, 600 m de EL373, entrega dia 20." />
                              <CommandExample text="O que o sistema aprendeu comigo?" />
                            </div>
                          </div>

                          <div className="border border-zinc-800 rounded p-4 space-y-3">
                            <h3 className="text-sm font-bold text-yellow-400 flex items-center gap-2">
                              <Flame className="w-4 h-4" />
                              4. Quadro de Prioridades
                            </h3>
                            <p className="text-xs text-zinc-500">Adicione, remova e atualize cartões do quadro pelo chat.</p>
                            <div className="space-y-1.5">
                              <CommandExample text="Coloque a máquina 4 como URGENTE no quadro de prioridades do dia." />
                              <CommandExample text="Adicione os teares 1, 2 e 5 no quadro com status Prioridade." />
                            </div>
                          </div>

                          <div className="border border-zinc-800 rounded p-4 space-y-3">
                            <h3 className="text-sm font-bold text-yellow-400 flex items-center gap-2">
                              <PauseCircle className="w-4 h-4" />
                              5. Registro de Paradas
                            </h3>
                            <p className="text-xs text-zinc-500">Registre e finalize paradas no momento em que o operador avisar, sem sair da tela em que você está.</p>
                            <div className="space-y-1.5">
                              <CommandExample text="Registre uma parada agora na máquina 4. Motivo: falta de matéria-prima." />
                              <CommandExample text="A máquina 4 voltou a operar. Finalize a parada dela." />
                            </div>
                          </div>

                          <div className="border border-zinc-800 rounded p-4 space-y-3">
                            <h3 className="text-sm font-bold text-yellow-400 flex items-center gap-2">
                              <Zap className="w-4 h-4" />
                              6. Alterações em lote e cadastros
                            </h3>
                            <p className="text-xs text-zinc-500">Mover, alterar, clonar ou remover várias ordens de uma vez, e cadastrar produtos e máquinas.</p>
                            <div className="space-y-1.5">
                              <CommandExample text="Transfira todas as montagens da máquina 10 para a máquina 12." />
                              <CommandExample text="Duplique a OP 10459 exatamente 8 vezes e coloque todas na máquina 1." />
                              <CommandExample text="Localize a OP 1492 e escreva nas observações: FALTA MATÉRIA-PRIMA VERDE." />
                              <CommandExample text="Crie um novo produto com referência SPORT-X, velocidade 20 m/h." />
                            </div>
                          </div>

                        </div>

                        <div className="bg-zinc-800/60 rounded border border-zinc-700 p-4 space-y-2">
                          <p className="text-xs font-bold text-zinc-400 uppercase tracking-widest flex items-center gap-2"><Shield className="w-3.5 h-3.5" /> Confirmação antes de agir</p>
                          <p className="text-sm text-zinc-400 leading-relaxed">
                            Remover, mover ou alterar vários registros, clonar e programar ordem <strong className="text-zinc-200">nunca acontecem direto</strong>. O assistente primeiro mostra um resumo do que vai fazer (quantos registros, quais, e os avisos) e pergunta se você confirma. Só depois do seu "sim" a ação é executada. Se você disser "não", nada muda.
                          </p>
                        </div>
                        <Tip>O assistente sabe em que tela você está. Na Programação Diária, por exemplo, "o que tem de urgente aqui?" já é entendido no contexto dessa tela.</Tip>
                        <Alert>Leia o resumo antes de confirmar: depois do "sim", a ação é real e vale para todos que usam o sistema. Na leitura de foto, confira os números, porque foto tremida ou escura pode ser lida errado.</Alert>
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
                              title: "Cadastro pela ficha técnica (arquivo ou foto)",
                              steps: [
                                "Em Configurações → Produtos, no quadro 'Preencher pela ficha técnica', clique em 'Enviar arquivo' (PDF ou imagem) ou em 'Tirar foto' (no celular abre a câmera).",
                                "A IA lê a ficha e preenche Referência, Descrição, Metros/Hora, Largura, Cor e Cor da Borracha.",
                                "Confira os campos. O que a ficha não traz fica em branco e aparece num aviso; leitura duvidosa, valor fora do normal ou referência já cadastrada também viram aviso.",
                                "Clique em 'Criar Produto'. Nada é cadastrado sozinho: o produto só entra quando você confirma.",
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
                        <p className="text-sm text-zinc-400 mb-4">Glossário completo dos termos usados no sistema PCP OS.</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          {[
                            ["OP", "Ordem de Produção. Identificador único de um pedido. Ex: OP 10459."],
                            ["Boca", "Posição de trabalho num tear. Cada boca produz um fio independente. Um tear pode ter até 8 bocas simultâneas."],
                            ["Reposição", "Produção que continua um produto que já está no tear. Só entra em tear com a mesma referência e largura. Aparece na Programação Diária."],
                            ["Meta de 3 a 6 horas", "Faixa de tempo de produção que o sistema busca ao escolher quantas bocas usar em uma ordem."],
                            ["Aprendizado", "O que o sistema observa das suas programações para sugerir do seu jeito: tear preferido por referência e ritmo de horas."],
                            ["Diagnóstico do dia", "Retrato da fábrica feito pelo assistente: alertas abertos, carga de cada tear e por onde começar."],
                            ["Já vi", "Botão que tira um alerta da lista do sino. O alerta volta se a situação piorar."],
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
                            { icon: MessageSquare, title: "PCP OS para Ações em Lote", desc: "Para editar muitas ordens de uma vez, use o PCP OS IA. Um comando como 'Transfira todas as OPs da máquina 5 para a 7' economiza horas de edição manual." },
                            { icon: Eye, title: "Cores e Indicadores Visuais", desc: "O sistema usa cores para comunicar status: azul = aguardando, verde = concluído, vermelho = atrasado. Itens atrasados piscam para chamar atenção." },
                            { icon: Bell, title: "Comece o dia pelo sino", desc: "O resumo do dia diz quantos casos críticos existem e por onde começar. Resolva, clique em 'Já vi' e siga para o próximo." },
                            { icon: Camera, title: "Foto em vez de digitar", desc: "Na Nova Ordem, a foto ou o PDF da OP preenche o formulário. No assistente, a foto de uma ordem responde onde ela está e em que situação." },
                            { icon: SunMoon, title: "Tema claro ou escuro", desc: "O botão fica no rodapé do menu lateral. Use o claro em ambiente muito iluminado e o escuro em sala com pouca luz." },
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
                        <Tip>A combinação mais poderosa do sistema é: cadastre os dados normalmente usando as planilhas, e para ações em massa ou consultas complexas, use o PCP OS IA pelo chat.</Tip>
                      </>
                    )}

                    {/* FAQ */}
                    {id === "faq" && (
                      <>
                        <div className="space-y-4">
                          {[
                            {
                              q: "Como a IA recomenda o tear para uma nova ordem?",
                              a: "Ela olha o que cada tear está produzindo (referência, largura, cor e cor da borracha), a carga de cada um e o prazo de entrega. Reposição só entra em tear que já está com a mesma referência e largura. As bocas são calculadas para a produção ficar entre 3 e 6 horas. Por cima disso entra o que o sistema aprendeu com as suas programações anteriores."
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
                              a: "A ordem vai para o histórico de ordens concluídas e não é mais exibida na programação ativa. Os dados ficam disponíveis no Dashboard e para consulta do PCP OS."
                            },
                            {
                              q: "Qual a diferença entre Reposição e Montagem?",
                              a: "Reposição é produção contínua para estoque (aparece na Programação Diária). Montagem é produção de kits específicos por OP, com cronômetro de operador e controle de prioridade (aparece na Planilha de Montagens)."
                            },
                            {
                              q: "Como remover uma ordem que foi cadastrada errado?",
                              a: "Na Programação Diária, mude o status para CANCELADA (fica marcada mas não some). Para apagar definitivamente, use o botão Remover na linha, ou peça ao PCP OS IA: 'Apague a OP [número]'. Ele mostra o que será apagado e só executa depois da sua confirmação."
                            },
                            {
                              q: "O PCP OS pode agir sem minha confirmação?",
                              a: "Consultas ele responde direto. Já remover, mover ou alterar vários registros, clonar e programar ordem só acontecem depois que você confirma: ele mostra um resumo do que vai fazer e pergunta. Se você disser não, nada muda."
                            },
                            {
                              q: "Posso tirar foto de uma ordem e perguntar sobre ela?",
                              a: "Sim. No assistente PCP OS IA, use o botão da câmera (ou o clipe, para anexar foto ou PDF) e pergunte o que quiser. Ele diz o que leu, quando a ordem foi programada, em que tear está, se está em produção ou aguardando, e aponta diferenças entre o papel e o sistema."
                            },
                            {
                              q: "A foto da ordem na tela Nova Ordem já lança a programação?",
                              a: "Não. A leitura só preenche os campos e faz a análise. Você confere com o documento e confirma. Nada é lançado sozinho."
                            },
                            {
                              q: "Por que o aviso de entrega não saiu na folha impressa?",
                              a: "O aviso do rodapé só aparece quando há entrega atrasada ou vencendo em até 2 dias (hoje, amanhã ou depois de amanhã). Se as entregas estão mais longe que isso, a folha sai sem o aviso."
                            },
                            {
                              q: "Como mudo para o tema claro?",
                              a: "No rodapé do menu lateral, acima do nome do usuário, clique no botão de tema. A escolha fica guardada neste aparelho."
                            },
                            {
                              q: "Cliquei em \"Já vi\" num alerta. Ele some para sempre?",
                              a: "Não. Ele sai da lista, mas volta se a situação piorar (por exemplo, de \"entrega amanhã\" para \"atrasada\") ou no dia seguinte, se continuar sem solução."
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
                              a: "A cada ordem lançada pela Nova Ordem, o sistema guarda o que a IA sugeriu e o que você deixou valendo (inclusive trocas de tear e de bocas feitas depois). A partir de 3 programações da mesma referência, ele passa a sugerir o tear que você costuma usar e o ritmo de horas que você costuma deixar. As programações recentes pesam mais que as antigas. O resumo aparece na Nova Ordem, em \"O que o sistema aprendeu com você\"."
                            },
                            {
                              q: "Onde vejo o histórico de notificações?",
                              a: "Clique no sino no canto superior direito de qualquer tela e abra a aba \"Histórico\". Ficam ali os avisos do sistema, inclusive os que já sumiram da tela."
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
          <p className="text-xs text-zinc-600">PCP OS — Planejamento e controle da produção têxtil</p>
          <p className="text-xs text-zinc-700">Desenvolvido por <span className="text-zinc-500">Sincrowork Tech</span></p>
        </div>

      </div>
    </DashboardLayout>
  );
}
