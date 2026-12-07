import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import {
    ArrowRight, BarChart3, Camera, CalendarDays, Check, CheckCircle2, ClipboardList, GraduationCap, Instagram,
    Mail, MapPin, Menu, MessageSquare, PauseCircle, Phone, ScanLine, Search, ShieldAlert, Sparkles, X, Zap,
} from "lucide-react";
import { useEffect, useState } from "react";

// Contatos (os mesmos que já estavam na página)
const WHATSAPP_CONSULTOR = "https://wa.me/5554994811771";
const WHATSAPP_EXECUTIVO = "https://wa.me/5554996011522";

const NAVEGACAO = [
    { rotulo: "Como funciona", alvo: "#como-funciona" },
    { rotulo: "Recursos", alvo: "#recursos" },
    { rotulo: "Assistente de IA", alvo: "#assistente" },
    { rotulo: "Implantação", alvo: "#implantacao" },
];

const PASSOS = [
    {
        icone: Camera,
        titulo: "Envie a ordem",
        texto: "Tire uma foto da OP, envie o PDF ou digite. O sistema lê OP, cliente, referência, largura, cor, metros e datas e preenche tudo sozinho.",
    },
    {
        icone: Zap,
        titulo: "Receba a programação",
        texto: "O PCP OS indica o tear e as bocas, divide os metros e mostra o motivo de cada escolha. Reposição só entra em tear que já está com o produto.",
    },
    {
        icone: CheckCircle2,
        titulo: "Confira e confirme",
        texto: "Você ajusta o que quiser e confirma. A ordem vai para a programação diária, e o histórico guarda o que foi feito e o que mudou depois.",
    },
];

const RECURSOS = [
    {
        icone: ScanLine,
        titulo: "Nova ordem por foto ou PDF",
        texto: "Leitura automática da ordem de produção, com conferência de datas, quantidades e referência antes de preencher. O que estiver duvidoso é sinalizado.",
    },
    {
        icone: Zap,
        titulo: "Sugestão de tear e bocas",
        texto: "Calcula quantas bocas usar para a produção ficar entre 3 e 6 horas e respeita a data de entrega. Explica o porquê de cada sugestão.",
    },
    {
        icone: CalendarDays,
        titulo: "Programação diária",
        texto: "A fila de cada tear, boca por boca, com status, datas e reordenação. O que está atrasado aparece em destaque.",
    },
    {
        icone: ClipboardList,
        titulo: "Montagens e prioridades",
        texto: "Planilha de montagens com cronômetro por operador e quadro de prioridades do dia para o chão de fábrica.",
    },
    {
        icone: PauseCircle,
        titulo: "Controle de paradas",
        texto: "Registre quando um tear para e quando volta, com o motivo. Veja o tempo parado por tear e por causa.",
    },
    {
        icone: BarChart3,
        titulo: "Dashboard PCP",
        texto: "Metros na fila e concluídos, ordens no prazo e em atraso, ocupação de bocas e a situação de cada tear em tempo real.",
    },
];

const DUVIDAS = [
    {
        pergunta: "Preciso instalar alguma coisa?",
        resposta: "Não. O PCP OS roda no navegador, no computador e no celular. Os dados ficam na nuvem e todos veem a mesma programação.",
    },
    {
        pergunta: "O sistema decide sozinho?",
        resposta: "Não. Ele sugere e explica; quem confirma é o PCP. Remoções e alterações em massa feitas pelo assistente também pedem confirmação antes de executar.",
    },
    {
        pergunta: "Serve para a minha fábrica?",
        resposta: "O PCP OS foi feito para tecelagens de elásticos e fitas, com teares de várias bocas. Na conversa inicial avaliamos se o seu processo se encaixa.",
    },
    {
        pergunta: "Como começo a usar?",
        resposta: "A implantação é acompanhada: cadastramos teares e produtos com você, treinamos o PCP e ajustamos as regras ao seu jeito de programar.",
    },
];

