import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Input } from "@/components/ui/input";
import { Sparkles, Loader2, Bot, User, Send, Trash2, TerminalSquare, ChevronRight, Mic } from "lucide-react";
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
        chatMutation.mutate({ messages: [{ role: "user", content: "Gere uma saudação curta e simpática e explique que você está pronto em me ajudar como AI a controlar a produção, agora que sua memória foi apagada." }] });
    };

    // Apresenta a IA apenas se não houver histórico de conversa
    const visibleMessages = messages.filter(m => m.role === "user" || (m.role === "assistant" && !m.tool_calls));

    const SUGGESTED_COMMANDS = [
        "mude o status da op* para em produção",
        "Resumo do cenário atual",
        "Como estão as produções hoje?",
        "Como estão as montagens hoje?",
        "Quais pedidos para entregar hoje e amanhã?",
        "Qual máquina está ociosa?"
    ];

    return (
        <Sheet open={open} onOpenChange={setOpen} modal={false}>
            <SheetTrigger asChild>
                <Button
                    variant="default"
                    className={`group relative overflow-hidden bg-white hover:bg-zinc-200 text-zinc-900 font-sans font-semibold h-13 px-6 rounded-full shadow-sm shadow-white/5 hover:shadow-sm hover:-translate-y-1 transition-all duration-300 ${open ? 'hidden' : 'flex'}`}
                    onClick={() => {
                        if (messages.length === 0) {
                            // Envia um gatilho escondido pro assistente saudar a primeira vez
                            chatMutation.mutate({ messages: [{ role: "user", content: "Dê um retorno de sistema inicial falando: [SISTEMA INICIADO] - Olá. Co-piloto online. O Padrão de Excelência Syncrowork em Operações está pronto para receber os comandos." }] });
                        }
                    }}
                >
                    <div className="absolute inset-0 bg-black/5 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-in-out" />
                    <Sparkles className="relative z-10 w-4 h-4 mr-2.5 group-hover:animate-pulse text-zinc-700" />
                    <span className="relative z-10 tracking-wide font-bold text-[13px] uppercase">Co-piloto</span>
                </Button>
            </SheetTrigger>
            <SheetContent hideOverlay={true} onInteractOutside={(e) => e.preventDefault()} side="right" className="sm:max-w-md w-full top-0 mt-0 h-full border-l border-zinc-800/60 bg-[#050505] shadow-sm flex flex-col p-0 z-50 selection:bg-zinc-700/50">
                <SheetHeader className="border-b bg-[#050505] border-zinc-800/60 p-5 shrink-0 flex flex-row items-center justify-between">
                    <SheetTitle className="font-sans text-[16px] flex items-center gap-3 text-white font-bold tracking-tight">
                        <Sparkles className="w-5 h-5 text-zinc-400" />
                        Co-piloto PCP
                    </SheetTitle>
                    <Button variant="ghost" size="icon" onClick={clearChat} title="Resetar Conexão" className="hover:bg-zinc-900/50">
                        <Trash2 className="w-4 h-4 text-zinc-500 hover:text-red-400 transition-colors" />
                    </Button>
                </SheetHeader>

                <div
                    ref={scrollRef}
                    className="flex-1 overflow-y-auto p-5 flex flex-col gap-6 font-sans text-[14px] bg-[#050505]"
                >
                    {visibleMessages.length === 0 && !chatMutation.isPending && (
                        <div className="flex-1 flex flex-col items-center justify-center text-zinc-500 text-center gap-4">
                            <Bot className="w-10 h-10 opacity-30 text-zinc-400" />
                            <p className="max-w-[250px] leading-relaxed text-sm">O Padrão de Excelência Syncrowork em Operações. Como posso ajudar?</p>
                        </div>
                    )}

                    {visibleMessages.map((msg, i) => (
                        <div key={i} className={`flex flex-col shrink-0 w-full gap-1 ${msg.role === "user" ? "items-end" : "items-start"}`}>
                            <div className="flex items-center gap-2 mb-1 px-1">
                                {msg.role === "assistant" && <Bot className="w-4 h-4 text-zinc-500" />}
                                <span className="text-[11px] font-bold tracking-wider text-zinc-500 uppercase">{msg.role === "user" ? "Você" : "Co-piloto"}</span>
                            </div>
                            <div className={`p-3.5 max-w-[90%] whitespace-pre-wrap leading-relaxed text-[14px] shadow-sm ${msg.role === "user" ? "bg-zinc-800 text-zinc-200 rounded-sm rounded-tr-sm" : "bg-background text-zinc-300 border border-zinc-800/80 rounded-sm rounded-tl-sm markdown-body"
                                }`}>
                                {msg.role === "user" ? (
                                    <span>{msg.content}</span>
                                ) : (
                                    <ReactMarkdown
                                        remarkPlugins={[remarkGfm]}
                                        components={{
                                            table: ({ node, ...props }) => <div className="overflow-x-auto my-4 rounded-sm border border-zinc-700/50"><table className="w-full text-left border-collapse text-sm" {...props} /></div>,
                                            th: ({ node, ...props }) => <th className="border-b border-zinc-700/50 bg-zinc-800/30 p-2 font-semibold text-zinc-200" {...props} />,
                                            td: ({ node, ...props }) => <td className="border-b border-zinc-800/50 p-2 text-zinc-400" {...props} />,
                                            a: ({ node, ...props }) => <a className="text-blue-400 hover:underline" {...props} />,
                                            ul: ({ node, ...props }) => <ul className="list-disc pl-4 my-2 space-y-1" {...props} />,
                                            ol: ({ node, ...props }) => <ol className="list-decimal pl-4 my-2 space-y-1" {...props} />,
                                            h1: ({ node, ...props }) => <h1 className="text-xl font-bold my-3 text-white" {...props} />,
                                            h2: ({ node, ...props }) => <h2 className="text-lg font-bold my-2 text-white" {...props} />,
                                            h3: ({ node, ...props }) => <h3 className="text-md font-bold my-2 text-zinc-300" {...props} />,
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
                        <div className="flex flex-col items-start shrink-0 w-full gap-1">
                            <div className="flex items-center gap-2 mb-1 px-1">
                                <Bot className="w-4 h-4 text-zinc-500" />
                                <span className="text-[11px] font-bold tracking-wider text-zinc-500 uppercase">Co-piloto</span>
                            </div>
                            <div className="p-3.5 bg-background text-zinc-400 border border-zinc-800/80 rounded-sm rounded-tl-sm shadow-sm flex items-center gap-3">
                                <Loader2 className="w-4 h-4 animate-spin text-zinc-500" />
                                <span className="animate-pulse text-sm">Processando dados...</span>
                            </div>
                        </div>
                    )}
                </div>

                <div className="shrink-0 bg-[#050505] border-t border-zinc-800/60 p-4">
                    {/* Suggested Commands Box */}
                    <div className="flex gap-2 pb-3 overflow-x-auto scrollbar-hide">
                        {SUGGESTED_COMMANDS.map((cmd) => (
                            <button
                                key={cmd}
                                onClick={() => setInputStr(cmd)}
                                disabled={chatMutation.isPending}
                                className="shrink-0 text-[12px] font-medium whitespace-nowrap px-3.5 py-1.5 rounded-full bg-background border border-zinc-800/80 text-zinc-400 hover:text-white hover:border-zinc-600 transition-all flex items-center gap-1.5"
                            >
                                <ChevronRight className="w-3.5 h-3.5 opacity-50" />
                                {cmd}
                            </button>
                        ))}
                    </div>

                    <form onSubmit={e => handleSend(e)} className="flex gap-2">
                        <Input
                            value={inputStr}
                            onChange={e => setInputStr(e.target.value)}
                            placeholder="Comande sua fábrica aqui..."
                            className="font-sans text-[14px] bg-background text-zinc-200 border border-zinc-800/80 focus-visible:ring-1 focus-visible:ring-zinc-600 disabled:opacity-50 placeholder:text-zinc-600 rounded-sm h-12"
                            disabled={chatMutation.isPending}
                        />
                        <Button
                            type="button"
                            onClick={handleSpeech}
                            disabled={chatMutation.isPending}
                            title="Comando de Voz (Push-to-Talk)"
                            className={`shrink-0 h-12 w-12 rounded-sm transition-all ${isListening ? 'bg-red-500/10 text-red-500 hover:bg-red-500/15 border border-red-500/50 animate-pulse' : 'bg-background border border-zinc-800/80 text-zinc-400 hover:text-white hover:bg-zinc-800'}`}
                            size="icon"
                        >
                            <Mic className="w-4 h-4" />
                        </Button>
                        <Button
                            type="submit"
                            disabled={!inputStr.trim() || chatMutation.isPending}
                            className="bg-white text-zinc-900 hover:bg-zinc-200 font-semibold shrink-0 h-12 w-12 rounded-sm"
                            size="icon"
                            title="Enviar Comando"
                        >
                            <Send className="w-4 h-4" />
                        </Button>
                    </form>
                </div>
            </SheetContent>
        </Sheet>
    );
}
