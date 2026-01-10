import { Button } from "@/components/ui/button";
import { ArrowRight, Zap, BarChart3, Clock, TrendingUp, Lock, Cpu, CheckCircle2 } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";

export default function Inicio() {
  return (
    <DashboardLayout>
      <div className="space-y-0 animate-in fade-in duration-700">
        {/* Hero Section - Imagem com Overlay Claro */}
        <div className="relative h-[600px] overflow-hidden border-b-4 border-slate-800">
          <img 
            src="/textile-factory.webp" 
            alt="Fábrica Têxtil Moderna" 
            className="w-full h-full object-cover"
          />
          {/* Overlay com gradiente suave para melhor contraste */}
          <div className="absolute inset-0 bg-gradient-to-r from-slate-900/85 via-slate-900/70 to-slate-900/50" />
          
          <div className="absolute inset-0 flex flex-col justify-center px-8 md:px-16 py-12">
            <div className="max-w-3xl space-y-8 animate-in slide-in-from-left duration-700">
              <div className="space-y-4">
                <div className="inline-block border-2 border-blue-400 px-4 py-2 font-mono text-sm font-bold text-blue-300 bg-slate-900/60">
                  SISTEMA DE OTIMIZAÇÃO PCP
                </div>
                <h1 className="text-5xl md:text-7xl font-mono font-black text-white leading-tight tracking-tight">
                  Controle Total da Produção
                </h1>
              </div>
              
              <p className="text-lg md:text-xl font-mono text-slate-100 max-w-2xl leading-relaxed">
                Inteligência Artificial que otimiza cada aspecto da sua fábrica. Automático, inteligente e em tempo real.
              </p>

              <div className="flex gap-4 pt-6 flex-wrap">
                <a href="/dashboard">
                  <Button className="brutalist-btn text-base px-8 py-6 h-auto bg-blue-600 hover:bg-blue-700 text-white font-bold border-2 border-blue-600">
                    ACESSAR SISTEMA
                  </Button>
                </a>
                <a href="#features">
                  <Button variant="outline" className="font-mono border-2 border-slate-200 text-slate-100 bg-slate-800/40 hover:bg-slate-700/60 text-base px-8 py-6 h-auto">
                    SAIBA MAIS
                  </Button>
                </a>
              </div>

              <div className="grid grid-cols-3 gap-6 pt-8 border-t-2 border-slate-500/30 mt-8">
                <div>
                  <div className="text-3xl md:text-4xl font-mono font-black text-blue-300">40%</div>
                  <div className="text-sm font-mono text-slate-200 mt-2">Aumento de Produtividade</div>
                </div>
                <div>
                  <div className="text-3xl md:text-4xl font-mono font-black text-blue-300">60%</div>
                  <div className="text-sm font-mono text-slate-200 mt-2">Redução de Setup</div>
                </div>
                <div>
                  <div className="text-3xl md:text-4xl font-mono font-black text-blue-300">100%</div>
                  <div className="text-sm font-mono text-slate-200 mt-2">Rastreabilidade</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Problema vs Solução - Design Sóbrio */}
        <div className="bg-gradient-to-b from-slate-50 to-white py-20 px-8 md:px-16">
          <div className="max-w-6xl mx-auto space-y-16">
            <div className="text-center space-y-3 mb-12">
              <h2 className="text-4xl md:text-5xl font-mono font-black text-slate-900">Qual é o seu Desafio?</h2>
              <p className="text-lg font-mono text-slate-600">Reconheça os problemas que o sistema resolve automaticamente</p>
            </div>

            <div className="grid md:grid-cols-2 gap-12">
              {/* Problema */}
              <div className="space-y-6 border-l-4 border-slate-300 pl-8 bg-slate-100/50 p-8 rounded-lg">
                <h3 className="text-2xl font-mono font-bold text-slate-700">SEM O SISTEMA</h3>
                <ul className="space-y-3">
                  {[
                    "Programação manual e propensa a erros",
                    "Máquinas paradas esperando instruções",
                    "Trocas desnecessárias de artigo",
                    "Prazos imprecisos e atrasos",
                    "Falta de visibilidade em tempo real",
                    "Desperdício de material e tempo"
                  ].map((item, idx) => (
                    <li key={idx} className="flex gap-3 font-mono text-sm text-slate-700">
                      <span className="text-slate-400 flex-shrink-0 mt-0.5">✕</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Solução */}
              <div className="space-y-6 border-l-4 border-blue-500 pl-8 bg-blue-50/50 p-8 rounded-lg">
                <h3 className="text-2xl font-mono font-bold text-blue-700">COM O SISTEMA</h3>
                <ul className="space-y-3">
                  {[
                    "Programação automática e otimizada",
                    "Máquinas sempre com trabalho pronto",
                    "Sequência inteligente de artigos",
                    "Prazos precisos e confiáveis",
                    "Dashboard em tempo real",
                    "Máxima eficiência operacional"
                  ].map((item, idx) => (
                    <li key={idx} className="flex gap-3 font-mono text-sm text-blue-700">
                      <CheckCircle2 className="h-5 w-5 text-blue-500 flex-shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Como Funciona */}
        <div className="bg-white py-20 px-8 md:px-16 border-t-4 border-slate-800">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="text-center space-y-3">
              <h2 className="text-4xl md:text-5xl font-mono font-black text-slate-900">Como Funciona</h2>
              <p className="text-lg font-mono text-slate-600">O fluxo inteligente de otimização</p>
            </div>

            <div className="grid md:grid-cols-4 gap-6">
              {[
                { num: "01", title: "Você Cria Ordem", desc: "Insira os dados da ordem: OP, cliente, metros, cores." },
                { num: "02", title: "IA Recomenda", desc: "Sistema sugere o tear ideal e distribui bocas otimizadamente." },
                { num: "03", title: "Sistema Programa", desc: "Cria sequência automática minimizando trocas." },
                { num: "04", title: "Você Produz", desc: "Máquinas rodam com máxima eficiência e prazos certos." }
              ].map((step, idx) => (
                <div key={idx} className="border-2 border-slate-300 p-6 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/30 transition-all">
                  <div className="text-4xl font-mono font-black text-slate-400 mb-3">{step.num}</div>
                  <h3 className="text-lg font-mono font-bold text-slate-900 mb-2">{step.title}</h3>
                  <p className="font-mono text-sm text-slate-700">{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Funcionalidades Principais - Com Imagens */}
        <div className="bg-gradient-to-b from-slate-50 to-white py-20 px-8 md:px-16">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="text-center space-y-3">
              <h2 className="text-4xl md:text-5xl font-mono font-black text-slate-900">Funcionalidades Principais</h2>
              <p className="text-lg font-mono text-slate-600">Tudo que você precisa em um único lugar</p>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {/* Feature com Imagem 1 */}
              <div className="border-2 border-slate-300 overflow-hidden hover:border-blue-400 transition-all">
                <img 
                  src="/textile-machinery.jpg" 
                  alt="Maquinário Têxtil" 
                  className="w-full h-48 object-cover"
                />
                <div className="p-6 bg-white">
                  <div className="flex items-center gap-3 mb-3">
                    <Cpu className="h-6 w-6 text-blue-600" />
                    <h3 className="text-xl font-mono font-bold text-slate-900">Inteligência Artificial</h3>
                  </div>
                  <p className="font-mono text-sm text-slate-700">Recomendações automáticas de tear, distribuição de bocas e sequência otimizada baseada em histórico real de produção.</p>
                </div>
              </div>

              {/* Feature com Imagem 2 */}
              <div className="border-2 border-slate-300 overflow-hidden hover:border-blue-400 transition-all">
                <img 
                  src="/textile-worker.jpg" 
                  alt="Operador Têxtil" 
                  className="w-full h-48 object-cover"
                />
                <div className="p-6 bg-white">
                  <div className="flex items-center gap-3 mb-3">
                    <Zap className="h-6 w-6 text-blue-600" />
                    <h3 className="text-xl font-mono font-bold text-slate-900">Automação Completa</h3>
                  </div>
                  <p className="font-mono text-sm text-slate-700">Elimina 90% do trabalho manual. Cria sequências, calcula tempos e gera documentos prontos para impressão automaticamente.</p>
                </div>
              </div>

              {/* Feature com Imagem 3 */}
              <div className="border-2 border-slate-300 overflow-hidden hover:border-blue-400 transition-all">
                <img 
                  src="/textile-production.jpg" 
                  alt="Produção Têxtil" 
                  className="w-full h-48 object-cover"
                />
                <div className="p-6 bg-white">
                  <div className="flex items-center gap-3 mb-3">
                    <BarChart3 className="h-6 w-6 text-blue-600" />
                    <h3 className="text-xl font-mono font-bold text-slate-900">Dashboard em Tempo Real</h3>
                  </div>
                  <p className="font-mono text-sm text-slate-700">Veja status de todas as máquinas, ordens, prazos e KPIs em um único lugar. Tome decisões com dados precisos.</p>
                </div>
              </div>

              {/* Feature com Imagem 4 */}
              <div className="border-2 border-slate-300 overflow-hidden hover:border-blue-400 transition-all">
                <img 
                  src="/textile-machinery.jpg" 
                  alt="Controle de Produção" 
                  className="w-full h-48 object-cover"
                />
                <div className="p-6 bg-white">
                  <div className="flex items-center gap-3 mb-3">
                    <Clock className="h-6 w-6 text-blue-600" />
                    <h3 className="text-xl font-mono font-bold text-slate-900">Controle de Prazos</h3>
                  </div>
                  <p className="font-mono text-sm text-slate-700">Cálculo automático de datas de saída e entrega. Nunca mais atraso. Máxima confiabilidade com clientes.</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Casos de Uso Reais */}
        <div className="bg-white py-20 px-8 md:px-16 border-t-4 border-slate-800">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="text-center space-y-3">
              <h2 className="text-4xl md:text-5xl font-mono font-black text-slate-900">Casos de Uso Reais</h2>
              <p className="text-lg font-mono text-slate-600">Como o sistema resolve seus problemas</p>
            </div>

            <div className="grid md:grid-cols-2 gap-8">
              {[
                {
                  title: "Redução de Gargalos",
                  problem: "Máquinas paradas esperando instruções",
                  solution: "IA cria sequência otimizada, máquinas sempre com trabalho pronto",
                  result: "40% aumento de produtividade"
                },
                {
                  title: "Otimização de Setup",
                  problem: "Trocas desnecessárias de artigo",
                  solution: "Sistema agrupa produtos similares e recomenda melhor sequência",
                  result: "60% redução de setup"
                },
                {
                  title: "Controle de Prazos",
                  problem: "Dificuldade em cumprir prazos, clientes insatisfeitos",
                  solution: "Cálculo automático de datas com 1 dia útil de margem",
                  result: "95% entregas no prazo"
                },
                {
                  title: "Rastreabilidade Total",
                  problem: "Falta de histórico e visibilidade de produção",
                  solution: "Todas as ordens registradas com data/hora de entrada e saída",
                  result: "100% rastreabilidade"
                }
              ].map((useCase, idx) => (
                <div key={idx} className="border-2 border-slate-300 p-8 bg-slate-50 hover:border-blue-400 hover:bg-blue-50/30 transition-all">
                  <h3 className="text-xl font-mono font-bold text-slate-900 mb-4">{useCase.title}</h3>
                  <div className="space-y-3">
                    <div>
                      <p className="font-mono text-xs font-bold text-slate-600 uppercase">Problema</p>
                      <p className="font-mono text-sm text-slate-700">{useCase.problem}</p>
                    </div>
                    <div>
                      <p className="font-mono text-xs font-bold text-slate-600 uppercase">Solução</p>
                      <p className="font-mono text-sm text-slate-700">{useCase.solution}</p>
                    </div>
                    <div className="border-t-2 border-slate-300 pt-3">
                      <p className="font-mono text-xs font-bold text-blue-600 uppercase">Resultado</p>
                      <p className="font-mono text-sm text-blue-700 font-bold">{useCase.result}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Impacto Comprovado */}
        <div className="bg-gradient-to-b from-slate-50 to-white py-20 px-8 md:px-16">
          <div className="max-w-6xl mx-auto space-y-12">
            <div className="text-center space-y-3">
              <h2 className="text-4xl md:text-5xl font-mono font-black text-slate-900">Impacto Comprovado</h2>
              <p className="text-lg font-mono text-slate-600">Resultados mensuráveis em sua produção</p>
            </div>

            <div className="grid md:grid-cols-4 gap-6">
              {[
                { metric: "40%", label: "Aumento de Produtividade", icon: TrendingUp },
                { metric: "60%", label: "Redução de Setup", icon: Zap },
                { metric: "95%", label: "Entregas no Prazo", icon: CheckCircle2 },
                { metric: "100%", label: "Rastreabilidade", icon: Lock }
              ].map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div key={idx} className="border-2 border-slate-300 p-8 text-center bg-white hover:border-blue-400 transition-all">
                    <Icon className="h-8 w-8 text-blue-600 mx-auto mb-4" />
                    <div className="text-4xl md:text-5xl font-mono font-black text-slate-900 mb-2">{item.metric}</div>
                    <p className="font-mono text-sm text-slate-700">{item.label}</p>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* CTA Final com Logo */}
        <div className="bg-gradient-to-r from-slate-900 to-slate-800 py-20 px-8 md:px-16 border-t-4 border-blue-600">
          <div className="max-w-4xl mx-auto text-center space-y-8">
            <div className="flex justify-center mb-6">
              <img 
                src="/logo.png" 
                alt="Geração Têxtil" 
                className="h-16 w-auto"
              />
            </div>

            <h2 className="text-4xl md:text-5xl font-mono font-black text-white">
              Pronto para Revolucionar?
            </h2>

            <p className="text-lg md:text-xl font-mono text-slate-200 max-w-2xl mx-auto leading-relaxed">
              Comece agora e veja os resultados em dias, não semanas. Sistema intuitivo e sem necessidade de treinamento extenso.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center pt-6">
              <a href="/dashboard">
                <Button className="brutalist-btn text-base px-8 py-6 h-auto bg-blue-600 hover:bg-blue-700 text-white font-bold border-2 border-blue-600">
                  ACESSAR SISTEMA
                </Button>
              </a>
              <a href="/nova-ordem">
                <Button variant="outline" className="font-mono border-2 border-slate-300 text-slate-100 bg-slate-700/40 hover:bg-slate-600/60 text-base px-8 py-6 h-auto">
                  CRIAR PRIMEIRA ORDEM
                </Button>
              </a>
            </div>

            <p className="font-mono text-sm text-slate-400 pt-8 border-t-2 border-slate-700">
              Sistema de Planejamento e Controle de Produção (PCP) com Inteligência Artificial<br />
              Desenvolvido para Indústria Têxtil | Versão 1.0
            </p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