/** Prévia ilustrativa de uma conversa com o assistente (desenhada em código). */
function PreviaAssistente() {
    return (
        <div className="rounded-xl border border-zinc-800 bg-[#0b0c0f] shadow-[0_30px_80px_-30px_rgba(0,0,0,0.9)] overflow-hidden" aria-hidden="true">
            <div className="flex items-center gap-3 border-b border-zinc-800 bg-[#0d0e11] px-4 py-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 to-sky-600 text-white">
                    <Sparkles className="h-4 w-4" />
                </span>
                <div>
                    <p className="text-[13px] font-bold text-white leading-tight">PCP OS</p>
                    <p className="text-[11px] text-zinc-500">Busca dados e executa ações no sistema</p>
                </div>
            </div>
            <div className="space-y-3 p-4 text-[13px]">
                <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-sky-600 px-3.5 py-2 text-white">Quantos metros cada cliente tem na fila?</div>
                <p className="flex items-center gap-2 pl-1 text-[12px] text-zinc-500"><Search className="h-3.5 w-3.5" /> Consultou as ordens: 14 registros, por cliente</p>
                <div className="max-w-[92%] rounded-2xl rounded-tl-md border border-zinc-800 bg-zinc-900/60 p-3">
                    <table className="w-full text-left text-[12px]">
                        <thead>
                            <tr className="text-zinc-400"><th className="pb-1.5 font-semibold">Cliente</th><th className="pb-1.5 font-semibold text-right">Metros</th></tr>
                        </thead>
                        <tbody className="text-zinc-200">
                            {[["Calçados Sul", "1.840 m"], ["Malharia Norte", "960 m"], ["Confecções Vale", "420 m"]].map(([cliente, metros]) => (
                                <tr key={cliente} className="border-t border-zinc-800"><td className="py-1.5">{cliente}</td><td className="py-1.5 text-right tabular-nums">{metros}</td></tr>
                            ))}
                        </tbody>
                    </table>
                </div>
                <div className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-sky-600 px-3.5 py-2 text-white">Passa a produção do tear 3 para o tear 5</div>
                <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/[0.07] p-3">
                    <ShieldAlert className="h-4 w-4 shrink-0 text-amber-300" />
                    <span className="mr-auto text-[12px] text-amber-100">Vai mover 6 ordens. Nada foi alterado ainda.</span>
                    <span className="rounded-md border border-zinc-700 px-2.5 py-1 text-[11px] font-semibold text-zinc-300">Cancelar</span>
                    <span className="rounded-md bg-amber-500 px-2.5 py-1 text-[11px] font-semibold text-black">Confirmar</span>
                </div>
            </div>
        </div>
    );
}

