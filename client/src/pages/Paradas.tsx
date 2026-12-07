import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { trpc } from "@/lib/trpc";
import { useState, useMemo, useEffect } from "react";
import { toast } from "sonner";
import { PowerOff, Play, Clock, AlertTriangle, Settings, HelpCircle, Wrench, CheckCircle2, Box, Ruler } from "lucide-react";
import { differenceInMinutes, format, startOfDay, endOfDay, startOfWeek, endOfWeek, startOfMonth, endOfMonth, subMonths, startOfYear, endOfYear, isWithinInterval } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarUI } from "@/components/ui/calendar";
import { CalendarIcon } from "lucide-react";
import { DateRange } from "react-day-picker";

const formatarTempo = (totalMinutos: number) => {
    const horas = Math.floor(totalMinutos / 60);
    const minutos = totalMinutos % 60;
    if (horas === 0) return `${minutos} min`;
    if (minutos === 0) return `${horas}h`;
    return `${horas}h ${minutos}m`;
};

const MOTIVOS_PARADA = [
    { id: "Manutencao", icon: Wrench, label: "Manutenção Preventiva / Corretiva", color: "text-orange-400", bg: "bg-orange-500/10 border-orange-500/15 hover:bg-orange-500/10" },
    { id: "FaltaMateriaPrima", icon: AlertTriangle, label: "Falta de Matéria Prima", color: "text-red-400", bg: "bg-red-500/10 border-red-500/15 hover:bg-red-500/10" },
    { id: "AguardandoUrdume", icon: Box, label: "Aguardando Urdume", color: "text-amber-400", bg: "bg-amber-500/10 border-amber-500/15 hover:bg-amber-500/10" },
    { id: "EsperandoMedicao", icon: Ruler, label: "Esperando Medição", color: "text-indigo-400", bg: "bg-indigo-500/10 border-indigo-500/15 hover:bg-zinc-800" },
    { id: "AguardandoOP", icon: Clock, label: "Aguardando OP / Setup", color: "text-blue-400", bg: "bg-blue-500/10 border-blue-500/15 hover:bg-blue-500/10" },
    { id: "TrocaArtigo", icon: Settings, label: "Troca de Artigo", color: "text-purple-400", bg: "bg-purple-500/10 border-purple-500/15 hover:bg-purple-500/10" },
    { id: "Limpeza", icon: PowerOff, label: "Limpeza da Máquina", color: "text-teal-400", bg: "bg-teal-500/10 border-teal-500/15 hover:bg-teal-500/10" },
    { id: "Outros", icon: HelpCircle, label: "Outros (Não Planejado)", color: "text-zinc-400", bg: "bg-zinc-500/10 border-zinc-500/15 hover:bg-zinc-500/10" },
];

