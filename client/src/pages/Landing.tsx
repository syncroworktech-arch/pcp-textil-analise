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
        <div className="min-h-screen bg-[#050505] text-zinc-200 font-sans selection:bg-zinc-700/50 overflow-x-hidden">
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
            <div className="fixed inset-0 bg-gradient-to-b from-[#050505]/40 via-[#050505]/80 to-[#050505] pointer-events-none" />

            {/* Header / Navbar */}
            <header className={`fixed top-0 w-full z-50 transition-all duration-300 border-b ${scrolled ? 'bg-[#050505]/95 backdrop-blur-md border-zinc-800/80 shadow-md' : 'bg-transparent border-transparent'}`}>
                <div className="max-w-7xl mx-auto px-6 h-28 flex items-center justify-between">
                    <div className="flex items-center gap-5">
                        <div className="flex items-center h-20">
                            <img src="/logo-syncrowork.png" alt="Sincrowork" className="h-full w-auto object-contain drop-shadow-md" />
                        </div>
                        <div className="h-8 w-px bg-zinc-600/60 hidden md:block" />
                        <div className="hidden md:flex items-center h-20 gap-3">
                            <span style={{ transform: 'translateY(10px)' }} className="text-2xl sm:text-3xl font-black tracking-tighter text-white leading-none inline-block">PCP CO-PILOTO</span>
                            <div style={{ transform: 'translateY(10px)' }} className="flex items-center gap-1.5 px-2 py-1 border border-sky-500/30 bg-sky-500/10 rounded-sm text-sky-400 text-[10px] font-bold uppercase tracking-widest shadow-sm">
                                <Activity size={12} /> BETA
                            </div>
                        </div>
                    </div>
                    <div className="flex z-10 items-center gap-4">
                        <Link href="/login">
                            <Button variant="ghost" className="text-zinc-400 hover:text-white hover:bg-zinc-800/50 hidden sm:flex font-medium transition-colors">
                                Acessar Plataforma
                            </Button>
                        </Link>
                        <a href="https://wa.me/5554996011522" target="_blank" rel="noopener noreferrer">
                            <Button className="bg-white hover:bg-zinc-200 text-zinc-900 shadow-sm font-semibold px-6 border-0 transition-colors">
                                Falar com Executivo
                            </Button>
                        </a>
                    </div>
                </div>
            </header>

            {/* Hero Section */}
            <section className="relative pt-40 pb-24 px-6">
                <div className="max-w-5xl mx-auto text-center animate-in fade-in slide-in-from-bottom-8 duration-1000 fill-mode-both">
                    <div className="inline-flex items-center gap-3 px-5 py-2.5 rounded-full bg-zinc-900/80 border border-zinc-700 text-zinc-300 text-[13px] tracking-wide font-medium mb-10 shadow-sm backdrop-blur-md relative overflow-hidden">
                        <span className="flex h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_8px_#10b981] animate-pulse"></span>
                        Gestão Industrial de Alta Performance
                    </div>
                    <h1 className="text-5xl md:text-7xl font-semibold text-white tracking-tight mb-8 leading-[1.15]">
                        Arquitetura tecnológica para <br className="hidden md:block" />
                        <span className="text-white border-b-4 border-sky-600 pb-1">o mercado têxtil.</span>
                    </h1>
                    <p className="text-lg md:text-xl text-zinc-400 max-w-3xl mx-auto mb-14 font-normal leading-relaxed">
                        Um sistema desenvolvido com foco absoluto em ganhos marginais. O PCP Co-Piloto rastreia ineficiências em tempo real, mitigando desperdícios operacionais e garantindo controle corporativo profundo sobre o chão de fábrica.
                    </p>
                    <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
                        <a href="https://wa.me/5554996011522" target="_blank" rel="noopener noreferrer" className="w-full sm:w-auto">
                            <Button size="lg" className="w-full h-14 px-8 bg-sky-600 hover:bg-sky-500 text-white text-[15px] font-semibold border-0 transition-all rounded-sm group">
                                Solicitar Diagnóstico Operacional
                                <ArrowRight className="w-4 h-4 ml-2 transition-transform group-hover:translate-x-1" />
                            </Button>
                        </a>
                        <Link href="/login">
                            <Button size="lg" variant="outline" className="w-full sm:w-auto h-14 px-8 border-zinc-600 bg-zinc-900/50 backdrop-blur-sm text-zinc-200 hover:text-white hover:bg-zinc-800 hover:border-zinc-400 text-[15px] transition-all rounded-sm">
                                Acesso Restrito
                            </Button>
                        </Link>
                    </div>

                    {/* Executive High-Level Metrics */}
                    <div className="mt-28 py-10 border-y border-zinc-800/80 grid grid-cols-2 md:grid-cols-4 gap-8 max-w-5xl mx-auto bg-[#030303]/60 backdrop-blur-md px-6">
                        <div className="flex flex-col items-center justify-center border-r border-zinc-800/50 last:border-0 md:[&:nth-child(4)]:border-0">
                            <span className="text-4xl md:text-5xl font-semibold text-white mb-3">OEE</span>
                            <span className="text-[11px] md:text-xs text-zinc-400 font-bold uppercase tracking-widest text-center">Visibilidade Instantânea</span>
                        </div>
                        <div className="flex flex-col items-center justify-center border-r border-zinc-800/50 md:[&:nth-child(2)]:border-r last:border-0">
                            <span className="text-4xl md:text-5xl font-semibold text-white mb-3">+40%</span>
                            <span className="text-[11px] md:text-xs text-zinc-400 font-bold uppercase tracking-widest text-center">Aumento de Eficiência</span>
                        </div>
                        <div className="flex flex-col items-center justify-center border-r border-zinc-800/50 last:border-0 md:[&:nth-child(4)]:border-0">
                            <span className="text-4xl md:text-5xl font-semibold text-white mb-3">-25%</span>
                            <span className="text-[11px] md:text-xs text-zinc-400 font-bold uppercase tracking-widest text-center">Redução de Setup</span>
                        </div>
                        <div className="flex flex-col items-center justify-center border-transparent">
                            <span className="text-4xl md:text-5xl font-semibold text-white mb-3">100%</span>
                            <span className="text-[11px] md:text-xs text-zinc-400 font-bold uppercase tracking-widest text-center">Governança na Nuvem</span>
                        </div>
                    </div>
                </div>
            </section>

            {/* Corporate Manifesto / Vision */}
            <section className="py-24 px-6 relative border-t border-zinc-800/40 bg-[#080808]">
                <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center gap-16">
                    <div className="flex-1 space-y-8 animate-in fade-in slide-in-from-left-8 duration-1000 fill-mode-both">
                        <div>
                            <span className="text-sky-500 text-[11px] font-bold tracking-[0.2em] uppercase mb-4 block">Posicionamento Executivo</span>
                            <h2 className="text-3xl md:text-5xl font-semibold text-white tracking-tight leading-tight">Tecnologia cirúrgica para resultados reais.</h2>
                        </div>
                        <div className="space-y-6 text-zinc-400 text-lg font-light leading-relaxed">
                            <p>
                                A Syncrowork é especializada em fornecer inteligência sistêmica corporativa. O PCP Co-Piloto é nossa arquitetura desenvolvida estritamente para não ser uma "ferramenta visual" e sim um algoritmo processual focado em redução drástica de ociosidade.
                            </p>
                            <p>
                                Substituímos empirismo por monitoramento rigoroso. A meta é previsibilidade incontestável de prazos, cortes absolutos de ociosidade nas máquinas e auditoria completa de paradas, garantindo OEE sem margem a erros humanos.
                            </p>
                            <div className="pl-6 border-l-2 border-sky-600 pt-1 pb-1">
                                <p className="text-white font-medium">
                                    "Aprimorar sua matriz operacional não exige mais pessoas; exige visão processual impecável e decisões exatas no momento exato."
                                </p>
                            </div>
                        </div>
                    </div>
                    <div className="flex-1 w-full bg-[#030303] border border-zinc-800 p-10 md:p-12 relative shadow-lg">
                        <div className="absolute top-0 right-0 w-2 h-full bg-sky-600"></div>
                        <h3 className="text-xl text-white font-semibold mb-8 uppercase tracking-wide">Padrão de Excelência</h3>
                        <ul className="space-y-8">
                            <li className="flex gap-5">
                                <div className="mt-1"><ShieldCheck size={24} className="text-sky-500" /></div>
                                <div>
                                    <h4 className="text-white font-medium text-lg">Modelagem de Processos Ágeis</h4>
                                    <p className="text-sm text-zinc-400 mt-2 leading-relaxed">Engenharia estruturada de fluxo de ordens (OPs). Mitigue tempos mortos pela antecipação de programações na fila de montagens.</p>
                                </div>
                            </li>
                            <li className="flex gap-5">
                                <div className="mt-1"><Bot size={24} className="text-sky-500" /></div>
                                <div>
                                    <h4 className="text-white font-medium text-lg">Automação Assistida (Co-Piloto)</h4>
                                    <p className="text-sm text-zinc-400 mt-2 leading-relaxed">Diagnósticos automáticos monitorando entregas e transferências de paradas, exigindo o mínimo de intervenção gerencial.</p>
                                </div>
                            </li>
                            <li className="flex gap-5">
                                <div className="mt-1"><Activity size={24} className="text-sky-500" /></div>
                                <div>
                                    <h4 className="text-white font-medium text-lg">Diagnóstico de Qualidade</h4>
                                    <p className="text-sm text-zinc-400 mt-2 leading-relaxed">Apontamento estrito de refugos, quedas e gargalos de suprimento para relatórios de causas raízes consistentes.</p>
                                </div>
                            </li>
                            <li className="flex gap-5">
                                <div className="mt-1"><LayoutDashboard size={24} className="text-sky-500" /></div>
                                <div>
                                    <h4 className="text-white font-medium text-lg">Métricas Auditáveis (Dashboard C-Level)</h4>
                                    <p className="text-sm text-zinc-400 mt-2 leading-relaxed">Visão executiva em tempo real com compilação de Disponibilidade, Performance e Qualidade para tomadores de decisão.</p>
                                </div>
                            </li>
                        </ul>
                    </div>
                </div>
            </section>

            {/* Architecture / Modules Grid (Clean Corporate Style) */}
            <section className="py-24 px-6 relative border-t border-zinc-800/40 bg-[#050505]">
                <div className="max-w-7xl mx-auto">
                    <div className="mb-16 animate-in fade-in slide-in-from-bottom-4 duration-1000 fill-mode-both border-b border-zinc-800/60 pb-8 flex flex-col md:flex-row justify-between items-end gap-6">
                        <div className="max-w-2xl">
                            <span className="text-zinc-500 text-[11px] font-bold tracking-[0.2em] uppercase mb-4 block">Módulos Essenciais</span>
                            <h2 className="text-3xl md:text-5xl font-semibold text-white tracking-tight">Capacidade Operacional</h2>
                        </div>
                        <p className="text-zinc-400 text-base max-w-lg md:text-right">
                            Ferramentas estratégicas para controle fabril unificado, do planejamento à execução.
                        </p>
                    </div>

                    <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
                        {[
                            {
                                icon: <LayoutDashboard size={24} />,
                                title: "Dashboard Executivo Diferenciado",
                                desc: "Reunimos todas as métricas críticas da fábrica em uma interface única. Acompanhe OEE e volume diário com gráficos precisos e design minimalista."
                            },
                            {
                                icon: <Cpu size={24} />,
                                title: "Planilha Direta de Produção",
                                desc: "Interface otimizada para realocação instantânea de Ordens de Produção. Arraste, reordene e deixe o sistema cuidar dos cálculos de entrega e volume."
                            },
                            {
                                icon: <Settings2 size={24} />,
                                title: "Estratégia de Fila e Setup",
                                desc: "Preveja tempos ociosos e sequencie a produção da máquina antes mesmo dela parar."
                            },
                            {
                                icon: <CalendarDays size={24} />,
                                title: "Gerenciamento de Entregas",
                                desc: "Rastreabilidade completa de metas de fim do dia garantindo cumprimento fiel de target."
                            },
                            {
                                icon: <Timer size={24} />,
                                title: "Controle Estrito de Paradas",
                                desc: "Identifique rapidamente a causa de ociosidade, catalogue os motivos exatos de parada (abastecimento, manutenção, mecânica) e exporte para autoria."
                            },
                            {
                                icon: <Factory size={24} />,
                                title: "Topologia de Planta Fabril",
                                desc: "Defina infraestrutura técnica de teares, números de bocas e larguras com documentação em nuvem inalterável."
                            }
                        ].map((feat, i) => (
                            <div key={i} className="group cursor-default">
                                <div className="text-zinc-400 mb-5 w-12 h-12 bg-zinc-900 border border-zinc-800 flex items-center justify-center transition-colors group-hover:bg-sky-900/20 group-hover:border-sky-500/30 group-hover:text-sky-400 rounded-sm shadow-sm">
                                    {feat.icon}
                                </div>
                                <h3 className="text-[19px] font-semibold text-white mb-2 tracking-tight group-hover:text-sky-100 transition-colors">{feat.title}</h3>
                                <p className="text-zinc-400 text-[14.5px] leading-relaxed font-light">
                                    {feat.desc}
                                </p>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* Open Source Announcement */}
            <section className="py-32 px-6 relative border-t border-zinc-800/40 bg-[#080808] overflow-hidden">
                {/* Decorative background glow */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] sm:w-[800px] h-[400px] bg-sky-900/20 blur-[120px] rounded-full pointer-events-none"></div>
                
                <div className="max-w-6xl mx-auto relative z-10">
                    <div className="text-center mb-20 animate-in fade-in slide-in-from-bottom-6 duration-1000">
                        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-sky-500/10 border border-sky-500/30 text-sky-400 text-[11px] tracking-widest font-bold uppercase mb-6 shadow-[0_0_20px_rgba(2,132,199,0.15)] backdrop-blur-md">
                            <span className="flex h-2 w-2 rounded-full bg-sky-400 animate-pulse shadow-[0_0_8px_#38bdf8]"></span>
                            Ação Exclusiva — Apenas em Abril
                        </div>
                        <h2 className="text-4xl md:text-6xl font-semibold text-white mb-6 tracking-tight leading-[1.15]">OEE 100% Gratuito <br className="hidden md:block"/> <span className="text-transparent bg-clip-text bg-gradient-to-r from-sky-400 to-sky-200">em Código Aberto.</span></h2>
                        <p className="text-lg md:text-xl text-zinc-400 font-light max-w-3xl mx-auto leading-relaxed">Liberamos o acesso total à arquitetura do PCP Co-Piloto sem custos de licenciamento <strong>exclusivamente durante o mês de abril</strong>. Democratizamos nossa tecnologia proprietária para que sua indústria acelere a transformação digital ainda este semestre.</p>
                    </div>

                    <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
                        {[
                            {
                                icon: <Bot size={28} />,
                                title: "Full Access IA",
                                text: "Todas as funcionalidades e automações do Co-Piloto liberadas irrestritamente."
                            },
                            {
                                icon: <Settings2 size={28} />,
                                title: "Setup Inicial Zero",
                                text: "Isenção total de taxas de ativação para as empresas solicitantes neste período."
                            },
                            {
                                icon: <ShieldCheck size={28} />,
                                title: "Garantia de Uso",
                                text: "Use livremente, modifique o código fonte e escale sua operação industrial."
                            }
                        ].map((item, i) => (
                            <div key={i} style={{ animationDelay: `${i * 150}ms` }} className={`bg-[#050505] border border-zinc-800 p-8 flex flex-col items-center text-center relative transition-all duration-500 hover:-translate-y-2 hover:border-sky-500/50 hover:shadow-[0_10px_40px_-15px_rgba(56,189,248,0.2)] rounded-sm group animate-in fade-in slide-in-from-bottom-8 fill-mode-both`}>
                                <div className="absolute top-0 inset-x-0 h-[2px] bg-gradient-to-r from-transparent via-sky-500 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                                <div className="mb-6 relative">
                                    <div className="absolute inset-0 bg-sky-500/20 blur-xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                                    <div className="w-16 h-16 bg-zinc-900 border border-zinc-800 rounded-full flex items-center justify-center text-zinc-400 group-hover:text-sky-400 group-hover:bg-sky-900/30 group-hover:border-sky-500/40 transition-all duration-500 relative z-10 shadow-sm">
                                        {item.icon}
                                    </div>
                                </div>
                                <h3 className="text-xl font-bold text-white mb-3 group-hover:text-sky-50 transition-colors">{item.title}</h3>
                                <p className="text-zinc-500 text-[14px] leading-relaxed font-light group-hover:text-zinc-300 transition-colors">{item.text}</p>
                            </div>
                        ))}
                    </div>

                    <div className="mt-20 text-center animate-in fade-in slide-in-from-bottom-8 duration-1000" style={{ animationDelay: '500ms' }}>
                        <div className="max-w-3xl mx-auto relative group">
                            {/* Animated outer blur border */}
                            <div className="absolute -inset-1 bg-gradient-to-r from-sky-600 via-sky-400 to-sky-600 rounded-lg blur-md opacity-25 group-hover:opacity-50 transition duration-1000 group-hover:duration-200"></div>
                            
                            <div className="bg-gradient-to-r from-[#030303] via-[#0a0a0a] to-[#030303] border border-zinc-700/80 p-6 md:p-8 relative flex flex-col md:flex-row items-center justify-between gap-6 rounded-md">
                                <div className="flex items-center gap-6 text-left">
                                    <div className="hidden sm:flex w-12 h-12 bg-sky-900/30 border border-sky-500/30 rounded-full items-center justify-center text-sky-400 shadow-[0_0_15px_rgba(56,189,248,0.2)]">
                                        <Timer size={24} className="animate-pulse" />
                                    </div>
                                    <div>
                                        <h4 className="text-2xl font-bold text-white mb-1 tracking-tight">Válido Apenas em Abril</h4>
                                        <p className="text-[15px] text-zinc-400 font-light">Garanta a versão corporativa do código fonte sem compromisso oculto.</p>
                                    </div>
                                </div>
                                <a href="https://wa.me/5554996011522" target="_blank" rel="noopener noreferrer" className="w-full md:w-auto shrink-0 relative">
                                    <div className="absolute inset-0 bg-sky-500 rounded-sm blur transition-all duration-300 opacity-40 group-hover:opacity-70 group-hover:scale-105"></div>
                                    <Button className="w-full relative bg-sky-600 hover:bg-sky-500 px-8 text-white font-semibold h-14 text-[15px] transition-all rounded-sm">
                                        Solicitar Licença Gratuita Agora
                                        <ArrowRight className="w-4 h-4 ml-2" />
                                    </Button>
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Call to Action Final */}
            <section className="py-24 px-6 relative border-t border-zinc-800/40 bg-[#030303]">
                <div className="max-w-4xl mx-auto text-center animate-in fade-in slide-in-from-bottom-8 duration-1000 fill-mode-both">
                    <h2 className="text-4xl md:text-5xl font-semibold text-white tracking-tight mb-8">
                        Centralize sua Operação Hoje.
                    </h2>
                    <p className="text-lg md:text-xl text-zinc-400 mb-12 max-w-2xl mx-auto font-light leading-relaxed">
                        Abandone metodologias antigas e o viés humano de controle via papel e planilhas obsoletas. Comece o projeto da sua indústria interligada por algoritmos de altíssima eficácia operacional.
                    </p>
                    <a href="https://wa.me/5554996011522" target="_blank" rel="noopener noreferrer">
                        <Button size="lg" className="h-16 px-10 bg-sky-600 hover:bg-sky-500 text-white text-[16px] font-semibold transition-all rounded-sm border-0 group">
                            Falar com um de nossos Engenheiros
                            <ArrowRight className="w-5 h-5 ml-2 transition-transform group-hover:translate-x-1" />
                        </Button>
                    </a>
                </div>
            </section>

            {/* Footer Corporativo */}
            <footer className="relative z-10 border-t border-zinc-800/60 pt-16 pb-8 px-6 bg-[#050505]">
                <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 text-zinc-500 text-sm mb-12 border-b border-zinc-800/60 pb-12">
                    {/* Brand Section */}
                    <div className="flex flex-col gap-4 items-start">
                        <div className="flex items-center mb-2">
                            <img src="/logo-syncrowork.png" alt="Syncrowork" className="h-14 object-contain grayscale-[20%] opacity-90" />
                        </div>
                        <span className="font-semibold text-zinc-300 text-[15px]">Syncrowork Processos Industriais</span>
                        <p className="text-xs max-w-[280px] mt-1 leading-relaxed">
                            Infraestrutura tecnológica provendo controle total, precisão de manufatura e monitoramento de ativos físicos e OEE para indústrias estritas.
                        </p>
                        <div className="mt-4">
                            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-zinc-800 bg-zinc-900 rounded-sm text-zinc-400 text-[10px] font-bold uppercase tracking-widest">
                                <Shield size={12} /> SSL Secured
                            </div>
                        </div>
                    </div>

                    {/* Módulos do Sistema */}
                    <div className="flex flex-col gap-4">
                        <span className="text-white font-semibold text-sm uppercase tracking-wider mb-2">Módulos do Sistema</span>
                        <ul className="space-y-3">
                            <li><Link href="/login" className="flex items-center gap-2 hover:text-white transition-colors"><LayoutDashboard size={14} className="text-zinc-600"/> Dashboard C-Level (OEE)</Link></li>
                            <li><Link href="/login" className="flex items-center gap-2 hover:text-white transition-colors"><Cpu size={14} className="text-zinc-600"/> Planilha Interativa de OPs</Link></li>
                            <li><Link href="/login" className="flex items-center gap-2 hover:text-white transition-colors"><Settings2 size={14} className="text-zinc-600"/> Fila de Montagens e Setup</Link></li>
                            <li><Link href="/login" className="flex items-center gap-2 hover:text-white transition-colors"><CalendarDays size={14} className="text-zinc-600"/> Programação de Entregas</Link></li>
                            <li><Link href="/login" className="flex items-center gap-2 hover:text-white transition-colors"><Timer size={14} className="text-zinc-600"/> Controle Fino de Paradas</Link></li>
                            <li><Link href="/login" className="flex items-center gap-2 hover:text-white transition-colors"><Factory size={14} className="text-zinc-600"/> Mapa Topológico Têxtil</Link></li>
                        </ul>
                    </div>

                    {/* Agente Co-Piloto PCP */}
                    <div className="flex flex-col gap-4">
                        <span className="text-white font-semibold text-sm uppercase tracking-wider mb-2">Agente Co-Piloto IA</span>
                        <p className="text-xs leading-relaxed mb-2 text-zinc-400">
                            A tecnologia autônoma estruturada para alocação direta de ordens de produção sem cliques excessivos.
                        </p>
                        <ul className="space-y-4 pt-1">
                            <li className="flex items-start gap-3">
                                <Bot size={16} className="text-sky-500 shrink-0 mt-0.5"/> 
                                <div className="flex flex-col">
                                    <span className="text-zinc-300 font-medium text-xs">Diagnósticos Imediatos</span>
                                    <span className="text-[11px] mt-0.5 leading-snug">Consulte status de teares pelo chat do agente.</span>
                                </div>
                            </li>
                            <li className="flex items-start gap-3">
                                <Activity size={16} className="text-sky-500 shrink-0 mt-0.5"/> 
                                <div className="flex flex-col">
                                    <span className="text-zinc-300 font-medium text-xs">Ajustes Automáticos</span>
                                    <span className="text-[11px] mt-0.5 leading-snug">Transferências de OPs de forma imperativa.</span>
                                </div>
                            </li>
                            <li className="flex items-start gap-3">
                                <Zap size={16} className="text-sky-500 shrink-0 mt-0.5"/> 
                                <div className="flex flex-col">
                                    <span className="text-zinc-300 font-medium text-xs">Aviso de Gargalos</span>
                                    <span className="text-[11px] mt-0.5 leading-snug">Alertas de setup atrasado ou ociosidade.</span>
                                </div>
                            </li>
                        </ul>
                    </div>

                    {/* Contact Info */}
                    <div className="flex flex-col gap-4">
                        <span className="text-white font-semibold text-sm uppercase tracking-wider mb-2">Atendimento Corporativo</span>
                        <div className="flex flex-col gap-5">
                            <a href="tel:54991441480" className="flex items-center gap-3 hover:text-white transition-colors">
                                <div className="w-10 h-10 bg-zinc-900 border border-zinc-800 rounded-sm flex items-center justify-center shrink-0">
                                    <Phone size={16} className="text-zinc-500" />
                                </div>
                                <div className="flex flex-col gap-0.5">
                                    <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wide">Telefone Direto</span>
                                    <span className="text-sm font-medium">(54) 99144-1480</span>
                                </div>
                            </a>

                            <a href="mailto:syncroworktech@gmail.com" className="flex items-center gap-3 hover:text-white transition-colors">
                                <div className="w-10 h-10 bg-zinc-900 border border-zinc-800 rounded-sm flex items-center justify-center shrink-0">
                                    <Mail size={16} className="text-zinc-500" />
                                </div>
                                <div className="flex flex-col gap-0.5">
                                    <span className="text-[11px] font-semibold text-zinc-400 uppercase tracking-wide">Suporte B2B</span>
                                    <span className="text-sm font-medium text-zinc-300">syncroworktech@gmail.com</span>
                                </div>
                            </a>

                            <div className="flex items-center gap-3 mt-2">
                                <div className="w-8 h-8 rounded-sm flex items-center justify-center shrink-0">
                                    <MapPin size={16} className="text-zinc-500" />
                                </div>
                                <span>Caxias do Sul - RS</span>
                            </div>

                            <a href="https://www.instagram.com/syncrowork/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 hover:text-white transition-colors">
                                <div className="w-8 h-8 rounded-sm flex items-center justify-center shrink-0">
                                    <Instagram size={16} className="text-zinc-500" />
                                </div>
                                <span className="font-medium text-zinc-400">@syncrowork</span>
                            </a>
                        </div>
                    </div>
                </div>

                <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between text-xs text-zinc-600 gap-4">
                    <span>&copy; {new Date().getFullYear()} Syncrowork Technology & Data. Todos os direitos reservados.</span>
                    <span>Gestão por <strong className="text-zinc-400 font-medium tracking-wide">Syncrowork Gestão</strong></span>
                </div>
            </footer>
        </div>
    );
}
