import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { AlertTriangle, CheckCircle, Clock, Activity, FileSpreadsheet, Zap, Target, Flame, Box, CalendarIcon, ChevronRight, Trophy, Medal, Trash2, Factory } from "lucide-react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis, ComposedChart } from "recharts";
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
import { DateRange } from "react-day-picker";

export default function Dashboard() {
  const [periodoRaw, setPeriodoRaw] = useState<string>("ano");
  const [dateRange, setDateRange] = useState<DateRange | undefined>({
    from: startOfMonth(new Date()),
    to: endOfMonth(new Date()),
  });
  const [maquinaFiltro, setMaquinaFiltro] = useState<string>("todas");
  const [activeTab, setActiveTab] = useState<string>("geral");
  const [searchOrdens, setSearchOrdens] = useState<string>("");
  const [historicoFallback, setHistoricoFallback] = useState<any[]>([]);

  // Fetch historically using native to bypass any proxy issues explicitly
  import("react").then(({ useEffect }) => {
    useEffect(() => {
      fetch('/api/trpc/montagens.listarTodas?batch=1&input=%7B%7D')
        .then(r => r.json())
        .then(d => {
          if (d && d[0] && d[0].result && d[0].result.data) {
             setHistoricoFallback(d[0].result.data);
          }
        })
        .catch(console.warn);
    }, []);
  });

  // Filtros Dashboard de Montagem
  const [periodoMontagem, setPeriodoMontagem] = useState<string>("tudo");
  const [montadorFiltro, setMontadorFiltro] = useState<string>("todos");

  const { inicio, fim, labelAcumulado } = useMemo(() => {
    const hoje = new Date();
    let label = "Volume de Produção Acumulado";

    if (periodoRaw === "tudo") return { inicio: undefined, fim: undefined, labelAcumulado: "Volume de Produção Total" };

    let dtInicio, dtFim;
    if (periodoRaw === "hoje") {
      dtInicio = startOfDay(hoje);
      dtFim = endOfDay(hoje);
      label = "Volume de Produção Hoje";
    } else if (periodoRaw === "customizado" && dateRange?.from) {
      dtInicio = startOfDay(dateRange.from);
      dtFim = endOfDay(dateRange.to || dateRange.from);
      label = `Volume: ${format(dtInicio, 'dd/MM')} — ${format(dtFim, 'dd/MM')}`;
    } else if (periodoRaw === "semana") {
      dtInicio = startOfWeek(hoje, { weekStartsOn: 1 });
      dtFim = endOfWeek(hoje, { weekStartsOn: 1 });
      label = "Volume na Semana Atual";
    } else if (periodoRaw === "mes") {
      dtInicio = startOfMonth(hoje);
      dtFim = endOfMonth(hoje);
      label = "Volume no Mês Atual";
    } else if (periodoRaw === "mes_passado") {
      const mesPassado = subMonths(hoje, 1);
      dtInicio = startOfMonth(mesPassado);
      dtFim = endOfMonth(mesPassado);
      label = "Volume no Mês Anterior";
    } else {
      dtInicio = startOfYear(hoje);
      dtFim = endOfYear(hoje);
      label = "Volume no Ano Corrente";
    }

    return {
      inicio: format(dtInicio, 'yyyy-MM-dd'),
      fim: format(dtFim, 'yyyy-MM-dd'),
      labelAcumulado: label
    };
  }, [periodoRaw, dateRange]);

  const { ordens } = useOrdens();
  const { data: maquinasDb } = trpc.maquinas.listar.useQuery();
  const { data: historicoConcluidasDb } = trpc.ordens.listarConcluidasHistorico.useQuery(
    periodoRaw === "tudo" ? undefined : { inicio, fim },
    { staleTime: 30000 }
  );

  const { data: todasMontagensDb = [] } = trpc.montagemOperadores.getTodasMontagens.useQuery(undefined, { refetchInterval: 5000 });
  const { data: ordensMontagemDb = [] } = trpc.montagens.listar.useQuery(undefined, { refetchInterval: 5000 });
  const { data: ordensMontagemHistoricoDb = [] } = (trpc.montagens as any).listarTodas.useQuery(undefined, { refetchInterval: 10000 });
  
  const utils = trpc.useContext();
  const mutExcluirRegistro = trpc.montagemOperadores.excluirRegistroMontagem.useMutation({
    onSuccess: () => {
      utils.montagemOperadores.getTodasMontagens.invalidate();
    }
  });

  const teares = maquinasDb || [];
  const historicoConcluidas = historicoConcluidasDb || [];

  const stats = useMemo(() => {
    // ===== ORDENS ATIVAS = estado atual da fábrica (NÃO filtrar por período) =====
    let ordensAtivas = ordens;
    // ===== HISTÓRICO = ordens concluídas (já filtradas por período pela API) =====
    let historicoFiltrado = historicoConcluidas;

    // Filtro por MÁQUINA: aplica em ambos
    if (maquinaFiltro !== "todas") {
      const maquinaId = parseInt(maquinaFiltro, 10);
      ordensAtivas = ordensAtivas.filter(o => o.maquinaId === maquinaId);
      historicoFiltrado = historicoFiltrado.filter(o => o.maquinaId === maquinaId);
    }

    // Ordens ativas que NÃO são concluídas (estado atual das máquinas)
    const ordensAtivasNaoConcluidas = ordensAtivas.filter(o => o.status !== 'CONCLUÍDO' && o.status !== 'FINALIZADO');

    // KPIs de STATUS (sempre refletem o estado ATUAL independente do período)
    const emProducao = ordensAtivas.filter(o => o.status === 'EM PRODUÇÃO').length;
    const aguardando = ordensAtivas.filter(o => o.status === 'AGUARDANDO').length;

    // KPIs de HISTÓRICO (refletem o período selecionado)
    const OPsConcluidas = historicoFiltrado.length;
    const canceladas = historicoFiltrado.filter(o => o.status === 'CANCELADA').length;
    const OPsProgramadas = ordensAtivasNaoConcluidas.length + OPsConcluidas;

    // METROS: ativos (atuais) + concluídos (do período)
    const totalMetrosAtivos = ordensAtivasNaoConcluidas.reduce((sum, o) => sum + (Number(o.metros) || 0), 0);
    const totalMetrosConcluidos = historicoFiltrado.reduce((sum, o) => sum + (Number(o.metros) || 0), 0);
    const totalMetros = totalMetrosAtivos + totalMetrosConcluidos;

    // PONTUALIDADE (calcula sobre histórico do período)
    const OPsConcluidasNoPrazo = historicoFiltrado.filter(o => {
      if (!o.dataEntrega) return false;
      const dataConclusao = startOfDay(new Date(o.updatedAt || o.createdAt));
      const prazo = startOfDay(new Date(o.dataEntrega));
      return dataConclusao <= prazo;
    }).length;

    const OPsConcluidasAtrasadas = historicoFiltrado.filter(o => {
      if (!o.dataEntrega) return false;
      const dataConclusao = startOfDay(new Date(o.updatedAt || o.createdAt));
      const prazo = startOfDay(new Date(o.dataEntrega));
      return dataConclusao > prazo;
    }).length;

    const taxaPontualidade = OPsConcluidas > 0 ? Math.round((OPsConcluidasNoPrazo / OPsConcluidas) * 100) : 0;
    const taxaEntrega = OPsProgramadas > 0 ? Math.round((OPsConcluidas / OPsProgramadas) * 100) : 0;

    return { 
      total: OPsProgramadas, 
      concluidas: OPsConcluidas, 
      emProducao, 
      aguardando, 
      canceladas,
      totalMetros, 
      taxaEntrega, 
      taxaPontualidade, 
      concluidasNoPrazo: OPsConcluidasNoPrazo,
      concluidasAtrasadas: OPsConcluidasAtrasadas,
      historicoFiltrado,
      ativasFiltradas: ordensAtivasNaoConcluidas,
      ordensAtivas
    };
  }, [ordens, historicoConcluidas, maquinaFiltro]);

  const productionData = useMemo(() => {
    // Gráfico: mostrar TODAS as máquinas com dados reais
    // Planejado = metros pendentes (atual) + metros concluídos (do período)
    // Realizado = metros concluídos (do período)
    return teares.map(tear => {
      // Ordens ativas atuais desta máquina
      const ordensDoTear = ordens.filter(o => o.maquinaId === tear.id);
      // Histórico já filtrado por período pela API
      const historicoDoTear = historicoConcluidas.filter(o => o.maquinaId === tear.id);

      const ordensPendentes = ordensDoTear.filter(o => o.status === 'EM PRODUÇÃO' || o.status === 'AGUARDANDO');
      const metrosPendentes = ordensPendentes.reduce((sum, o) => sum + (Number(o.metros) || 0), 0);
      const metrosConcluidos = historicoDoTear.filter(o => o.status !== 'CANCELADA').reduce((sum, o) => sum + (Number(o.metros) || 0), 0);
      const metrosTotal = metrosPendentes + metrosConcluidos;

      return {
        name: tear.nome ? tear.nome.substring(0, 8) : `M${String(tear.id).padStart(2, '0')}`,
        planejado: Math.round(metrosTotal),
        realizado: Math.round(metrosConcluidos)
      };
    });
  }, [ordens, historicoConcluidas, teares]);

  const machineStatus = useMemo(() => {
    return teares.map(tear => {
      const ordensDoTear = ordens.filter(o => o.maquinaId === tear.id);
      const ordemAtual = ordensDoTear.find(o => o.status === 'EM PRODUÇÃO');
      const emProducao = ordensDoTear.filter(o => o.status === 'EM PRODUÇÃO').length;
      const pausadas = ordensDoTear.filter(o => o.status === 'PAUSADO').length;
      const fila = ordensDoTear.filter(o => o.status === 'AGUARDANDO').length;
      
      let progressoAtual = 0;
      if (ordemAtual && ordemAtual.dataEntrada && ordemAtual.dataSaida) {
          const inicioOp = new Date(ordemAtual.dataEntrada).getTime();
          const fimOp = new Date(ordemAtual.dataSaida).getTime();
          const agora = new Date().getTime();
          if (agora >= fimOp) progressoAtual = 100;
          else if (agora > inicioOp) progressoAtual = Math.round(((agora - inicioOp) / (fimOp - inicioOp)) * 100);
      }

      let statusRaw = 'INATIVO';
      if (emProducao > 0) statusRaw = 'PRODUÇÃO';
      else if (pausadas > 0) statusRaw = 'MANUTENÇÃO';
      else if (fila > 0) statusRaw = 'AGUARDANDO';

      return {
        id: tear.id,
        nome: tear.nome || `MÁQUINA ${String(tear.id).padStart(2, '0')}`,
        status: statusRaw,
        product: ordemAtual ? `${ordemAtual.referencia}` : (ordensDoTear[0] ? 'Próximo da fila' : 'Ociosa'),
        progress: progressoAtual,
        op: ordemAtual ? ordemAtual.op : '',
        cliente: ordemAtual ? ordemAtual.cliente : '',
        bocas: tear.bocas || 0,
      };
    }).sort((a,b) => (a.status === 'PRODUÇÃO' ? -1 : 1));
  }, [ordens, teares]);

  // Agrupamento para ABA ORDENS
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

    const todasAtivas = stats.ordensAtivas;
    const listEmProducao = agruparPorOp(todasAtivas.filter(o => o.status === 'EM PRODUÇÃO'));
    const listAguardando = agruparPorOp(todasAtivas.filter(o => o.status === 'AGUARDANDO'));

    // Juntar ordens ativas e concluidas
    const todasOrdens = [...stats.ordensAtivas, ...stats.historicoFiltrado];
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

  // Busca nas Ordens Lote
  const ordensFiltradasPesquisa = useMemo(() => {
    const term = searchOrdens.toLowerCase();
    const matchSearch = (grupo: any) => {
      if (!term) return true;
      return (
        (grupo.cliente && String(grupo.cliente).toLowerCase().includes(term)) ||
        (grupo.op && String(grupo.op).toLowerCase().includes(term)) ||
        (grupo.referencia && String(grupo.referencia).toLowerCase().includes(term))
      );
    };
    
    return {
      emProducao: ordensDetalhes.emProducao.filter(matchSearch),
      aguardando: ordensDetalhes.aguardando.filter(matchSearch),
      concluidas: ordensDetalhes.concluidas.filter(matchSearch),
      canceladas: ordensDetalhes.canceladas.filter(matchSearch),
    };
  }, [ordensDetalhes, searchOrdens]);


  // Calculos para MONTAGEM
  const registrosConcluidos = useMemo(() => {
    let filtrado = todasMontagensDb.filter(m => m.status === 'CONCLUIDO');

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
    
    // Fallback locally 
    const hd = ordensMontagemHistoricoDb.length > 0 ? ordensMontagemHistoricoDb : historicoFallback;

    todasMontagensDb.filter(m => m.status === 'CONCLUIDO').forEach(reg => {
      if(!reg.operadorNome) return;
      
      const regEnd = reg.dataConclusao ? new Date(reg.dataConclusao).getTime() : 0;
      const bocas = hd.filter((om: any) => {
         if (Number(om.maquinaId) !== Number(reg.maquinaId)) return false;
         
         const targetStatuses = ['FINALIZADO', 'CONCLUÍDO', 'CONCLUIDO', 'EM MONTAGEM'];
         const isTargetStatus = typeof om.status === 'string' && targetStatuses.includes(om.status.toUpperCase());
         if (!isTargetStatus) return false;

         if (regEnd) {
           const omUpd = om.updatedAt ? new Date(om.updatedAt).getTime() : 0;
           const omDel = om.deletedAt ? new Date(om.deletedAt).getTime() : (om.ativo === false ? omUpd : 0);
           // Strict check: Only mouths updated at the exact moment the session was concluded
           if (Math.abs(omUpd - regEnd) <= 5000 || Math.abs(omDel - regEnd) <= 5000) return true;
           return false;
         }
         return true;
      });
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
  }, [todasMontagensDb, ordensMontagemHistoricoDb, historicoFallback]);

  // Fetch all montagens in case the proxy failed!
  const ordensMontagemHistoricoDbFinal = ordensMontagemHistoricoDb.length > 0 ? ordensMontagemHistoricoDb : historicoFallback;

  const fmtData = (dt: any) => {
    if (!dt) return '-';
    try {
      const d = new Date(dt);
      if (isNaN(d.getTime())) return dt;
      return format(d, 'dd/MM/yyyy');
    } catch { return dt; }
  };

  return (
    <DashboardLayout>
      <div className="flex flex-col gap-6 pb-12 text-zinc-100 max-w-[1600px] mx-auto font-sans">
        
        {/* HEADER PRINCIPAL */}
        <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4">
          <div>
            <h1 className="text-3xl lg:text-4xl font-semibold tracking-tight text-white mb-2">Métricas Operacionais</h1>
            <p className="text-sm lg:text-base text-zinc-400 uppercase font-medium">Status em Tempo Real do Parque Industrial</p>
          </div>
          
          <div className="flex flex-wrap gap-4 items-center">
            <Select value={maquinaFiltro} onValueChange={setMaquinaFiltro}>
              <SelectTrigger className="w-[200px] bg-zinc-950/50 border-zinc-800 rounded-sm h-10 text-sm font-medium">
                <SelectValue placeholder="Todas as Máquinas" />
              </SelectTrigger>
              <SelectContent className="bg-zinc-950 border-zinc-800 rounded-sm text-sm">
                <SelectItem value="todas">TODAS AS MÁQUINAS</SelectItem>
                {teares.map(tear => (
                  <SelectItem key={tear.id} value={String(tear.id)}>
                    {(tear.nome || `MÁQUINA ${tear.id}`).toUpperCase()}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={periodoRaw} onValueChange={setPeriodoRaw}>
              <SelectTrigger className="w-[160px] bg-zinc-950/50 border-zinc-800 rounded-sm h-10 text-sm font-medium">
                <SelectValue placeholder="Período" />
              </SelectTrigger>
              <SelectContent className="bg-zinc-950 border-zinc-800 rounded-sm text-sm">
                <SelectItem value="hoje">HOJE</SelectItem>
                <SelectItem value="semana">ESTA SEMANA</SelectItem>
                <SelectItem value="mes">ESTE MÊS</SelectItem>
                <SelectItem value="ano">ESTE ANO</SelectItem>
                <SelectItem value="mes_passado">MÊS ANTERIOR</SelectItem>
                <SelectItem value="tudo">TODO PERÍODO</SelectItem>
                <SelectItem value="customizado">PERSONALIZADO</SelectItem>
              </SelectContent>
            </Select>

            {periodoRaw === 'customizado' && (
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="h-10 border-zinc-800 bg-zinc-950/50 hover:bg-zinc-900 rounded-sm px-4 text-sm font-medium text-zinc-300">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {dateRange?.from ? (
                      dateRange.to ? `${format(dateRange.from, "dd/MM")} - ${format(dateRange.to, "dd/MM")}` : format(dateRange.from, "dd/MM")
                    ) : "SELECIONAR DATA"}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 bg-zinc-950 border-zinc-800 rounded-sm" align="end">
                  <CalendarUI
                    initialFocus mode="range" selected={dateRange} onSelect={setDateRange} numberOfMonths={2}
                    className="p-3 bg-zinc-950 text-white" locale={ptBR}
                  />
                </PopoverContent>
              </Popover>
            )}
          </div>
        </div>

        {/* NAVEGAÇÃO DE TABS (Mantendo Executivo) */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b border-zinc-800 pb-1 mt-4">
          <div className="flex gap-2">
            <Button variant="ghost" className={`rounded-sm text-sm font-semibold h-10 px-5 uppercase transition-all duration-200 ${activeTab === 'geral' ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'}`} onClick={() => setActiveTab('geral')}>Operação Conjunta</Button>
            <Button variant="ghost" className={`rounded-sm text-sm font-semibold h-10 px-5 uppercase transition-all duration-200 ${activeTab === 'ordens' ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'}`} onClick={() => setActiveTab('ordens')}>Ordens Lote</Button>
            <Button variant="ghost" className={`rounded-sm text-sm font-semibold h-10 px-5 uppercase transition-all duration-200 ${activeTab === 'montagem' ? 'bg-zinc-100 text-zinc-950' : 'text-zinc-400 hover:text-zinc-200 hover:bg-zinc-900'}`} onClick={() => setActiveTab('montagem')}>Gestão Setorial</Button>
          </div>
          {activeTab === 'ordens' && (
            <div className="w-full sm:w-[300px] relative">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-500">
                <svg width="15" height="15" viewBox="0 0 15 15" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M10 6.5C10 8.433 8.433 10 6.5 10C4.567 10 3 8.433 3 6.5C3 4.567 4.567 3 6.5 3C8.433 3 10 4.567 10 6.5ZM9.30884 10.0159C8.53901 10.6318 7.56251 11 6.5 11C4.01472 11 2 8.98528 2 6.5C2 4.01472 4.01472 2 6.5 2C8.98528 2 11 4.01472 11 6.5C11 7.56251 10.6318 8.53901 10.0159 9.30884L12.8536 12.1464C13.0488 12.3417 13.0488 12.6583 12.8536 12.8536C12.6583 13.0488 12.3417 13.0488 12.1464 12.8536L9.30884 10.0159Z" fill="currentColor" fillRule="evenodd" clipRule="evenodd"></path></svg>
              </span>
              <input
                type="text"
                placeholder="Pesquisar Cliente, OP ou Ref..."
                value={searchOrdens}
                onChange={(e) => setSearchOrdens(e.target.value)}
                className="w-full h-10 pl-9 pr-3 bg-zinc-950/80 border border-zinc-800 rounded-sm text-sm text-zinc-300 placeholder:text-zinc-600 focus:outline-none focus:border-zinc-500 transition-colors"
              />
            </div>
          )}
        </div>

        {/* =========================================
            ABA GERAL (MONITORAMENTO)
        ========================================= */}
        {activeTab === 'geral' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mt-2">
            
            {/* KPI OVERVIEW */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              <Card className="bg-zinc-950/40 border-zinc-800/80 rounded-sm shadow-none">
                <CardContent className="p-8">
                  <p className="text-sm font-medium uppercase tracking-wide text-zinc-400 mb-6">{labelAcumulado}</p>
                  <div className="flex items-baseline gap-2 mb-8">
                    <span className="text-6xl font-bold tracking-tighter text-white">
                      {Math.round(stats.totalMetros).toLocaleString('pt-BR')}
                    </span>
                    <span className="text-xl font-medium text-zinc-500">mts</span>
                  </div>

                  <div className="space-y-6">
                    <div className="flex justify-between items-end border-b border-zinc-800 pb-3">
                       <div>
                         <p className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">Ordens Finalizadas</p>
                         <p className="text-xl font-bold text-zinc-100 mt-1">{stats.concluidas} <span className="text-sm font-medium text-zinc-500">/ {stats.total} total</span></p>
                       </div>
                       <div className="text-right">
                         <span className={`text-base font-bold px-3 py-1 rounded-sm ${stats.taxaEntrega >= 80 ? 'text-emerald-500 bg-emerald-500/10' : stats.taxaEntrega >= 50 ? 'text-amber-500 bg-amber-500/10' : 'text-red-500 bg-red-500/10'}`}>{stats.taxaEntrega}%</span>
                       </div>
                    </div>

                    <div className="flex justify-between items-end border-b border-zinc-800 pb-3">
                       <div>
                         <p className="text-xs font-semibold text-zinc-500 uppercase tracking-widest">No Prazo Ideal</p>
                         <p className="text-xl font-bold text-zinc-100 mt-1">{stats.concluidasNoPrazo} <span className="text-sm font-medium text-zinc-500">entregas exatas</span></p>
                         <p className="text-[11px] font-bold text-red-500/80 mt-1 uppercase tracking-widest">{stats.concluidasAtrasadas} com atraso</p>
                       </div>
                       <div className="text-right">
                         <span className={`text-base font-bold px-3 py-1 rounded-sm ${stats.taxaPontualidade >= 80 ? 'text-emerald-500 bg-emerald-500/10' : stats.taxaPontualidade >= 50 ? 'text-amber-500 bg-amber-500/10' : 'text-red-500 bg-red-500/10'}`}>{stats.taxaPontualidade}%</span>
                       </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-3 mt-8">
                     <div className="bg-emerald-500/5 p-3 rounded-sm border border-emerald-500/20">
                        <p className="text-[10px] xl:text-[11px] font-bold text-emerald-500/80 uppercase tracking-wide mb-1.5 truncate" title="Em Produção">Em Produção</p>
                        <p className="text-xl font-bold text-emerald-400">{stats.emProducao}</p>
                     </div>
                     <div className="bg-blue-500/5 p-3 rounded-sm border border-blue-500/20">
                        <p className="text-[10px] xl:text-[11px] font-bold text-blue-500/80 uppercase tracking-wide mb-1.5 truncate" title="Aguardando">Aguardando</p>
                        <p className="text-xl font-bold text-blue-400">{stats.aguardando}</p>
                     </div>
                     <div className="bg-red-500/5 p-3 rounded-sm border border-red-500/20">
                        <p className="text-[10px] xl:text-[11px] font-bold text-red-500/80 uppercase tracking-wide mb-1.5 truncate" title="Canceladas">Canceladas</p>
                        <p className="text-xl font-bold text-red-400">{stats.canceladas}</p>
                     </div>
                  </div>
                </CardContent>
              </Card>

              {/* GRÁFICO TIPO BLOOMBERG */}
              <Card className="bg-zinc-950/40 border-zinc-800/80 rounded-sm shadow-none flex-1">
                <CardHeader className="p-6 pb-0">
                  <CardTitle className="text-xs font-semibold uppercase tracking-widest text-zinc-400">Distribuição por Máquina (Metros)</CardTitle>
                </CardHeader>
                <CardContent className="p-0 pt-6 h-[280px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={productionData.filter(d => d.planejado > 0 || d.realizado > 0)} margin={{ top: 10, right: 15, left: 5, bottom: 5 }}>
                      <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#a1a1aa', fontWeight: 600 }} interval={0} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: '#71717a' }} />
                      <Tooltip cursor={{ fill: '#27272a' }} contentStyle={{ backgroundColor: '#09090b', border: '1px solid #27272a', borderRadius: '4px', fontSize: '13px' }} formatter={(value: any, name: string) => [Number(value).toLocaleString('pt-BR') + ' m', name === 'planejado' ? 'Planejado' : 'Realizado']} />
                      <Bar dataKey="planejado" fill="#3f3f46" barSize={14} radius={[2, 2, 0, 0]} name="Planejado" />
                      <Bar dataKey="realizado" fill="#e4e4e7" barSize={14} radius={[2, 2, 0, 0]} name="Realizado" />
                    </ComposedChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* MACHINES GRID */}
            <div className="lg:col-span-8">
              <div className="flex justify-between items-end mb-5 px-1">
                <h3 className="text-sm font-semibold uppercase tracking-wide text-zinc-300">Hub Analítico de Máquinas</h3>
                <span className="text-xs font-medium text-zinc-500">{teares.length} unidades na base de dados</span>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 h-[780px] overflow-y-auto pr-3 custom-scrollbar">
                {machineStatus.map(m => (
                  <div key={m.id} className="bg-zinc-950/60 border border-zinc-800/80 p-5 rounded-sm flex flex-col justify-between group hover:border-zinc-700 transition-colors">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="font-bold text-base text-zinc-100 tracking-tight">{m.nome}</h4>
                        <div className="flex items-center gap-2 mt-1.5">
                          <span className={`w-2 h-2 rounded-full ${m.status === 'PRODUÇÃO' ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : m.status === 'MANUTENÇÃO' ? 'bg-red-500 shadow-[0_0_8px_rgba(239,68,68,0.5)]' : m.status === 'AGUARDANDO' ? 'bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]' : 'bg-zinc-600'}`}></span>
                          <span className={`text-xs font-bold tracking-wider uppercase ${m.status === 'PRODUÇÃO' ? 'text-emerald-500' : m.status === 'MANUTENÇÃO' ? 'text-red-500' : m.status === 'AGUARDANDO' ? 'text-blue-500' : 'text-zinc-500'}`}>{m.status}</span>
                        </div>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-semibold text-zinc-500 uppercase tracking-wider mb-1">Progresso</p>
                        <p className="text-base font-bold text-zinc-200">{m.progress}%</p>
                      </div>
                    </div>

                    <div className="bg-[#09090b] p-4 border border-zinc-800/50 rounded-sm mb-5 min-h-[76px] flex flex-col justify-center">
                      <div className="flex justify-between items-start">
                        <div className="mr-3">
                           <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mb-1.5">Operação Atual</p>
                           <p className="text-sm font-semibold text-zinc-300 truncate max-w-[180px]">{m.product}</p>
                        </div>
                        {m.op && (
                          <div className="text-right shrink-0">
                           <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mb-1.5">OP Code</p>
                           <p className="text-xs font-semibold text-zinc-300 bg-zinc-900 border border-zinc-800 px-2 py-0.5 rounded-sm inline-block">{m.op}</p>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="h-1.5 bg-zinc-900 rounded-sm overflow-hidden w-full">
                      <div className={`h-full ${m.status === 'PRODUÇÃO' ? 'bg-emerald-500' : m.status === 'MANUTENÇÃO' ? 'bg-red-500' : m.status === 'AGUARDANDO' ? 'bg-blue-500' : 'bg-zinc-700'}`} style={{ width: `${m.progress}%`, transition: 'width 1s ease-in-out' }}></div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* =========================================
            ABA ORDENS (LOTE) - Executive Styling
        ========================================= */}
        {activeTab === 'ordens' && (
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mt-4">
            
            {/* COLUNA: EM PRODUÇÃO */}
            <div className="bg-zinc-950/60 rounded-sm border border-zinc-800/80 p-5 flex flex-col h-[750px]">
              <div className="flex justify-between items-center mb-5 border-b border-white/20 pb-3">
                <h3 className="text-white font-semibold text-sm uppercase tracking-wide flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-white"></span>
                  Em Produção
                </h3>
                <span className="bg-white/10 px-2.5 py-1 rounded-sm text-xs font-bold text-white/80">{ordensFiltradasPesquisa.emProducao.length}</span>
              </div>
              <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                {ordensFiltradasPesquisa.emProducao.map(grupo => (
                  <Dialog key={`prod-${grupo.op}`}>
                    <DialogTrigger asChild>
                      <div className="bg-white/5 border border-white/10 rounded-sm p-4 hover:border-white/30 transition-colors cursor-pointer flex flex-col gap-2">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-sm text-zinc-100 truncate w-2/3" title={grupo.cliente}>{grupo.cliente || 'Sem Cliente'}</span>
                          <span className="font-semibold text-xs text-zinc-500 bg-zinc-900 px-1.5 py-0.5 rounded-sm">{grupo.op}</span>
                        </div>
                        <div className="text-xs text-zinc-400 truncate mt-1">Ref: {grupo.referencia}</div>
                        <div className="flex justify-between items-center mt-3 pt-3 border-t border-zinc-900/50">
                           <span className="text-[11px] font-medium text-zinc-500 uppercase">Teares: {grupo.tearesAlocados.size}</span>
                           <span className="text-[11px] font-medium text-emerald-500/80 uppercase">Bocas: {grupo.bocasUtilizadas.size}</span>
                        </div>
                      </div>
                    </DialogTrigger>
                    {/* Reutilizando Dialog Template padrão Executivo */}
                    <OrderDialogTemplate grupo={grupo} teares={teares} status="PRODUÇÃO" />
                  </Dialog>
                ))}
                {ordensFiltradasPesquisa.emProducao.length === 0 && <p className="text-zinc-600 text-sm py-4 text-center">Nenhuma Ordem</p>}
              </div>
            </div>

            {/* COLUNA: AGUARDANDO */}
            <div className="bg-zinc-950/60 rounded-sm border border-zinc-800/80 p-5 flex flex-col h-[750px]">
              <div className="flex justify-between items-center mb-5 border-b border-blue-500/20 pb-3">
                <h3 className="text-blue-400 font-semibold text-sm uppercase tracking-wide flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                  Aguardando
                </h3>
                <span className="bg-blue-500/10 px-2.5 py-1 rounded-sm text-xs font-bold text-blue-400">{ordensFiltradasPesquisa.aguardando.length}</span>
              </div>
              <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                {ordensFiltradasPesquisa.aguardando.map(grupo => (
                  <Dialog key={`wait-${grupo.op}`}>
                    <DialogTrigger asChild>
                      <div className="bg-blue-500/5 border border-blue-500/20 rounded-sm p-4 hover:border-blue-500/50 transition-colors cursor-pointer flex flex-col gap-2">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-sm text-zinc-100 truncate w-2/3" title={grupo.cliente}>{grupo.cliente || 'Sem Cliente'}</span>
                          <span className="font-semibold text-xs text-zinc-500 bg-zinc-900 px-1.5 py-0.5 rounded-sm">{grupo.op}</span>
                        </div>
                        <div className="text-xs text-zinc-400 truncate mt-1">Ref: {grupo.referencia}</div>
                        <div className="flex justify-between items-center mt-3 pt-3 border-t border-zinc-900/50">
                           <span className="text-[11px] font-medium text-zinc-500 uppercase">Teares: {grupo.tearesAlocados.size}</span>
                           <span className="text-[11px] font-medium text-amber-500/80 uppercase">Bocas: {grupo.bocasUtilizadas.size}</span>
                        </div>
                      </div>
                    </DialogTrigger>
                    <OrderDialogTemplate grupo={grupo} teares={teares} status="AGUARDANDO" />
                  </Dialog>
                ))}
                {ordensFiltradasPesquisa.aguardando.length === 0 && <p className="text-zinc-600 text-sm py-4 text-center">Nenhuma Ordem</p>}
              </div>
            </div>

            {/* COLUNA: CONCLUÍDAS */}
            <div className="bg-zinc-950/60 rounded-sm border border-zinc-800/80 p-5 flex flex-col h-[750px] opacity-90">
              <div className="flex justify-between items-center mb-5 border-b border-emerald-500/20 pb-3">
                <h3 className="text-emerald-400 font-semibold text-sm uppercase tracking-wide flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                  Concluídas
                </h3>
                <span className="bg-emerald-500/10 px-2.5 py-1 rounded-sm text-xs font-bold text-emerald-400">{ordensFiltradasPesquisa.concluidas.length}</span>
              </div>
              <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                {ordensFiltradasPesquisa.concluidas.map(grupo => (
                  <Dialog key={`conc-${grupo.op}`}>
                    <DialogTrigger asChild>
                      <div className="bg-emerald-500/5 border border-emerald-500/20 rounded-sm p-4 hover:border-emerald-500/50 transition-colors cursor-pointer flex flex-col gap-2">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-sm text-zinc-300 truncate w-2/3" title={grupo.cliente}>{grupo.cliente || 'Sem Cliente'}</span>
                          <span className="font-semibold text-xs text-zinc-500 bg-zinc-900 px-1.5 py-0.5 rounded-sm">{grupo.op}</span>
                        </div>
                        <div className="text-xs text-zinc-500 truncate mt-1">Ref: {grupo.referencia}</div>
                        <div className="flex justify-between items-center mt-3 pt-3 border-t border-zinc-900/50">
                           <span className="text-[11px] font-medium text-zinc-500 uppercase">{grupo.metrosTotais} metros</span>
                           <span className="text-[11px] font-medium text-zinc-400 uppercase">Teares: {grupo.tearesAlocados.size}</span>
                        </div>
                      </div>
                    </DialogTrigger>
                    <OrderDialogTemplate grupo={grupo} teares={teares} status="CONCLUÍDO" />
                  </Dialog>
                ))}
                {ordensFiltradasPesquisa.concluidas.length === 0 && <p className="text-zinc-600 text-sm py-4 text-center">Nenhuma Ordem</p>}
              </div>
            </div>

            {/* COLUNA: CANCELADAS */}
            <div className="bg-zinc-950/60 rounded-sm border border-zinc-800/80 p-5 flex flex-col h-[750px] opacity-70 hover:opacity-100 transition-opacity">
              <div className="flex justify-between items-center mb-5 border-b border-red-500/20 pb-3">
                <h3 className="text-red-400 font-semibold text-sm uppercase tracking-wide flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-red-500"></span>
                  Canceladas
                </h3>
                <span className="bg-red-500/10 px-2.5 py-1 rounded-sm text-xs font-bold text-red-500">{ordensFiltradasPesquisa.canceladas.length}</span>
              </div>
              <div className="flex-1 overflow-y-auto space-y-3 pr-2 custom-scrollbar">
                {ordensFiltradasPesquisa.canceladas.map(grupo => (
                  <Dialog key={`canc-${grupo.op}`}>
                    <DialogTrigger asChild>
                      <div className="bg-red-500/5 border border-red-500/20 rounded-sm p-4 hover:border-red-500/50 transition-colors cursor-pointer flex flex-col gap-2">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-sm text-zinc-400 truncate w-2/3" title={grupo.cliente}>{grupo.cliente || 'Sem Cliente'}</span>
                          <span className="font-semibold text-xs text-zinc-600 bg-zinc-900 px-1.5 py-0.5 rounded-sm">{grupo.op}</span>
                        </div>
                        <div className="text-xs text-zinc-600 truncate mt-1">Ref: {grupo.referencia}</div>
                      </div>
                    </DialogTrigger>
                    <OrderDialogTemplate grupo={grupo} teares={teares} status="CANCELADA" />
                  </Dialog>
                ))}
                {ordensFiltradasPesquisa.canceladas.length === 0 && <p className="text-zinc-600 text-sm py-4 text-center">Nenhuma Ordem</p>}
              </div>
            </div>

          </div>
        )}

        {/* =========================================
            ABA MONTAGEM (Gestão Setorial)
        ========================================= */}
        {activeTab === 'montagem' && (
          <div className="mt-4 flex flex-col gap-6">
            
            {/* Filtros da Montagem */}
            <div className="bg-zinc-950/40 border border-zinc-800/80 rounded-sm p-5 flex flex-wrap justify-between items-center gap-4">
              <div className="flex flex-col">
                 <h2 className="text-lg font-semibold text-zinc-100 tracking-tight">Gestão Setorial (Montagem)</h2>
                 <p className="text-sm text-zinc-500 mt-1">{registrosConcluidos.length} sessões de maquinário registradas</p>
              </div>

              <div className="flex items-center gap-3">
                 <Select value={montadorFiltro} onValueChange={setMontadorFiltro}>
                    <SelectTrigger className="w-[200px] h-10 text-sm bg-zinc-950 border-zinc-800 rounded-sm text-zinc-300 font-medium">
                      <SelectValue placeholder="Todos os Montadores" />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-950 border-zinc-800 rounded-sm">
                      <SelectItem value="todos">TODOS OS MONTADORES</SelectItem>
                      {montadoresUnicos.map(m => <SelectItem key={m} value={m}>{m.toUpperCase()}</SelectItem>)}
                    </SelectContent>
                 </Select>
                 <Select value={periodoMontagem} onValueChange={setPeriodoMontagem}>
                    <SelectTrigger className="w-[160px] h-10 text-sm bg-zinc-950 border-zinc-800 rounded-sm text-zinc-300 font-medium">
                      <SelectValue placeholder="Período" />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-950 border-zinc-800 rounded-sm">
                      <SelectItem value="tudo">TODO PERÍODO</SelectItem>
                      <SelectItem value="hoje">HOJE</SelectItem>
                      <SelectItem value="semana">ESTA SEMANA</SelectItem>
                      <SelectItem value="mes">ESTE MÊS</SelectItem>
                    </SelectContent>
                 </Select>
              </div>
            </div>

            {/* Listagem Global de Montagens */}
            {registrosConcluidos.length === 0 ? (
               <div className="border border-dashed border-zinc-800 text-zinc-500 py-20 text-center rounded-sm bg-zinc-950/20">
                 Nenhum registro de montagem encontrado para estes filtros.
               </div>
            ) : (
               <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
                 {registrosConcluidos.map((reg, idx) => {
                    const segundos = reg.tempoDecorridoSegundos || 0;
                    const displayTotal = `${Math.floor(segundos / 3600).toString().padStart(2, '0')}:${Math.floor((segundos % 3600) / 60).toString().padStart(2, '0')}:${(segundos % 60).toString().padStart(2, '0')}`;
                    
                    const regEnd = reg.dataConclusao ? new Date(reg.dataConclusao).getTime() : 0;
                    const bocasMontadas = ordensMontagemHistoricoDbFinal.filter((om: any) => {
                       if (Number(om.maquinaId) !== Number(reg.maquinaId)) return false;
                       
                       const targetStatuses = ['FINALIZADO', 'CONCLUÍDO', 'CONCLUIDO', 'EM MONTAGEM'];
                       const isTargetStatus = typeof om.status === 'string' && targetStatuses.includes(om.status.toUpperCase());
                       if (!isTargetStatus) return false;

                       if (regEnd) {
                         const omUpd = om.updatedAt ? new Date(om.updatedAt).getTime() : 0;
                         const omDel = om.deletedAt ? new Date(om.deletedAt).getTime() : (om.ativo === false ? omUpd : 0);
                         const diffUpd = Math.abs(omUpd - regEnd);
                         const diffDel = Math.abs(omDel - regEnd);
                         // Strict check: Only mouths updated at the exact moment the session was concluded
                         if (diffUpd <= 5000 || diffDel <= 5000) return true;
                         return false;
                       }
                       return true;
                    });
                    const totalBocas = bocasMontadas.length || 1;
                    const secsBoca = Math.floor(segundos / totalBocas);
                    const mediaBoca = `${Math.floor(secsBoca / 3600).toString().padStart(2, '0')}:${Math.floor((secsBoca % 3600) / 60).toString().padStart(2, '0')}:${(secsBoca % 60).toString().padStart(2, '0')}`;

                    return (
                      <div key={idx} className="bg-zinc-950 border border-zinc-800/60 rounded-sm p-1.5 hover:border-zinc-700 hover:shadow-xl hover:shadow-black transition-all flex flex-col group relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-zinc-800 via-zinc-600 to-zinc-800 opacity-50 group-hover:opacity-100 transition-opacity"></div>
                        
                        <div className="p-4 flex flex-col flex-1">
                           <div className="flex justify-between items-start mb-6">
                             <div>
                               <h3 className="text-2xl font-bold tracking-tighter text-white">{reg.maquinaNome || `Máquina ${reg.maquinaId}`}</h3>
                               <p className="text-[10px] mt-1.5 text-zinc-400 font-semibold uppercase tracking-widest flex items-center gap-1.5">
                                 Operador: <span className="text-zinc-200">{reg.operadorNome}</span>
                               </p>
                             </div>
                             
                             <Button 
                               variant="ghost" 
                               size="icon" 
                               className="h-8 w-8 text-zinc-600 hover:text-red-400 hover:bg-zinc-900 rounded-sm shrink-0 transition-colors"
                               onClick={() => {
                                 if (confirm("Excluir este tracking de montagem permanentemente?")) {
                                   mutExcluirRegistro.mutate({ id: reg.id });
                                 }
                               }}
                             >
                               <Trash2 className="w-4 h-4" />
                             </Button>
                           </div>

                           <div className="flex gap-1 mb-6 rounded-sm bg-zinc-900/40 p-1 border border-zinc-800/50">
                             <div className="flex-1 bg-zinc-950 p-3 rounded-sm flex flex-col items-center justify-center">
                               <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">Tempo Total</p>
                               <p className="text-[22px] font-mono font-bold text-zinc-100">{displayTotal}</p>
                             </div>
                             <div className="w-[1px] bg-zinc-800/50 my-2"></div>
                             <div className="flex-1 bg-zinc-950 p-3 rounded-sm flex flex-col items-center justify-center">
                               <p className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5 flex items-center gap-1.5">Média p/ Boca</p>
                               <p className="text-[22px] font-mono font-bold text-emerald-400">{mediaBoca}</p>
                             </div>
                           </div>

                           <div className="flex justify-between items-center mb-6 px-2">
                             <div className="flex flex-col">
                               <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-1 flex items-center gap-1"><Clock className="w-3 h-3 text-blue-500/70" /> Início</span>
                               <span className="text-xs font-semibold text-zinc-300">{reg.createdAt ? format(new Date(reg.createdAt), "dd/MM • HH:mm") : "-"}</span>
                             </div>
                             <div className="flex-1 border-t border-dashed border-zinc-800 mx-4 opacity-50 block md:hidden xl:block"></div>
                             <div className="flex flex-col items-end">
                               <span className="text-[9px] font-bold text-zinc-500 uppercase tracking-widest mb-1 flex items-center gap-1"><CheckCircle className="w-3 h-3 text-emerald-500/70" /> Conclusão</span>
                               <span className="text-xs font-semibold text-zinc-300">{reg.dataConclusao || reg.updatedAt ? format(new Date(reg.dataConclusao || reg.updatedAt), "dd/MM • HH:mm") : "-"}</span>
                             </div>
                           </div>

                           <div className="mt-auto bg-[#09090b] border border-zinc-800/50 rounded-sm flex-col flex overflow-hidden">
                             <div className="bg-zinc-900/30 border-b border-zinc-800/50 px-3 py-2.5 flex justify-between items-center">
                               <p className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest">Detalhe da Operação</p>
                               <span className="text-[9px] font-bold text-zinc-300 bg-emerald-500/10 text-emerald-400/90 border border-emerald-500/20 px-2 py-0.5 rounded-sm">{bocasMontadas.length} BOCAS</span>
                             </div>
                             <div className="max-h-[140px] overflow-y-auto custom-scrollbar p-1">
                               {bocasMontadas.length === 0 ? (
                                 <div className="flex flex-col items-center justify-center py-6 text-zinc-600">
                                    <Box className="w-6 h-6 mb-2 opacity-30" />
                                    <p className="text-[10px] font-medium uppercase tracking-widest text-center">Nenhuma boca <br/>registrada nesta sessão</p>
                                 </div>
                               ) : (
                                 <div className="flex flex-col gap-1">
                                   {bocasMontadas.map((b: any) => (
                                     <div key={b.id} className="flex justify-between items-center bg-zinc-950 hover:bg-zinc-900/50 transition-colors p-2.5 rounded-sm">
                                       <div className="flex items-center gap-3">
                                         <div className="w-6 h-6 rounded-sm bg-zinc-900 flex items-center justify-center border border-zinc-800 shadow-inner">
                                           <span className="text-[10px] font-bold text-zinc-300">{b.boca || 1}</span>
                                         </div>
                                         <div className="flex flex-col">
                                           <span className="text-xs font-bold text-zinc-200">OP: {b.op}</span>
                                           <span className="text-[9px] text-zinc-500 font-medium truncate max-w-[120px] lg:max-w-[150px] uppercase tracking-wider mt-0.5" title={b.referencia || ''}>{b.referencia || 'SEM REF'}</span>
                                         </div>
                                       </div>
                                       <div className="text-right flex flex-col justify-end">
                                         <span className="text-xs font-bold text-emerald-400/80">{b.metros}m</span>
                                       </div>
                                     </div>
                                   ))}
                                 </div>
                               )}
                             </div>
                           </div>
                        </div>
                      </div>
                    );
                 })}
               </div>
            )}
          </div>
        )}

      </div>
    </DashboardLayout>
  );
}

// Subcomponente de uso interno para as modais da aba Ordens
function OrderDialogTemplate({ grupo, teares, status }: { grupo: any, teares: any[], status: string }) {
  const fmt = (dt: any) => dt ? format(new Date(dt), 'dd/MM/yyyy') : '-';
  
  return (
    <DialogContent className="sm:max-w-[600px] bg-[#0A0A0B] border-zinc-800 rounded-sm font-sans p-0 overflow-hidden">
      <DialogHeader className="p-6 pb-4 border-b border-zinc-800/80 bg-zinc-950/50">
        <DialogTitle className="text-xl font-semibold tracking-tight text-white flex justify-between items-center">
          Dossiê da Ordem
          <span className="text-xs font-bold bg-zinc-800 text-zinc-300 px-2 py-1 rounded-sm tracking-wider uppercase">{status}</span>
        </DialogTitle>
      </DialogHeader>
      
      <div className="p-6">
        <div className="grid grid-cols-2 gap-y-6 gap-x-4">
          <div>
             <p className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">Cliente</p>
             <p className="text-sm font-semibold text-zinc-200">{grupo.cliente || '-'}</p>
          </div>
          <div>
             <p className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">Referência do Produto</p>
             <p className="text-sm font-semibold text-zinc-200">{grupo.referencia || '-'}</p>
          </div>
          
          <div className="col-span-2 border-t border-zinc-800 pt-6"></div>

          <div>
             <p className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">Código OP</p>
             <p className="text-sm font-semibold text-zinc-100">{grupo.op}</p>
          </div>
          <div>
             <p className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">Metragem Acumulada</p>
             <p className="text-sm font-semibold text-zinc-100">{grupo.metrosTotais} metros</p>
          </div>

          <div>
             <p className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">Data de Entrada</p>
             <p className="text-sm font-semibold text-zinc-300">{fmt(grupo.dataEntrada)}</p>
          </div>
          <div>
             <p className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest mb-1.5">Previsão Entrega</p>
             <p className="text-sm font-semibold text-zinc-300">{fmt(grupo.dataEntrega)}</p>
          </div>
        </div>

        <div className="mt-8 border-t border-zinc-800 pt-6">
          <p className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest mb-4">Mapeamento de Produção ({grupo.ordensIndividuais.length} sessões ativas no lote)</p>
          <div className="max-h-[250px] overflow-y-auto space-y-3 pr-2 custom-scrollbar">
            {grupo.ordensIndividuais.map((o: any) => (
              <div key={o.id} className="bg-[#09090b] border border-zinc-800 rounded-sm p-4 flex justify-between items-center group hover:border-zinc-600 transition-colors">
                 <div>
                   <p className="text-sm font-bold text-zinc-200 group-hover:text-white transition-colors">{teares.find(t => t.id === o.maquinaId)?.nome || `Máquina ${o.maquinaId}`}</p>
                   <p className="text-xs font-semibold text-zinc-500 mt-1 uppercase">Boca de Lançamento: {o.numeroBoca || o.boca || '?'}</p>
                 </div>
                 <div className="text-right">
                   <p className="text-sm font-bold text-emerald-400/80">{o.metros} mts</p>
                   <p className="text-[10px] font-bold text-zinc-600 uppercase tracking-widest mt-1 bg-zinc-900 px-1.5 py-0.5 rounded-sm inline-block">{o.status}</p>
                 </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DialogContent>
  );
}
