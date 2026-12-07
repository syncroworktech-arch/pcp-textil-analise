import React, { useState, useEffect } from 'react';
import { useLocation } from 'wouter';
import { useOrdens } from '@/contexts/OrdensContext';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetDescription } from '@/components/ui/sheet';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Calendar as CalendarUI } from '@/components/ui/calendar';
import { Bell, BellRing, CalendarIcon, AlertTriangle, Info, Clock, CheckCircle2, PowerOff, Settings, Trash2, X, ArrowRight, Lightbulb, Sparkles } from 'lucide-react';
import { format, subDays, isSameDay, parseISO, startOfDay, endOfDay, differenceInMinutes } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { gerarAlertasPcp, resumoDoDia, type AlertaPcp, type NivelAlerta } from '@/lib/alertasPcp';

const CHAVE_DISPENSADOS = 'alertas-pcp-dispensados';
const CHAVE_RESUMO_VISTO = 'alertas-pcp-resumo-visto';
const CHAVE_ULTIMO_POPUP = 'notif_last_shown_ts';
const DURACAO_POPUP = 9000;

const ESTILO: Record<NivelAlerta, { rotulo: string; texto: string; caixa: string; faixa: string }> = {
  critico: { rotulo: 'Urgente', texto: 'text-rose-400', caixa: 'bg-rose-500/[0.07] border-rose-500/25', faixa: 'bg-rose-500' },
  atencao: { rotulo: 'Atenção', texto: 'text-amber-400', caixa: 'bg-amber-500/[0.06] border-amber-500/20', faixa: 'bg-amber-500' },
  info: { rotulo: 'Para saber', texto: 'text-sky-400', caixa: 'bg-sky-500/[0.05] border-sky-500/15', faixa: 'bg-sky-500' },
};

const diaBr = (iso?: string) => (iso || '').slice(0, 10).split('-').reverse().join('/') || 'N/A';
const hojeIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function IconeDoAlerta({ a, className }: { a: AlertaPcp; className?: string }) {
  if (a.tipo === 'TEAR_PARADO' || a.tipo === 'PARADAS_REPETIDAS') return <PowerOff className={className} />;
  if (a.tipo === 'TEAR_LIVRE' || a.tipo === 'SEM_DATA') return <Info className={className} />;
  if (a.nivel === 'critico') return <AlertTriangle className={className} />;
  return <Clock className={className} />;
}

