import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { CheckCircle2, Factory, Bot, LayoutDashboard, Settings2, Cpu, Activity, CalendarDays, ChevronRight, Timer, BarChart3, TrendingDown, ArrowRight, ShieldCheck, Zap, Instagram, MapPin, Mail, Phone, Shield } from "lucide-react";
import { useEffect, useState } from "react";

export default function Landing() {
    const [scrolled, setScrolled] = useState(false);

    useEffect(() => {
        const handleScroll = () => setScrolled(window.scrollY > 50);
        window.addEventListener("scroll", handleScroll);
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    return (
        <div className="min-h-screen bg-[#050505] text-slate-200 font-sans selection:bg-slate-700/50 overflow-x-hidden">
            {/* Background Video & Overlay */}
            <div className="fixed inset-0 overflow-hidden pointer-events-none">
                <video
                    autoPlay
                    loop
                    muted
                    playsInline
                    className="absolute min-w-full min-h-full object-cover opacity-60"
                >
                    <source src="/hero-bg.mp4" type="video/mp4" />
                </video>
            </div>
            <div className="fixed inset-0 bg-gradient-to-b from-[#050505]/40 via-[#050505]/70 to-[#050505] pointer-events-none" />

            {/* Header / Navbar */}
            <header className={`fixed top-0 w-full z-50 transition-all duration-300 border-b ${scrolled ? 'bg-[#050505]/90 backdrop-blur-md border-slate-800/60 shadow-md' : 'bg-transparent border-transparent'}`}>
                <div className="max-w-7xl mx-auto px-6 h-28 flex items-center justify-between">
                    <div className="flex items-center gap-5">
                        <div className="flex items-center h-20">
                            <img src="/logo-syncrowork.png" alt="Sincrowork" className="h-full w-auto object-contain drop-shadow-md" />
                        </div>
                        <div className="h-8 w-px bg-slate-600/60 hidden md:block" />
                        <div className="hidden md:flex items-center h-20">
                            <span style={{ transform: 'translateY(10px)' }} className="text-2xl sm:text-3xl font-black tracking-tighter text-white leading-none inline-block">PCP CO-PILOTO</span>
                        </div>
                    </div>
                    <div className="flex z-10 items-center gap-4">
                        <Link href="/login">
                            <Button variant="ghost" className="text-slate-400 hover:text-white hover:bg-slate-800/50 hidden sm:flex font-medium">
                                Acessar Plataforma
                            </Button>
                        </Link>
                        <a href="https://w.app/lhms2v" target="_blank" rel="noopener noreferrer">
                            <Button className="bg-white hover:bg-slate-200 text-slate-900 shadow-sm shadow-white/5 border-0 font-semibold px-6">
                                Iniciar Conversa
                            </Button>
                        </a>
                    </div>
                </div>
            </header>

            {/* Hero Section */}
            <section className="relative pt-40 pb-32 px-6">
                <div className="max-w-5xl mx-auto text-center animate-in fade-in slide-in-from-bottom-8 duration-1000 fill-mode-both">
                    <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-full bg-slate-900/60 border border-slate-700/50 text-slate-300 text-[13px] tracking-wide font-medium mb-10 shadow-lg backdrop-blur-md relative overflow-hidden group/badge">
                        <div className="absolute inset-0 bg-gradient-to-r from-sky-500/10 via-emerald-500/10 to-sky-500/10 translate-x-[-100%] group-hover/badge:translate-x-[100%] transition-transform duration-1000"></div>
                        <span className="flex h-2 w-2 rounded-full bg-emerald-400 shadow-[0_0_8px_#34d399] animate-pulse"></span>
                        O Padrão de Excelência Syncrowork em Operações
                    </div>
                    <h1 className="text-5xl md:text-7xl font-semibold text-white tracking-tight mb-8 leading-[1.15]">
                        Sua fábrica operando em <br className="hidden md:block" />
                        <span className="text-transparent bg-clip-text bg-gradient-to-br from-slate-100 to-slate-500">
                            máxima performance.
                        </span>
                    </h1>
                    <p className="text-lg md:text-xl text-slate-400 max-w-3xl mx-auto mb-14 font-normal leading-relaxed">
                        Esqueça sistemas complexos. O PCP Co-Piloto é a central de comando minimalista e precisa, desenhada exclusivamente para gestores da indústria têxtil focados em reduzir custos, mitigar desperdícios e alavancar a qualidade.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-5">
                        <a href="https://w.app/lhms2v" target="_blank" rel="noopener noreferrer" className="w-full sm:w-auto">
                            <Button size="lg" className="w-full h-14 px-8 bg-white hover:bg-slate-200 text-slate-900 text-[15px] font-bold shadow-[0_0_30px_rgba(255,255,255,0.15)] hover:shadow-[0_0_40px_rgba(255,255,255,0.3)] transition-all duration-300 rounded-xl group pb-1">
                                Solicitar Acesso Corporativo
                                <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" />
                            </Button>
                        </a>
                        <Link href="/login">
                            <Button size="lg" variant="outline" className="w-full sm:w-auto h-14 px-8 border-slate-700/80 bg-slate-900/50 backdrop-blur-sm text-slate-200 hover:text-white hover:bg-slate-800 hover:border-slate-500 text-[15px] transition-all duration-300 rounded-xl">
                                Já sou cliente
                            </Button>
                        </Link>
                    </div>

                    <div className="mt-24 pt-10 border-t border-slate-800/50 grid grid-cols-2 md:grid-cols-4 gap-6 max-w-4xl mx-auto">
                        <div className="flex flex-col items-center justify-center">
                            <span className="text-4xl md:text-5xl font-bold text-white mb-2 drop-shadow-lg">+40%</span>
                            <span className="text-[11px] md:text-xs text-slate-400 font-bold uppercase tracking-widest text-center">Eficiência Física (OEE)</span>
                        </div>
                        <div className="flex flex-col items-center justify-center">
                            <span className="text-4xl md:text-5xl font-bold text-white mb-2 drop-shadow-lg">-25%</span>
                            <span className="text-[11px] md:text-xs text-slate-400 font-bold uppercase tracking-widest text-center">Tempo de Setups</span>
                        </div>
                        <div className="flex flex-col items-center justify-center">
                            <span className="text-4xl md:text-5xl font-bold text-white mb-2 drop-shadow-lg">0</span>
                            <span className="text-[11px] md:text-xs text-slate-400 font-bold uppercase tracking-widest text-center">Prazos Perdidos Ocultos</span>
                        </div>
                        <div className="flex flex-col items-center justify-center">
                            <span className="text-4xl md:text-5xl font-bold text-white mb-2 drop-shadow-lg">100%</span>
                            <span className="text-[11px] md:text-xs text-slate-400 font-bold uppercase tracking-widest text-center">Controle na Nuvem</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* Copilot Section - Redesigned */}
            <section className="py-24 px-6 relative border-t border-slate-800/30 bg-[#030303]">
                <div className="max-w-7xl mx-auto flex flex-col items-center text-center animate-in fade-in slide-in-from-bottom-4 duration-1000 delay-300 fill-mode-both">
                    <div className="mb-4">
                        <span className="text-slate-500 text-[11px] font-bold tracking-[0.2em] uppercase">Automação Silenciosa</span>
                    </div>
                    <h2 className="text-3xl md:text-4xl font-semibold text-white mb-6 tracking-tight">Um analista operando 24 horas por dia.</h2>
                    <p className="text-lg text-slate-400 max-w-3xl leading-relaxed mb-16 font-light">
                        A funcionalidade Co-Piloto age como um braço direito na operação. Sem integrações complexas. Apenas ordene via chat e observe alocações de teares sendo ajustadas, prazos diagnosticados e dados do OEE atualizados instantaneamente.
                    </p>

                    <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4 w-full text-left">
                        {[
                            { title: "Diagnóstico Imediato", desc: "Consulte entregas e status. Obtenha relatórios filtrados sob demanda na mesma tela.", icon: <Activity size={18} /> },
                            { title: "Execução Direta", desc: "Processe mudanças de OP sem cliques. Uma linha de texto transfere atividades entre teares.", icon: <Settings2 size={18} /> },
                            { title: "Prevenção de Rupturas", desc: "Monitoramento de fila invisível para sugerir ajustes antes de um gargalo parar a produção.", icon: <CalendarDays size={18} /> },
                            { title: "Apontamento Limpo", desc: "Centralize registros de paradas de forma verbal/escrita. Sem menus demorados.", icon: <Cpu size={18} /> }
                        ].map((item, idx) => (
                            <div key={idx} className="bg-slate-900/30 border border-slate-800/60 p-8 rounded-2xl hover:bg-slate-900/70 hover:border-slate-500/50 transition-all duration-500 group hover:-translate-y-2 relative overflow-hidden backdrop-blur-sm shadow-sm hover:shadow-2xl hover:shadow-sky-500/5">
                                <div className="absolute top-0 right-0 w-32 h-32 bg-sky-500/5 rounded-full blur-[40px] group-hover:bg-sky-500/10 transition-all duration-500"></div>
                                <div className="w-12 h-12 rounded-xl bg-[#030303]/80 border border-slate-700/50 flex items-center justify-center text-slate-400 mb-6 group-hover:scale-110 group-hover:text-white transition-all duration-300 shadow-inner relative z-10">
                                    {item.icon}
                                </div>
                                <h3 className="text-[18px] font-semibold text-slate-100 mb-3 relative z-10">{item.title}</h3>
                                <p className="text-slate-400 text-[14px] leading-relaxed font-light relative z-10 group-hover:text-slate-300 transition-colors">{item.desc}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Benefícios e Resultados C-Level */}
            <section className="py-24 px-6 relative bg-[#050505]">
                <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-slate-800 to-transparent"></div>
                <div className="max-w-7xl mx-auto flex flex-col lg:flex-row gap-20 items-center">
                    <div className="flex-1 space-y-10">
                        <div>
                            <span className="text-sky-500 text-[11px] font-bold tracking-[0.2em] uppercase mb-5 flex items-center gap-2">
                                <Zap className="w-4 h-4" /> Impacto Direto
                            </span>
                            <h2 className="text-4xl md:text-5xl font-semibold text-white tracking-tight leading-tight">Painéis visuais que eliminam a adivinhação.</h2>
                        </div>
                        <p className="text-slate-400 text-lg font-light leading-relaxed">
                            Substitua dezenas de planilhas estáticas por inteligência em tempo real. Cada máquina na sua linha de produção é monitorada digitalmente para garantir que o planejado se torne realidade, cortando ineficiências invisíveis pela raiz.
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-6">
                            <div className="flex gap-4 group">
                                <div className="w-12 h-12 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                                    <TrendingDown className="w-5 h-5 text-emerald-400" />
                                </div>
                                <div>
                                    <h4 className="text-white font-medium mb-1.5 text-[15px]">Queda na Ociosidade</h4>
                                    <p className="text-sm text-slate-500 font-light leading-relaxed">Mapeamento em tempo real engatilha a próxima OP no segundo em que a máquina relata parada.</p>
                                </div>
                            </div>
                            <div className="flex gap-4 group">
                                <div className="w-12 h-12 rounded-full bg-sky-500/10 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                                    <BarChart3 className="w-5 h-5 text-sky-400" />
                                </div>
                                <div>
                                    <h4 className="text-white font-medium mb-1.5 text-[15px]">Métricas Confiáveis</h4>
                                    <p className="text-sm text-slate-500 font-light leading-relaxed">Planejado vs Realizado extraído das ordens, entregando OEE impecável e sem viés humano.</p>
                                </div>
                            </div>
                            <div className="flex gap-4 group">
                                <div className="w-12 h-12 rounded-full bg-indigo-500/10 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                                    <Timer className="w-5 h-5 text-indigo-400" />
                                </div>
                                <div>
                                    <h4 className="text-white font-medium mb-1.5 text-[15px]">Tempo de Resposta</h4>
                                    <p className="text-sm text-slate-500 font-light leading-relaxed">Antecipe atrasos ou gargalos com o Co-Piloto indicando atenção sugerida em paradas.</p>
                                </div>
                            </div>
                            <div className="flex gap-4 group">
                                <div className="w-12 h-12 rounded-full bg-amber-500/10 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                                    <ShieldCheck className="w-5 h-5 text-amber-400" />
                                </div>
                                <div>
                                    <h4 className="text-white font-medium mb-1.5 text-[15px]">Governança Central</h4>
                                    <p className="text-sm text-slate-500 font-light leading-relaxed">Visão panorâmica preditiva. Escala sem limitar a adição de novas máquinas à linha têxtil.</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Fake UI Element representing a dashboard snippet */}
                    <div className="flex-1 w-full bg-gradient-to-br from-slate-900/60 to-transparent border border-slate-800/80 rounded-3xl p-6 md:p-12 relative overflow-hidden group hover:border-slate-700/80 transition-all duration-700">
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150%] h-[150%] bg-sky-500/5 blur-[120px] pointer-events-none group-hover:bg-sky-500/10 transition-all duration-1000"></div>

                        <div className="relative z-10 space-y-6">
                            <div className="bg-[#0b0e14]/90 backdrop-blur-md border border-slate-800/80 rounded-2xl p-6 shadow-2xl transition-transform duration-500 group-hover:-translate-y-2">
                                <div className="flex justify-between items-center mb-7">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-sky-500/10 border border-sky-500/20 flex items-center justify-center"><Factory size={18} className="text-sky-400" /></div>
                                        <div className="font-bold text-white tracking-wide">Tear 01 <span className="text-slate-500 font-medium">| Performance</span></div>
                                    </div>
                                    <div className="bg-emerald-500/15 text-emerald-400 text-[11px] px-2.5 py-1 rounded-md font-bold uppercase tracking-widest border border-emerald-500/20">+18%</div>
                                </div>
                                <div className="space-y-6">
                                    <div>
                                        <div className="flex justify-between text-xs mb-2">
                                            <span className="text-slate-400 font-medium tracking-wide">Progresso OP 9920</span>
                                            <span className="text-sky-400 font-bold">85%</span>
                                        </div>
                                        <div className="h-2 w-full bg-slate-800/80 rounded-full overflow-hidden">
                                            <div className="h-full bg-sky-500 w-[85%] rounded-full shadow-[0_0_12px_#0ea5e9]"></div>
                                        </div>
                                    </div>
                                    <div>
                                        <div className="flex justify-between text-xs mb-2">
                                            <span className="text-slate-400 font-medium tracking-wide">Planejado do Dia (4000m)</span>
                                            <span className="text-emerald-400 font-bold">100% Alcançado</span>
                                        </div>
                                        <div className="h-2 w-full bg-slate-800/80 rounded-full overflow-hidden">
                                            <div className="h-full bg-emerald-500 w-full rounded-full shadow-[0_0_12px_#10b981]"></div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div className="bg-[#0b0e14]/90 backdrop-blur-md border border-slate-800/80 rounded-2xl p-6 shadow-2xl relative translate-x-8 -rotate-2 group-hover:rotate-0 group-hover:translate-x-4 transition-all duration-700 delay-100">
                                <div className="flex gap-5">
                                    <div className="w-12 h-12 rounded-xl bg-slate-800 border-2 border-slate-700/80 flex flex-col items-center justify-center shrink-0">
                                        <Bot size={20} className="text-slate-300" />
                                    </div>
                                    <div>
                                        <p className="text-[15px] text-slate-300 font-light leading-relaxed">"Ordens Concluídas mapeadas. Transferindo a OP 8312 para Fila de Montagens da Máquina 3. Setup previsto: 14 Mins."</p>
                                        <p className="text-[11px] text-sky-400 font-bold uppercase tracking-widest mt-2 flex items-center gap-1.5"><span className="w-1.5 h-1.5 bg-sky-400 rounded-full animate-pulse"></span> Co-Piloto Ativo</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* About Syncrowork */}
            <section className="py-24 px-6 relative border-t border-slate-800/30 bg-[#050505] overflow-hidden">
                <div className="max-w-6xl mx-auto flex flex-col md:flex-row items-center gap-16">
                    <div className="flex-1 space-y-8 animate-in fade-in slide-in-from-left-8 duration-1000 fill-mode-both">
                        <div>
                            <span className="text-slate-500 text-[11px] font-bold tracking-[0.2em] uppercase mb-4 block">Manifesto Syncrowork</span>
                            <h2 className="text-3xl md:text-5xl font-semibold text-white tracking-tight leading-tight">Tecnologia cirúrgica para o mercado têxtil.</h2>
                        </div>
                        <div className="space-y-6 text-slate-400 text-lg font-light leading-relaxed">
                            <p>
                                A Syncrowork é uma tech-company especializada em arquiteturas corporativas de alto desempenho. Nós enxergamos o mercado têxtil não como um setor antiquado, mas como uma indústria com um potencial gigantesco de ganho marginal reprimido por processos arcaicos.
                            </p>
                            <p>
                                O <span className="text-white font-medium">PCP Co-Piloto</span> é a nossa resposta. Não desenvolvemos ferramentas infladas. Desenhamos algoritmos que atacam diretamente a ociosidade do tear, a perda de precisão nas entregas e o desperdício brutal de matéria-prima e setup.
                            </p>
                            <p className="text-slate-300 font-medium">
                                Melhorar a operação fabril não exige mais pessoas; exige decisões mais exatas no instante certo.
                            </p>
                        </div>
                    </div>
                    <div className="flex-1 relative animate-in fade-in slide-in-from-right-8 duration-1000 fill-mode-both">
                        <div className="absolute inset-0 bg-gradient-to-tr from-slate-900 to-slate-800 rounded-3xl transform rotate-3 scale-105 opacity-50"></div>
                        <div className="bg-[#080808] border border-slate-800/80 p-10 rounded-3xl relative">
                            <h3 className="text-xl text-white font-semibold mb-8">Nossos Pilares Operacionais</h3>

                            <ul className="space-y-6">
                                <li className="flex gap-4">
                                    <div className="mt-1"><CheckCircle2 size={20} className="text-slate-400" /></div>
                                    <div>
                                        <h4 className="text-slate-200 font-medium">Eliminação de Desperdício Operacional</h4>
                                        <p className="text-sm text-slate-500 mt-1">Setup otimizado significa mais metros batidos no fim do dia.</p>
                                    </div>
                                </li>
                                <li className="flex gap-4">
                                    <div className="mt-1"><CheckCircle2 size={20} className="text-slate-400" /></div>
                                    <div>
                                        <h4 className="text-slate-200 font-medium">Previsibilidade Incontestável</h4>
                                        <p className="text-sm text-slate-500 mt-1">Prometer um prazo baseado em cálculos determinísticos e capacidade real.</p>
                                    </div>
                                </li>
                                <li className="flex gap-4">
                                    <div className="mt-1"><CheckCircle2 size={20} className="text-slate-400" /></div>
                                    <div>
                                        <h4 className="text-slate-200 font-medium">Qualidade Orientada a Dados</h4>
                                        <p className="text-sm text-slate-500 mt-1">Apontamento estrito de refugos para análise de causas raízes no OEE.</p>
                                    </div>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            {/* System Modules Section (Executive) */}
            <section className="py-24 px-6 relative border-t border-slate-800/30 bg-[#030303]">
                <div className="max-w-7xl mx-auto">
                    <div className="text-center mb-16 animate-in fade-in slide-in-from-bottom-4 duration-1000 fill-mode-both">
                        <span className="text-slate-500 text-[11px] font-bold tracking-[0.2em] uppercase mb-4 block">Arquitetura de Solução</span>
                        <h2 className="text-3xl md:text-4xl font-semibold text-white mb-6 tracking-tight">Módulos de Gestão Unificada</h2>
                        <p className="text-slate-400 text-lg max-w-2xl mx-auto font-light">Ferramentas de alta precisão projetadas para fornecer visibilidade total e controle sem atrito sobre a dinâmica fabril.</p>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {[
                            {
                                icon: <LayoutDashboard size={24} />,
                                title: "Dashboard OEE",
                                desc: "Análise C-Level em tempo real de Disponibilidade, Performance e Qualidade. Leituras cruciais para assegurar a rentabilidade da linha."
                            },
                            {
                                icon: <Cpu size={24} />,
                                title: "Planilha de Produção",
                                desc: "Mapeamento completo de Ordens. Fluxo contínuo entre teares e monitoramento rigoroso de prazos de entrada, saída e target de entrega."
                            },
                            {
                                icon: <Settings2 size={24} />,
                                title: "Fila de Montagens",
                                desc: "Pipeline estruturado de setups. Atribua graus prioritários pre-emptivos mitigando tempos mortos da maquinaria vazia."
                            },
                            {
                                icon: <CalendarDays size={24} />,
                                title: "Programação Diária",
                                desc: "Visualização consolidada de targets críticos. Alinhamento diário tático do que deve ser despachado em cada equipamento."
                            },
                            {
                                icon: <Activity size={24} />,
                                title: "Controle de Paradas",
                                desc: "Catalogação minuciosa de inatividade. Auditoria de manutenções e quebras de abastecimento para correções preditivas no OEE."
                            },
                            {
                                icon: <Factory size={24} />,
                                title: "Engenharia de Estrutura",
                                desc: "Mapeamento topológico da planta fabril. Parametrização individual de capacidades (bocas, larguras) e portfólio completo de referências."
                            }
                        ].map((feat, i) => (
                            <div key={i} className="bg-[#080808] border border-slate-800/80 p-8 rounded-2xl hover:bg-slate-900/80 hover:border-sky-500/40 transition-all duration-500 group delay-[100ms] animate-in fade-in slide-in-from-bottom-4 fill-mode-both hover:-translate-y-2 shadow-sm hover:shadow-2xl hover:shadow-sky-500/5">
                                <div className="text-slate-400 mb-6 w-14 h-14 rounded-xl bg-[#030303] border border-slate-800 flex items-center justify-center group-hover:text-sky-400 group-hover:scale-110 group-hover:border-sky-500/30 transition-all duration-300 shadow-inner group-hover:bg-sky-500/5">
                                    {feat.icon}
                                </div>
                                <h3 className="text-[19px] font-semibold text-white mb-3 tracking-tight">{feat.title}</h3>
                                <p className="text-slate-500 text-[14.5px] leading-relaxed font-light group-hover:text-slate-400 transition-colors">
                                    {feat.desc}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Access Plans - Executive Styling */}
            <section className="py-32 px-6 relative border-t border-slate-800/30 bg-[#050505] animate-in fade-in slide-in-from-bottom-8 duration-1000 fill-mode-both">
                <div className="max-w-5xl mx-auto">
                    <div className="text-center mb-20">
                        <span className="text-slate-500 text-[11px] font-bold tracking-[0.2em] uppercase mb-4 block">Deployment</span>
                        <h2 className="text-3xl md:text-4xl font-semibold text-white mb-4 tracking-tight">Licenciamento Empresarial</h2>
                        <p className="text-lg text-slate-400 font-light">Adequação de escopo para tecelagens em diferentes níveis de maturidade digital.<br />(Lançamento Breve)</p>
                    </div>

                    <div className="grid md:grid-cols-2 gap-8 max-w-4xl mx-auto">
                        {/* Standard/Pro Plan Equivalent */}
                        <div className="bg-slate-900/30 border border-slate-800/80 rounded-3xl p-10 flex flex-col relative transition-all duration-500 hover:border-slate-500/50 hover:bg-slate-900/50 shadow-2xl backdrop-blur-sm group">
                            <div className="absolute top-0 right-0 w-40 h-40 bg-sky-500/5 rounded-full blur-[60px] pointer-events-none group-hover:bg-sky-500/10 transition-all duration-700"></div>
                            <div className="mb-8 relative z-10">
                                <h3 className="text-3xl font-semibold text-white mb-3 tracking-tight">Profissional</h3>
                                <p className="text-slate-400 text-[15px] leading-relaxed font-light min-h-[45px]">Framework de controle consolidado. Inteligência operacional pronta para plantas com média a alta escala.</p>
                            </div>
                            <div className="mb-8 border-b border-slate-800/60 pb-8 relative z-10 space-y-4">
                                <div className="flex items-baseline gap-2">
                                    <span className="text-5xl font-bold text-white tracking-tighter">R$ 4.500</span>
                                    <span className="text-slate-500 font-medium">/ativação do sistema</span>
                                </div>
                                <div className="bg-sky-500/5 border border-sky-500/20 rounded-xl p-4 flex flex-col gap-1">
                                    <div className="flex items-baseline gap-2">
                                        <span className="text-xl font-bold text-sky-400 tracking-tight">+ R$ 640</span>
                                        <span className="text-slate-400 font-medium text-sm">/mês</span>
                                    </div>
                                    <span className="text-xs text-slate-500 font-light leading-relaxed">Referente a manutenções contínuas, atualizações do sistema e suporte técnico especializado.</span>
                                </div>
                            </div>
                            <ul className="space-y-6 mb-12 flex-1 relative z-10">
                                <li className="flex gap-4 text-slate-300 items-start">
                                    <CheckCircle2 size={20} className="text-sky-500 shrink-0 mt-0.5" />
                                    <span className="text-[15px] font-light">Acompanhamento para <strong className="font-semibold text-white">até 10 Máquinas</strong> conectadas.</span>
                                </li>
                                <li className="flex gap-4 text-slate-300 items-start">
                                    <CheckCircle2 size={20} className="text-sky-500 shrink-0 mt-0.5" />
                                    <span className="text-[15px] font-light text-slate-300">Inteligência Suprema do <strong className="font-semibold text-sky-400 tracking-wide">Co-Piloto Integrado</strong>.</span>
                                </li>
                                <li className="flex gap-4 text-slate-300 items-start">
                                    <CheckCircle2 size={20} className="text-slate-500 shrink-0 mt-0.5" />
                                    <span className="text-[15px] font-light">Dashboard Corporativo de Performance (DCP).</span>
                                </li>
                                <li className="flex gap-4 text-slate-300 items-start">
                                    <CheckCircle2 size={20} className="text-slate-500 shrink-0 mt-0.5" />
                                    <span className="text-[15px] font-light">Análise e Retrospectiva Profunda (OEE).</span>
                                </li>
                            </ul>
                            <Button disabled className="w-full bg-slate-200 text-slate-900 shadow-xl font-bold h-14 rounded-xl opacity-60 cursor-not-allowed text-[15px] hover:bg-white relative z-10 transition-all">
                                Disponível em Breve
                            </Button>
                        </div>

                        {/* Enterprise Plan */}
                        <div className="bg-[#050505] border border-slate-700/60 rounded-3xl p-10 flex flex-col relative transition-all duration-500 hover:border-slate-500 hover:shadow-[0_0_50px_rgba(99,102,241,0.05)] overflow-hidden group">
                            <div className="absolute top-0 inset-x-0 h-1.5 bg-gradient-to-r from-sky-500 via-indigo-500 to-purple-500"></div>
                            <div className="absolute top-0 left-1/2 -translate-x-1/2 w-80 h-40 bg-indigo-500/10 rounded-full blur-[80px] pointer-events-none group-hover:bg-indigo-500/20 transition-all duration-700"></div>
                            <div className="absolute top-6 right-6 px-3.5 py-1.5 bg-gradient-to-r from-indigo-500/10 to-purple-500/10 border border-indigo-500/30 rounded-full shadow-inner">
                                <span className="text-[10px] font-bold uppercase tracking-widest text-indigo-300">Corporativo</span>
                            </div>
                            <div className="mb-8 relative z-10 pt-2">
                                <h3 className="text-3xl font-semibold text-white mb-3 tracking-tight">Enterprise</h3>
                                <p className="text-slate-400 text-[15px] leading-relaxed font-light min-h-[45px]">Arquitetura de missão crítica projetada para grupos fabris robustos, exigindo integrações legadas estritas.</p>
                            </div>
                            <div className="mb-10 border-b border-slate-800/60 pb-8 relative z-10">
                                <span className="text-4xl font-semibold text-transparent bg-clip-text bg-gradient-to-r from-slate-200 to-slate-500 tracking-tighter">Sob Consulta</span>
                            </div>
                            <ul className="space-y-6 mb-12 flex-1 relative z-10">
                                <li className="flex gap-4 text-slate-300 items-start">
                                    <CheckCircle2 size={20} className="text-indigo-400 shrink-0 mt-0.5" />
                                    <span className="text-[15px] font-light"><strong className="text-white font-semibold flex items-center gap-1.5">Volumes Ilimitados</strong> de Máquinas em Rede.</span>
                                </li>
                                <li className="flex gap-4 text-slate-300 items-start">
                                    <CheckCircle2 size={20} className="text-indigo-400 shrink-0 mt-0.5" />
                                    <span className="text-[15px] font-light">API Exposta para consumo de ERPs (SAP, Totvs).</span>
                                </li>
                                <li className="flex gap-4 text-slate-300 items-start">
                                    <CheckCircle2 size={20} className="text-indigo-400 shrink-0 mt-0.5" />
                                    <span className="text-[15px] font-medium text-white">Engenheiro de SLA Exclusivo Syncrowork.</span>
                                </li>
                                <li className="flex gap-4 text-slate-300 items-start">
                                    <CheckCircle2 size={20} className="text-indigo-400 shrink-0 mt-0.5" />
                                    <span className="text-[15px] font-light">Servidor 100% Dedicado e Banco Redundante.</span>
                                </li>
                            </ul>
                            <a href="https://w.app/lhms2v" target="_blank" rel="noopener noreferrer" className="relative z-10">
                                <Button variant="outline" className="w-full border-slate-700/80 bg-slate-900/50 text-white h-14 rounded-xl hover:bg-slate-800 transition-all font-semibold shadow-inner flex items-center justify-center gap-2 group/btn">
                                    Contatar Consultor
                                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover/btn:text-white transition-colors" />
                                </Button>
                            </a>
                        </div>
                    </div>
                </div>
            </section>

            {/* Final Call to Action */}
            <section className="py-24 px-6 relative border-t border-slate-800/60 bg-[#030303] overflow-hidden">
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[300px] bg-sky-600/10 rounded-[100%] blur-[100px] pointer-events-none"></div>
                <div className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-sky-500/50 to-transparent"></div>
                <div className="max-w-4xl mx-auto text-center relative z-10 animate-in fade-in slide-in-from-bottom-8 duration-1000 fill-mode-both">
                    <h2 className="text-4xl md:text-6xl font-semibold text-white tracking-tight mb-8 leading-tight">
                        Pronto para o próximo <br className="hidden md:block" />nível operacional?
                    </h2>
                    <p className="text-lg md:text-xl text-slate-400 mb-12 max-w-2xl mx-auto font-light leading-relaxed">
                        Pare de tentar gerenciar dezenas de teares com tecnologia do passado. Junte-se as indústrias que adotaram a inteligência computacional da Syncrowork.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-5">
                        <a href="https://w.app/lhms2v" target="_blank" rel="noopener noreferrer" className="w-full sm:w-auto">
                            <Button size="lg" className="w-full h-16 px-10 bg-white hover:bg-slate-200 text-slate-900 text-[16px] font-bold shadow-[0_0_40px_rgba(255,255,255,0.2)] hover:shadow-[0_0_60px_rgba(255,255,255,0.4)] transition-all duration-300 rounded-2xl group">
                                Iniciar meu projeto Piloto
                                <ArrowRight className="w-5 h-5 ml-2 transition-transform group-hover:translate-x-1.5" />
                            </Button>
                        </a>
                    </div>
                </div>
            </section>

            {/* Footer */}
            <footer className="relative z-10 border-t border-slate-800/60 py-16 px-6 bg-[#050505]">
                <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-12 text-slate-500 text-sm mb-12 border-b border-slate-800/60 pb-12">
                    {/* Brand Section */}
                    <div className="flex flex-col gap-4 items-center md:items-start text-center md:text-left">
                        <div className="flex items-center mb-2">
                            <img src="/logo-syncrowork.png" alt="Syncrowork" className="h-16 object-contain drop-shadow-md" />
                        </div>
                        <span className="font-bold text-slate-300 text-base">Central Administrativa CO-PILOTO</span>
                        <p className="text-xs max-w-[280px] mt-2">
                            Transformando a gestão fabril e a inteligência têxtil no Brasil através de algoritmos de alta precisão.
                        </p>

                        {/* Security Indicators */}
                        <div className="flex gap-3 mt-4 justify-center md:justify-start">
                            <div className="flex items-center gap-1.5 px-3 py-1.5 border border-emerald-900/40 bg-emerald-900/10 rounded-md text-emerald-500 text-[10px] font-bold uppercase tracking-widest">
                                <Shield size={12} />
                                AMBIENTE SEGURO
                            </div>
                            <div className="flex items-center gap-1.5 px-3 py-1.5 border border-slate-800 bg-slate-900/50 rounded-md text-slate-400 text-[10px] font-bold uppercase tracking-widest">
                                <ShieldCheck size={12} />
                                SSL Ativo
                            </div>
                        </div>
                    </div>

                    {/* Contact Info */}
                    <div className="flex flex-col gap-4 items-center md:items-start text-center md:text-left md:col-span-2">
                        <span className="text-white font-semibold text-sm uppercase tracking-wider mb-2">Fale Conosco / Suporte</span>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-12 gap-y-6">
                            <a href="tel:54991441480" className="flex items-center gap-3 hover:text-white transition-colors group">
                                <div className="w-8 h-8 rounded-full bg-slate-900 border border-slate-700/50 flex items-center justify-center group-hover:bg-slate-800 group-hover:border-slate-500 transition-colors">
                                    <Phone size={14} className="text-slate-400 group-hover:text-white" />
                                </div>
                                <span>(54) 99144-1480</span>
                            </a>

                            <a href="mailto:syncroworktech@gmail.com" className="flex items-center gap-3 hover:text-white transition-colors group">
                                <div className="w-8 h-8 rounded-full bg-slate-900 border border-slate-700/50 flex items-center justify-center group-hover:bg-slate-800 group-hover:border-slate-500 transition-colors">
                                    <Mail size={14} className="text-slate-400 group-hover:text-white" />
                                </div>
                                <span>syncroworktech@gmail.com</span>
                            </a>

                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 rounded-full bg-slate-900 border border-slate-700/50 flex items-center justify-center shrink-0">
                                    <MapPin size={14} className="text-slate-400" />
                                </div>
                                <span>Caxias do Sul - RS</span>
                            </div>

                            <a href="https://www.instagram.com/syncrowork/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:text-sky-400 transition-colors group">
                                <div className="w-8 h-8 rounded-full bg-slate-900 border border-slate-700/50 flex items-center justify-center group-hover:bg-sky-500/10 group-hover:border-sky-500/50 transition-colors">
                                    <Instagram size={14} className="text-slate-400 group-hover:text-sky-400" />
                                </div>
                                <span className="font-medium text-slate-300 group-hover:text-sky-400">@syncrowork</span>
                            </a>
                        </div>
                    </div>
                </div>

                <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between text-xs text-slate-600 gap-4">
                    <span>&copy; {new Date().getFullYear()} Syncrowork. Todos os direitos reservados.</span>
                    <span>Tecnologia de Gestão por <strong className="text-slate-400 font-medium">Syncrowork Gestão</strong></span>
                </div>
            </footer>
        </div>
    );
}
