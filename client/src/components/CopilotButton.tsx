import { useState, useRef, useEffect } from "react";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Send, Paperclip, Camera, FileText, Loader2, Trash2, ChevronRight, Mic, X, Search, Zap, ShieldAlert, AlertTriangle, CheckCircle2, Maximize2, Minimize2, BarChart3 } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useLocation } from "wouter";
import { prepararArquivoParaLeitura, type ArquivoPreparado } from "@/lib/arquivoParaLeitura";
import { useQueryClient } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
interface ChatMessage {
    role: "user" | "assistant" | "system" | "tool";
    content: string;
    name?: string;
    tool_calls?: any[];
    tool_call_id?: string;
    /** Nome do arquivo enviado junto com a mensagem (o arquivo em si só vai uma vez). */
    anexoNome?: string;
}

/** As três formas da marca. Cada traço entra um pouco depois do anterior, como um fio sendo passado. */
const FORMAS_DA_MARCA: { nome: string; tracos: { d: string; classe?: string }[] }[] = [
    // 1. Fita: duas ondas paralelas fechadas nas pontas
    { nome: "fita", tracos: [
        { d: "M3 9.5v5" },
        { d: "M3 9.5c3-4.5 6-4.5 9 0s6 4.5 9 0" },
        { d: "M3 14.5c3-4.5 6-4.5 9 0s6 4.5 9 0" },
        { d: "M21 9.5v5" },
    ] },
    // 2. Tear: os dois rolos, os fios do urdume e a trama atravessando
    { nome: "tear", tracos: [
        { d: "M3.5 5h17" },
        { d: "M7 5v14" },
        { d: "M10.4 5v14" },
        { d: "M13.7 5v14" },
        { d: "M17 5v14" },
        { d: "M3.5 19h17" },
        { d: "M3.5 12h17", classe: "trama" },
    ] },
    // 3. Ordem de produção: a folha com a dobra e as linhas
    { nome: "ordem", tracos: [
        { d: "M6.5 3h7.5l3.5 3.5V21h-11z" },
        { d: "M14 3v3.5h3.5" },
        { d: "M9.5 11.5h5" },
        { d: "M9.5 14.5h5" },
        { d: "M9.5 17.5h3" },
    ] },
];

/** Marca do assistente: fita, depois tear, depois ordem de produção, em ciclo. Cada forma é desenhada fio a fio, fica um instante e dá lugar à próxima. Acelera quando está pensando. */
function MarcaPcpOs({ tamanho = 20, pensando = false, className = "" }: { tamanho?: number; pensando?: boolean; className?: string }) {
    return (
        <svg viewBox="0 0 24 24" width={tamanho} height={tamanho} fill="none" aria-hidden="true" className={`pcpos-marca ${pensando ? "pensando" : ""} ${className}`}>
            {FORMAS_DA_MARCA.map((forma, k) => (
                <g key={forma.nome} className={`forma ${forma.nome}`} style={{ "--k": k } as React.CSSProperties}>
                    {forma.tracos.map((t, i) => (
                        <path key={i} pathLength={100} d={t.d} className={t.classe} style={{ "--i": i } as React.CSSProperties} />
                    ))}
                </g>
            ))}
        </svg>
    );
}

const ETAPAS_COM_ANEXO = ["Lendo o anexo", "Procurando a ordem no sistema", "Conferindo os dados", "Montando a resposta"];
const ETAPAS_PENSANDO = ["Entendendo o pedido", "Consultando o sistema", "Cruzando os dados", "Montando a resposta"];

/** Enquanto o assistente trabalha: a marca acelerada e o passo atual, com brilho passando no texto. */
function Pensando({ comAnexo = false }: { comAnexo?: boolean }) {
    const ETAPAS = comAnexo ? ETAPAS_COM_ANEXO : ETAPAS_PENSANDO;
    const [etapa, setEtapa] = useState(0);
    useEffect(() => {
        const iv = setInterval(() => setEtapa(e => Math.min(e + 1, ETAPAS.length - 1)), comAnexo ? 4000 : 2600);
        return () => clearInterval(iv);
    }, []);
    return (
        <div className="flex shrink-0 w-full items-center gap-2.5 justify-start" role="status">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-zinc-800 bg-zinc-900 text-sky-400">
                <MarcaPcpOs tamanho={18} pensando />
            </span>
            <span className="pcpos-brilho text-[13.5px] font-medium">{ETAPAS[etapa]}...</span>
        </div>
    );
}