export function NotificacoesBadge() {
  const { ordens } = useOrdens();
  const paradasQuery = trpc.paradas.listar.useQuery(undefined, { refetchInterval: 5000 });
  const maquinasQuery = trpc.maquinas.listar.useQuery();
  const paradas = paradasQuery.data ?? [];
  const maquinas = maquinasQuery.data ?? [];
  const [, navegar] = useLocation();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [aba, setAba] = useState('agora');
  const [, setSistemUpdateTrigger] = useState(0);
  const [resumoAberto, setResumoAberto] = useState(false);
  const [filterMode, setFilterMode] = useState('dia');
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [permissao, setPermissao] = useState<string>(() => (typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'));

  // Relógio: recalcula os alertas a cada minuto (tempo de parada, virada do dia)
  const [agora, setAgora] = useState(() => new Date());
  useEffect(() => {
    const iv = setInterval(() => setAgora(new Date()), 60000);
    return () => clearInterval(iv);
  }, []);

  const [dispensados, setDispensados] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem(CHAVE_DISPENSADOS) || '[]'); } catch { return []; }
  });
  const dispensar = (chave: string) => {
    setDispensados(prev => {
      const novo = [...prev.filter(c => c !== chave), chave].slice(-400);
      try { localStorage.setItem(CHAVE_DISPENSADOS, JSON.stringify(novo)); } catch { /* sem espaço: segue só na memória */ }
      return novo;
    });
  };

  // Histórico (aba antiga): itens ocultados continuam guardados na chave original
  const [dismissedNotifs, setDismissedNotifs] = useState<string[]>(() => {
    try { return JSON.parse(localStorage.getItem('dismissed-notifs') || '[]'); } catch { return []; }
  });
  const handleDismiss = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = [...dismissedNotifs, id];
    setDismissedNotifs(updated);
    try { localStorage.setItem('dismissed-notifs', JSON.stringify(updated)); } catch { /* ignora */ }
  };

  // ── ALERTAS INTELIGENTES ────────────────────────────────────────────────
  // Só calcula com teares e paradas carregados, para não avisar com nome ou situação errada
  const pronto = maquinasQuery.isSuccess && paradasQuery.isSuccess;
  const alertas = React.useMemo(
    () => (pronto ? gerarAlertasPcp(ordens as any[], paradas as any[], maquinas as any[], agora) : []),
    [pronto, ordens, paradas, maquinas, agora]
  );
  const visiveis = alertas.filter(a => !dispensados.includes(a.chave));
  const resumo = resumoDoDia(visiveis, agora);
  const paraAgir = visiveis.filter(a => a.nivel !== 'info');
  const criticos = visiveis.filter(a => a.nivel === 'critico');

  const abrirAlerta = (a: AlertaPcp) => {
    setSheetOpen(false);
    setResumoAberto(false);
    navegar(a.rota);
  };

  // ── Resumo do dia: abre uma vez por dia, se houver algo urgente ─────────
  useEffect(() => {
    if (!pronto || ordens.length === 0 || criticos.length === 0) return;
    const hoje = hojeIso(agora);
    if (localStorage.getItem(CHAVE_RESUMO_VISTO) === hoje) return;
    localStorage.setItem(CHAVE_RESUMO_VISTO, hoje);
    setResumoAberto(true);
  }, [pronto, ordens.length, criticos.length]);

  // Listener de toasts do sistema (alimenta o histórico)
  useEffect(() => {
    const forceUpdate = () => setSistemUpdateTrigger(p => p + 1);
    window.addEventListener('new-system-toast', forceUpdate);
    return () => window.removeEventListener('new-system-toast', forceUpdate);
  }, []);

  // ── Avisos que sobem no canto da tela ───────────────────────────────────
  const [popups, setPopups] = useState<AlertaPcp[]>([]);
  const [progresso, setProgresso] = useState<Record<string, number>>({});
  const chavesAnteriores = React.useRef<Set<string> | null>(null);

  const fecharPopup = React.useCallback((chave: string) => {
    setPopups(prev => prev.filter(p => p.chave !== chave));
    setProgresso(prev => { const n = { ...prev }; delete n[chave]; return n; });
  }, []);

  const mostrarPopups = React.useCallback((novos: AlertaPcp[]) => {
    if (novos.length === 0) return;
    setPopups(prev => [...novos.filter(n => !prev.some(p => p.chave === n.chave)), ...prev].slice(0, 3));
    novos.forEach(n => {
      setProgresso(prev => ({ ...prev, [n.chave]: 100 }));
      const inicio = Date.now();
      const iv = setInterval(() => {
        const pct = Math.max(0, 100 - ((Date.now() - inicio) / DURACAO_POPUP) * 100);
        setProgresso(prev => (n.chave in prev ? { ...prev, [n.chave]: pct } : prev));
        if (pct <= 0) clearInterval(iv);
      }, 100);
      setTimeout(() => fecharPopup(n.chave), DURACAO_POPUP);
    });
    sessionStorage.setItem(CHAVE_ULTIMO_POPUP, String(Date.now()));
    // Com o sistema em outra aba ou minimizado, avisa pela área de trabalho (se o PCP ativou)
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted' && document.hidden) {
      novos.filter(n => n.nivel === 'critico').slice(0, 2).forEach(n => {
        try { new Notification(`PCP OS: ${n.titulo}`, { body: n.mensagem, tag: n.id }); } catch { /* navegador não permite aqui */ }
      });
    }
  }, [fecharPopup]);

  useEffect(() => {
    if (!pronto) return;
    const atuais = paraAgir.map(a => a.chave);
    if (chavesAnteriores.current === null) {
      // Primeira carga: espera as ordens chegarem e só mostra se ficou 30 min sem ver avisos
      if (ordens.length === 0) return;
      chavesAnteriores.current = new Set(atuais);
      const ultimo = parseInt(sessionStorage.getItem(CHAVE_ULTIMO_POPUP) || '0', 10);
      if (ultimo > 0 && Date.now() - ultimo < 30 * 60 * 1000) return;
      mostrarPopups(criticos.slice(0, 3));
      return;
    }
    // Depois: só o que é novo (ou o que piorou, pois a chave muda com a gravidade)
    const novos = paraAgir.filter(a => !chavesAnteriores.current!.has(a.chave));
    chavesAnteriores.current = new Set(atuais);
    mostrarPopups(novos.slice(0, 3));
  }, [pronto, ordens.length, paraAgir.map(a => a.chave).join('§')]);

  const pedirPermissao = async () => {
    if (typeof Notification === 'undefined') return;
    try { setPermissao(await Notification.requestPermission()); } catch { /* ignora */ }
  };

  // ── HISTÓRICO (por data ou período) ─────────────────────────────────────
  const hoje = startOfDay(agora);
  const getHistorico = (mode: string, date: Date) => {
    const list: any[] = [];
    const searchDate = startOfDay(date);
    let startInt = searchDate;
    let endInt = endOfDay(searchDate);
    if (mode !== 'dia') {
      endInt = endOfDay(hoje);
      if (mode === '7d') startInt = startOfDay(subDays(hoje, 7));
      else if (mode === '15d') startInt = startOfDay(subDays(hoje, 15));
      else if (mode === '30d') startInt = startOfDay(subDays(hoje, 30));
      else if (mode === '90d') startInt = startOfDay(subDays(hoje, 90));
      else startInt = new Date(2000, 0, 1);
    }
    const nomeDoTear = (id?: number) => maquinas.find(m => m.id === id)?.nome || `Tear ${id ?? '?'}`;

    // Entregas com data dentro do período, agrupadas por OP
    const porOp = new Map<string, any>();
    ordens.forEach(o => {
      if (!o.dataEntrega || !(Number(o.metros) > 0)) return;
      if (o.maquinaId && !maquinas.some(m => m.id === o.maquinaId)) return;
      const g = porOp.get(String(o.op)) || { ...o, metros: 0, teares: new Set<string>() };
      g.metros += Number(o.metros) || 0;
      g.teares.add(nomeDoTear(o.maquinaId));
      porOp.set(String(o.op), g);
    });
    porOp.forEach(o => {
      const entrega = startOfDay(parseISO(String(o.dataEntrega).slice(0, 10)));
      if (isNaN(entrega.getTime()) || entrega < startInt || entrega > endInt) return;
      const encerrada = o.status === 'CONCLUÍDO' || o.status === 'FINALIZADO' || o.status === 'CANCELADA';
      const base = { knd: 'ORDEM', ordem: { ...o, onde: Array.from(o.teares).join(', ') }, ts: entrega.getTime() };
      if (encerrada) list.push({ ...base, id: o.id + '-concluido', tipo: 'OK', titulo: `Entrega de ${format(entrega, 'dd/MM/yy')}: ${o.status === 'CANCELADA' ? 'cancelada' : 'concluída'}`, cor: 'text-emerald-500', bg: 'bg-emerald-500/10 border-emerald-500/10' });
      else if (entrega < hoje) list.push({ ...base, id: o.id + '-atraso', tipo: 'ATRASO', titulo: `Entrega de ${format(entrega, 'dd/MM/yy')}: atrasada`, cor: 'text-red-500', bg: 'bg-red-500/10 border-red-500/10' });
      else list.push({ ...base, id: o.id + '-prevista', tipo: 'INFO', titulo: `Entrega de ${format(entrega, 'dd/MM/yy')}: em aberto`, cor: 'text-blue-500', bg: 'bg-blue-500/10 border-blue-500/10' });
    });

    // Paradas iniciadas no período
    paradas.forEach(p => {
      if (p.maquinaId && !maquinas.some(m => m.id === p.maquinaId)) return;
      const inicio = new Date(p.inicio);
      if (inicio < startInt || inicio > endInt) return;
      const aberta = !p.fim;
      const minutos = differenceInMinutes(p.fim ? new Date(p.fim) : agora, inicio);
      list.push({
        id: 'parada-' + p.id + (aberta ? '-active' : '-hist'), tipo: aberta ? 'PARADA_ATIVA' : 'PARADA_RESOLVIDA', knd: 'PARADA',
        titulo: aberta ? `Tear parado (${minutos} min)` : `Parada encerrada (${minutos} min)`,
        parada: { maquinaNome: nomeDoTear(p.maquinaId), motivo: p.motivo, inicioStr: format(inicio, "dd/MM 'às' HH:mm"), obs: p.observacoes || 'Sem observações' },
        cor: aberta ? 'text-red-500' : 'text-emerald-500',
        bg: aberta ? 'bg-red-500/10 border-red-500/15' : 'bg-emerald-500/10 border-emerald-500/15',
        ts: inicio.getTime(),
      });
    });

    // Mensagens do sistema
    try {
      const systemToasts = JSON.parse(localStorage.getItem('system-toasts-history') || '[]');
      systemToasts.forEach((st: any) => {
        const ts = new Date(st.ts);
        if (ts < startInt || ts > endInt) return;
        list.push({
          id: 'toast-' + st.id, tipo: st.type, knd: 'SISTEMA', titulo: `Sistema: ${st.type === 'SUCCESS' ? 'Sucesso' : st.type === 'ERROR' ? 'Erro' : 'Informação'}`,
          msgSistema: st.message, cor: st.type === 'ERROR' ? 'text-red-500' : st.type === 'SUCCESS' ? 'text-emerald-500' : 'text-blue-500',
          bg: st.type === 'ERROR' ? 'bg-red-500/10 border-red-500/10' : st.type === 'SUCCESS' ? 'bg-emerald-500/10 border-emerald-500/10' : 'bg-blue-500/10 border-blue-500/10',
          ts: st.ts,
        });
      });
    } catch { /* histórico corrompido: ignora */ }

    return list.filter(n => !dismissedNotifs.includes(n.id + '')).sort((a, b) => b.ts - a.ts);
  };
  const historico = sheetOpen && aba === 'historico' ? getHistorico(filterMode, selectedDate) : [];

  const CartaoDoAlerta = ({ a, compacto = false }: { a: AlertaPcp; compacto?: boolean }) => {
    const e = ESTILO[a.nivel];
    return (
      <div className={`relative overflow-hidden rounded-sm border ${e.caixa} group`}>
        <div className={`absolute left-0 top-0 h-full w-1 ${e.faixa}`} />
        <div className="p-4 pl-5">
          <div className="flex items-start gap-3">
            <IconeDoAlerta a={a} className={`h-4 w-4 mt-0.5 shrink-0 ${e.texto}`} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-[10px] font-bold uppercase tracking-widest ${e.texto}`}>{e.rotulo}</span>
                <p className="text-sm font-bold text-zinc-100">{a.titulo}</p>
              </div>
              <p className="text-[13px] text-zinc-300 mt-1 leading-relaxed">{a.mensagem}</p>
              <p className="text-[13px] text-zinc-400 mt-2 leading-relaxed flex gap-1.5">
                <Lightbulb className="h-3.5 w-3.5 mt-0.5 shrink-0 text-indigo-400" />
                <span><span className="font-semibold text-zinc-200">O que fazer:</span> {a.acao}</span>
              </p>
              {!compacto && a.observacoes.length > 0 && (
                <ul className="mt-2 space-y-1 border-l border-zinc-700 pl-3">
                  {a.observacoes.map((o, i) => <li key={i} className="text-xs text-zinc-500 leading-relaxed">Também: {o}</li>)}
                </ul>
              )}
              <div className="mt-3 flex items-center gap-2">
                <Button size="sm" variant="outline" className="h-7 px-2.5 text-xs bg-zinc-900 border-zinc-700 hover:bg-zinc-800 text-zinc-200" onClick={() => abrirAlerta(a)}>
                  {a.rota === '/paradas' ? 'Abrir paradas' : a.rota === '/nova-ordem' ? 'Programar ordem' : 'Abrir programação'} <ArrowRight className="h-3 w-3 ml-1" />
                </Button>
                {!compacto && (
                  <Button size="sm" variant="ghost" className="h-7 px-2.5 text-xs text-zinc-500 hover:text-zinc-200 hover:bg-zinc-800" onClick={() => dispensar(a.chave)} title="Some por hoje. Volta amanhã, ou antes se a situação piorar.">
                    Já vi
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <div className="relative flex items-center">
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="relative bg-zinc-900/50 backdrop-blur-md border-zinc-700/50 hover:bg-zinc-800 text-zinc-200" aria-label={`Alertas do PCP: ${paraAgir.length} para agir`}>
              {criticos.length > 0 ? <BellRing className="h-5 w-5" /> : <Bell className="h-5 w-5" />}
              {paraAgir.length > 0 && (
                <span className={`absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-bold text-white shadow-sm ring-2 ring-zinc-950 ${criticos.length > 0 ? 'bg-rose-500' : 'bg-amber-500'}`}>
                  {paraAgir.length > 9 ? '9+' : paraAgir.length}
                </span>
              )}
            </Button>
          </SheetTrigger>
        </div>
        <SheetContent className="w-full sm:max-w-md bg-zinc-950 border-zinc-800 p-0 flex flex-col print:hidden">
          <SheetHeader className="p-6 pb-4 border-b border-zinc-800 shrink-0 z-10 bg-zinc-950">
            <SheetTitle className="text-xl font-bold flex items-center gap-2 text-zinc-100">
              <Bell className="h-5 w-5 text-indigo-400" /> Alertas do PCP OS
            </SheetTitle>
            <SheetDescription className="text-zinc-500 text-xs">O que precisa da sua atenção agora, em ordem de importância.</SheetDescription>
          </SheetHeader>

          <Tabs value={aba} onValueChange={setAba} className="flex-1 flex flex-col min-h-0">
            <TabsList className="mx-4 mt-4 grid grid-cols-2 bg-zinc-900 border border-zinc-800 shrink-0">
              <TabsTrigger value="agora">Agora{paraAgir.length > 0 ? ` (${paraAgir.length})` : ''}</TabsTrigger>
              <TabsTrigger value="historico">Histórico</TabsTrigger>
            </TabsList>

            <TabsContent value="agora" className="flex-1 overflow-y-auto p-4 space-y-3 mt-0">
              {/* Resumo do momento */}
              <div className="rounded-sm border border-indigo-500/20 bg-indigo-500/[0.06] p-4">
                <p className="text-sm font-bold text-zinc-100 flex items-center gap-2"><Sparkles className="h-4 w-4 text-indigo-400" /> {resumo.saudacao}!</p>
                <p className="text-[13px] text-zinc-300 mt-1 leading-relaxed">{pronto ? resumo.frase : 'Carregando a situação da fábrica...'}</p>
                {resumo.comecePor && <p className="text-[13px] text-zinc-400 mt-2 leading-relaxed"><span className="font-semibold text-zinc-200">Comece por:</span> {resumo.comecePor}</p>}
              </div>

              {visiveis.length === 0 && pronto && (
                <div className="flex flex-col items-center justify-center h-40 text-zinc-500 space-y-3">
                  <CheckCircle2 className="h-10 w-10 opacity-20" />
                  <p className="text-sm">Nada pendente por aqui.</p>
                </div>
              )}

              {visiveis.map(a => <CartaoDoAlerta key={a.chave} a={a} />)}

              {alertas.length > visiveis.length && (
                <p className="text-xs text-zinc-600 text-center pt-1">
                  {alertas.length - visiveis.length} marcado(s) como "já vi".{' '}
                  <button className="underline hover:text-zinc-400" onClick={() => { setDispensados([]); localStorage.removeItem(CHAVE_DISPENSADOS); }}>Mostrar de novo</button>
                </p>
              )}

              {permissao === 'default' && (
                <div className="rounded-sm border border-zinc-800 bg-zinc-900/50 p-3 flex items-center justify-between gap-3">
                  <p className="text-xs text-zinc-400 leading-relaxed">Quer ser avisado dos casos urgentes mesmo com o PCP OS em outra aba?</p>
                  <Button size="sm" variant="outline" className="h-7 px-2.5 text-xs shrink-0 bg-zinc-900 border-zinc-700 hover:bg-zinc-800 text-zinc-200" onClick={pedirPermissao}>Ativar avisos</Button>
                </div>
              )}
              {permissao === 'denied' && (
                <p className="text-xs text-zinc-600 leading-relaxed">Os avisos na área de trabalho estão bloqueados neste navegador. Para ligar, libere as notificações deste site nas configurações do navegador.</p>
              )}
            </TabsContent>

            <TabsContent value="historico" className="flex-1 overflow-y-auto p-4 space-y-4 mt-0">
              <div className="flex flex-col items-start gap-2">
                <Select value={filterMode} onValueChange={setFilterMode}>
                  <SelectTrigger className="w-full bg-zinc-900 border-zinc-700 font-medium h-10">
                    <SelectValue placeholder="Selecione um período" />
                  </SelectTrigger>
                  <SelectContent className="bg-zinc-900 border-zinc-700">
                    <SelectItem value="dia">Dia específico (calendário)</SelectItem>
                    <SelectItem value="7d">Últimos 7 dias</SelectItem>
                    <SelectItem value="15d">Últimos 15 dias</SelectItem>
                    <SelectItem value="30d">Últimos 30 dias</SelectItem>
                    <SelectItem value="90d">Últimos 90 dias</SelectItem>
                    <SelectItem value="tudo">Todo o período</SelectItem>
                  </SelectContent>
                </Select>
                {filterMode === 'dia' && (
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start text-left font-normal bg-zinc-900 border-zinc-700 hover:bg-zinc-800">
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {format(selectedDate, "dd 'de' MMMM, yyyy", { locale: ptBR })}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 bg-zinc-900 border-zinc-800" align="start">
                      <CalendarUI mode="single" selected={selectedDate} onSelect={(d) => d && setSelectedDate(d)} initialFocus className="p-3 pointer-events-auto" />
                    </PopoverContent>
                  </Popover>
                )}
              </div>

              {historico.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-40 text-zinc-500 space-y-3">
                  <CheckCircle2 className="h-10 w-10 opacity-20" />
                  <p className="text-sm">Nenhum registro neste período.</p>
                </div>
              ) : (
                <div className="space-y-3 pb-12">
                  {historico.map((n, i) => (
                    <div key={n.id + '-' + i} className={`p-4 rounded-sm border ${n.bg} relative group`}>
                      <Button variant="ghost" size="icon" className="absolute top-2 right-2 h-7 w-7 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10" onClick={(e) => handleDismiss(n.id + '', e)} title="Ocultar do histórico">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                      <div className="flex items-start gap-3">
                        <div className={`mt-0.5 ${n.cor}`}>
                          {n.tipo === 'ATRASO' ? <AlertTriangle className="h-4 w-4" /> :
                           n.tipo === 'OK' ? <CheckCircle2 className="h-4 w-4" /> :
                           n.tipo === 'PARADA_ATIVA' ? <PowerOff className="h-4 w-4" /> :
                           n.tipo === 'PARADA_RESOLVIDA' ? <Settings className="h-4 w-4" /> :
                           <Info className="h-4 w-4" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className={`text-xs font-bold tracking-wide uppercase ${n.cor}`}>{n.titulo}</p>
                          {n.knd === 'ORDEM' && (
                            <p className="text-[13px] text-zinc-300 mt-1 leading-relaxed">
                              OP {n.ordem.op} · {n.ordem.cliente || 'sem cliente'} · {n.ordem.referencia || 'sem ref.'} · {n.ordem.metros} m · {n.ordem.onde} · prazo {diaBr(n.ordem.dataEntrega)}
                            </p>
                          )}
                          {n.knd === 'PARADA' && (
                            <p className="text-[13px] text-zinc-300 mt-1 leading-relaxed">
                              {n.parada.maquinaNome} · {n.parada.motivo} · início {n.parada.inicioStr}
                              <span className="block text-xs text-zinc-500 italic mt-0.5">{n.parada.obs}</span>
                            </p>
                          )}
                          {n.knd === 'SISTEMA' && (
                            <p className="text-[13px] text-zinc-300 mt-1 leading-relaxed">{n.msgSistema}<span className="block text-[10px] text-zinc-500 mt-0.5">{new Date(n.ts).toLocaleString('pt-BR')}</span></p>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </SheetContent>
      </Sheet>

      {/* ── Avisos no canto da tela ─────────────────────────────────────── */}
      {popups.length > 0 && (
        <div className="fixed bottom-24 right-6 flex flex-col-reverse gap-3 z-[9999] pointer-events-none print:hidden" style={{ maxWidth: '380px', width: '90vw' }} role="status" aria-live="polite">
          {popups.map((n) => {
            const e = ESTILO[n.nivel];
            return (
              <div key={n.chave} className="pointer-events-auto relative rounded-sm overflow-hidden border border-zinc-700/60 bg-zinc-950 shadow-lg animate-in slide-in-from-bottom-4 fade-in duration-300">
                <div className="absolute top-0 left-0 h-0.5 w-full bg-zinc-800">
                  <div className={`h-full ${e.faixa}`} style={{ width: `${progresso[n.chave] ?? 100}%` }} />
                </div>
                <div className="flex items-start gap-3 p-4 pt-5">
                  <IconeDoAlerta a={n} className={`w-4 h-4 mt-0.5 shrink-0 ${e.texto}`} />
                  <button className="flex-1 min-w-0 text-left" onClick={() => { fecharPopup(n.chave); abrirAlerta(n); }}>
                    <p className={`text-xs font-black uppercase tracking-wider mb-0.5 ${e.texto}`}>{n.titulo}</p>
                    <p className="text-[13px] text-zinc-200 leading-snug line-clamp-2">{n.mensagem}</p>
                    <p className="text-xs text-zinc-500 mt-1 leading-snug line-clamp-2">{n.acao}</p>
                  </button>
                  <button onClick={() => fecharPopup(n.chave)} aria-label="Fechar aviso" className="shrink-0 w-6 h-6 rounded-sm flex items-center justify-center text-zinc-500 hover:text-white hover:bg-zinc-700 transition-colors">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ── Resumo do dia (uma vez por dia, só se houver algo urgente) ──── */}
      <Dialog open={resumoAberto} onOpenChange={setResumoAberto}>
        <DialogContent className="alerta-deadline-tela sm:max-w-2xl bg-[#0f1115] border-zinc-800 rounded-sm">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold text-zinc-100 flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-indigo-400" /> {resumo.saudacao}! Prioridades de hoje
            </DialogTitle>
            <DialogDescription className="text-zinc-400 text-sm leading-relaxed">{resumo.frase}</DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[55vh] pr-2">
            <div className="space-y-3">
              {criticos.slice(0, 6).map(a => <CartaoDoAlerta key={a.chave} a={a} compacto />)}
              {criticos.length > 6 && <p className="text-xs text-zinc-500 text-center">E mais {criticos.length - 6} no sino de alertas.</p>}
            </div>
          </ScrollArea>
          <DialogFooter className="border-t border-zinc-800/60 pt-4 gap-2">
            <Button variant="outline" className="bg-zinc-900 border-zinc-700 hover:bg-zinc-800 text-zinc-200" onClick={() => { setResumoAberto(false); setAba('agora'); setSheetOpen(true); }}>Ver todos os alertas</Button>
            <Button onClick={() => setResumoAberto(false)} className="bg-indigo-600 hover:bg-indigo-700 text-white font-semibold">Entendido</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