export default function Landing() {
    const [rolou, setRolou] = useState(false);
    const [menuAberto, setMenuAberto] = useState(false);

    useEffect(() => {
        const aoRolar = () => setRolou(window.scrollY > 24);
        aoRolar();
        window.addEventListener("scroll", aoRolar, { passive: true });
        return () => window.removeEventListener("scroll", aoRolar);
    }, []);

    return (
        <div className="min-h-screen bg-[#050505] text-zinc-200 font-sans selection:bg-sky-500/30 overflow-x-hidden scroll-smooth">
            <a href="#conteudo" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-white focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-zinc-900">
                Pular para o conteúdo
            </a>

            {/* Cabeçalho */}
            <header className={`fixed top-0 w-full z-50 transition-colors duration-300 border-b ${rolou || menuAberto ? "bg-[#050505]/95 backdrop-blur-md border-zinc-800" : "bg-transparent border-transparent"}`}>
                <div className="max-w-7xl mx-auto px-4 sm:px-6 h-[72px] flex items-center justify-between gap-4">
                    <a href="#topo" className="flex items-center gap-3 shrink-0" aria-label="PCP OS, da Sincrowork: início">
                        <img src="/logo-syncrowork.png" alt="Sincrowork" className="h-11 w-auto object-contain" />
                        <span className="hidden sm:block h-6 w-px bg-zinc-700" />
                        <span className="hidden sm:block text-xl font-black tracking-tight text-white">PCP OS</span>
                    </a>

                    <nav className="hidden lg:flex items-center gap-7" aria-label="Seções da página">
                        {NAVEGACAO.map(item => (
                            <a key={item.alvo} href={item.alvo} className="text-[14px] font-medium text-zinc-400 transition-colors hover:text-white">{item.rotulo}</a>
                        ))}
                    </nav>

                    <div className="flex items-center gap-2 sm:gap-3">
                        <Link href="/login">
                            <Button variant="ghost" className="hidden sm:flex text-zinc-300 hover:text-white hover:bg-zinc-800/60 font-medium">Entrar</Button>
                        </Link>
                        <a href={WHATSAPP_EXECUTIVO} target="_blank" rel="noopener noreferrer" className="hidden sm:block">
                            <Button className="bg-white hover:bg-zinc-200 text-zinc-900 font-semibold px-5 rounded-md">Falar com consultor</Button>
                        </a>
                        <button
                            type="button"
                            className="lg:hidden flex h-10 w-10 items-center justify-center rounded-md text-zinc-300 hover:bg-zinc-800/60"
                            aria-label={menuAberto ? "Fechar menu" : "Abrir menu"}
                            aria-expanded={menuAberto}
                            onClick={() => setMenuAberto(v => !v)}
                        >
                            {menuAberto ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                        </button>
                    </div>
                </div>

                {menuAberto && (
                    <nav className="lg:hidden border-t border-zinc-800 bg-[#050505] px-4 py-3" aria-label="Seções da página">
                        {NAVEGACAO.map(item => (
                            <a key={item.alvo} href={item.alvo} onClick={() => setMenuAberto(false)} className="block rounded-md px-3 py-3 text-[15px] font-medium text-zinc-300 hover:bg-zinc-900 hover:text-white">{item.rotulo}</a>
                        ))}
                        <Link href="/login" className="block rounded-md px-3 py-3 text-[15px] font-medium text-sky-300 hover:bg-zinc-900">Entrar no sistema</Link>
                        <a href={WHATSAPP_EXECUTIVO} target="_blank" rel="noopener noreferrer" className="sm:hidden mt-2 flex h-11 items-center justify-center rounded-md bg-white text-[15px] font-semibold text-zinc-900">Falar com consultor</a>
                    </nav>
                )}
            </header>

            <main id="conteudo">
                {/* Abertura */}
                <section id="topo" className="relative pt-[130px] sm:pt-[180px] pb-20 px-4 sm:px-6 overflow-hidden">
                    <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
                        <video autoPlay loop muted playsInline className="absolute inset-0 h-full w-full object-cover opacity-70 motion-reduce:hidden">
                            <source src="/hero-bg.mp4" type="video/mp4" />
                        </video>
                        {/* Escurece só o necessário: o lado do texto para a leitura e a base para emendar com a página */}
                        <div className="absolute inset-0 bg-gradient-to-r from-[#050505]/75 via-[#050505]/35 to-transparent" />
                        <div className="absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-b from-transparent to-[#050505]" />
                        <div className="absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#050505]/70 to-transparent" />
                    </div>

                    <div className="relative max-w-7xl mx-auto">
                        <div className="max-w-3xl animate-in fade-in slide-in-from-bottom-6 duration-700 fill-mode-both">
                            <p className="flex items-center gap-3 text-[12px] font-semibold uppercase tracking-[0.2em] text-zinc-300">
                                <span className="h-px w-8 bg-zinc-600" />
                                PCP para tecelagens de elásticos e fitas
                            </p>
                            <h1 className="mt-6 text-[38px] leading-[1.1] sm:text-[60px] sm:leading-[1.05] lg:text-[68px] font-semibold tracking-[-0.02em] text-white">
                                Programe seus teares <br className="hidden sm:block" />em minutos,
                                <span className="block text-zinc-400">não em planilhas.</span>
                            </h1>
                            <p className="mt-7 max-w-xl text-[18px] leading-relaxed text-zinc-200">
                                O PCP OS lê a ordem de produção, indica o tear e as bocas, mostra o porquê e acompanha a fila de cada máquina. Você confere e confirma.
                            </p>
                            <div className="mt-9 flex flex-col sm:flex-row gap-3">
                                <a href={WHATSAPP_CONSULTOR} target="_blank" rel="noopener noreferrer">
                                    <Button size="lg" className="group w-full sm:w-auto h-12 px-6 bg-white hover:bg-zinc-200 text-zinc-950 text-[15px] font-semibold rounded-md">
                                        Falar com um consultor
                                        <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                                    </Button>
                                </a>
                                <a href="#como-funciona">
                                    <Button size="lg" variant="outline" className="w-full sm:w-auto h-12 px-6 border-white/30 bg-black/30 text-white hover:bg-white/10 hover:border-white/50 text-[15px] font-medium rounded-md backdrop-blur-sm">
                                        Ver como funciona
                                    </Button>
                                </a>
                            </div>
                            <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 border-t border-white/15 pt-5 text-[13px] text-zinc-300">
                                {["Roda no navegador", "Dados na nuvem", "Implantação acompanhada"].map(item => (
                                    <li key={item} className="flex items-center gap-2"><Check className="h-3.5 w-3.5 text-zinc-400" />{item}</li>
                                ))}
                            </ul>
                            <p className="mt-4 text-[13px] text-zinc-400">
                                Já é cliente? <Link href="/login" className="font-medium text-zinc-300 underline decoration-zinc-600 underline-offset-4 hover:text-white">Entrar no sistema</Link>
                            </p>
                        </div>

                    </div>

                    {/* O que o sistema faz, em quatro fatos */}
                    <div className="relative max-w-7xl mx-auto mt-20 sm:mt-24 grid grid-cols-2 lg:grid-cols-4 border border-zinc-800 bg-[#08090b]/80 backdrop-blur rounded-xl divide-x divide-y lg:divide-y-0 divide-zinc-800 overflow-hidden">
                        {[
                            ["Foto da OP", "vira ordem preenchida, sem digitar"],
                            ["3 a 6 horas", "é a meta de produção por programação"],
                            ["Tear certo", "reposição só onde o produto já está"],
                            ["Histórico", "do que foi programado e do que mudou"],
                        ].map(([destaque, texto]) => (
                            <div key={destaque} className="px-5 py-6">
                                <p className="text-xl sm:text-2xl font-bold tracking-tight text-white">{destaque}</p>
                                <p className="mt-1 text-[13px] leading-snug text-zinc-400">{texto}</p>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Como funciona */}
                <section id="como-funciona" className="scroll-mt-24 border-t border-zinc-900 bg-[#070708] py-20 sm:py-24 px-4 sm:px-6">
                    <div className="max-w-7xl mx-auto">
                        <div className="max-w-2xl">
                            <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-sky-400">Como funciona</p>
                            <h2 className="mt-3 text-3xl sm:text-[42px] sm:leading-[1.1] font-bold tracking-tight text-white">Da ordem no papel ao tear programado, em três passos.</h2>
                        </div>
                        <ol className="mt-12 grid gap-6 md:grid-cols-3">
                            {PASSOS.map((passo, i) => {
                                const Icone = passo.icone;
                                return (
                                    <li key={passo.titulo} className="relative rounded-xl border border-zinc-800 bg-[#0b0c0f] p-7">
                                        <div className="flex items-center justify-between">
                                            <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/10 text-sky-400">
                                                <Icone className="h-5 w-5" />
                                            </span>
                                            <span className="text-[44px] font-black leading-none text-zinc-800 tabular-nums">{i + 1}</span>
                                        </div>
                                        <h3 className="mt-5 text-xl font-semibold tracking-tight text-white">{passo.titulo}</h3>
                                        <p className="mt-2 text-[15px] leading-relaxed text-zinc-400">{passo.texto}</p>
                                    </li>
                                );
                            })}
                        </ol>
                    </div>
                </section>

                {/* Recursos */}
                <section id="recursos" className="scroll-mt-24 border-t border-zinc-900 bg-[#050505] py-20 sm:py-24 px-4 sm:px-6">
                    <div className="max-w-7xl mx-auto">
                        <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
                            <div className="max-w-2xl">
                                <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-sky-400">Recursos</p>
                                <h2 className="mt-3 text-3xl sm:text-[42px] sm:leading-[1.1] font-bold tracking-tight text-white">Tudo o que o PCP usa no dia, em um lugar só.</h2>
                            </div>
                            <p className="max-w-md text-[15px] leading-relaxed text-zinc-400">Do recebimento da ordem ao acompanhamento do tear, sem planilha paralela.</p>
                        </div>
                        <div className="mt-12 grid gap-px overflow-hidden rounded-xl border border-zinc-800 bg-zinc-800 sm:grid-cols-2 lg:grid-cols-3">
                            {RECURSOS.map(recurso => {
                                const Icone = recurso.icone;
                                return (
                                    <div key={recurso.titulo} className="group bg-[#0b0c0f] p-7 transition-colors hover:bg-[#0e1014]">
                                        <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-zinc-300 transition-colors group-hover:border-sky-500/40 group-hover:text-sky-400">
                                            <Icone className="h-5 w-5" />
                                        </span>
                                        <h3 className="mt-5 text-[18px] font-semibold tracking-tight text-white">{recurso.titulo}</h3>
                                        <p className="mt-2 text-[14.5px] leading-relaxed text-zinc-400">{recurso.texto}</p>
                                    </div>
                                );
                            })}
                        </div>

                        {/* Aprendizado */}
                        <div className="mt-6 flex flex-col gap-5 rounded-xl border border-zinc-800 bg-[#0b0c0f] p-7 md:flex-row md:items-center">
                            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/10 text-sky-400">
                                <GraduationCap className="h-6 w-6" />
                            </span>
                            <div>
                                <h3 className="text-[18px] font-semibold tracking-tight text-white">Aprende com o seu PCP</h3>
                                <p className="mt-1.5 max-w-3xl text-[14.5px] leading-relaxed text-zinc-400">
                                    A cada programação, o sistema compara o que sugeriu com o que foi feito. Com o tempo, passa a indicar o tear que você costuma usar para cada referência e o ritmo de horas da sua fábrica, e mostra na tela o que aprendeu.
                                </p>
                            </div>
                        </div>
                    </div>
                </section>

                {/* Assistente */}
                <section id="assistente" className="scroll-mt-24 border-t border-zinc-900 bg-[#070708] py-20 sm:py-24 px-4 sm:px-6">
                    <div className="max-w-7xl mx-auto grid items-center gap-12 lg:grid-cols-2">
                        <div>
                            <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-sky-400">Assistente de IA</p>
                            <h2 className="mt-3 text-3xl sm:text-[42px] sm:leading-[1.1] font-bold tracking-tight text-white">Pergunte ou peça. O PCP OS busca e faz.</h2>
                            <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-zinc-400">
                                Um assistente dentro do sistema que entende o que você escreve ou fala. Ele consulta os dados reais da fábrica e executa as ações que você pedir.
                            </p>
                            <ul className="mt-8 space-y-5">
                                {[
                                    [Search, "Busca e organiza qualquer dado", "Ordens atrasadas, metros por cliente, tempo parado por tear, histórico de programações. Em tabela, na hora."],
                                    [Zap, "Executa no sistema", "Programa uma ordem, muda status, move produção de um tear para outro, registra parada."],
                                    [ShieldAlert, "Pede confirmação no que é arriscado", "Antes de apagar ou alterar vários registros, mostra o que vai mudar e espera o seu sim."],
                                ].map(([Icone, titulo, texto]: any) => (
                                    <li key={titulo} className="flex gap-4">
                                        <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-zinc-900 text-sky-400">
                                            <Icone className="h-[18px] w-[18px]" />
                                        </span>
                                        <div>
                                            <h3 className="text-[16px] font-semibold text-white">{titulo}</h3>
                                            <p className="mt-1 text-[14.5px] leading-relaxed text-zinc-400">{texto}</p>
                                        </div>
                                    </li>
                                ))}
                            </ul>
                        </div>
                        <div>
                            <PreviaAssistente />
                            <p className="mt-3 text-center text-[12px] text-zinc-600">Ilustração de uma conversa, com dados de exemplo.</p>
                        </div>
                    </div>
                </section>

                {/* Implantação */}
                <section id="implantacao" className="scroll-mt-24 border-t border-zinc-900 bg-[#050505] py-20 sm:py-24 px-4 sm:px-6">
                    <div className="max-w-7xl mx-auto">
                        <div className="max-w-2xl">
                            <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-sky-400">Implantação</p>
                            <h2 className="mt-3 text-3xl sm:text-[42px] sm:leading-[1.1] font-bold tracking-tight text-white">Implantação acompanhada pela Sincrowork.</h2>
                            <p className="mt-5 text-[16px] leading-relaxed text-zinc-400">Não entregamos um login e saímos. O sistema é configurado com os seus teares, os seus produtos e o seu jeito de programar.</p>
                        </div>
                        <div className="mt-12 grid gap-6 md:grid-cols-3">
                            {[
                                ["Diagnóstico", "Conversamos sobre o seu parque de teares, os produtos e como o PCP trabalha hoje."],
                                ["Configuração", "Cadastramos teares, bocas, produtos e metros por hora, e ajustamos as regras de programação."],
                                ["Acompanhamento", "Treinamos a equipe e seguimos junto nas primeiras semanas de uso."],
                            ].map(([titulo, texto], i) => (
                                <div key={titulo} className="border-t-2 border-sky-500/60 pt-5">
                                    <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-zinc-500">Etapa {i + 1}</p>
                                    <h3 className="mt-2 text-xl font-semibold tracking-tight text-white">{titulo}</h3>
                                    <p className="mt-2 text-[15px] leading-relaxed text-zinc-400">{texto}</p>
                                </div>
                            ))}
                        </div>

                        {/* Dúvidas */}
                        <div className="mt-20 grid gap-10 lg:grid-cols-12">
                            <div className="lg:col-span-4">
                                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">Dúvidas comuns</h2>
                                <p className="mt-3 text-[15px] leading-relaxed text-zinc-400">Não achou a sua? Fale com a gente pelo WhatsApp.</p>
                            </div>
                            <div className="lg:col-span-8 divide-y divide-zinc-800 border-y border-zinc-800">
                                {DUVIDAS.map(duvida => (
                                    <details key={duvida.pergunta} className="group py-5">
                                        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[16px] font-semibold text-white [&::-webkit-details-marker]:hidden">
                                            {duvida.pergunta}
                                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-zinc-700 text-zinc-400 transition-transform group-open:rotate-45">+</span>
                                        </summary>
                                        <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-zinc-400">{duvida.resposta}</p>
                                    </details>
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                {/* Chamada final */}
                <section className="border-t border-zinc-900 bg-[#070708] py-20 px-4 sm:px-6">
                    <div className="max-w-5xl mx-auto rounded-2xl border border-zinc-800 bg-gradient-to-b from-[#0e1116] to-[#0a0b0e] px-6 py-12 sm:px-12 sm:py-16 text-center">
                        <MessageSquare className="mx-auto h-8 w-8 text-sky-400" aria-hidden="true" />
                        <h2 className="mt-5 text-3xl sm:text-[42px] sm:leading-[1.1] font-bold tracking-tight text-white">Veja o PCP OS com as suas ordens.</h2>
                        <p className="mx-auto mt-4 max-w-2xl text-[16px] leading-relaxed text-zinc-400">
                            Em uma conversa mostramos o sistema programando ordens da sua fábrica e avaliamos juntos se ele se encaixa no seu processo.
                        </p>
                        <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
                            <a href={WHATSAPP_CONSULTOR} target="_blank" rel="noopener noreferrer" className="w-full sm:w-auto">
                                <Button size="lg" className="group w-full h-[52px] px-8 bg-sky-500 hover:bg-sky-400 text-white text-[15px] font-semibold rounded-md">
                                    Falar no WhatsApp
                                    <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
                                </Button>
                            </a>
                            <a href="tel:+5554994811771" className="w-full sm:w-auto">
                                <Button size="lg" variant="outline" className="w-full h-[52px] px-8 border-zinc-600 bg-transparent text-zinc-100 hover:text-white hover:bg-zinc-800 hover:border-zinc-400 text-[15px] rounded-md">
                                    <Phone className="mr-2 h-4 w-4" /> (54) 99481-1771
                                </Button>
                            </a>
                        </div>
                    </div>
                </section>
            </main>

            {/* Rodapé */}
            <footer className="border-t border-zinc-900 bg-[#050505] px-4 sm:px-6 pt-14 pb-8">
                <div className="max-w-7xl mx-auto grid gap-10 md:grid-cols-2 lg:grid-cols-4 border-b border-zinc-900 pb-12 text-sm">
                    <div>
                        <img src="/logo-syncrowork.png" alt="Sincrowork" className="h-12 w-auto object-contain" />
                        <p className="mt-4 font-semibold text-zinc-200">PCP OS</p>
                        <p className="mt-1 max-w-[280px] text-[13px] leading-relaxed text-zinc-500">Planejamento e controle da produção para tecelagens de elásticos e fitas. Um sistema da Sincrowork.</p>
                    </div>

                    <div>
                        <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-zinc-300">Nesta página</p>
                        <ul className="mt-4 space-y-3">
                            {NAVEGACAO.map(item => (
                                <li key={item.alvo}><a href={item.alvo} className="text-zinc-400 transition-colors hover:text-white">{item.rotulo}</a></li>
                            ))}
                        </ul>
                    </div>

                    <div>
                        <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-zinc-300">No sistema</p>
                        <ul className="mt-4 space-y-3 text-zinc-400">
                            <li>Nova ordem por foto ou PDF</li>
                            <li>Programação diária</li>
                            <li>Montagens e prioridades</li>
                            <li>Controle de paradas</li>
                            <li>Dashboard PCP</li>
                            <li><Link href="/login" className="font-medium text-sky-300 hover:text-sky-200">Entrar no sistema</Link></li>
                        </ul>
                    </div>

                    <div>
                        <p className="text-[12px] font-bold uppercase tracking-[0.16em] text-zinc-300">Contato</p>
                        <ul className="mt-4 space-y-3.5 text-zinc-400">
                            <li><a href="tel:+5554994811771" className="flex items-center gap-3 transition-colors hover:text-white"><Phone className="h-4 w-4 text-zinc-500" /> (54) 99481-1771</a></li>
                            <li><a href="mailto:syncroworktech@gmail.com" className="flex items-center gap-3 transition-colors hover:text-white break-all"><Mail className="h-4 w-4 shrink-0 text-zinc-500" /> syncroworktech@gmail.com</a></li>
                            <li><a href="https://www.instagram.com/sincrowork.tech/" target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 transition-colors hover:text-white"><Instagram className="h-4 w-4 text-zinc-500" /> @sincrowork.tech</a></li>
                            <li className="flex items-center gap-3"><MapPin className="h-4 w-4 text-zinc-500" /> Caxias do Sul, RS</li>
                        </ul>
                    </div>
                </div>

                <div className="max-w-7xl mx-auto mt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-zinc-600">
                    <span>&copy; {new Date().getFullYear()} Sincrowork. Todos os direitos reservados.</span>
                    <span>PCP OS é um produto Sincrowork.</span>
                </div>
            </footer>
        </div>
    );
}