export default function CopilotButton() {
    const [open, setOpen] = useState(false);
    const [pagina] = useLocation();
    const [inputStr, setInputStr] = useState("");
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [isListening, setIsListening] = useState(false);

    // For auto-scrolling
    const scrollRef = useRef<HTMLDivElement>(null);
    const queryClient = useQueryClient();

    const chatMutation = trpc.ai.chat.useMutation({
        onSuccess: (data) => {
            if (data.success && data.newMessages) {
                // Ignore raw tool calls/responses on the UI, keep them for the context history
                setMessages(prev => [...prev, ...data.newMessages]);
                // Invalidate query cache because AI might have changed the database 
                queryClient.invalidateQueries();
            } else if (data.error) {
                setMessages(prev => [...prev, { role: "assistant", content: "Não consegui concluir: " + data.error }]);
            }
        },
        onError: (err) => {
            setMessages(prev => [...prev, { role: "assistant", content: "Falha de conexão com o assistente: " + err.message }]);
        }
    });

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, chatMutation.isPending]);

    const handleSpeech = () => {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (!SpeechRecognition) {
            alert("Seu navegador não suporta navegação por voz. Recomendamos o Google Chrome.");
            return;
        }

        const recognition = new SpeechRecognition();
        recognition.lang = 'pt-BR';
        recognition.interimResults = false;
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
            setIsListening(true);
        };

        recognition.onresult = (event: any) => {
            const transcript = event.results[0][0].transcript;
            // Preenche o input log após falar
            setInputStr((prev) => prev ? `${prev} ${transcript}` : transcript);
        };

        recognition.onerror = (event: any) => {
            console.error("Erro no microfone:", event.error);
            setIsListening(false);
        };

        recognition.onend = () => {
            setIsListening(false);
        };

        recognition.start();
    };

    // ── Anexo ou foto para a IA ler (ex.: uma ordem em papel) ──────────────
    const [anexo, setAnexo] = useState<ArquivoPreparado | null>(null);
    const [preparandoAnexo, setPreparandoAnexo] = useState(false);
    const [erroAnexo, setErroAnexo] = useState("");
    // Miniaturas das fotos já enviadas, por posição da mensagem (ficam só na tela, não voltam ao servidor)
    const [previas, setPrevias] = useState<Record<number, string>>({});
    const inputArquivo = useRef<HTMLInputElement>(null);
    const inputCamera = useRef<HTMLInputElement>(null);

    const escolherArquivo = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const arquivo = e.target.files?.[0];
        e.target.value = ""; // permite escolher o mesmo arquivo de novo
        if (!arquivo) return;
        setErroAnexo("");
        setPreparandoAnexo(true);
        try {
            setAnexo(await prepararArquivoParaLeitura(arquivo));
        } catch (erro: any) {
            setAnexo(null);
            setErroAnexo(erro?.message || "Não consegui abrir o arquivo.");
        } finally {
            setPreparandoAnexo(false);
        }
    };

    const handleSend = (e?: React.FormEvent, customStr?: string) => {
        e?.preventDefault();
        const textToUse = customStr || inputStr;
        const anexoDaVez = customStr ? null : anexo;
        if ((!textToUse.trim() && !anexoDaVez) || chatMutation.isPending || preparandoAnexo) return;

        setInputStr("");
        setErroAnexo("");

        const newMsg: ChatMessage = {
            role: "user",
            content: textToUse.trim() || "Leia este anexo e me diga tudo o que o sistema sabe sobre esta ordem.",
            ...(anexoDaVez ? { anexoNome: anexoDaVez.nomeArquivo } : {}),
        };

        const historyToSend = [...messages, newMsg];
        if (anexoDaVez?.previa) setPrevias(p => ({ ...p, [historyToSend.length - 1]: anexoDaVez.previa! }));
        setMessages(historyToSend);
        setAnexo(null);

        chatMutation.mutate({
            messages: historyToSend, pagina,
            ...(anexoDaVez ? { anexo: { arquivoBase64: anexoDaVez.arquivoBase64, tipoMime: anexoDaVez.tipoMime, nomeArquivo: anexoDaVez.nomeArquivo } } : {}),
        });
    };

    const clearChat = () => {
        setMessages([]);
        setInputStr("");
        setAnexo(null);
        setErroAnexo("");
        setPrevias({});
    };

    const [expandido, setExpandido] = useState(false);

    // Na conversa aparecem as falas e, em linha discreta, o que o agente fez no sistema
    const visibleMessages = messages.map((m, indice) => ({ ...m, indice })).filter(m =>
        m.role === "user" || m.role === "tool" || (m.role === "assistant" && typeof m.content === "string" && m.content.trim() !== "")
    );

    const lerResultado = (m: ChatMessage): any => {
        try { return JSON.parse(m.content || "{}"); } catch { return {}; }
    };
    const NOMES_DAS_ENTIDADES: Record<string, string> = {
        ordens: "as ordens", montagens: "as montagens", teares: "os teares", produtos: "os produtos", prioridades: "as prioridades",
        paradas: "as paradas", operadores: "os operadores", registros_montagem: "os registros de montagem",
        programacoes: "o histórico de programações", empresa: "o perfil da empresa",
    };
    /** Texto curto para cada passo do agente: o que consultou ou executou. */
    const descreverAtividade = (m: ChatMessage): { tipo: "consulta" | "indicador" | "acao" | "confirmar" | "falha"; texto: string } => {
        const r = lerResultado(m);
        if (r.precisaConfirmar) return { tipo: "confirmar", texto: `Aguardando sua confirmação: ${r.acao || "ação"}` };
        if (r.success === false || r.error) return { tipo: "falha", texto: r.message || r.error || "A ação não foi concluída" };
        switch (m.name) {
            case "consultar_dados": {
                const n = r.encontradas ?? 0;
                return { tipo: "consulta", texto: `Consultou ${NOMES_DAS_ENTIDADES[r.entidade] || "os dados"}: ${n} ${n === 1 ? "registro" : "registros"}${r.agrupadoPor ? `, por ${r.agrupadoPor}` : ""}` };
            }
            case "diagnostico_do_dia": return { tipo: "indicador", texto: `Analisou a situação da fábrica${typeof r.urgentes === "number" ? `: ${r.urgentes} urgente(s), ${r.atencao ?? 0} de atenção` : ""}` };
            case "indicadores_producao": return { tipo: "indicador", texto: "Calculou os indicadores da produção" };
            case "consultar_aprendizado": return { tipo: "indicador", texto: "Consultou o que o sistema aprendeu" };
            case "simular_programacao": return { tipo: "indicador", texto: `Simulou a programação${r.tear ? `: ${r.tear}, ${r.bocas?.length ?? "?"} boca(s)` : ""}` };
        }
        return { tipo: "acao", texto: r.message || "Ação executada" };
    };

    // Há uma ação esperando o "sim" do usuário? (prévia depois da última fala dele)
    const indiceUltimoUsuario = messages.map(m => m.role).lastIndexOf("user");
    const ultimaMensagem = messages[messages.length - 1];
    const aguardandoConfirmacao = !chatMutation.isPending
        && ultimaMensagem?.role === "assistant"
        && messages.slice(indiceUltimoUsuario + 1).some(m => m.role === "tool" && lerResultado(m).precisaConfirmar === true);

    const SUGESTOES: { titulo: string; icone: typeof Search; itens: string[] }[] = [
        { titulo: "Consultar", icone: Search, itens: [
            "O que eu faço primeiro hoje?",
            "Alguma ordem vai atrasar se nada mudar?",
            "Qual tear libera antes e onde tem folga?",
            "Quantos metros cada cliente tem na fila?",
            "Quanto tempo cada tear ficou parado este mês?",
        ] },
        { titulo: "Planejar e agir", icone: Zap, itens: [
            "Onde eu colocaria 400 m de EL389 para entregar em 10 dias?",
            "Programa uma ordem: OP, cliente, referência, metros e entrega",
            "Coloca a OP ... em produção",
            "Registra parada no tear ... por falta de fio",
        ] },
    ];
    const SUGGESTED_COMMANDS = ["O que eu faço primeiro hoje?", "Tem risco de atraso?", "Qual tear libera antes?", "O que o sistema aprendeu comigo?"];


    const hasConversation = visibleMessages.length > 0;

    return (
        <Sheet open={open} onOpenChange={setOpen} modal={false}>
            <SheetTrigger asChild>
                <button
                    type="button"
                    aria-label="Abrir o assistente PCP OS"
                    title="Assistente PCP OS"
                    className={`pcpos-botao group h-11 items-center rounded-full border border-zinc-800 bg-[#0b0c0f] text-sky-400 shadow-[0_8px_30px_-8px_rgba(0,0,0,0.9)] transition-[border-color,box-shadow,color] duration-300 hover:border-zinc-700 hover:text-sky-300 hover:shadow-[0_8px_30px_-8px_rgba(56,189,248,0.3)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/70 ${open ? 'hidden' : 'flex'}`}
                >
                    <span className="flex h-[42px] w-[42px] shrink-0 items-center justify-center transition-transform duration-300 ease-out group-hover:scale-110 group-active:scale-95">
                        <MarcaPcpOs tamanho={24} />
                    </span>
                    {/* O nome aparece ao passar o mouse ou focar; parado, fica só a marca */}
                    <span className="max-w-0 overflow-hidden whitespace-nowrap text-[12.5px] font-semibold tracking-wide text-zinc-200 opacity-0 transition-all duration-300 ease-out group-hover:max-w-[110px] group-hover:pr-4 group-hover:opacity-100 group-focus-visible:max-w-[110px] group-focus-visible:pr-4 group-focus-visible:opacity-100">
                        PCP OS · IA
                    </span>
                </button>
            </SheetTrigger>
            <SheetContent
                hideOverlay={true}
                onInteractOutside={(e) => e.preventDefault()}
                side="right"
                className={`${expandido ? "sm:max-w-[820px]" : "sm:max-w-[440px]"} w-full top-0 mt-0 h-full gap-0 border-l border-zinc-800 bg-[#0a0a0b] shadow-[-24px_0_60px_-20px_rgba(0,0,0,0.8)] flex flex-col p-0 z-50 selection:bg-sky-500/30 transition-[max-width] duration-300 [&>button:last-child]:hidden`}
            >
                <SheetHeader className="shrink-0 flex-row items-center justify-between gap-3 border-b border-zinc-800 bg-[#0d0e11] px-5 py-4">
                    <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-zinc-800 bg-[#0a0a0b] text-sky-400">
                            <MarcaPcpOs tamanho={22} pensando={chatMutation.isPending} />
                        </span>
                        <div className="min-w-0">
                            <SheetTitle className="font-sans text-[16px] font-bold leading-tight tracking-tight text-white">
                                PCP OS
                            </SheetTitle>
                            <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-zinc-400">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                Busca dados e executa ações no sistema
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1">
                        <button
                            type="button"
                            onClick={() => setExpandido(v => !v)}
                            title={expandido ? "Reduzir painel" : "Ampliar painel"}
                            aria-label={expandido ? "Reduzir painel" : "Ampliar painel"}
                            className="hidden sm:flex h-9 w-9 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-white"
                        >
                            {expandido ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
                        </button>
                        <button
                            type="button"
                            onClick={clearChat}
                            disabled={chatMutation.isPending}
                            title="Limpar conversa"
                            aria-label="Limpar conversa"
                            className="flex h-9 w-9 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-rose-400 disabled:opacity-40"
                        >
                            <Trash2 className="h-4 w-4" />
                        </button>
                        <SheetClose
                            title="Fechar"
                            aria-label="Fechar"
                            className="flex h-9 w-9 items-center justify-center rounded-md text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white"
                        >
                            <X className="h-[18px] w-[18px]" />
                        </SheetClose>
                    </div>
                </SheetHeader>

                <div
                    ref={scrollRef}
                    className="flex-1 overflow-y-auto px-5 py-5 flex flex-col gap-5 font-sans text-[14px]"
                >
                    {!hasConversation && !chatMutation.isPending && (
                        <div className="flex flex-1 flex-col justify-center gap-6 py-4">
                            <div>
                                <h3 className="text-[20px] font-bold leading-snug tracking-tight text-white">Como posso ajudar na produção hoje?</h3>
                                <p className="mt-2 text-[13.5px] leading-relaxed text-zinc-400">
                                    Eu busco e organizo qualquer dado do sistema e executo ações nele: programo ordens, mudo status, movo produção, registro paradas. Também leio foto ou PDF de uma ordem: anexe ou tire a foto e eu digo em que tear ela está, a situação e os prazos. Ações que apagam ou alteram vários registros eu só faço depois que você confirmar.
                                </p>
                            </div>
                            <div className={`grid gap-5 ${expandido ? "sm:grid-cols-2" : ""}`}>
                                {SUGESTOES.map(grupo => {
                                    const Icone = grupo.icone;
                                    return (
                                        <div key={grupo.titulo} className="flex flex-col gap-2">
                                            <span className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
                                                <Icone className="h-3.5 w-3.5" /> {grupo.titulo}
                                            </span>
                                            {grupo.itens.map(cmd => (
                                                <button
                                                    key={cmd}
                                                    type="button"
                                                    onClick={() => setInputStr(cmd)}
                                                    className="group flex items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-900/40 px-3.5 py-2.5 text-left text-[13.5px] text-zinc-300 transition-colors hover:border-sky-500/50 hover:bg-sky-500/[0.06] hover:text-white"
                                                >
                                                    <span>{cmd}</span>
                                                    <ChevronRight className="h-4 w-4 shrink-0 text-zinc-600 transition-colors group-hover:text-sky-400" />
                                                </button>
                                            ))}
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {visibleMessages.map((msg, i) => {
                        // Passo do agente (consulta ou ação): linha discreta, sem balão
                        if (msg.role === "tool") {
                            const a = descreverAtividade(msg);
                            const estilo = {
                                consulta: { Icone: Search, cor: "text-zinc-400" },
                                indicador: { Icone: BarChart3, cor: "text-zinc-400" },
                                acao: { Icone: CheckCircle2, cor: "text-emerald-400" },
                                confirmar: { Icone: ShieldAlert, cor: "text-amber-300" },
                                falha: { Icone: AlertTriangle, cor: "text-rose-400" },
                            }[a.tipo];
                            return (
                                <div key={i} className={`-my-2 flex shrink-0 items-start gap-2 pl-[38px] text-[12.5px] ${estilo.cor}`}>
                                    <estilo.Icone className="mt-[2px] h-3.5 w-3.5 shrink-0" />
                                    <span className="break-words">{a.texto}</span>
                                </div>
                            );
                        }
                        return (
                        <div key={i} className={`flex shrink-0 w-full gap-2.5 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                            {msg.role === "assistant" && (
                                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-zinc-800 bg-zinc-900 text-sky-400">
                                    <MarcaPcpOs tamanho={18} />
                                </span>
                            )}
                            <div className={`min-w-0 break-words leading-relaxed text-[14px] ${msg.role === "user"
                                ? "max-w-[85%] whitespace-pre-wrap rounded-2xl rounded-br-md bg-sky-600 px-4 py-2.5 text-white"
                                : "max-w-[calc(100%-38px)] rounded-2xl rounded-tl-md border border-zinc-800 bg-zinc-900/60 px-4 py-3 text-zinc-200 markdown-body"
                                }`}>
                                {msg.role === "user" ? (
                                    <>
                                        {msg.anexoNome && (previas[msg.indice] ? (
                                            <img src={previas[msg.indice]} alt={`Anexo: ${msg.anexoNome}`} className="mb-2 max-h-44 w-auto rounded-lg border border-white/20" />
                                        ) : (
                                            <span className="mb-2 flex items-center gap-1.5 rounded-lg bg-white/15 px-2.5 py-1.5 text-[12.5px]">
                                                <FileText className="h-3.5 w-3.5 shrink-0" /> <span className="truncate">{msg.anexoNome}</span>
                                            </span>
                                        ))}
                                        <span>{msg.content}</span>
                                    </>
                                ) : (
                                    <ReactMarkdown
                                        remarkPlugins={[remarkGfm]}
                                        components={{
                                            table: ({ node, ...props }) => <div className="overflow-x-auto my-3 rounded-md border border-zinc-700/60"><table className="w-full text-left border-collapse text-[13px]" {...props} /></div>,
                                            th: ({ node, ...props }) => <th className="border-b border-zinc-700/60 bg-zinc-800/50 px-2.5 py-2 font-semibold text-zinc-100" {...props} />,
                                            td: ({ node, ...props }) => <td className="border-b border-zinc-800/60 px-2.5 py-2 text-zinc-300" {...props} />,
                                            a: ({ node, ...props }) => <a className="text-sky-400 hover:underline" {...props} />,
                                            ul: ({ node, ...props }) => <ul className="list-disc pl-4 my-2 space-y-1" {...props} />,
                                            ol: ({ node, ...props }) => <ol className="list-decimal pl-4 my-2 space-y-1" {...props} />,
                                            h1: ({ node, ...props }) => <h1 className="text-lg font-bold my-2 text-white" {...props} />,
                                            h2: ({ node, ...props }) => <h2 className="text-base font-bold my-2 text-white" {...props} />,
                                            h3: ({ node, ...props }) => <h3 className="text-sm font-bold my-2 text-zinc-100" {...props} />,
                                            strong: ({ node, ...props }) => <strong className="font-semibold text-white" {...props} />,
                                            p: ({ node, ...props }) => <p className="mb-2 last:mb-0" {...props} />,
                                        }}
                                    >
                                        {msg.content}
                                    </ReactMarkdown>
                                )}
                            </div>
                        </div>
                        );
                    })}

                    {/* Ação esperando o "sim": botões para não precisar digitar */}
                    {aguardandoConfirmacao && (
                        <div className="ml-[38px] flex shrink-0 flex-wrap items-center gap-2 rounded-xl border border-amber-500/40 bg-amber-500/[0.07] p-3">
                            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-300" />
                            <span className="mr-auto text-[13px] text-amber-100">Nada foi alterado ainda.</span>
                            <button
                                type="button"
                                onClick={() => handleSend(undefined, "Não, cancele.")}
                                className="h-9 rounded-lg border border-zinc-700 px-3.5 text-[13px] font-semibold text-zinc-200 transition-colors hover:bg-zinc-800"
                            >
                                Cancelar
                            </button>
                            <button
                                type="button"
                                onClick={() => handleSend(undefined, "Sim, pode executar.")}
                                className="h-9 rounded-lg bg-amber-500 px-3.5 text-[13px] font-semibold text-black transition-colors hover:bg-amber-400"
                            >
                                Confirmar e executar
                            </button>
                        </div>
                    )}

                    {chatMutation.isPending && <Pensando comAnexo={!!ultimaMensagem?.anexoNome} />}
                </div>

                <div className="shrink-0 border-t border-zinc-800 bg-[#0d0e11] px-4 pb-4 pt-3">
                    {hasConversation && (
                        <div className="flex gap-2 pb-3 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                            {SUGGESTED_COMMANDS.map((cmd) => (
                                <button
                                    key={cmd}
                                    type="button"
                                    onClick={() => setInputStr(cmd)}
                                    disabled={chatMutation.isPending}
                                    className="shrink-0 whitespace-nowrap rounded-full border border-zinc-800 bg-zinc-900/60 px-3 py-1.5 text-[12px] font-medium text-zinc-400 transition-colors hover:border-sky-500/50 hover:text-white disabled:opacity-50"
                                >
                                    {cmd}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Anexo pronto para enviar, ou aviso de erro ao abrir o arquivo */}
                    {(anexo || preparandoAnexo) && (
                        <div className="mb-2 flex items-center gap-2.5 rounded-lg border border-zinc-800 bg-zinc-900/60 p-2">
                            {preparandoAnexo ? (
                                <Loader2 className="ml-1 h-4 w-4 shrink-0 animate-spin text-sky-400" />
                            ) : anexo?.previa ? (
                                <img src={anexo.previa} alt="" className="h-10 w-10 shrink-0 rounded-md object-cover" />
                            ) : (
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-zinc-800 text-zinc-300"><FileText className="h-4 w-4" /></span>
                            )}
                            <div className="min-w-0 flex-1">
                                <p className="truncate text-[12.5px] font-medium text-zinc-200">{preparandoAnexo ? "Preparando o arquivo..." : anexo?.nomeArquivo}</p>
                                {!preparandoAnexo && <p className="text-[11px] text-zinc-500">Envie com uma pergunta, ou só o anexo para saber tudo sobre a ordem.</p>}
                            </div>
                            {!preparandoAnexo && (
                                <button type="button" onClick={() => setAnexo(null)} aria-label="Remover anexo" title="Remover anexo" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-white">
                                    <X className="h-4 w-4" />
                                </button>
                            )}
                        </div>
                    )}
                    {erroAnexo && <p role="alert" className="mb-2 px-1 text-[12.5px] text-rose-400">{erroAnexo}</p>}

                    <input ref={inputArquivo} type="file" accept="image/*,application/pdf" className="hidden" onChange={escolherArquivo} />
                    <input ref={inputCamera} type="file" accept="image/*" capture="environment" className="hidden" onChange={escolherArquivo} />

                    <form
                        onSubmit={e => handleSend(e)}
                        className="flex items-center gap-1 rounded-xl border border-zinc-700/80 bg-[#0a0a0b] p-1.5 transition-colors focus-within:border-sky-500/70"
                    >
                        <button
                            type="button"
                            onClick={() => inputArquivo.current?.click()}
                            disabled={chatMutation.isPending || preparandoAnexo}
                            title="Anexar foto ou PDF"
                            aria-label="Anexar foto ou PDF"
                            className="flex h-10 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white disabled:opacity-40"
                        >
                            <Paperclip className="h-4 w-4" />
                        </button>
                        <button
                            type="button"
                            onClick={() => inputCamera.current?.click()}
                            disabled={chatMutation.isPending || preparandoAnexo}
                            title="Tirar foto"
                            aria-label="Tirar foto"
                            className="flex h-10 w-9 shrink-0 items-center justify-center rounded-lg text-zinc-400 transition-colors hover:bg-zinc-800 hover:text-white disabled:opacity-40"
                        >
                            <Camera className="h-4 w-4" />
                        </button>
                        <Input
                            value={inputStr}
                            onChange={e => setInputStr(e.target.value)}
                            placeholder={anexo ? "O que você quer saber deste anexo?" : "Pergunte ou dê um comando..."}
                            aria-label="Mensagem para o PCP OS"
                            className="h-10 flex-1 border-0 bg-transparent px-2.5 font-sans text-[14px] text-zinc-100 shadow-none placeholder:text-zinc-500 focus-visible:ring-0 disabled:opacity-50"
                            disabled={chatMutation.isPending}
                        />
                        <button
                            type="button"
                            onClick={handleSpeech}
                            disabled={chatMutation.isPending}
                            title={isListening ? "Ouvindo..." : "Falar o comando"}
                            aria-label="Falar o comando"
                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-lg transition-colors disabled:opacity-40 ${isListening ? 'bg-rose-500/15 text-rose-400 animate-pulse' : 'text-zinc-400 hover:bg-zinc-800 hover:text-white'}`}
                        >
                            <Mic className="h-4 w-4" />
                        </button>
                        <button
                            type="submit"
                            disabled={(!inputStr.trim() && !anexo) || chatMutation.isPending || preparandoAnexo}
                            title="Enviar"
                            aria-label="Enviar"
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-500 text-white transition-colors hover:bg-sky-400 disabled:bg-zinc-800 disabled:text-zinc-600"
                        >
                            <Send className="h-4 w-4" />
                        </button>
                    </form>
                    <p className="mt-2 px-1 text-[11px] text-zinc-600">Remoções e alterações em massa pedem a sua confirmação antes de executar.</p>
                </div>
            </SheetContent>
        </Sheet>
    );
}