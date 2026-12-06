import { useState, useRef, useEffect } from "react";
import { Sheet, SheetClose, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Sparkles, Loader2, Send, Trash2, ChevronRight, Mic, X } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { useQueryClient } from "@tanstack/react-query";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
interface ChatMessage {
    role: "user" | "assistant" | "system" | "tool";
    content: string;
    name?: string;
    tool_calls?: any[];
    tool_call_id?: string;
}

export default function CopilotButton() {
    const [open, setOpen] = useState(false);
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
                setMessages(prev => [...prev, { role: "assistant", content: "❌ Erro: " + data.error }]);
            }
        },
        onError: (err) => {
            setMessages(prev => [...prev, { role: "assistant", content: "❌ Ops, falha de conexão: " + err.message }]);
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

    const handleSend = (e?: React.FormEvent, customStr?: string) => {
        e?.preventDefault();
        const textToUse = customStr || inputStr;
        if (!textToUse.trim() || chatMutation.isPending) return;

        setInputStr("");

        const newMsg: ChatMessage = { role: "user", content: textToUse.trim() };

        const historyToSend = [...messages, newMsg];
        setMessages(historyToSend);

        chatMutation.mutate({ messages: historyToSend });
    };

    const clearChat = () => {
        setMessages([]);
        setInputStr("");
    };

    // Apresenta a IA apenas se não houver histórico de conversa
    const visibleMessages = messages.filter(m => m.role === "user" || (m.role === "assistant" && !m.tool_calls));

    const SUGGESTED_COMMANDS = [
        "Mude o status da OP* para em produção",
        "Resumo do cenário atual",
        "Como estão as produções hoje?",
        "Como estão as montagens hoje?",
        "Quais pedidos para entregar hoje e amanhã?",
        "Qual máquina está ociosa?"
    ];


    const hasConversation = visibleMessages.length > 0;

    return (
        <Sheet open={open} onOpenChange={setOpen} modal={false}>
            <SheetTrigger asChild>
                <button
                    type="button"
                    aria-label="Abrir o assistente PCP OS"
                    className={`group relative items-center gap-3 rounded-xl border border-zinc-700/70 bg-[#0d0e11]/95 py-2.5 pl-2.5 pr-5 text-left shadow-[0_10px_40px_-10px_rgba(0,0,0,0.9)] backdrop-blur-md transition-all duration-300 hover:-translate-y-0.5 hover:border-sky-500/60 hover:shadow-[0_12px_44px_-10px_rgba(14,165,233,0.35)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/70 ${open ? 'hidden' : 'flex'}`}
                >
                    <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 to-sky-600 text-white shadow-inner shadow-white/20">
                        <Sparkles className="h-[18px] w-[18px]" strokeWidth={2.2} />
                        <span className="absolute -right-0.5 -top-0.5 flex h-2.5 w-2.5">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-60" />
                            <span className="relative inline-flex h-2.5 w-2.5 rounded-full border-2 border-[#0d0e11] bg-emerald-400" />
                        </span>
                    </span>
                    <span className="flex flex-col leading-tight">
                        <span className="text-[14px] font-bold tracking-tight text-white">PCP OS</span>
                        <span className="text-[11px] font-medium text-zinc-400 transition-colors group-hover:text-sky-300">Assistente de IA</span>
                    </span>
                </button>
            </SheetTrigger>
            <SheetContent
                hideOverlay={true}
                onInteractOutside={(e) => e.preventDefault()}
                side="right"
                className="sm:max-w-[440px] w-full top-0 mt-0 h-full gap-0 border-l border-zinc-800 bg-[#0a0a0b] shadow-[-24px_0_60px_-20px_rgba(0,0,0,0.8)] flex flex-col p-0 z-50 selection:bg-sky-500/30 [&>button:last-child]:hidden"
            >
                <SheetHeader className="shrink-0 flex-row items-center justify-between gap-3 border-b border-zinc-800 bg-[#0d0e11] px-5 py-4">
                    <div className="flex items-center gap-3 min-w-0">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-sky-400 to-sky-600 text-white shadow-inner shadow-white/20">
                            <Sparkles className="h-[18px] w-[18px]" strokeWidth={2.2} />
                        </span>
                        <div className="min-w-0">
                            <SheetTitle className="font-sans text-[16px] font-bold leading-tight tracking-tight text-white">
                                PCP OS
                            </SheetTitle>
                            <p className="mt-0.5 flex items-center gap-1.5 text-[12px] text-zinc-400">
                                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                                Assistente de IA da produção
                            </p>
                        </div>
                    </div>
                    <div className="flex items-center gap-1">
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
                                    Pergunte sobre ordens, teares, montagens e entregas, ou peça para alterar um status. Eu consulto e atualizo o sistema para você.
                                </p>
                            </div>
                            <div className="flex flex-col gap-2">
                                <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">Sugestões</span>
                                {SUGGESTED_COMMANDS.map((cmd) => (
                                    <button
                                        key={cmd}
                                        type="button"
                                        onClick={() => setInputStr(cmd)}
                                        className="group flex items-center justify-between gap-3 rounded-lg border border-zinc-800 bg-zinc-900/40 px-3.5 py-3 text-left text-[13.5px] text-zinc-300 transition-colors hover:border-sky-500/50 hover:bg-sky-500/[0.06] hover:text-white"
                                    >
                                        <span>{cmd}</span>
                                        <ChevronRight className="h-4 w-4 shrink-0 text-zinc-600 transition-colors group-hover:text-sky-400" />
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}

                    {visibleMessages.map((msg, i) => (
                        <div key={i} className={`flex shrink-0 w-full gap-2.5 ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                            {msg.role === "assistant" && (
                                <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-sky-500/30 bg-sky-500/10 text-sky-400">
                                    <Sparkles className="h-3.5 w-3.5" />
                                </span>
                            )}
                            <div className={`min-w-0 max-w-[85%] whitespace-pre-wrap break-words leading-relaxed text-[14px] ${msg.role === "user"
                                ? "rounded-2xl rounded-br-md bg-sky-600 px-4 py-2.5 text-white"
                                : "rounded-2xl rounded-tl-md border border-zinc-800 bg-zinc-900/60 px-4 py-3 text-zinc-200 markdown-body"
                                }`}>
                                {msg.role === "user" ? (
                                    <span>{msg.content}</span>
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
                    ))}

                    {chatMutation.isPending && (
                        <div className="flex shrink-0 w-full gap-2.5 justify-start">
                            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-sky-500/30 bg-sky-500/10 text-sky-400">
                                <Sparkles className="h-3.5 w-3.5" />
                            </span>
                            <div className="flex items-center gap-2.5 rounded-2xl rounded-tl-md border border-zinc-800 bg-zinc-900/60 px-4 py-3 text-zinc-400">
                                <Loader2 className="h-4 w-4 animate-spin text-sky-400" />
                                <span className="text-[13.5px]">Consultando o sistema...</span>
                            </div>
                        </div>
                    )}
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

                    <form
                        onSubmit={e => handleSend(e)}
                        className="flex items-center gap-1.5 rounded-xl border border-zinc-700/80 bg-[#0a0a0b] p-1.5 transition-colors focus-within:border-sky-500/70"
                    >
                        <Input
                            value={inputStr}
                            onChange={e => setInputStr(e.target.value)}
                            placeholder="Pergunte ou dê um comando..."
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
                            disabled={!inputStr.trim() || chatMutation.isPending}
                            title="Enviar"
                            aria-label="Enviar"
                            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-sky-500 text-white transition-colors hover:bg-sky-400 disabled:bg-zinc-800 disabled:text-zinc-600"
                        >
                            <Send className="h-4 w-4" />
                        </button>
                    </form>
                    <p className="mt-2 px-1 text-[11px] text-zinc-600">A IA pode alterar ordens e status. Confira as mudanças importantes.</p>
                </div>
            </SheetContent>
        </Sheet>
    );
}