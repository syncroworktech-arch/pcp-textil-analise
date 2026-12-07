import React, { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { ArrowRight, ChevronRight, Zap, BarChart3, Clock, TrendingUp, Lock, Cpu, CheckCircle2, Bell, PowerOff, AlertTriangle } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { useOrdens } from "@/contexts/OrdensContext";
import { startOfDay, isSameDay } from "date-fns";
import { Link } from "wouter";

// Paleta de severidade: a cor carrega significado, nao decoracao
const TONS: Record<string, { regua: string; icone: string; rotulo: string }> = {
  critico: { regua: "bg-red-500", icone: "text-red-400", rotulo: "text-red-400/90" },
  alerta: { regua: "bg-amber-500", icone: "text-amber-400", rotulo: "text-amber-400/90" },
  urgente: { regua: "bg-sky-500", icone: "text-sky-400", rotulo: "text-sky-400/90" },
};

function duracaoRelativa(ms: number): string {
  const minutos = Math.max(0, Math.floor(ms / 60000));
  if (minutos < 1) return "instantes";
  if (minutos < 60) return `${minutos} min`;
  const horas = Math.floor(minutos / 60);
  if (horas < 24) return `${horas} h`;
  const dias = Math.floor(horas / 24);
  return `${dias} ${dias === 1 ? "dia" : "dias"}`;
}

export default function Inicio() {
  const { data: perfil } = trpc.empresa.getPerfil.useQuery();
  const { data: maquinas = [] } = trpc.maquinas.listar.useQuery();
  const { data: paradas = [] } = trpc.paradas.listar.useQuery(undefined, { refetchInterval: 5000 });
  const { ordens = [] } = useOrdens();

  const nomeEmpresa = perfil?.nomeEmpresa || "Sincrowork";

  const activeStops = useMemo(() => paradas.filter(p => !p.fim), [paradas]);
  const maquinasParadasCount = activeStops.length;

  const emProducaoCount = useMemo(() => ordens.filter(o => o.status === "EM PRODUÇÃO").length, [ordens]);
  const aguardandoCount = useMemo(() => ordens.filter(o => o.status === "AGUARDANDO").length, [ordens]);
  const totalMaquinas = maquinas.length;
  const formatarDataCompleta = (data: string | Date | null | undefined): string => {
    if (!data) return '';
    try {
      if (typeof data === 'string') {
        const match = data.match(/^(\d{4})-(\d{2})-(\d{2})/);
        if (match) {
          const [, ano, mes, dia] = match;
          return `${dia}/${mes}/${ano}`;
        }
      }
      const d = typeof data === 'string' ? new Date(data) : data;
      const dia = String(d.getUTCDate()).padStart(2, '0');
      const mes = String(d.getUTCMonth() + 1).padStart(2, '0');
      const ano = d.getUTCFullYear();
      return `${dia}/${mes}/${ano}`;
    } catch {
      return '';
    }
  };

  const obterDataLocalAgnostica = (data: string | Date): Date => {
    if (data instanceof Date) return startOfDay(data);
    const match = data.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      const [, ano, mes, dia] = match;
      return new Date(parseInt(ano), parseInt(mes) - 1, parseInt(dia));
    }
    return startOfDay(new Date(data));
  };

  // Relogio de baixa frequencia: mantem os tempos relativos honestos sem re-render agressivo
  const [agora, setAgora] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setAgora(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);

  const horaAtualizacao = useMemo(
    () =>
      new Date(agora).toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    [agora]
  );

  const maquinasAtivasCount = Math.max(totalMaquinas - maquinasParadasCount, 0);
  const percentualParado =
    totalMaquinas > 0 ? Math.round((maquinasParadasCount / totalMaquinas) * 100) : 0;

  const indicadores = useMemo(
    () => [
      {
        label: "Teares ativos",
        valor: maquinasAtivasCount,
        nota: `de ${totalMaquinas} no parque`,
        tone: "text-white",
      },
      {
        label: "Teares parados",
        valor: maquinasParadasCount,
        nota: maquinasParadasCount > 0 ? `${percentualParado}% do parque` : "nenhuma parada aberta",
        tone: maquinasParadasCount > 0 ? "text-red-400" : "text-white",
      },
      {
        label: "Em produção",
        valor: emProducaoCount,
        nota: "ordens em execução",
        tone: "text-white",
      },
      {
        label: "Aguardando",
        valor: aguardandoCount,
        nota: "ordens na fila",
        tone: "text-white",
      },
    ],
    [
      maquinasAtivasCount,
      totalMaquinas,
      maquinasParadasCount,
      percentualParado,
      emProducaoCount,
      aguardandoCount,
    ]
  );

  const avisos = useMemo(() => {
    const list: any[] = [];
    const hoje = startOfDay(new Date());

    // 1. Maquinas paradas
    activeStops.forEach(p => {
      const mqNome = maquinas.find(m => m.id === p.maquinaId)?.nome || `Tear ${p.maquinaId}`;
      const inicio = new Date(p.inicio).getTime();
      list.push({
        id: `stop-${p.id}`,
        categoria: "Parada",
        msg: `${mqNome} inativo — ${p.motivo}`,
        meta: `há ${duracaoRelativa(agora - inicio)}`,
        icon: PowerOff,
        tom: "critico",
        link: `/paradas?maquinaId=${p.maquinaId}`,
        timestamp: inicio,
      });
    });

    // 2. Ordens atrasadas ou com prazo critico
    ordens.forEach(o => {
      if (!o.dataEntrega) return;
      const isConcluido = o.status === "CONCLUÍDO" || o.status === "FINALIZADO" || o.status === "CANCELADA";
      if (isConcluido) return;

      const entrega = obterDataLocalAgnostica(o.dataEntrega);
      if (entrega < hoje) {
        const diasAtraso = Math.max(1, Math.round((hoje.getTime() - entrega.getTime()) / 86400000));
        list.push({
          id: `delay-${o.id}`,
          categoria: "Atraso",
          msg: `OP ${o.op} · ${o.cliente || "Estoque"} — entrega prevista em ${formatarDataCompleta(o.dataEntrega)}`,
          meta: `${diasAtraso} ${diasAtraso === 1 ? "dia" : "dias"} em atraso`,
          icon: AlertTriangle,
          tom: "alerta",
          link: `/programacao-diaria?maquinaId=${o.maquinaId}&ordemId=${o.id}`,
          timestamp: entrega.getTime(),
        });
      } else if (isSameDay(entrega, hoje)) {
        list.push({
          id: `due-today-${o.id}`,
          categoria: "Prazo",
          msg: `OP ${o.op} · ${o.cliente || "Estoque"} — vence hoje`,
          meta: "entrega no dia",
          icon: Clock,
          tom: "urgente",
          link: `/programacao-diaria?maquinaId=${o.maquinaId}&ordemId=${o.id}`,
          timestamp: entrega.getTime(),
        });
      }
    });

    // Ordenar por timestamp decrescente
    return list.sort((a, b) => b.timestamp - a.timestamp).slice(0, 5);
  }, [activeStops, ordens, maquinas, agora]);

  return (
    <DashboardLayout>
      <div className="space-y-0 animate-in fade-in duration-700">
        {/* Hero - Painel Executivo */}
        <section className="sempre-escuro relative isolate overflow-hidden border-b border-white/5">
          {/* Fundo de video: textura, nunca protagonista */}
          <video
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 h-full w-full object-cover"
          >
            <source src="/bg-video.mp4" type="video/mp4" />
            Seu navegador não suporta vídeos HTML5.
          </video>
          {/* Camadas de contraste: escurece o lado do texto e funde o rodape com a pagina */}
          <div className="absolute inset-0 bg-[#050505]/55" />
          <div className="absolute inset-0 bg-gradient-to-r from-[#050505] via-[#050505]/88 to-[#050505]/40" />
          <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-background to-transparent" />

          <div className="relative mx-auto flex w-full max-w-7xl flex-col gap-12 px-6 pb-16 pt-28 md:px-10 lg:flex-row lg:items-end lg:gap-16 lg:pb-20 lg:pt-36">
            {/* Coluna principal */}
            <div className="min-w-0 flex-1 animate-in fade-in slide-in-from-bottom-4 duration-700">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-zinc-400">
                <span className="text-white">{nomeEmpresa}</span>
                <span className="h-3 w-px bg-white/20" />
                <span>PCP OS</span>
                <span className="h-3 w-px bg-white/20" />
                <span className="inline-flex items-center gap-2 text-zinc-500">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Sessão autenticada
                </span>
              </div>

              <h1 className="mt-6 text-4xl font-semibold leading-[1.08] tracking-tight text-white md:text-5xl lg:text-[56px]">
                Centro de controle
                <span className="block text-zinc-500">da produção</span>
              </h1>

              <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-zinc-400">
                Situação do parque fabril, carteira de ordens e ocorrências de parada
                consolidadas em uma única leitura, atualizadas em tempo real.
              </p>

              {/* Faixa de indicadores */}
              <dl className="mt-10 grid grid-cols-2 gap-px border border-white/10 bg-white/10 sm:grid-cols-4">
                {indicadores.map(item => (
                  <div key={item.label} className="bg-[#0A0A0A]/90 px-5 py-5 backdrop-blur-md">
                    <dt className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-500">
                      {item.label}
                    </dt>
                    <dd className={"mt-2.5 text-[32px] font-semibold leading-none tabular-nums " + item.tone}>
                      {item.valor}
                    </dd>
                    <p className="mt-2 text-[11px] leading-none text-zinc-600">{item.nota}</p>
                  </div>
                ))}
              </dl>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a href="/dashboard">
                  <Button className="h-11 rounded-sm border-0 bg-sky-600 px-6 text-[13px] font-semibold uppercase tracking-[0.12em] text-white transition-colors hover:bg-sky-500">
                    Painel de O.E.E
                    <ArrowRight className="ml-2.5 h-4 w-4" />
                  </Button>
                </a>
                <Link href="/programacao-diaria">
                  <Button
                    variant="ghost"
                    className="h-11 rounded-sm border border-white/15 bg-transparent px-6 text-[13px] font-semibold uppercase tracking-[0.12em] text-zinc-300 transition-colors hover:border-white/30 hover:bg-white/5 hover:text-white"
                  >
                    Programação diária
                  </Button>
                </Link>
              </div>
            </div>

            {/* Ocorrencias ativas */}
            <aside className="w-full animate-in fade-in slide-in-from-bottom-4 duration-700 lg:w-[400px] lg:shrink-0">
              <div className="border border-white/10 bg-[#0A0A0A]/85 backdrop-blur-md">
                <header className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                  <div className="flex items-center gap-2.5">
                    <h2 className="text-[12px] font-semibold uppercase tracking-[0.18em] text-white">
                      Ocorrências ativas
                    </h2>
                    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-sm border border-white/10 bg-white/5 px-1.5 text-[11px] font-semibold tabular-nums text-zinc-300">
                      {avisos.length}
                    </span>
                  </div>
                  <span className="text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-600">
                    {horaAtualizacao}
                  </span>
                </header>

                <div className="max-h-[300px] min-h-[228px] divide-y divide-white/5 overflow-y-auto scrollbar-thin">
                  {avisos.length === 0 ? (
                    <div className="flex h-[228px] flex-col items-center justify-center gap-2 px-6 text-center">
                      <CheckCircle2 className="h-6 w-6 text-emerald-500/50" />
                      <p className="text-[13px] font-medium text-zinc-300">Nenhuma ocorrência ativa</p>
                      <p className="text-[11px] text-zinc-600">
                        Parque fabril operando dentro do previsto.
                      </p>
                    </div>
                  ) : (
                    avisos.map(aviso => {
                      const tom = TONS[aviso.tom];
                      return (
                        <Link key={aviso.id} href={aviso.link}>
                          <div className="group relative flex items-start gap-3.5 px-5 py-4 transition-colors hover:bg-white/[0.04]">
                            <span className={"absolute left-0 top-0 h-full w-[2px] " + tom.regua} />
                            <aviso.icon className={"mt-0.5 h-4 w-4 shrink-0 " + tom.icone} />
                            <div className="min-w-0 flex-1">
                              <p className="text-[13px] font-medium leading-snug text-zinc-100">
                                {aviso.msg}
                              </p>
                              <div className="mt-1.5 flex items-center gap-2 text-[10px]">
                                <span className={"font-semibold uppercase tracking-[0.14em] " + tom.rotulo}>
                                  {aviso.categoria}
                                </span>
                                <span className="text-zinc-700">/</span>
                                <span className="font-medium text-zinc-500">{aviso.meta}</span>
                              </div>
                            </div>
                            <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-zinc-700 transition-colors group-hover:text-zinc-400" />
                          </div>
                        </Link>
                      );
                    })
                  )}
                </div>

                <footer className="border-t border-white/10 px-5 py-3">
                  <Link
                    href="/paradas"
                    className="group inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500 transition-colors hover:text-white"
                  >
                    Histórico de paradas
                    <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </footer>
              </div>
            </aside>
          </div>
        </section>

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
                  COM PCP OS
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
              Desenvolvido para Indústria Têxtil
            </p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
