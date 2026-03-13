import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { AlertTriangle, CheckCircle, Clock, Factory, TrendingUp, Activity, PauseCircle, FileSpreadsheet, CalendarIcon } from "lucide-react";
import { Bar, BarChart, CartesianGrid, Cell, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Area, AreaChart, ComposedChart } from "recharts";
import { useOrdens } from "@/contexts/OrdensContext";
import { trpc } from "@/lib/trpc";
import { useMemo, useState } from "react";
import DashboardLayout from "@/components/DashboardLayout";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { startOfDay, endOfDay, subDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth, subMonths, startOfYear, endOfYear, format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarUI } from "@/components/ui/calendar";
import { Award, Medal, Trophy, Trash2 } from "lucide-react";

export default function Dashboard() {
  const [periodoRaw, setPeriodoRaw] = useState<string>("ano"); // "dia", "hoje", "semana", "mes", "mes_passado", "ano", "tudo"
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [maquinaFiltro, setMaquinaFiltro] = useState<string>("todas");
  const [activeTab, setActiveTab] = useState<string>("geral");
  
  // Filtros Dashboard de Montagem
  const [periodoMontagem, setPeriodoMontagem] = useState<string>("tudo");
  const [montadorFiltro, setMontadorFiltro] = useState<string>("todos");

  // Calcular datas baseadas no período
  const { inicio, fim, labelAcumulado } = useMemo(() => {
    const hoje = new Date();
    let label = "Metragem Acumulada no Período";

    if (periodoRaw === "tudo") return { inicio: undefined, fim: undefined, labelAcumulado: "Metragem Acumulada Desde o Início" };

    let dtInicio, dtFim;
    if (periodoRaw === "dia") {
      dtInicio = startOfDay(selectedDate);
      dtFim = endOfDay(selectedDate);
      label = `Metragem no Dia ${format(selectedDate, 'dd/MM')}`;
    } else if (periodoRaw === "hoje") {
      dtInicio = startOfDay(hoje);
      dtFim = endOfDay(hoje);
      label = "Metragem Acumulada Hoje";
    } else if (periodoRaw === "semana") {
      dtInicio = startOfWeek(hoje, { weekStartsOn: 1 });
      dtFim = endOfWeek(hoje, { weekStartsOn: 1 });
      label = "Metragem Acumulada na Semana";
    } else if (periodoRaw === "mes") {
      dtInicio = startOfMonth(hoje);
      dtFim = endOfMonth(hoje);
      label = "Metragem Acumulada no Mês";
    } else if (periodoRaw === "mes_passado") {
      const mesPassado = subMonths(hoje, 1);
      dtInicio = startOfMonth(mesPassado);
      dtFim = endOfMonth(mesPassado);
      label = "Metragem Acumulada Mês Passado";
    } else { // "ano"
      dtInicio = startOfYear(hoje);
      dtFim = endOfYear(hoje);
      label = "Metragem Acumulada no Ano";
    }

    return {
      inicio: format(dtInicio, 'yyyy-MM-dd'),
      fim: format(dtFim, 'yyyy-MM-dd'),
      labelAcumulado: label
    };
  }, [periodoRaw, selectedDate]);

  const { ordens } = useOrdens();
  const { data: maquinasDb } = trpc.maquinas.listar.useQuery();
  const { data: historicoConcluidasDb } = trpc.ordens.listarConcluidasHistorico.useQuery(
    periodoRaw === "tudo" ? undefined : { inicio, fim },
    { staleTime: 30000 }
  );
  const { data: todasMontagensDb = [] } = trpc.montagemOperadores.getTodasMontagens.useQuery(undefined, { refetchInterval: 5000 });
  const { data: ordensMontagemDb = [] } = trpc.montagens.listar.useQuery(undefined, { refetchInterval: 5000 });
  
  const utils = trpc.useContext();
  const mutExcluirRegistro = trpc.montagemOperadores.excluirRegistroMontagem.useMutation({
    onSuccess: () => {
      utils.montagemOperadores.getTodasMontagens.invalidate();
    }
  });

  const teares = maquinasDb || [];
  const historicoConcluidas = historicoConcluidasDb || [];

  const registrosConcluidos = useMemo(() => {
    let filtrado = todasMontagensDb.filter(m => m.status === 'CONCLUIDO');

    // Filtro Período Montagem
    const hoje = new Date();
    if (periodoMontagem !== 'tudo') {
      let inicioPeriodo: Date | null = null;
      if (periodoMontagem === 'hoje') inicioPeriodo = startOfDay(hoje);
      else if (periodoMontagem === 'semana') inicioPeriodo = startOfWeek(hoje, { weekStartsOn: 1 });
      else if (periodoMontagem === 'mes') inicioPeriodo = startOfMonth(hoje);
      
      if (inicioPeriodo) {
        filtrado = filtrado.filter(m => {
          const d = new Date(m.dataConclusao || m.createdAt || 0);
          return d >= inicioPeriodo!;
        });
      }
    }

    // Filtro Montador
    if (montadorFiltro !== "todos") {
      filtrado = filtrado.filter(m => m.operadorNome === montadorFiltro);
    }

    return filtrado.sort((a, b) => new Date(b.dataConclusao || b.updatedAt || 0).getTime() - new Date(a.dataConclusao || a.updatedAt || 0).getTime());
  }, [todasMontagensDb, periodoMontagem, montadorFiltro]);

  const montadoresUnicos = useMemo(() => {
    const nomes = new Set<string>();
    todasMontagensDb.forEach(m => {
       if (m.operadorNome) nomes.add(m.operadorNome);
    });
    return Array.from(nomes).sort();
  }, [todasMontagensDb]);

  const rankingMontadores = useMemo(() => {
    const map = new Map<string, { totalSegundos: number, totalBocas: number, qtdManutencao: number }>();
    
    todasMontagensDb.filter(m => m.status === 'CONCLUIDO').forEach(reg => {
      if(!reg.operadorNome) return;
      
      const bocas = ordensMontagemDb.filter(om => om.maquinaId === reg.maquinaId && om.status === 'CONCLUÍDO');
      const numBocas = bocas.length > 0 ? bocas.length : 1;
      
      const current = map.get(reg.operadorNome) || { totalSegundos: 0, totalBocas: 0, qtdManutencao: 0 };
      current.totalSegundos += (reg.tempoDecorridoSegundos || 0);
      current.totalBocas += numBocas;
      current.qtdManutencao += 1;
      map.set(reg.operadorNome, current);
    });

    const arr = Array.from(map.entries()).map(([nome, val]) => {
      const mediaSec = Math.floor(val.totalSegundos / val.totalBocas);
      return { nome, mediaSec, totais: val.qtdManutencao, bocas: val.totalBocas };
    });

    return arr.sort((a, b) => a.mediaSec - b.mediaSec);
  }, [todasMontagensDb, ordensMontagemDb]);

  // Calcular dados dinâmicos
  const stats = useMemo(() => {
    // 1. Filtrar pelas máquinas selecionadas
    let ordensFiltradas = ordens;
    let historicoFiltrado = historicoConcluidas;

    if (maquinaFiltro !== "todas") {
      const maquinaId = parseInt(maquinaFiltro, 10);
      ordensFiltradas = ordensFiltradas.filter(o => o.maquinaId === maquinaId);
      historicoFiltrado = historicoFiltrado.filter(o => o.maquinaId === maquinaId);
    }
    
    // ATENÇÃO: Se for um período passado, filtramos as ativas pela data também
    if (periodoRaw !== "tudo" && periodoRaw !== "hoje" && inicio && fim) {
      const dtInicio = new Date(`${inicio}T00:00:00`);
      const dtFim = new Date(`${fim}T23:59:59.999`);
      ordensFiltradas = ordensFiltradas.filter(o => {
        const d = new Date((o as any).createdAt || o.dataEntrada || 0);
        return d >= dtInicio && d <= dtFim;
      });
    }

    // Para não duplicar, filtramos as ordens ativas para tirar as que já viemos do histórico como concluídas
    let ordensAtivasNaoConcluidas = ordensFiltradas.filter(o => o.status !== 'CONCLUÍDO' && o.status !== 'FINALIZADO');

    // Total de OPs programadas (Em andamento + Pausadas + Fila + Histórico já concluído desse painel)
    const OPsProgramadas = ordensAtivasNaoConcluidas.length + historicoFiltrado.length;
    const OPsConcluidas = historicoFiltrado.length;

    const emProducao = ordensFiltradas.filter(o => o.status === 'EM PRODUÇÃO').length;
    const aguardando = ordensFiltradas.filter(o => o.status === 'AGUARDANDO').length;
    const pausadas = ordensFiltradas.filter(o => o.status === 'PAUSADO').length;

    const canceladas = ordensFiltradas.filter(o => o.status === 'CANCELADA').length + historicoFiltrado.filter(o => o.status === 'CANCELADA').length;

    const totalMetrosAtivos = ordensAtivasNaoConcluidas.reduce((sum, o) => sum + (Number(o.metros) || 0), 0);
    const totalMetrosConcluidos = historicoFiltrado.reduce((sum, o) => sum + (Number(o.metros) || 0), 0);
    const totalMetros = totalMetrosAtivos + totalMetrosConcluidos;

    const taxaEntrega = OPsProgramadas > 0 ? Math.round((OPsConcluidas / OPsProgramadas) * 100) : 0;

    return { total: OPsProgramadas, concluidas: OPsConcluidas, emProducao, aguardando, pausadas, canceladas, totalMetros, taxaEntrega, ordensFiltradas, historicoFiltrado };
  }, [ordens, historicoConcluidas, maquinaFiltro, periodoRaw, inicio, fim]);

  // Dados de produção por tear
  const productionData = useMemo(() => {
    return teares.map(tear => {
      // Cruzar dados da memória absoluta + produção atual para o gráfico da máquina
      const ordensDoTear = ordens.filter(o => o.maquinaId === tear.id);
      const historicoDoTear = historicoConcluidas.filter(o => o.maquinaId === tear.id);

      const ordensPendentes = ordensDoTear.filter(o => o.status === 'EM PRODUÇÃO' || o.status === 'AGUARDANDO');
      const metrosPendentes = ordensPendentes.reduce((sum, o) => sum + (Number(o.metros) || 0), 0);
      const metrosConcluidos = historicoDoTear.filter(o => o.status !== 'CANCELADA').reduce((sum, o) => sum + (Number(o.metros) || 0), 0);
      const metrosTotal = metrosPendentes + metrosConcluidos;

      return {
        name: tear.nome && tear.nome.trim().length > 0 ? tear.nome.substring(0, 8) : `T-${String(tear.id).padStart(2, '0')}`,
        planejado: Math.round(metrosTotal),
        realizado: Math.round(metrosConcluidos)
      };
    });
  }, [ordens, historicoConcluidas, teares]);

  // Listas detalhadas de ordens por status
  const ordensDetalhes = useMemo(() => {

    const agruparPorOp = (lista: any[]) => {
      const grupos = new Map<string, any>();
      lista.forEach(ord => {
        if (!grupos.has(ord.op)) {
          grupos.set(ord.op, {
            id: ord.id,
            op: ord.op,
            cliente: ord.cliente,
            referencia: ord.referencia,
            metrosTotais: 0,
            bocasUtilizadas: new Set<number>(),
            tearesAlocados: new Set<number>(),
            dataEntrada: ord.dataEntrada,
            dataEntrega: ord.dataEntrega,
            statusOriginal: ord.status,
            ordensIndividuais: []
          });
        }
        const grupo = grupos.get(ord.op);
        grupo.metrosTotais += (Number(ord.metros) || 0);
        if (ord.numeroBoca) grupo.bocasUtilizadas.add(ord.numeroBoca);
        if (ord.maquinaId) grupo.tearesAlocados.add(ord.maquinaId);
        grupo.ordensIndividuais.push(ord);
      });
      return Array.from(grupos.values());
    };

    const todasAtivas = stats.ordensFiltradas;
    const listEmProducao = agruparPorOp(todasAtivas.filter(o => o.status === 'EM PRODUÇÃO'));
    const listAguardando = agruparPorOp(todasAtivas.filter(o => o.status === 'AGUARDANDO'));

    // Juntar ordens ativas e concluidas
    const todasOrdens = [...stats.ordensFiltradas, ...stats.historicoFiltrado];
    const mapUnicas = new Map();
    todasOrdens.forEach(o => mapUnicas.set(o.id.toString(), o));
    const listUnicas = Array.from(mapUnicas.values());

    const listConcluidas = agruparPorOp(listUnicas.filter(o => o.status === 'CONCLUÍDO' || o.status === 'FINALIZADO'));
    const listCanceladas = agruparPorOp(listUnicas.filter(o => o.status === 'CANCELADA'));

    return {
      emProducao: listEmProducao,
      aguardando: listAguardando,
      concluidas: listConcluidas,
      canceladas: listCanceladas
    };
  }, [stats]);

  const fmtData = (dt: any) => {
    if (!dt) return '-';
    try {
      const d = new Date(dt);
      if (isNaN(d.getTime())) return dt;
      return format(d, 'dd/MM');
    } catch { return dt; }
  };

  const trendData = useMemo(() => {
    if (!historicoConcluidas || historicoConcluidas.length === 0) {
      return [
        { day: 'Dom', prod: 0 }, { day: 'Seg', prod: 0 }, { day: 'Ter', prod: 0 },
        { day: 'Qua', prod: 0 }, { day: 'Qui', prod: 0 }, { day: 'Sex', prod: 0 }, { day: 'Sáb', prod: 0 }
      ];
    }

    // Agrupar metros por dia
    const mapProducao = new Map<string, number>();
    historicoConcluidas.forEach(ordem => {
      const dataRef = ordem.dataSaida ? new Date(ordem.dataSaida) : new Date(ordem.createdAt);
      const key = format(dataRef, periodoRaw === 'ano' || periodoRaw === 'tudo' ? 'MMM yyyy' : 'dd MMM');
      mapProducao.set(key, (mapProducao.get(key) || 0) + (Number(ordem.metros) || 0));
    });

    const arrMap = Array.from(mapProducao.entries()).map(([day, prod]) => ({ day, prod }));
    // Pega as últimas 7 posições ou todas
    return arrMap.length > 0 ? arrMap.slice(-14) : [{ day: 'N/A', prod: 0 }];
  }, [historicoConcluidas, periodoRaw]);

  // Status das máquinas
  const machineStatus = useMemo(() => {
    return teares.map(tear => {
      const ordensDoTear = ordens.filter(o => o.maquinaId === tear.id);
      const emProducao = ordensDoTear.filter(o => o.status === 'EM PRODUÇÃO').length;
      const pausadas = ordensDoTear.filter(o => o.status === 'PAUSADO').length;
      const total = ordensDoTear.length;
      const progress = total > 0 ? Math.round((emProducao / total) * 100) : 0;
      const primeiraOrdem = ordensDoTear[0];

      let statusRaw = 'Parado';
      if (emProducao > 0) statusRaw = 'Produzindo';
      else if (pausadas > 0) statusRaw = 'Manutencao';
      else if (total > 0) statusRaw = 'Aguardando';

      return {
        id: tear.nome || `Tear ${String(tear.id).padStart(2, '0')}`,
        status: statusRaw,
        product: primeiraOrdem ? `${primeiraOrdem.referencia} - ${primeiraOrdem.cliente}` : 'Sem ordens',
        progress: progress,
        efficiency: emProducao > 0 ? 85 + Math.random() * 15 : 0
      };
    });
  }, [ordens, teares]);

  const idleMachines = machineStatus.filter(m => m.status === 'Parado' || m.status === 'Manutencao');

  return (
    <DashboardLayout>
      <div className="space-y-6 animate-in fade-in zoom-in-95 duration-500 pb-10">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-4 bg-slate-900/40 p-3 pr-6 rounded-2xl border border-slate-800/60 shadow-sm backdrop-blur-sm">
            <div>
              <h1 className="text-2xl sm:text-3xl font-sans font-black tracking-tight text-white leading-none">PCP CO-PILOTO</h1>
              <p className="text-sky-400 font-sans font-bold text-[11px] sm:text-xs mt-1 tracking-widest uppercase">
                Visão Geral da Produção
              </p>
            </div>
          </div>
          <div className="flex gap-3 items-center flex-wrap md:flex-nowrap">
            <Select value={maquinaFiltro} onValueChange={(val) => setMaquinaFiltro(val)}>
              <SelectTrigger className="w-[180px] bg-slate-900 border-slate-700/60 rounded-full h-10 shadow-sm font-semibold">
                <SelectValue placeholder="Todas as Máquinas" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="todas">Todas as Máquinas</SelectItem>
                {teares.map(tear => (
                  <SelectItem key={tear.id} value={String(tear.id)}>
                    {tear.nome || `Máquina ${tear.id}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={periodoRaw} onValueChange={(val) => setPeriodoRaw(val)}>
              <SelectTrigger className="w-[180px] bg-slate-900 border-slate-700/60 rounded-full h-10 shadow-sm">
                <SelectValue placeholder="Selecione o período" />
              </SelectTrigger>
              <SelectContent className="bg-slate-900 border-slate-700">
                <SelectItem value="dia">Dia Específico (Calendário)</SelectItem>
                <SelectItem value="hoje">Hoje</SelectItem>
                <SelectItem value="semana">Nesta Semana</SelectItem>
                <SelectItem value="mes">Neste Mês</SelectItem>
                <SelectItem value="mes_passado">Mês Passado</SelectItem>
                <SelectItem value="ano">Neste Ano</SelectItem>
                <SelectItem value="tudo">Desde o Início</SelectItem>
              </SelectContent>
            </Select>

            {periodoRaw === 'dia' && (
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="h-10 border-slate-700/60 bg-slate-900 justify-start text-left font-normal rounded-full px-4 text-slate-200 hover:bg-slate-800">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {format(selectedDate, "dd 'de' MMM", { locale: ptBR })}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 bg-slate-900 border-slate-800" align="start">
                  <CalendarUI
                    mode="single"
                    selected={selectedDate}
                    onSelect={(d) => d && setSelectedDate(d)}
                    initialFocus
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>
            )}
          </div>
        </div>

        {/* NAVEGAÇÃO RÁPIDA (TABs) */}
        <div className="flex gap-2 pb-2 overflow-x-auto scrollbar-hide w-full max-w-full items-center">
          <Button variant="outline" className={`rounded-full text-xs px-5 shadow-sm transition-all ${activeTab === 'geral' ? 'bg-indigo-500/20 border-indigo-500/40 text-indigo-400 font-bold' : 'bg-slate-900/80 border-slate-700/60 text-slate-300 hover:text-white'}`} onClick={() => setActiveTab('geral')}>Visão Geral e Máquinas</Button>
          <Button variant="outline" className={`rounded-full text-xs px-5 shadow-sm transition-all ${activeTab === 'ordens' ? 'bg-amber-500/20 border-amber-500/40 text-amber-400 font-bold' : 'bg-slate-900/80 border-slate-700/60 text-slate-300 hover:text-white'}`} onClick={() => setActiveTab('ordens')}>Ordens & Histórico</Button>
          <Button variant="outline" className={`rounded-full text-xs px-5 shadow-sm transition-all ${activeTab === 'montagem' ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-400 font-bold' : 'bg-slate-900/80 border-slate-700/60 text-emerald-500/80 hover:text-emerald-400'}`} onClick={() => setActiveTab('montagem')}>Plataforma de Montagem</Button>
        </div>

        {/* BENTO BOX GRID LAYOUT - TABBED RENDERING */}
        <div className="grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-6 auto-rows-min">
          {activeTab === 'geral' && (
            <>

          {/* Card Gigante - Produção Total (Ocupa 4 colunas em telas grandes) */}
          <Card className="col-span-1 md:col-span-6 lg:col-span-4 row-span-2 rounded-3xl shadow-lg border border-slate-800/60 bg-slate-900 overflow-hidden relative group">
            <div className="absolute -right-10 -top-10 w-40 h-40 bg-sky-500 opacity-10 rounded-full blur-3xl group-hover:bg-sky-400 group-hover:opacity-20 transition-all duration-700"></div>
            <div className="absolute -left-10 -bottom-10 w-40 h-40 bg-indigo-500 opacity-10 rounded-full blur-3xl group-hover:bg-indigo-400 group-hover:opacity-20 transition-all duration-700"></div>
            <CardContent className="p-8 flex flex-col justify-between h-full relative z-10">
              <div>
                <p className="text-sky-400 font-medium text-[13px] mb-1 uppercase tracking-widest opacity-90">{labelAcumulado}</p>
                <div className="text-5xl lg:text-6xl font-sans font-bold text-white tracking-tight mt-2 drop-shadow-sm">
                  {Math.round(stats.totalMetros).toLocaleString('pt-BR')} <span className="text-2xl text-muted-foreground font-medium">m</span>
                </div>
              </div>

              <div className="mt-8">
                <div className="flex justify-between items-end mb-2">
                  <div className="space-y-1">
                    <p className="text-[11px] text-slate-400 uppercase tracking-widest font-semibold flex items-center gap-1.5">
                      <CheckCircle className="w-3.5 h-3.5 text-sky-400" />
                      Desempenho: OPs Concluídas
                    </p>
                    <p className="text-3xl font-bold text-white flex items-baseline gap-2">
                      {stats.concluidas}
                      <span className="text-sm font-medium text-slate-500 uppercase tracking-wider">
                        de {stats.total} OPs Programadas
                      </span>
                    </p>
                  </div>
                  <div className="text-right">
                    <div className="inline-flex items-center gap-1.5 bg-emerald-500/15 text-emerald-400 px-3 py-2 rounded-xl text-[14px] font-bold shadow-sm border border-emerald-500/20">
                      <TrendingUp className="w-4 h-4" />
                      +{stats.taxaEntrega}% Taxa de Conclusão
                    </div>
                  </div>
                </div>
                <Progress
                  value={stats.taxaEntrega}
                  className="h-1.5 mt-3 bg-slate-700/50"
                  indicatorClassName="bg-sky-500"
                />
              </div>
            </CardContent>
          </Card>

          <Card className="col-span-1 md:col-span-2 lg:col-span-2 rounded-3xl shadow-sm border border-slate-800/50 bg-card hover:shadow-lg hover:border-sky-500/30 transition-all duration-300">
            <CardContent className="p-6 flex flex-col justify-center h-full group">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-2xl bg-indigo-500/10 flex items-center justify-center text-indigo-400 group-hover:scale-110 group-hover:bg-indigo-500/20 transition-transform">
                  <Activity className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 bg-indigo-500/10 px-2.5 py-1 rounded-full border border-indigo-500/20">Rodando</span>
              </div>
              <p className="text-4xl font-sans font-bold text-foreground drop-shadow-sm">{stats.emProducao}</p>
              <p className="text-xs text-muted-foreground mt-2 font-medium uppercase tracking-widest opacity-80">Ordens em produção</p>
              
              {periodoRaw !== 'tudo' && periodoRaw !== 'hoje' && (
                <div className="mt-4 pt-3 border-t border-slate-800/60 flex justify-between items-center text-[11px]">
                  <span className="text-slate-400">Histórico no Período:</span>
                  <span className="text-emerald-400 font-bold bg-emerald-500/10 px-2 py-0.5 rounded">{stats.concluidas}</span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="col-span-1 md:col-span-2 lg:col-span-2 rounded-3xl shadow-sm border border-slate-800/50 bg-card hover:shadow-lg hover:border-amber-500/30 transition-all duration-300">
            <CardContent className="p-6 flex flex-col justify-center h-full group">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500 group-hover:scale-110 group-hover:bg-amber-500/20 transition-transform">
                  <Clock className="w-5 h-5" />
                </div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-amber-500 bg-amber-500/10 px-2.5 py-1 rounded-full border border-amber-500/20">Fila</span>
              </div>
              <p className="text-4xl font-sans font-bold text-foreground drop-shadow-sm">{stats.aguardando}</p>
              <p className="text-xs text-muted-foreground mt-2 font-medium uppercase tracking-widest opacity-80">Aguardando início</p>
              
              {periodoRaw !== 'tudo' && periodoRaw !== 'hoje' && stats.aguardando === 0 && (
                <div className="mt-4 pt-3 border-t border-slate-800/60 flex justify-between items-center text-[11px]">
                  <span className="text-slate-500">Sem ordens ativas desse dia</span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="col-span-1 md:col-span-2 lg:col-span-4 rounded-3xl shadow-sm border border-slate-800/50 bg-slate-900/40 hover:bg-slate-900/60 hover:shadow-lg hover:border-slate-700/50 transition-all duration-300 overflow-hidden flex flex-col group relative">
            <div className="absolute top-0 right-0 w-32 h-32 bg-sky-500/5 rounded-full blur-2xl group-hover:bg-sky-500/10 transition-all duration-500"></div>
            <CardHeader className="pb-0 pt-6 px-6 relative z-10">
              <CardTitle className="text-xs font-semibold text-muted-foreground uppercase tracking-wider flex items-center gap-2">
                <TrendingUp className="w-3.5 h-3.5 text-sky-400" />
                Tendência de Produção
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0 flex-1 mt-2 relative z-10">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 10, right: 0, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorProd" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0EA5E9" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#0EA5E9" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Tooltip contentStyle={{ borderRadius: '12px', border: '1px solid #1e293b', background: '#0f172a', color: '#F8FAFC', boxShadow: '0 4px 20px rgba(0,0,0,0.5)' }} />
                  <Area type="monotone" dataKey="prod" stroke="#0EA5E9" strokeWidth={3} fillOpacity={1} fill="url(#colorProd)" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Gráfico Minimalista (Realizado vs Planejado) */}
          <Card className="col-span-1 md:col-span-6 lg:col-span-8 rounded-3xl shadow-sm border border-slate-800/50 bg-slate-900/40 hover:bg-slate-900/60 hover:shadow-lg hover:border-slate-700/50 transition-all duration-300 group">
            <CardHeader className="px-8 pt-8 pb-2">
              <div className="flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-sky-500/10 rounded-xl group-hover:scale-110 group-hover:bg-sky-500/20 transition-all duration-300">
                    <Factory className="w-5 h-5 text-sky-400" />
                  </div>
                  <div>
                    <CardTitle className="text-xl font-sans font-bold text-white">Performance das Máquinas</CardTitle>
                    <p className="text-[13px] text-muted-foreground mt-1">Comparativo de planejamento vs metros realizados</p>
                  </div>
                </div>
                <div className="flex gap-4 bg-slate-950/50 px-4 py-2 rounded-xl border border-slate-800/80">
                  <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-sky-500 shadow-[0_0_8px_#0ea5e9]"></div><span className="text-xs font-semibold text-slate-300">Realizado</span></div>
                  <div className="flex items-center gap-2"><div className="w-2.5 h-2.5 rounded-full bg-slate-700"></div><span className="text-xs font-semibold text-slate-400">Planejado</span></div>
                </div>
              </div>
            </CardHeader>
            <CardContent className="px-4 pb-8 h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={productionData} margin={{ top: 20, right: 20, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRealizado" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0ea5e9" stopOpacity={1} />
                      <stop offset="100%" stopColor="#0284c7" stopOpacity={0.8} />
                    </linearGradient>
                    <linearGradient id="colorPlanejado" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#1e293b" stopOpacity={1} />
                      <stop offset="100%" stopColor="#0f172a" stopOpacity={1} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                  <XAxis dataKey="name" xAxisId="0" hide />
                  <XAxis dataKey="name" xAxisId="1" stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} dy={10} />
                  <YAxis stroke="#64748b" fontSize={11} tickLine={false} axisLine={false} tickFormatter={(val) => `${val / 1000}k`} />
                  <Tooltip
                    cursor={{ fill: 'rgba(255,255,255,0.03)' }}
                    contentStyle={{ borderRadius: '12px', border: '1px solid #1E293B', background: '#0B0E14', color: '#F8FAFC', boxShadow: '0 8px 30px rgba(0,0,0,0.6)', fontWeight: 'bold' }}
                    itemStyle={{ fontSize: '14px', padding: '4px 0' }}
                  />
                  {/* Fundo - Barra Larga */}
                  <Bar xAxisId="0" dataKey="planejado" name="Planejado" fill="url(#colorPlanejado)" barSize={36} radius={[6, 6, 0, 0]} />
                  {/* Frente / Encaixe - Barra Mais Estreita brilhante */}
                  <Bar xAxisId="1" dataKey="realizado" name="Realizado" fill="url(#colorRealizado)" barSize={16} radius={[4, 4, 0, 0]} />
                </ComposedChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Máquinas Ociosas/Manutenção */}
          <Card className="col-span-1 md:col-span-6 lg:col-span-4 rounded-3xl shadow-sm border border-slate-800/50 bg-slate-900/40 hover:bg-slate-900/60 hover:shadow-lg transition-all duration-300 flex flex-col relative overflow-hidden">
            <div className="absolute top-0 right-0 w-full h-1 bg-gradient-to-r from-transparent via-red-500/50 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100"></div>
            <CardHeader className="px-8 pt-8 pb-4 border-b border-slate-800/50">
              <CardTitle className="text-lg font-bold flex items-center justify-between text-white">
                <span className="flex items-center gap-2">
                  Atenção Sugerida
                </span>
                {idleMachines.length > 0 && (
                  <span className="bg-red-500/20 text-red-500 border border-red-500/30 px-3 py-1 rounded-full text-xs font-bold animate-pulse shadow-[0_0_10px_rgba(239,68,68,0.2)]">
                    {idleMachines.length} Parada{idleMachines.length > 1 ? 's' : ''}
                  </span>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="px-0 pb-0 flex-1 overflow-y-auto max-h-[300px]">
              {idleMachines.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-center opacity-70">
                  <div className="w-16 h-16 rounded-full bg-green-500/10 flex items-center justify-center mb-4 text-green-500">
                    <CheckCircle className="w-8 h-8" />
                  </div>
                  <p className="font-medium text-foreground">Tudo em Operação</p>
                  <p className="text-xs text-muted-foreground mt-1">Nenhuma máquina parada ou ociosa no momento.</p>
                </div>
              ) : (
                <div className="divide-y divide-slate-800/50">
                  {idleMachines.map((m, i) => (
                    <div key={i} className="flex items-center gap-4 p-5 hover:bg-slate-800/30 transition-colors group/item cursor-pointer">
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 shadow-sm transition-transform group-hover/item:scale-110 ${m.status === 'Manutencao' ? 'bg-red-500/10 text-red-500 border border-red-500/20' : 'bg-amber-500/10 text-amber-500 border border-amber-500/20'}`}>
                        {m.status === 'Manutencao' ? <AlertTriangle className="w-5 h-5" /> : <PauseCircle className="w-6 h-6" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[15px] font-bold text-slate-200 truncate group-hover/item:text-white transition-colors">{m.id}</p>
                        <p className="text-xs text-slate-500 mt-0.5 truncate uppercase tracking-wider font-semibold">
                          <span className={m.status === 'Manutencao' ? 'text-red-400/80' : 'text-amber-400/80'}>
                            {m.status === 'Manutencao' ? '• Em Manutenção' : '• Ociosa / Parada'}
                          </span>
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
          </>)}

          {activeTab === 'ordens' && (<>
          {/* Listagem Global de Ordens por Status */}
          <Card className="col-span-1 md:col-span-6 lg:col-span-12 rounded-3xl shadow-sm border border-slate-800/50 bg-slate-900/40 transition-all duration-300">
            <CardHeader className="px-8 pt-8 pb-4 border-b border-slate-800/50">
              <CardTitle className="text-xl font-bold flex flex-col sm:flex-row sm:items-center justify-between text-white gap-4">
                <span className="flex items-center gap-3">
                  <FileSpreadsheet className="w-5 h-5 text-indigo-400" />
                  Relação de Ordens por Status
                </span>
              </CardTitle>
            </CardHeader>
            <CardContent className="p-6">
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">

                {/* Coluna: Em Produção */}
                <div className="bg-slate-950/50 rounded-2xl border border-indigo-500/20 p-4 flex flex-col h-[400px]">
                  <h3 className="text-indigo-400 font-bold mb-3 flex justify-between items-center text-sm uppercase tracking-wider">
                    Em Produção <span className="bg-indigo-500/20 px-2 py-0.5 rounded-full text-indigo-300">{ordensDetalhes.emProducao.length}</span>
                  </h3>
                  <div className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                    {ordensDetalhes.emProducao.map(grupo => (
                      <Dialog key={`dialog-prod-${grupo.op}`}>
                        <DialogTrigger asChild>
                          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs flex flex-col gap-1 hover:border-indigo-500/40 transition-colors cursor-pointer group">
                            <div className="flex justify-between items-center">
                              <span className="font-bold text-white truncate max-w-[120px] group-hover:text-indigo-400 transition-colors" title={grupo.cliente || ''}>{grupo.cliente || 'Sem cliente'}</span>
                              <span className="font-mono text-slate-400">OP: {grupo.op}</span>
                            </div>
                            <div className="text-slate-300 truncate" title={grupo.referencia || ''}>Ref: {grupo.referencia}</div>
                            <div className="flex justify-between text-slate-500 text-[10px] mt-1 font-mono">
                              <span className="truncate max-w-[80px]" title={Array.from(grupo.tearesAlocados).map(tid => teares.find(t => t.id === tid)?.nome || `Máquina ${tid}`).join(', ')}>
                                {Array.from(grupo.tearesAlocados).map(tid => String(teares.find(t => t.id === tid)?.nome || `M-${tid}`).substring(0, 8)).join(', ')}
                              </span>
                              <span>Bocas: {Array.from(grupo.bocasUtilizadas).join(', ')}</span>
                            </div>
                          </div>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px] bg-[#0A0A0B] border-slate-800">
                          <DialogHeader>
                            <DialogTitle className="text-white">Detalhes da Ordem</DialogTitle>
                          </DialogHeader>
                          <div className="grid gap-4 py-4 text-slate-200">
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div><strong className="text-slate-400 block text-xs">Cliente:</strong> {grupo.cliente}</div>
                              <div><strong className="text-slate-400 block text-xs">Referência:</strong> {grupo.referencia}</div>
                              <div><strong className="text-slate-400 block text-xs">OP:</strong> <span className="font-mono text-indigo-400 font-bold">{grupo.op}</span></div>
                              <div><strong className="text-slate-400 block text-xs">Status:</strong> EM PRODUÇÃO</div>
                              <div><strong className="text-slate-400 block text-xs">Data Entrada:</strong> {fmtData(grupo.dataEntrada)}</div>
                              <div><strong className="text-slate-400 block text-xs">Data Entrega:</strong> {fmtData(grupo.dataEntrega)}</div>
                              <div><strong className="text-slate-400 block text-xs">Teares ({grupo.tearesAlocados.size}):</strong> {Array.from(grupo.tearesAlocados).map(tid => teares.find(t => t.id === tid)?.nome || `T${tid}`).join(', ')}</div>
                              <div><strong className="text-slate-400 block text-xs">Total de Bocas:</strong> {grupo.bocasUtilizadas.size} <span className="text-xs text-slate-500">({Array.from(grupo.bocasUtilizadas).join(', ')})</span></div>
                            </div>
                            <div className="mt-4 border-t border-slate-800 pt-4">
                              <h4 className="font-semibold text-sm mb-3 text-indigo-400 flex justify-between items-center">
                                Sessões Vinculadas
                                <span className="bg-indigo-500/20 px-2 py-0.5 rounded-full text-indigo-300 text-xs">{grupo.ordensIndividuais.length}</span>
                              </h4>
                              <div className="max-h-48 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                                {grupo.ordensIndividuais.map((o: any) => (
                                  <div key={o.id} className="flex justify-between items-center bg-slate-900 border border-slate-800 p-2.5 rounded-lg text-xs">
                                    <div className="flex flex-col">
                                      <span className="font-bold text-slate-200">{teares.find(t => t.id === o.maquinaId)?.nome || `Máquina ${o.maquinaId}`}</span>
                                      <span className="text-slate-500">Boca {o.numeroBoca || 1}</span>
                                    </div>
                                    <div className="flex flex-col items-end">
                                      <span className="font-bold text-indigo-400">{o.metros}m</span>
                                      <span className="text-[10px] text-slate-500 uppercase">{o.status}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    ))}
                    {ordensDetalhes.emProducao.length === 0 && <p className="text-slate-500 text-sm text-center mt-10">Nenhuma ordem</p>}
                  </div>
                </div>

                {/* Coluna: Aguardando */}
                <div className="bg-slate-950/50 rounded-2xl border border-amber-500/20 p-4 flex flex-col h-[400px]">
                  <h3 className="text-amber-500 font-bold mb-3 flex justify-between items-center text-sm uppercase tracking-wider">
                    Aguardando <span className="bg-amber-500/20 px-2 py-0.5 rounded-full text-amber-300">{ordensDetalhes.aguardando.length}</span>
                  </h3>
                  <div className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                    {ordensDetalhes.aguardando.map(grupo => (
                      <Dialog key={`dialog-wait-${grupo.op}`}>
                        <DialogTrigger asChild>
                          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs flex flex-col gap-1 hover:border-amber-500/40 transition-colors cursor-pointer group">
                            <div className="flex justify-between items-center">
                              <span className="font-bold text-white truncate max-w-[120px] group-hover:text-amber-500 transition-colors" title={grupo.cliente || ''}>{grupo.cliente || 'Sem cliente'}</span>
                              <span className="font-mono text-slate-400">OP: {grupo.op}</span>
                            </div>
                            <div className="text-slate-300 truncate" title={grupo.referencia || ''}>Ref: {grupo.referencia}</div>
                            <div className="flex justify-between text-slate-500 text-[10px] mt-1 font-mono">
                              <span className="truncate max-w-[80px]" title={Array.from(grupo.tearesAlocados).map(tid => teares.find(t => t.id === tid)?.nome || `Máquina ${tid}`).join(', ')}>
                                {Array.from(grupo.tearesAlocados).map(tid => String(teares.find(t => t.id === tid)?.nome || `M-${tid}`).substring(0, 8)).join(', ')}
                              </span>
                              <span>Bocas: {Array.from(grupo.bocasUtilizadas).join(', ')}</span>
                            </div>
                          </div>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px] bg-[#0A0A0B] border-slate-800">
                          <DialogHeader>
                            <DialogTitle className="text-white">Detalhes da Ordem</DialogTitle>
                          </DialogHeader>
                          <div className="grid gap-4 py-4 text-slate-200">
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div><strong className="text-slate-400 block text-xs">Cliente:</strong> {grupo.cliente}</div>
                              <div><strong className="text-slate-400 block text-xs">Referência:</strong> {grupo.referencia}</div>
                              <div><strong className="text-slate-400 block text-xs">OP:</strong> <span className="font-mono text-amber-500 font-bold">{grupo.op}</span></div>
                              <div><strong className="text-slate-400 block text-xs">Status:</strong> AGUARDANDO</div>
                              <div><strong className="text-slate-400 block text-xs">Data Entrada:</strong> {fmtData(grupo.dataEntrada)}</div>
                              <div><strong className="text-slate-400 block text-xs">Data Entrega:</strong> {fmtData(grupo.dataEntrega)}</div>
                              <div><strong className="text-slate-400 block text-xs">Teares ({grupo.tearesAlocados.size}):</strong> {Array.from(grupo.tearesAlocados).map(tid => teares.find(t => t.id === tid)?.nome || `T${tid}`).join(', ')}</div>
                              <div><strong className="text-slate-400 block text-xs">Total de Bocas:</strong> {grupo.bocasUtilizadas.size} <span className="text-xs text-slate-500">({Array.from(grupo.bocasUtilizadas).join(', ')})</span></div>
                            </div>
                            <div className="mt-4 border-t border-slate-800 pt-4">
                              <h4 className="font-semibold text-sm mb-3 text-amber-500 flex justify-between items-center">
                                Sessões Vinculadas
                                <span className="bg-amber-500/20 px-2 py-0.5 rounded-full text-amber-300 text-xs">{grupo.ordensIndividuais.length}</span>
                              </h4>
                              <div className="max-h-48 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                                {grupo.ordensIndividuais.map((o: any) => (
                                  <div key={o.id} className="flex justify-between items-center bg-slate-900 border border-slate-800 p-2.5 rounded-lg text-xs">
                                    <div className="flex flex-col">
                                      <span className="font-bold text-slate-200">{teares.find(t => t.id === o.maquinaId)?.nome || `Máquina ${o.maquinaId}`}</span>
                                      <span className="text-slate-500">Boca {o.numeroBoca || 1}</span>
                                    </div>
                                    <div className="flex flex-col items-end">
                                      <span className="font-bold text-amber-500">{o.metros}m</span>
                                      <span className="text-[10px] text-slate-500 uppercase">{o.status}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    ))}
                    {ordensDetalhes.aguardando.length === 0 && <p className="text-slate-500 text-sm text-center mt-10">Nenhuma ordem</p>}
                  </div>
                </div>

                {/* Coluna: Concluídas */}
                <div className="bg-slate-950/50 rounded-2xl border border-emerald-500/20 p-4 flex flex-col h-[400px]">
                  <h3 className="text-emerald-500 font-bold mb-3 flex justify-between items-center text-sm uppercase tracking-wider">
                    Concluídas <span className="bg-emerald-500/20 px-2 py-0.5 rounded-full text-emerald-300">{ordensDetalhes.concluidas.length}</span>
                  </h3>
                  <div className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                    {ordensDetalhes.concluidas.map(grupo => (
                      <Dialog key={`dialog-conc-${grupo.op}`}>
                        <DialogTrigger asChild>
                          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs flex flex-col gap-1 hover:border-emerald-500/40 transition-colors cursor-pointer group">
                            <div className="flex justify-between items-center">
                              <span className="font-bold text-white truncate max-w-[120px] group-hover:text-emerald-500 transition-colors" title={grupo.cliente || ''}>{grupo.cliente || 'Sem cliente'}</span>
                              <span className="font-mono text-slate-400">OP: {grupo.op}</span>
                            </div>
                            <div className="text-slate-300 truncate" title={grupo.referencia || ''}>Ref: {grupo.referencia}</div>
                            <div className="flex justify-between text-slate-500 text-[10px] mt-1 font-mono">
                              <span className="truncate max-w-[80px]" title={Array.from(grupo.tearesAlocados).map(tid => teares.find(t => t.id === tid)?.nome || `Máquina ${tid}`).join(', ')}>
                                {Array.from(grupo.tearesAlocados).map(tid => String(teares.find(t => t.id === tid)?.nome || `M-${tid}`).substring(0, 8)).join(', ')}
                              </span>
                              <span className="text-emerald-500 font-bold">{grupo.metrosTotais}m</span>
                            </div>
                          </div>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px] bg-[#0A0A0B] border-slate-800">
                          <DialogHeader>
                            <DialogTitle className="text-white">Detalhes da Ordem</DialogTitle>
                          </DialogHeader>
                          <div className="grid gap-4 py-4 text-slate-200">
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div><strong className="text-slate-400 block text-xs">Cliente:</strong> {grupo.cliente}</div>
                              <div><strong className="text-slate-400 block text-xs">Referência:</strong> {grupo.referencia}</div>
                              <div><strong className="text-slate-400 block text-xs">OP:</strong> <span className="font-mono text-emerald-500 font-bold">{grupo.op}</span></div>
                              <div><strong className="text-slate-400 block text-xs">Status:</strong> CONCLUÍDO</div>
                              <div><strong className="text-slate-400 block text-xs">Data Entrada:</strong> {fmtData(grupo.dataEntrada)}</div>
                              <div><strong className="text-slate-400 block text-xs">Data Entrega:</strong> {fmtData(grupo.dataEntrega)}</div>
                              <div><strong className="text-slate-400 block text-xs">Teares ({grupo.tearesAlocados.size}):</strong> {Array.from(grupo.tearesAlocados).map(tid => teares.find(t => t.id === tid)?.nome || `T${tid}`).join(', ')}</div>
                              <div><strong className="text-slate-400 block text-xs">Total de Bocas:</strong> {grupo.bocasUtilizadas.size} <span className="text-xs text-slate-500">({Array.from(grupo.bocasUtilizadas).join(', ')})</span></div>
                            </div>
                            <div className="mt-4 border-t border-slate-800 pt-4">
                              <h4 className="font-semibold text-sm mb-3 text-emerald-500 flex justify-between items-center">
                                Sessões Vinculadas
                                <span className="bg-emerald-500/20 px-2 py-0.5 rounded-full text-emerald-300 text-xs">{grupo.ordensIndividuais.length}</span>
                              </h4>
                              <div className="max-h-48 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                                {grupo.ordensIndividuais.map((o: any) => (
                                  <div key={o.id} className="flex justify-between items-center bg-slate-900 border border-slate-800 p-2.5 rounded-lg text-xs">
                                    <div className="flex flex-col">
                                      <span className="font-bold text-slate-200">{teares.find(t => t.id === o.maquinaId)?.nome || `Máquina ${o.maquinaId}`}</span>
                                      <span className="text-slate-500">Boca {o.numeroBoca || 1}</span>
                                    </div>
                                    <div className="flex flex-col items-end">
                                      <span className="font-bold text-emerald-500">{o.metros}m</span>
                                      <span className="text-[10px] text-slate-500 uppercase">{o.status}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    ))}
                    {ordensDetalhes.concluidas.length === 0 && <p className="text-slate-500 text-sm text-center mt-10">Nenhuma ordem</p>}
                  </div>
                </div>

                {/* Coluna: Canceladas */}
                <div className="bg-slate-950/50 rounded-2xl border border-red-500/20 p-4 flex flex-col h-[400px]">
                  <h3 className="text-red-500 font-bold mb-3 flex justify-between items-center text-sm uppercase tracking-wider">
                    Canceladas <span className="bg-red-500/20 px-2 py-0.5 rounded-full text-red-300">{ordensDetalhes.canceladas.length}</span>
                  </h3>
                  <div className="flex-1 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                    {ordensDetalhes.canceladas.map(grupo => (
                      <Dialog key={`dialog-canc-${grupo.op}`}>
                        <DialogTrigger asChild>
                          <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs flex flex-col gap-1 hover:border-red-500/40 transition-colors cursor-pointer group">
                            <div className="flex justify-between items-center">
                              <span className="font-bold text-white truncate max-w-[120px] group-hover:text-red-500 transition-colors" title={grupo.cliente || ''}>{grupo.cliente || 'Sem cliente'}</span>
                              <span className="font-mono text-slate-400">OP: {grupo.op}</span>
                            </div>
                            <div className="text-slate-300 truncate text-red-400/80" title={grupo.referencia || ''}>Ref: {grupo.referencia}</div>
                            <div className="flex justify-between text-slate-500 text-[10px] mt-1 font-mono">
                              <span className="truncate max-w-[80px]" title={Array.from(grupo.tearesAlocados).map(tid => teares.find(t => t.id === tid)?.nome || `Máquina ${tid}`).join(', ')}>
                                {Array.from(grupo.tearesAlocados).map(tid => String(teares.find(t => t.id === tid)?.nome || `M-${tid}`).substring(0, 8)).join(', ')}
                              </span>
                              <span className="text-red-500/80">Cancelada</span>
                            </div>
                          </div>
                        </DialogTrigger>
                        <DialogContent className="sm:max-w-[425px] bg-[#0A0A0B] border-slate-800">
                          <DialogHeader>
                            <DialogTitle className="text-white">Detalhes da Ordem</DialogTitle>
                          </DialogHeader>
                          <div className="grid gap-4 py-4 text-slate-200">
                            <div className="grid grid-cols-2 gap-4 text-sm">
                              <div><strong className="text-slate-400 block text-xs">Cliente:</strong> {grupo.cliente}</div>
                              <div><strong className="text-slate-400 block text-xs">Referência:</strong> {grupo.referencia}</div>
                              <div><strong className="text-slate-400 block text-xs">OP:</strong> <span className="font-mono text-red-500 font-bold">{grupo.op}</span></div>
                              <div><strong className="text-slate-400 block text-xs">Status:</strong> CANCELADA</div>
                              <div><strong className="text-slate-400 block text-xs">Data Entrada:</strong> {fmtData(grupo.dataEntrada)}</div>
                              <div><strong className="text-slate-400 block text-xs">Data Entrega:</strong> {fmtData(grupo.dataEntrega)}</div>
                              <div><strong className="text-slate-400 block text-xs">Teares ({grupo.tearesAlocados.size}):</strong> {Array.from(grupo.tearesAlocados).map(tid => teares.find(t => t.id === tid)?.nome || `T${tid}`).join(', ')}</div>
                              <div><strong className="text-slate-400 block text-xs">Total de Bocas:</strong> {grupo.bocasUtilizadas.size} <span className="text-xs text-slate-500">({Array.from(grupo.bocasUtilizadas).join(', ')})</span></div>
                            </div>
                            <div className="mt-4 border-t border-slate-800 pt-4">
                              <h4 className="font-semibold text-sm mb-3 text-red-500 flex justify-between items-center">
                                Sessões Vinculadas
                                <span className="bg-red-500/20 px-2 py-0.5 rounded-full text-red-300 text-xs">{grupo.ordensIndividuais.length}</span>
                              </h4>
                              <div className="max-h-48 overflow-y-auto space-y-2 pr-2 custom-scrollbar">
                                {grupo.ordensIndividuais.map((o: any) => (
                                  <div key={o.id} className="flex justify-between items-center bg-slate-900 border border-slate-800 p-2.5 rounded-lg text-xs">
                                    <div className="flex flex-col">
                                      <span className="font-bold text-slate-200">{teares.find(t => t.id === o.maquinaId)?.nome || `Máquina ${o.maquinaId}`}</span>
                                      <span className="text-slate-500">Boca {o.numeroBoca || 1}</span>
                                    </div>
                                    <div className="flex flex-col items-end">
                                      <span className="font-bold text-red-500">{o.metros}m</span>
                                      <span className="text-[10px] text-slate-500 uppercase">{o.status}</span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>
                    ))}
                    {ordensDetalhes.canceladas.length === 0 && <p className="text-slate-500 text-sm text-center mt-10">Nenhuma ordem</p>}
                  </div>
                </div>

              </div>
            </CardContent>
          </Card>
          </>)}

          {activeTab === 'montagem' && (<>
          {/* DASHBOARD DE MONTAGEM */}
          <Card className="col-span-1 md:col-span-6 lg:col-span-12 rounded-3xl shadow-sm border border-slate-800/50 bg-slate-900/40 transition-all duration-300">
            <CardHeader className="px-5 pt-8 pb-4 sm:px-8 border-b border-slate-800/50">
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
                <CardTitle className="text-xl font-bold flex flex-col sm:flex-row sm:items-center text-white gap-4">
                  <span className="flex items-center gap-3">
                    <Activity className="w-5 h-5 text-emerald-400" />
                    Dashboard de Montagem
                  </span>
                  <span className="text-xs font-semibold text-slate-400 bg-slate-900 px-3 py-1.5 rounded-full border border-slate-700 w-fit">
                    Total: <span className="text-emerald-400 font-bold">{registrosConcluidos.length}</span>
                  </span>
                </CardTitle>
                
                <div className="flex flex-wrap items-center gap-3">
                  <Select value={montadorFiltro} onValueChange={setMontadorFiltro}>
                    <SelectTrigger className="w-[160px] h-9 text-xs bg-slate-900 border-slate-700">
                      <SelectValue placeholder="Montador" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todos Montadores</SelectItem>
                      {montadoresUnicos.map(m => <SelectItem key={m} value={m}>{m}</SelectItem>)}
                    </SelectContent>
                  </Select>

                  <Select value={periodoMontagem} onValueChange={setPeriodoMontagem}>
                    <SelectTrigger className="w-[140px] h-9 text-xs bg-slate-900 border-slate-700">
                      <CalendarIcon className="w-3.5 h-3.5 mr-2 text-slate-400" />
                      <SelectValue placeholder="Período" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="tudo">Todo Período</SelectItem>
                      <SelectItem value="hoje">Hoje</SelectItem>
                      <SelectItem value="semana">Esta Semana</SelectItem>
                      <SelectItem value="mes">Este Mês</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-6">
              {registrosConcluidos.length === 0 ? (
                <div className="text-center text-slate-500 py-10 opacity-70 border border-dashed border-slate-800 rounded-xl">
                  Nenhum registro de máquina montada encontrado.
                </div>
              ) : (
                <>
                  {rankingMontadores.length > 0 && (
                    <div className="mb-8 bg-slate-950/40 rounded-3xl p-6 border border-slate-800/60 shadow-inner">
                      <div className="text-center mb-6">
                        <h3 className="text-xl font-black text-slate-200 uppercase tracking-widest flex items-center justify-center gap-2">
                          <Trophy className="w-6 h-6 text-amber-500" />
                          Ranking de Montadores <span className="text-slate-500 text-sm">(Tempo Médio p/ Boca)</span>
                        </h3>
                      </div>
                      
                      <div className="flex flex-col md:flex-row items-end justify-center gap-4 md:gap-8 pt-6">
                        {/* SEGUNDO LUGAR */}
                        {rankingMontadores[1] && (
                          <div className="flex flex-col items-center order-2 md:order-1 w-full md:w-1/3">
                            <div className="bg-slate-800/80 rounded-t-2xl px-6 py-4 border-t-4 border-slate-400 border-x border-slate-800 shadow-xl w-full text-center relative mt-8">
                              <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-slate-700 w-10 h-10 rounded-full flex items-center justify-center border-4 border-slate-900 shadow-md">
                                <span className="text-slate-200 font-bold">2º</span>
                              </div>
                              <p className="font-bold text-slate-200 text-lg mt-2 truncate w-full">{rankingMontadores[1].nome}</p>
                              <div className="bg-slate-950/80 rounded mt-2 px-2 py-1.5 border border-slate-700/50">
                                <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest leading-none mb-1">Média / Boca</p>
                                <p className="text-slate-300 font-mono font-bold text-sm leading-none">
                                  {`${Math.floor(rankingMontadores[1].mediaSec / 3600).toString().padStart(2, '0')}:${Math.floor((rankingMontadores[1].mediaSec % 3600) / 60).toString().padStart(2, '0')}:${(rankingMontadores[1].mediaSec % 60).toString().padStart(2, '0')}`}
                                </p>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* PRIMEIRO LUGAR */}
                        {rankingMontadores[0] && (
                          <div className="flex flex-col items-center order-1 md:order-2 w-full md:w-1/3 z-10">
                            <div className="bg-amber-900/20 rounded-t-2xl px-6 py-6 border-t-4 border-amber-500 border-x border-amber-900/40 shadow-[0_-10px_30px_-15px_rgba(245,158,11,0.3)] w-full text-center relative">
                              <div className="absolute -top-7 left-1/2 -translate-x-1/2 bg-amber-500 w-14 h-14 rounded-full flex items-center justify-center border-4 border-slate-900 shadow-xl shadow-amber-500/20">
                                <Medal className="w-7 h-7 text-amber-100" />
                              </div>
                              <p className="font-black text-amber-500 text-xl mt-3 truncate w-full">{rankingMontadores[0].nome}</p>
                              <div className="bg-slate-950/80 rounded-lg mt-3 px-3 py-2 border border-amber-900/50 shadow-inner">
                                <p className="text-[10px] text-amber-600 font-bold uppercase tracking-widest leading-none mb-1.5">Média / Boca</p>
                                <p className="text-amber-400 font-mono font-black text-lg leading-none">
                                  {`${Math.floor(rankingMontadores[0].mediaSec / 3600).toString().padStart(2, '0')}:${Math.floor((rankingMontadores[0].mediaSec % 3600) / 60).toString().padStart(2, '0')}:${(rankingMontadores[0].mediaSec % 60).toString().padStart(2, '0')}`}
                                </p>
                              </div>
                            </div>
                          </div>
                        )}

                        {/* TERCEIRO LUGAR */}
                        {rankingMontadores[2] && (
                          <div className="flex flex-col items-center order-3 md:order-3 w-full md:w-1/3">
                            <div className="bg-orange-900/10 rounded-t-2xl px-6 py-3 border-t-4 border-orange-700/60 border-x border-orange-900/20 shadow-xl w-full text-center relative mt-12">
                              <div className="absolute -top-5 left-1/2 -translate-x-1/2 bg-orange-800 w-9 h-9 rounded-full flex items-center justify-center border-4 border-slate-900 shadow-md">
                                <span className="text-orange-200 font-bold text-sm">3º</span>
                              </div>
                              <p className="font-bold text-orange-400/80 text-base mt-2 truncate w-full">{rankingMontadores[2].nome}</p>
                              <div className="bg-slate-950/80 rounded mt-1.5 px-2 py-1 border border-orange-900/30">
                                <p className="text-[9px] text-orange-700/80 font-bold uppercase tracking-widest leading-none mb-1">Média / Boca</p>
                                <p className="text-orange-300 font-mono font-bold text-xs leading-none">
                                  {`${Math.floor(rankingMontadores[2].mediaSec / 3600).toString().padStart(2, '0')}:${Math.floor((rankingMontadores[2].mediaSec % 3600) / 60).toString().padStart(2, '0')}:${(rankingMontadores[2].mediaSec % 60).toString().padStart(2, '0')}`}
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  {registrosConcluidos.map((reg, i) => {
                    const tempoTotalSegundos = reg.tempoDecorridoSegundos || 0;
                    const horasFormat = `${Math.floor(tempoTotalSegundos / 3600).toString().padStart(2, '0')}:${Math.floor((tempoTotalSegundos % 3600) / 60).toString().padStart(2, '0')}:${(tempoTotalSegundos % 60).toString().padStart(2, '0')}`;
                    
                    // Cruze com as OPs daquela maquina que estão CONCLUIDO
                    const bocasMontadas = ordensMontagemDb.filter(om => om.maquinaId === reg.maquinaId && (om.status === 'CONCLUÍDO' || om.status === 'CONCLUIDO'));
                    
                    const numBocas = bocasMontadas.length > 0 ? bocasMontadas.length : 1;
                    const secPorBoca = Math.floor(tempoTotalSegundos / numBocas);
                    const tmPorBocaFormat = `${Math.floor(secPorBoca / 3600).toString().padStart(2, '0')}:${Math.floor((secPorBoca % 3600) / 60).toString().padStart(2, '0')}:${(secPorBoca % 60).toString().padStart(2, '0')}`;

                    const dataInicioStr = reg.createdAt ? format(new Date(reg.createdAt), "dd/MM • HH:mm") : "-";
                    const dataFimStr = reg.dataConclusao ? format(new Date(reg.dataConclusao), "dd/MM • HH:mm") : "-";

                    return (
                    <div key={i} className="bg-slate-950/60 rounded-2xl border border-emerald-500/30 p-5 flex flex-col hover:border-emerald-500/60 transition-colors shadow-lg relative overflow-hidden group">
                      <div className="absolute -top-10 -right-10 w-40 h-40 bg-emerald-500/10 rounded-full blur-3xl group-hover:bg-emerald-500/20 transition-all duration-500 pointer-events-none"></div>
                      
                      {/* HEADER DO CARD */}
                      <div className="flex justify-between items-start mb-4 relative z-10 border-b border-slate-800/80 pb-5">
                         <div className="flex gap-4">
                           <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 border border-emerald-500/20 shadow-inner group-hover:scale-105 transition-transform duration-300">
                             <Factory className="w-7 h-7" />
                           </div>
                           <div className="flex flex-col justify-center">
                             <div className="flex items-center gap-2">
                               <h3 className="text-xl font-bold text-emerald-400 font-sans tracking-tight leading-tight">{reg.maquinaNome || `Máquina ${reg.maquinaId}`}</h3>
                               <Button 
                                 variant="ghost" 
                                 size="icon" 
                                 className="h-6 w-6 text-slate-500 hover:text-red-400 hover:bg-red-500/10 rounded-full"
                                 onClick={() => {
                                   if (confirm("Tem certeza que deseja excluir permanentemente este registro de montagem?")) {
                                     mutExcluirRegistro.mutate({ id: reg.id });
                                   }
                                 }}
                               >
                                 <Trash2 className="w-3.5 h-3.5" />
                               </Button>
                             </div>
                             <p className="text-[13px] font-semibold text-slate-300 flex items-center gap-1.5 mt-1">
                               <span className="text-[10px] uppercase font-black text-emerald-700 tracking-widest bg-emerald-500/20 px-1.5 py-0.5 rounded shadow-sm">Operador</span> {reg.operadorNome}
                             </p>
                           </div>
                        </div>
                        <div className="text-right flex flex-col items-end pt-1">
                          <p className="text-[10px] uppercase tracking-widest text-emerald-500/80 font-bold mb-1">Duração Total (Montagem)</p>
                          <div className="bg-emerald-950/50 px-3 py-1.5 rounded-xl border border-emerald-900 shadow-inner text-emerald-400 font-mono font-bold text-2xl inline-flex tracking-wider">
                            {horasFormat}
                          </div>
                        </div>
                      </div>

                      {/* STATS PRINCIPAIS */}
                      <div className="relative z-10 grid grid-cols-2 md:grid-cols-4 gap-2 mb-5">
                        <div className="bg-slate-900/80 border border-slate-800/80 rounded-xl p-2.5 shadow-inner flex flex-col justify-center transition-colors group-hover:bg-slate-900 overflow-hidden">
                          <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mb-1 shadow-sm line-clamp-1">Início</span>
                          <span className="text-xs sm:text-sm text-slate-200 font-semibold">{dataInicioStr}</span>
                        </div>
                        <div className="bg-slate-900/80 border border-slate-800/80 rounded-xl p-2.5 shadow-inner flex flex-col justify-center transition-colors group-hover:bg-slate-900 overflow-hidden">
                          <span className="text-[9px] text-slate-500 font-bold uppercase tracking-widest mb-1 shadow-sm line-clamp-1">Término</span>
                          <span className="text-xs sm:text-sm text-slate-200 font-semibold">{dataFimStr}</span>
                        </div>
                        <div className="bg-slate-900/80 border border-slate-800/80 rounded-xl p-2.5 shadow-inner flex flex-col justify-center outline outline-1 outline-sky-500/10 transition-colors group-hover:outline-sky-500/30 overflow-hidden">
                          <span className="text-[9px] text-sky-500/80 font-bold uppercase tracking-widest mb-1 line-clamp-1">Montagem</span>
                          <span className="text-lg sm:text-xl text-sky-400 font-bold leading-none">{bocasMontadas.length} <span className="text-[10px] sm:text-xs text-sky-600">bocas</span></span>
                        </div>
                        <div className="bg-indigo-950/30 border border-indigo-900/50 rounded-xl p-2.5 shadow-inner flex flex-col justify-center items-center text-center transition-colors group-hover:bg-indigo-950/50 overflow-hidden">
                          <span className="text-[9px] text-indigo-400 font-bold uppercase tracking-widest flex items-center justify-center gap-1 mb-1 line-clamp-1">
                             <Clock className="w-3 h-3 shrink-0" /> Média / Boca
                          </span>
                          <span className="text-lg sm:text-xl text-indigo-300 font-mono font-bold leading-none tracking-wider">{tmPorBocaFormat}</span>
                        </div>
                      </div>

                      {/* DETALHES DAS BOCAS MONTADAS */}
                      <div className="relative z-10 bg-slate-900/30 rounded-xl border border-slate-800/60 p-0 overflow-hidden shadow-inner flex-1 flex flex-col">
                        <div className="bg-slate-800/40 px-5 py-2.5 border-b border-slate-800 flex justify-between items-center text-[11px] font-bold text-slate-400 uppercase tracking-widest">
                           <span className="flex items-center gap-2">OPs, Ref e Bocas Montadas</span>
                           <span className="text-right">Ajuste Prod.</span>
                        </div>
                        <div className="p-3 flex flex-col gap-3 max-h-[180px] overflow-y-auto custom-scrollbar">
                           {bocasMontadas.length === 0 ? (
                             <p className="text-slate-500/80 text-xs italic p-4 text-center w-full">Os detalhes individuais das bocas para este histórico não foram localizados (a OP pode ter sido concluída ou reiniciada).</p>
                           ) : (
                             bocasMontadas.map((b) => (
                               <div key={b.id} className="shrink-0 bg-slate-950 border border-slate-800/80 rounded-xl p-3 flex flex-col gap-2 transition-all hover:border-emerald-500/30 text-xs shadow-md">
                                  <div className="flex justify-between items-start border-b border-slate-800/60 pb-2">
                                    <div className="flex items-center gap-2">
                                      <span className="text-slate-400 font-mono tracking-wider font-bold shadow-sm">OP: <span className="text-slate-200">{b.op}</span></span>
                                      <span className="text-[10px] uppercase text-slate-500 font-semibold flex items-center gap-1">| Boca <span className="text-emerald-400 font-black text-xs bg-emerald-500/10 px-1.5 py-0.5 rounded leading-none">{b.boca || 1}</span></span>
                                    </div>
                                    <span className="text-[9px] uppercase font-black tracking-widest text-emerald-500 bg-emerald-500/10 px-2 flex items-center h-5 rounded-full border border-emerald-500/20 shadow-sm gap-1">
                                      <CheckCircle className="w-2.5 h-2.5 text-emerald-400" /> ON
                                    </span>
                                  </div>
                                  <div className="flex justify-between items-center pt-1">
                                    <div className="flex items-center gap-3 overflow-hidden">
                                      <span className="text-slate-300 font-bold whitespace-nowrap overflow-hidden text-ellipsis max-w-[150px]" title={b.referencia || ''}>{b.referencia || 'S/ Ref'}</span>
                                      <div className="flex gap-2">
                                        <span className="text-[10px] font-semibold text-slate-500 bg-slate-900 border border-slate-800 px-1.5 py-0.5 rounded shadow-sm whitespace-nowrap">{b.largura}mm</span>
                                        <span className="text-[10px] font-semibold text-slate-500 bg-slate-900 border border-slate-800 px-1.5 py-0.5 rounded shadow-sm flex items-center gap-1 whitespace-nowrap"><div className="w-1.5 h-1.5 rounded-full shrink-0" style={{backgroundColor: b.cor || undefined}}></div> {b.cor || '-'}</span>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2 pl-2">
                                      <span className="text-[10px] uppercase text-rose-500 font-bold whitespace-nowrap">Vol.</span>
                                      <span className="text-rose-400 font-bold text-[13px] leading-none whitespace-nowrap">{b.metros}m</span>
                                    </div>
                                  </div>
                               </div>
                             ))
                           )}
                        </div>
                      </div>

                    </div>
                    );
                  })}
                </div>
                </>
              )}
            </CardContent>
          </Card>
          </>)}

        </div>
      </div>
    </DashboardLayout >
  );
}