export default function Paradas() {
    const { data: maquinas = [] } = trpc.maquinas.listar.useQuery();
    const { data: paradas = [], refetch } = trpc.paradas.listar.useQuery(undefined, { refetchInterval: 10000 });

    const iniciarParada = trpc.paradas.iniciar.useMutation({
        onSuccess: () => {
            toast.success("Parada registrada com sucesso!");
            refetch();
        }
    });

    const finalizarParada = trpc.paradas.finalizar.useMutation({
        onSuccess: () => {
            toast.success("Máquina retomada com sucesso!");
            refetch();
        }
    });

    const [maquinaAtiva, setMaquinaAtiva] = useState<number | "">("");
    const [observacao, setObservacao] = useState("");
    const [agora, setAgora] = useState(new Date());
    const [periodoRaw, setPeriodoRaw] = useState<string>("ano"); // "hoje", "customizado", "semana", "mes", "mes_passado", "ano", "tudo"
    const [dateRange, setDateRange] = useState<DateRange | undefined>({
        from: startOfMonth(new Date()),
        to: endOfMonth(new Date()),
    });

    // Calcular intervalo de datas baseado no período selecionado
    const filtroIntervalo = useMemo(() => {
        const hoje = new Date();
        if (periodoRaw === "tudo") return null;

        let dtInicio, dtFim;
        if (periodoRaw === "hoje") {
            dtInicio = startOfDay(hoje);
            dtFim = endOfDay(hoje);
        } else if (periodoRaw === "customizado" && dateRange?.from) {
            dtInicio = startOfDay(dateRange.from);
            dtFim = endOfDay(dateRange.to || dateRange.from);
        } else if (periodoRaw === "semana") {
            dtInicio = startOfWeek(hoje, { weekStartsOn: 1 });
            dtFim = endOfWeek(hoje, { weekStartsOn: 1 });
        } else if (periodoRaw === "mes") {
            dtInicio = startOfMonth(hoje);
            dtFim = endOfMonth(hoje);
        } else if (periodoRaw === "mes_passado") {
            const mesPassado = subMonths(hoje, 1);
            dtInicio = startOfMonth(mesPassado);
            dtFim = endOfMonth(mesPassado);
        } else { // "ano"
            dtInicio = startOfYear(hoje);
            dtFim = endOfYear(hoje);
        }

        return { start: dtInicio, end: dtFim };
    }, [periodoRaw, dateRange]);

    // Filtrar paradas baseado no período
    const paradasFiltradas = useMemo(() => {
        if (!filtroIntervalo) return paradas;
        return paradas.filter(p => {
            const dataInicio = new Date(p.inicio);
            // Verifica se a parada começou dentro do intervalo ou se ela estava ativa durante o intervalo
            return isWithinInterval(dataInicio, filtroIntervalo) || (p.fim && isWithinInterval(new Date(p.fim), filtroIntervalo));
        });
    }, [paradas, filtroIntervalo]);

    useEffect(() => {
        const interval = setInterval(() => setAgora(new Date()), 60000);
        return () => clearInterval(interval);
    }, []);

    useEffect(() => {
        const params = new URLSearchParams(window.location.search);
        const mId = params.get("maquinaId");
        if (mId && maquinas.length > 0) {
            const parsed = parseInt(mId);
            if (!isNaN(parsed) && maquinas.some(m => m.id === parsed)) {
                setMaquinaAtiva(parsed);
            }
        }
    }, [maquinas]);

    const maquinasAtivasHds = useMemo(() => {
        return paradas.filter(p => p.fim === null).reduce((acc, p) => {
            acc[p.maquinaId] = p;
            return acc;
        }, {} as Record<number, any>);
    }, [paradas]);

    const statsGlobais = useMemo(() => {
        const paradasFechadas = paradasFiltradas.filter(p => p.fim !== null);
        const paradasAbertas = paradasFiltradas.filter(p => !p.fim);
        const minutosFechados = paradasFechadas.reduce((acc, p) => {
            const inicio = new Date(p.inicio);
            const fim = new Date(p.fim!);
            
            // Se tivermos filtro, calcular apenas o tempo dentro do intervalo
            if (filtroIntervalo) {
                const startCalc = inicio < filtroIntervalo.start ? filtroIntervalo.start : inicio;
                const endCalc = fim > filtroIntervalo.end ? filtroIntervalo.end : fim;
                return acc + Math.max(0, differenceInMinutes(endCalc, startCalc));
            }
            return acc + differenceInMinutes(fim, inicio);
        }, 0);

        const minutosAbertos = paradasAbertas.reduce((acc, p) => {
            const inicio = new Date(p.inicio);
            const fimStatus = agora;

            if (filtroIntervalo) {
                const startCalc = inicio < filtroIntervalo.start ? filtroIntervalo.start : inicio;
                const endCalc = filtroIntervalo.end < agora ? filtroIntervalo.end : agora;
                return acc + Math.max(0, differenceInMinutes(endCalc, startCalc));
            }
            return acc + differenceInMinutes(fimStatus, inicio);
        }, 0);

        return {
            totalParadas: paradasFiltradas.length,
            paradasAbertas: paradasAbertas.length,
            minutosPerdidos: minutosFechados + minutosAbertos,
        };
    }, [paradasFiltradas, agora, filtroIntervalo]);

    const handleStartStop = (motivo: string) => {
        if (!maquinaAtiva) return toast.error("Selecione uma máquina primeiro");

        iniciarParada.mutate({
            maquinaId: maquinaAtiva as number,
            motivo
        });
    };

    const handleFinishStoppage = (id: number) => {
        finalizarParada.mutate({
            id,
            observacoes: observacao
        });
        setObservacao("");
    };

    return (
        <DashboardLayout>
            <div className="max-w-7xl mx-auto space-y-6 animate-in fade-in duration-500 p-4 md:p-8">
                {/* Cabeçalho */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6">
                    <div>
                        <h1 className="text-2xl md:text-[28px] font-sans font-bold tracking-tight flex items-center gap-3 text-white">
                            <span className="flex h-10 w-10 items-center justify-center bg-rose-500/10 border border-rose-500/30 rounded-lg text-rose-400">
                                <PowerOff className="h-5 w-5" />
                            </span>
                            Controle de paradas
                        </h1>
                        <p className="mt-2 text-sm text-zinc-400">Registre quando um tear para e quando volta, e acompanhe o tempo perdido.</p>
                        <div className="flex flex-wrap items-center gap-3 mt-4">
                            <Select value={periodoRaw} onValueChange={setPeriodoRaw}>
                                <SelectTrigger aria-label="Período" className="w-[200px] bg-[#0d0e11] border-zinc-700/80 text-white h-9 rounded-lg">
                                    <SelectValue placeholder="Selecione o período" />
                                </SelectTrigger>
                                <SelectContent className="bg-zinc-900 border-zinc-700 text-white">
                                    <SelectItem value="hoje">Hoje</SelectItem>
                                    <SelectItem value="customizado">Período Personalizado</SelectItem>
                                    <SelectItem value="semana">Esta Semana</SelectItem>
                                    <SelectItem value="mes">Este Mês</SelectItem>
                                    <SelectItem value="mes_passado">Mês Passado</SelectItem>
                                    <SelectItem value="ano">Este Ano</SelectItem>
                                    <SelectItem value="tudo">Tudo</SelectItem>
                                </SelectContent>
                            </Select>

                            {periodoRaw === "customizado" && (
                                <Popover>
                                    <PopoverTrigger asChild>
                                        <Button
                                            variant={"outline"}
                                            className="h-9 justify-start text-left font-normal bg-zinc-900 border-zinc-700 text-white hover:bg-zinc-800 rounded-sm shadow-inner min-w-[240px]"
                                        >
                                            <CalendarIcon className="mr-2 h-4 w-4" />
                                            {dateRange?.from ? (
                                                dateRange.to ? (
                                                    <>
                                                        {format(dateRange.from, "dd/MM/y")} -{" "}
                                                        {format(dateRange.to, "dd/MM/y")}
                                                    </>
                                                ) : (
                                                    format(dateRange.from, "dd/MM/y")
                                                )
                                            ) : (
                                                <span>Selecione o período</span>
                                            )}
                                        </Button>
                                    </PopoverTrigger>
                                    <PopoverContent className="w-auto p-0 bg-zinc-900 border-zinc-700" align="start">
                                        <CalendarUI
                                            initialFocus
                                            mode="range"
                                            defaultMonth={dateRange?.from}
                                            selected={dateRange}
                                            onSelect={setDateRange}
                                            numberOfMonths={2}
                                            className="bg-zinc-900 text-white border-0"
                                            locale={ptBR}
                                        />
                                    </PopoverContent>
                                </Popover>
                            )}
                        </div>
                    </div>
                    <div className="flex gap-4 w-full md:w-auto">
                        <div className="flex-1 md:flex-none md:min-w-[190px] bg-[#0d0e11] px-5 py-4 rounded-xl border border-zinc-800">
                            <span className={`block text-[28px] leading-none font-bold font-sans tabular-nums ${statsGlobais.paradasAbertas > 0 ? "text-rose-400" : "text-white"}`}>{statsGlobais.paradasAbertas}</span>
                            <span className="mt-2 block text-[11px] text-zinc-400 font-sans font-semibold uppercase tracking-wider">Teares parados agora</span>
                        </div>
                        <div className="flex-1 md:flex-none md:min-w-[190px] bg-[#0d0e11] px-5 py-4 rounded-xl border border-zinc-800">
                            <span className={`block text-[28px] leading-none font-bold font-sans tabular-nums ${statsGlobais.minutosPerdidos > 0 ? "text-rose-400" : "text-white"}`}>{formatarTempo(statsGlobais.minutosPerdidos)}</span>
                            <span className="mt-2 block text-[11px] text-zinc-400 font-sans font-semibold uppercase tracking-wider">Tempo parado no período</span>
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

                    {/* PAINEL DE CONTROLE (Esquerda) */}
                    <div className="lg:col-span-1 space-y-4">
                        <Card className="gap-0 py-0 shadow-none border border-zinc-800 bg-[#0d0e11] rounded-xl overflow-hidden">
                            <CardHeader className="border-b border-zinc-800 px-6 py-4">
                                <CardTitle className="font-sans text-[15px] font-semibold text-white">Registrar parada ou retomada</CardTitle>
                                <CardDescription className="text-zinc-400">Escolha o tear e informe o motivo.</CardDescription>
                            </CardHeader>
                            <CardContent className="p-6">
                                <Select value={String(maquinaAtiva)} onValueChange={(v) => setMaquinaAtiva(Number(v))}>
                                    <SelectTrigger className="w-full !h-12 text-[15px] font-medium bg-[#0a0a0b] border-zinc-700/80 text-white rounded-lg shadow-none focus:ring-1 focus:ring-sky-500/60">
                                        <SelectValue placeholder="Escolher tear..." />
                                    </SelectTrigger>
                                    <SelectContent className="bg-zinc-900 border-zinc-800 text-zinc-200">
                                        {maquinas.map(m => (
                                            <SelectItem key={m.id} value={String(m.id)} className="hover:bg-zinc-800 focus:bg-zinc-800 cursor-pointer font-medium py-3">
                                                {m.nome} {maquinasAtivasHds[m.id] ? " · parado" : " · rodando"}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>

                                {maquinaAtiva !== "" && !maquinasAtivasHds[maquinaAtiva] && (
                                    <div className="mt-8 animate-in fade-in slide-in-from-top-4 duration-500">
                                        <h3 className="text-[12px] font-semibold text-zinc-400 mb-3 font-sans uppercase tracking-wider">Motivo da parada</h3>
                                        <div className="grid grid-cols-1 gap-3">
                                            {MOTIVOS_PARADA.map(m => {
                                                const Icon = m.icon;
                                                return (
                                                    <button
                                                        key={m.id}
                                                        onClick={() => handleStartStop(m.label)}
                                                        disabled={iniciarParada.isPending}
                                                        className={`border p-3 rounded-lg flex items-center gap-3 transition-all hover:brightness-125 active:scale-[0.99] disabled:opacity-50 ${m.bg} text-left`}
                                                    >
                                                        <div className={`p-2.5 rounded-md bg-zinc-900/60 ${m.color}`}>
                                                            <Icon className="w-5 h-5" />
                                                        </div>
                                                        <span className="font-sans font-medium text-zinc-200 text-sm">{m.label}</span>
                                                    </button>
                                                )
                                            })}
                                        </div>
                                    </div>
                                )}

                                {maquinaAtiva !== "" && maquinasAtivasHds[maquinaAtiva] && (
                                    <div className="mt-8 bg-red-950/15 p-6 rounded-sm border border-red-500/15 relative overflow-hidden animate-in fade-in slide-in-from-top-4 duration-500">
                                        <div className="absolute top-0 left-0 w-1 h-full bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.8)]"></div>
                                        <div className="flex items-start justify-between mb-5">
                                            <div className="text-red-400 flex items-center gap-2">
                                                <AlertTriangle className="w-6 h-6 shrink-0" />
                                                <h3 className="font-sans font-bold text-lg tracking-wide text-white">MÁQUINA PARADA</h3>
                                            </div>
                                            <div className="animate-pulse w-3 h-3 rounded-full bg-red-500 mt-1 shadow-[0_0_8px_rgba(239,68,68,0.8)]"></div>
                                        </div>
                                        <div className="bg-zinc-900/50 p-4 rounded-sm mb-5 border border-zinc-800">
                                            <p className="text-sm text-zinc-400 font-medium mb-2">Motivo Registrado:</p>
                                            <p className="text-base text-white font-bold mb-4">{maquinasAtivasHds[maquinaAtiva].motivo}</p>
                                            <p className="text-xs text-zinc-500 font-sans flex items-center gap-2">
                                                <Clock className="w-3.5 h-3.5" />
                                                Início: <span className="text-zinc-300 font-medium">{new Date(maquinasAtivasHds[maquinaAtiva].inicio).toLocaleDateString('pt-BR')} às {new Date(maquinasAtivasHds[maquinaAtiva].inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                                            </p>
                                            <p className="text-xs text-red-400 font-sans flex items-center gap-2 mt-1">
                                                <AlertTriangle className="w-3.5 h-3.5" />
                                                Tempo parado: <span className="font-bold">{formatarTempo(differenceInMinutes(agora, new Date(maquinasAtivasHds[maquinaAtiva].inicio)))}</span>
                                            </p>
                                        </div>

                                        <Input
                                            placeholder="Observações do Retorno (Opcional)"
                                            value={observacao}
                                            onChange={e => setObservacao(e.target.value)}
                                            onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                    handleFinishStoppage(maquinasAtivasHds[maquinaAtiva].id);
                                                }
                                            }}
                                            className="mb-5 h-12 bg-zinc-900 border-zinc-700/60 text-white placeholder:text-zinc-500 focus:border-green-500/50 rounded-sm"
                                        />
                                        <Button
                                            onClick={() => handleFinishStoppage(maquinasAtivasHds[maquinaAtiva].id)}
                                            disabled={finalizarParada.isPending}
                                            size="lg"
                                            className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-semibold h-12 text-[15px] rounded-lg border border-transparent transition-colors active:scale-[0.99]"
                                        >
                                            <Play className="w-5 h-5 mr-2 fill-current" />
                                            Retomar produção
                                        </Button>
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    {/* HISTÓRICO E MÁQUINAS (Direita) */}
                    <div className="lg:col-span-2 space-y-6">
                        <Card className="gap-0 py-0 shadow-none border border-zinc-800 bg-[#0d0e11] rounded-xl overflow-hidden">
                            <CardHeader className="border-b border-zinc-800 px-6 py-4">
                                <CardTitle className="font-sans text-[15px] font-semibold text-white">Paradas ativas agora</CardTitle>
                            </CardHeader>
                            <CardContent className="p-6">
                                {Object.values(maquinasAtivasHds).length === 0 ? (
                                    <div className="text-center py-10 px-8 border border-zinc-800 border-dashed rounded-lg bg-zinc-900/20">
                                        <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-3" />
                                        <h3 className="text-white font-sans font-semibold text-base mb-1">Nenhum tear parado</h3>
                                        <p className="text-sm text-zinc-400">Todos os teares estão rodando neste momento.</p>
                                    </div>
                                ) : (
                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        {Object.values(maquinasAtivasHds).map((p: any) => {
                                            const maquinaNome = maquinas.find(m => m.id === p.maquinaId)?.nome;
                                            const minutos = differenceInMinutes(agora, new Date(p.inicio));
                                            return (
                                                <div key={p.id} className="border border-red-500/15 bg-red-950/10 p-5 rounded-sm flex flex-col justify-between relative overflow-hidden group hover:border-red-500/50 transition-colors">
                                                    <div className="absolute top-0 left-0 w-1 h-full bg-red-500"></div>
                                                    <div>
                                                        <h4 className="font-sans font-bold text-white text-lg">{maquinaNome}</h4>
                                                        <p className="text-red-400 text-sm font-medium mt-1">{p.motivo}</p>
                                                    </div>
                                                    <div className="mt-5 flex flex-col sm:flex-row sm:justify-between items-start sm:items-end border-t border-red-500/10 pt-4 gap-3 sm:gap-0">
                                                        <span className="text-xs text-zinc-300 font-sans">
                                                            Início: {new Date(p.inicio).toLocaleDateString('pt-BR')} às {new Date(p.inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                                                        </span>
                                                        <span className="font-bold text-red-500 text-sm flex items-center gap-1.5 bg-red-500/10 px-2 py-1.5 rounded-md whitespace-nowrap">
                                                            <Clock className="w-3.5 h-3.5" /> {formatarTempo(minutos)}
                                                        </span>
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                )}
                            </CardContent>
                        </Card>

                        <Card className="gap-0 py-0 shadow-none border border-zinc-800 bg-[#0d0e11] rounded-xl overflow-hidden">
                            <CardHeader className="border-b border-zinc-800 px-6 py-4">
                                <CardTitle className="font-sans text-[15px] font-semibold text-white">Histórico de retomadas</CardTitle>
                            </CardHeader>
                            <CardContent className="p-0">
                                <div className="overflow-x-auto">
                                    <table className="w-full text-sm text-left border-collapse">
                                        <thead className="bg-zinc-900/80 text-zinc-400 font-sans text-[11px] uppercase tracking-wider border-b border-zinc-800">
                                            <tr>
                                                <th className="px-4 py-3 font-semibold whitespace-nowrap">Máquina</th>
                                                <th className="px-4 py-3 font-semibold whitespace-nowrap">Motivo da Parada</th>
                                                <th className="px-4 py-3 font-semibold whitespace-nowrap">Parou Em</th>
                                                <th className="px-4 py-3 font-semibold whitespace-nowrap">Retomou Em</th>
                                                <th className="px-4 py-3 font-semibold whitespace-nowrap">Tempo Perdido</th>
                                                <th className="px-4 py-3 font-semibold whitespace-nowrap">Observações</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-zinc-800/60">
                                            {paradasFiltradas.filter(p => p.fim !== null).slice(0, 50).map(p => {
                                                const maquinaNome = maquinas.find(m => m.id === p.maquinaId)?.nome;
                                                const minutos = differenceInMinutes(new Date(p.fim!), new Date(p.inicio));
                                                return (
                                                    <tr key={p.id} className="hover:bg-zinc-800/40 transition-colors">
                                                        <td className="px-4 py-3.5 font-medium text-white whitespace-nowrap">{maquinaNome}</td>
                                                        <td className="px-4 py-3.5 text-zinc-300">{p.motivo}</td>
                                                        <td className="px-4 py-3.5 text-zinc-300 whitespace-nowrap">{format(new Date(p.inicio), "dd/MM 'às' HH:mm")}</td>
                                                        <td className="px-4 py-3.5 text-zinc-300 whitespace-nowrap">{p.fim ? format(new Date(p.fim), "dd/MM 'às' HH:mm") : "-"}</td>
                                                        <td className="px-4 py-3.5 text-rose-400 font-medium whitespace-nowrap tabular-nums">{formatarTempo(minutos)}</td>
                                                        <td className="px-4 py-3.5 text-zinc-500 italic max-w-[200px] truncate">{p.observacoes || "-"}</td>
                                                    </tr>
                                                )
                                            })}
                                            {paradasFiltradas.filter(p => p.fim !== null).length === 0 && (
                                                <tr>
                                                    <td colSpan={6} className="px-6 py-10 text-center text-zinc-500">Nenhuma retomada registrada neste período.</td>
                                                </tr>
                                            )}
                                        </tbody>
                                    </table>
                                </div>
                            </CardContent>
                        </Card>
                    </div>

                </div>
            </div>
        </DashboardLayout>
    );
}
