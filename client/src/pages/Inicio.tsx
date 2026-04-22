import { Button } from "@/components/ui/button";
import { ArrowRight, Zap, BarChart3, Clock, TrendingUp, Lock, Cpu, CheckCircle2 } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";

export default function Inicio() {
  return (
    <DashboardLayout>
      <div className="space-y-0 animate-in fade-in duration-700">
        {/* Hero Section - Executive & Professional */}
        <div className="relative min-h-[85vh] flex items-center overflow-hidden border-b border-zinc-800">
          {/* Fundo de Vídeo */}
          <video
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 w-full h-full object-cover z-0"
          >
            <source src="/bg-video.mp4" type="video/mp4" />
            Seu navegador não suporta vídeos HTML5.
          </video>
          {/* Overlay Escuro Sólido para Forte Contraste Empresarial */}
          <div className="absolute inset-0 bg-[#050505]/85 z-0 pointer-events-none" />

          <div className="relative z-10 w-full px-8 md:px-16 py-20 flex flex-col md:flex-row items-center gap-12 pt-32">
            {/* Texto Principal / Intro */}
            <div className="flex-1 space-y-10 animate-in slide-in-from-bottom-8 duration-700">
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <div className="inline-flex items-center gap-3 px-3 py-1.5 bg-zinc-900 border border-zinc-700 text-white font-sans text-[11px] font-bold tracking-[0.15em] uppercase rounded-sm shadow-sm">
                    <span className="w-2 h-2 bg-emerald-500 rounded-sm animate-pulse" />
                    Ambiente Corporativo Autenticado
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-2 py-1 border border-sky-500/30 bg-sky-500/10 rounded-sm text-sky-400 text-[10px] font-bold uppercase tracking-widest shadow-sm">
                    <Zap size={12} /> VERSÃO BETA
                  </div>
                </div>
                <h1 className="text-5xl md:text-6xl lg:text-7xl font-sans font-black text-white leading-[1.1] tracking-tight">
                  CENTRAL DE COMANDO<br />
                  <span className="text-white border-b-4 border-sky-600 pb-2 block mt-2">PCP CO-PILOTO</span>
                </h1>
              </div>

              <div className="flex flex-col gap-2 border-l-2 border-zinc-700 pl-6 py-1">
                <p className="text-lg md:text-xl font-sans text-zinc-300 max-w-2xl leading-relaxed font-light">
                  Módulo Master Engajado. Governança e auditoria de produção industrial ativadas.
                </p>
                <div className="text-[12px] text-zinc-500 font-bold uppercase tracking-widest mt-2 flex items-center gap-2">
                  <Lock className="w-3 h-3" /> Criptografia de Dados Ponta-a-Ponta
                </div>
              </div>

              <div className="flex gap-4 pt-4">
                <a href="/dashboard">
                  <Button className="font-sans font-bold text-[14px] px-8 py-6 bg-sky-600 hover:bg-sky-500 text-white rounded-sm uppercase tracking-wide transition-colors border-0">
                    ACESSAR PAINEL DE O.E.E
                    <ArrowRight className="w-5 h-5 ml-3" />
                  </Button>
                </a>
              </div>
            </div>

            {/* Painel lateral sólido de métricas */}
            <div className="hidden lg:flex flex-col gap-5 animate-in slide-in-from-right-8 duration-700 delay-200 w-80 relative z-10">
              <div className="bg-[#111111] border border-zinc-700 p-8 rounded-sm shadow-xl relative overflow-hidden">
                <div className="absolute top-0 right-0 w-1.5 h-full bg-emerald-500"></div>
                <div className="flex items-start justify-between mb-5">
                  <div className="p-2 border border-zinc-700 bg-zinc-800 rounded-sm">
                    <Cpu className="w-5 h-5 text-zinc-300" />
                  </div>
                  <div className="text-emerald-400 text-[10px] font-bold uppercase tracking-widest border border-emerald-900 bg-emerald-950/50 px-2 py-1 rounded-sm">
                    Online
                  </div>
                </div>
                <div className="text-3xl font-bold text-white mb-2 tracking-tight">Motor I.A</div>
                <div className="text-xs font-semibold text-zinc-400 uppercase tracking-widest leading-relaxed">Co-Piloto Ativo em Rede</div>
              </div>

              <div className="bg-[#111111] border border-zinc-700 p-8 rounded-sm shadow-xl relative overflow-hidden mt-2">
                <div className="absolute top-0 right-0 w-1.5 h-full bg-sky-600"></div>
                <div className="flex items-start justify-between mb-5">
                  <div className="p-2 border border-zinc-700 bg-zinc-800 rounded-sm">
                    <BarChart3 className="w-5 h-5 text-zinc-300" />
                  </div>
                </div>
                <div className="text-3xl font-bold text-white mb-2 tracking-tight">Syncrowork</div>
                <div className="text-xs font-semibold text-zinc-400 uppercase tracking-widest leading-relaxed">Infraestrutura Centralizada</div>
              </div>
            </div>
          </div>
        </div>

        {/* Problema vs Solução - Design Sóbrio */}
        <div className="bg-background py-20 px-8 md:px-16 relative">
          <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)] bg-[size:40px_40px] [mask-image:radial-gradient(ellipse_60%_50%_at_50%_50%,#000_70%,transparent_100%)]"></div>

          <div className="max-w-6xl mx-auto space-y-16 relative z-10">
            <div className="text-center space-y-3 mb-12">
              <h2 className="text-3xl md:text-4xl font-sans font-bold text-white tracking-tight">Qual é o seu Desafio?</h2>
              <p className="text-lg font-sans text-zinc-400">Reconheça os problemas que o sistema resolve automaticamente</p>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {/* Problema */}
              <div className="space-y-6 border border-zinc-800/60 bg-zinc-900/10 backdrop-blur-sm p-8 rounded-sm relative overflow-hidden group hover:border-zinc-700/60 transition-colors">
                <div className="absolute top-0 left-0 w-1.5 h-full bg-zinc-800"></div>
                <h3 className="text-xl font-sans font-bold text-zinc-300 flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-zinc-400 text-sm">✕</span>
                  MODELO TRADICIONAL
                </h3>
                <ul className="space-y-4 pt-2">
                  {[
                    "Programação manual e propensa a erros",
                    "Máquinas paradas esperando instruções",
                    "Trocas desnecessárias de artigo",
                    "Prazos imprecisos e atrasos",
                    "Falta de visibilidade em tempo real",
                    "Desperdício de material e tempo"
                  ].map((item, idx) => (
                    <li key={idx} className="flex gap-3 font-sans text-[15px] text-zinc-400">
                      <span className="text-zinc-600 flex-shrink-0 mt-0.5">•</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Solução */}
              <div className="space-y-6 border border-zinc-800 bg-sky-950/10 backdrop-blur-sm p-8 rounded-sm relative overflow-hidden group hover:border-sky-500/15 hover:bg-sky-900/10 transition-colors shadow-[0_0_30px_rgba(14,165,233,0.05)]">
                <div className="absolute top-0 left-0 w-1.5 h-full bg-gradient-to-b from-sky-400 to-indigo-500"></div>
                <h3 className="text-xl font-sans font-bold text-sky-400 flex items-center gap-3">
                  <span className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center text-sky-400 text-sm shadow-[0_0_10px_rgba(14,165,233,0.3)]">✓</span>
                  COM PCP CO-PILOTO
                </h3>
                <ul className="space-y-4 pt-2">
                  {[
                    "Programação automática e otimizada",
                    "Máquinas sempre com trabalho pronto",
                    "Sequência inteligente de artigos",
                    "Prazos precisos e confiáveis",
                    "Dashboard em tempo real",
                    "Máxima eficiência operacional"
                  ].map((item, idx) => (
                    <li key={idx} className="flex gap-3 font-sans text-[15px] text-zinc-200">
                      <CheckCircle2 className="h-5 w-5 text-sky-400 flex-shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Como Funciona */}
        <div className="bg-[#0D1017] py-24 px-8 md:px-16 border-t border-zinc-800/50">
          <div className="max-w-6xl mx-auto space-y-16">
            <div className="text-center space-y-3">
              <h2 className="text-3xl md:text-4xl font-sans font-bold text-white tracking-tight">O Fluxo Inteligente</h2>
              <p className="text-lg font-sans text-zinc-400">Como a automação transforma seu setor em 4 etapas</p>
            </div>

            <div className="grid md:grid-cols-4 gap-6 relative">
              <div className="hidden md:block absolute top-[45px] left-[10%] right-[10%] h-[1px] bg-gradient-to-r from-transparent via-zinc-700 to-transparent"></div>
              {[
                { num: "01", title: "Entrada de Dados", desc: "Insira os dados da ordem: OP, cliente, metros, cores. Apenas o essencial." },
                { num: "02", title: "IA Analisa", desc: "O sistema cruza dados com o parque fabril e histórico de eficiência." },
                { num: "03", title: "Alocação Smart", desc: "Distribuição ótima de bocas e agendamento para reduzir setup." },
                { num: "04", title: "Execução Master", desc: "Tudo na tela do operador, sem papel. Prazos cumpridos com sobra." }
              ].map((step, idx) => (
                <div key={idx} className="relative group p-6 bg-zinc-900/40 border border-zinc-800/60 rounded-sm hover:border-sky-500/15 hover:bg-zinc-800/40 hover:-translate-y-1 transition-all duration-400">
                  <div className="w-12 h-12 rounded-sm bg-zinc-800 flex items-center justify-center font-sans font-bold text-sky-400 mb-6 group-hover:bg-sky-600 group-hover:text-white transition-all shadow-sm mx-auto md:mx-0 ring-4 ring-[#0D1017] z-10 relative">
                    {step.num}
                  </div>
                  <h3 className="text-lg font-sans font-bold text-white mb-2 text-center md:text-left">{step.title}</h3>
                  <p className="font-sans text-[14px] leading-relaxed text-zinc-400 text-center md:text-left">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Funcionalidades Principais - Com Imagens */}
        <div className="bg-background py-24 px-8 md:px-16 relative">
          <div className="max-w-6xl mx-auto space-y-16 relative z-10">
            <div className="text-center space-y-3">
              <h2 className="text-3xl md:text-4xl font-sans font-bold text-white tracking-tight">Capacidades Core</h2>
              <p className="text-lg font-sans text-zinc-400">Tudo que sua fábrica precisa em uma única plataforma master</p>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {/* Feature com Imagem 1 */}
              <div className="border border-zinc-800/60 bg-zinc-900/40 rounded-sm overflow-hidden hover:border-sky-500/15 group transition-all duration-500">
                <div className="relative overflow-hidden h-52">
                  <div className="absolute inset-0 bg-zinc-900/40 z-10 group-hover:bg-transparent transition-all duration-500"></div>
                  <img
                    src="/textile-machinery.jpg"
                    alt="Maquinário Têxtil"
                    className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700"
                  />
                </div>
                <div className="p-8">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 rounded-sm bg-sky-900/15 flex items-center justify-center border border-zinc-800 text-sky-400">
                      <Cpu className="h-6 w-6" />
                    </div>
                    <h3 className="text-xl font-sans font-bold text-white">Motor de Inferência Analítica</h3>
                  </div>
                  <p className="font-sans text-[15px] leading-relaxed text-zinc-400">Algoritmos determinísticos que calculam o cenário ótimo de alocação de recursos em milissegundos, avaliando setup, prazos e métricas de máquina.</p>
                </div>
              </div>

              {/* Feature com Imagem 2 */}
              <div className="border border-zinc-800/60 bg-zinc-900/40 rounded-sm overflow-hidden hover:border-indigo-500/15 group transition-all duration-500">
                <div className="relative overflow-hidden h-52">
                  <div className="absolute inset-0 bg-zinc-900/40 z-10 group-hover:bg-transparent transition-all duration-500"></div>
                  <img
                    src="/textile-worker.jpg"
                    alt="Operador Têxtil"
                    className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700"
                  />
                </div>
                <div className="p-8">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 rounded-sm bg-indigo-900/15 flex items-center justify-center border border-zinc-800 text-indigo-400">
                      <Zap className="h-6 w-6" />
                    </div>
                    <h3 className="text-xl font-sans font-bold text-white">Automação de Rotinas</h3>
                  </div>
                  <p className="font-sans text-[15px] leading-relaxed text-zinc-400">Digitalização de 90% dos processos manuais. Workflows executados em background sem fricção humana. Emissão de documentos zero-touch.</p>
                </div>
              </div>

              {/* Feature com Imagem 3 */}
              <div className="border border-zinc-800/60 bg-zinc-900/40 rounded-sm overflow-hidden hover:border-emerald-500/15 group transition-all duration-500">
                <div className="relative overflow-hidden h-52">
                  <div className="absolute inset-0 bg-zinc-900/40 z-10 group-hover:bg-transparent transition-all duration-500"></div>
                  <img
                    src="/textile-production.jpg"
                    alt="Produção Têxtil"
                    className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700"
                  />
                </div>
                <div className="p-8">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 rounded-sm bg-emerald-900/15 flex items-center justify-center border border-emerald-500/10 text-emerald-400">
                      <BarChart3 className="h-6 w-6" />
                    </div>
                    <h3 className="text-xl font-sans font-bold text-white">Dashboard Live</h3>
                  </div>
                  <p className="font-sans text-[15px] leading-relaxed text-zinc-400">Central de comando unificada. Visualize métricas C-level granulares e identifique anomalias de produção antes que impactem a entrega.</p>
                </div>
              </div>

              {/* Feature com Imagem 4 */}
              <div className="border border-zinc-800/60 bg-zinc-900/40 rounded-sm overflow-hidden hover:border-amber-500/15 group transition-all duration-500">
                <div className="relative overflow-hidden h-52">
                  <div className="absolute inset-0 bg-zinc-900/40 z-10 group-hover:bg-transparent transition-all duration-500"></div>
                  <img
                    src="/textile-machinery.jpg"
                    alt="Controle de Produção"
                    className="w-full h-full object-cover scale-100 group-hover:scale-105 transition-transform duration-700"
                  />
                </div>
                <div className="p-8">
                  <div className="flex items-center gap-4 mb-4">
                    <div className="w-12 h-12 rounded-sm bg-amber-900/15 flex items-center justify-center border border-amber-500/10 text-amber-500">
                      <Clock className="h-6 w-6" />
                    </div>
                    <h3 className="text-xl font-sans font-bold text-white">SLA Dinâmico</h3>
                  </div>
                  <p className="font-sans text-[15px] leading-relaxed text-zinc-400">Sistema just-in-time que prioriza filas baseado nos deadlines. Mitigação automática de atrasos, preservando a confiança do cliente.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Casos de Uso Reais */}
        <div className="bg-[#0D1017] py-24 px-8 md:px-16 border-t border-zinc-800/50">
          <div className="max-w-6xl mx-auto space-y-16">
            <div className="text-center space-y-3">
              <h2 className="text-3xl md:text-4xl font-sans font-bold text-white tracking-tight">Cenários de Aplicação</h2>
              <p className="text-lg font-sans text-zinc-400">Problemas complexos resolvidos com tecnologia</p>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {[
                {
                  title: "Mitigação de Gargalos",
                  problem: "Máquinas ociosas aguardando parametrização manual.",
                  solution: "IA gera setup otimizado pre-emptivo. Máquinas operam nonstop.",
                  result: "Aumento de 40% na produtividade real",
                  color: "sky"
                },
                {
                  title: "Otimização de Setup",
                  problem: "Trocas de artigo não sequenciadas geram perda de utilidade.",
                  solution: "Clustering de atributos similares. Sequência heurística otimizada.",
                  result: "Redução de 60% no tempo de setup",
                  color: "indigo"
                },
                {
                  title: "Previsibilidade de SLA",
                  problem: "Dificuldade de planejar datas gera quebra de confiança corporativa.",
                  solution: "Motor de scheduling baseado na restrição capacitiva real do parque.",
                  result: "95% das ordens entregues no prazo estabelecido",
                  color: "emerald"
                },
                {
                  title: "Rastreabilidade Auditável",
                  problem: "Opacidade do fluxo chão-de-fábrica impede accountability.",
                  solution: "Logs inalteráveis de cada transição de estado da ordem de produção.",
                  result: "100% de visibilidade e compliance",
                  color: "amber"
                }
              ].map((useCase, idx) => (
                <div key={idx} className="group p-8 rounded-sm bg-zinc-900/15 border border-zinc-800/60 hover:border-zinc-700/60 hover:bg-zinc-900/50 transition-all duration-300">
                  <div className="flex items-center gap-3 mb-6">
                    <div className={`w-2 h-8 rounded-full bg-${useCase.color}-500/80 shadow-[0_0_10px_rgba(var(--${useCase.color}-500),0.5)]`}></div>
                    <h3 className="text-xl font-sans font-bold text-white">{useCase.title}</h3>
                  </div>
                  <div className="space-y-4">
                    <div className="bg-background rounded-sm p-4 border border-zinc-800/40">
                      <p className="font-sans text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Atrito Operacional</p>
                      <p className="font-sans text-[14px] text-zinc-400">{useCase.problem}</p>
                    </div>
                    <div className="bg-background rounded-sm p-4 border border-zinc-800/40">
                      <p className="font-sans text-[11px] font-bold text-zinc-500 uppercase tracking-wider mb-1">Solução Sistêmica</p>
                      <p className="font-sans text-[14px] text-zinc-300">{useCase.solution}</p>
                    </div>
                    <div className={`mt-4 pt-4 border-t border-zinc-800/60 flex items-center justify-between`}>
                      <p className="font-sans text-[11px] font-bold text-zinc-500 uppercase tracking-wider">Impacto Direto</p>
                      <p className={`font-sans text-[15px] font-bold text-${useCase.color}-400`}>{useCase.result}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Impacto Comprovado */}
        <div className="bg-gradient-to-b from-[#0A0A0B] to-[#0D1017] py-24 px-8 md:px-16 border-t border-zinc-800/50">
          <div className="max-w-6xl mx-auto space-y-16">
            <div className="text-center space-y-3">
              <h2 className="text-3xl md:text-4xl font-sans font-bold text-white tracking-tight">Métricas de Sucesso</h2>
              <p className="text-lg font-sans text-zinc-400">Resultados empíricos em plantas têxteis</p>
            </div>

            <div className="grid md:grid-cols-4 gap-6">
              {[
                { metric: "40%", label: "Ganho de Produtividade", icon: TrendingUp },
                { metric: "60%", label: "Compressão de Setup", icon: Zap },
                { metric: "95%", label: "Confiabilidade de SLA", icon: CheckCircle2 },
                { metric: "100%", label: "Visibilidade Core", icon: Lock }
              ].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div key={idx} className="p-8 text-center bg-zinc-900/15 border border-zinc-800/60 rounded-sm hover:bg-zinc-800/40 hover:border-sky-500/15 transition-all duration-300 group">
                    <div className="w-16 h-16 mx-auto bg-zinc-800/80 rounded-sm flex items-center justify-center mb-6 border border-zinc-700/50 group-hover:bg-sky-900/40 transition-colors">
                      <Icon className="h-8 w-8 text-sky-400" />
                    </div>
                    <div className="text-4xl md:text-5xl font-sans font-bold text-white mb-3 tracking-tight">{item.metric}</div>
                    <p className="font-sans text-[14px] text-zinc-400 font-medium">{item.label}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* CTA Final com Logo */}
        <div className="bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-sky-900/10 via-[#0A0A0B] to-[#0A0A0B] py-32 px-8 md:px-16 border-t border-zinc-800/60 relative overflow-hidden">
          <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-sky-500/50 to-transparent shadow-[0_0_20px_rgba(14,165,233,0.5)]"></div>
          <div className="max-w-4xl mx-auto text-center space-y-10 relative z-10">
            <div className="flex justify-center mb-6">
              <img
                src="/logo-syncrowork.png"
                alt="Logo"
                className="h-36 w-auto object-contain"
              />
            </div>

            <div>
              <h2 className="text-4xl md:text-5xl font-sans font-bold text-white tracking-tight mb-4">
                Domine sua Produção
              </h2>
              <p className="text-lg md:text-xl font-sans text-zinc-400 max-w-2xl mx-auto">
                Implemente governança tecnológica no seu chão-de-fábrica hoje.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-6 z-10 relative">
              <a href="/dashboard">
                <Button className="font-sans font-bold text-base px-10 py-7 h-auto bg-white hover:bg-zinc-100 text-zinc-900 rounded-sm shadow-[0_4px_20px_rgba(255,255,255,0.1)] hover:shadow-[0_4px_25px_rgba(255,255,255,0.2)] hover:-translate-y-1 transition-all duration-300">
                  <span className="flex items-center gap-2">
                    ACESSAR PLATAFORMA <ArrowRight className="h-5 w-5" />
                  </span>
                </Button>
              </a>
            </div>

            <p className="font-sans text-[12px] font-medium text-zinc-500 pt-10 mt-10 border-t border-zinc-800/60 leading-relaxed uppercase tracking-wider">
              Sistema Master de Planejamento e Controle de Produção | IA Integrada<br />
              Desenvolvido para Indústria Têxtil | VERSÃO BETA
            </p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
