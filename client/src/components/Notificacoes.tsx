import React, { useState, useEffect } from 'react';
import { useOrdens } from '@/contexts/OrdensContext';
import { trpc } from '@/lib/trpc';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger, SheetDescription } from '@/components/ui/sheet';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Calendar as CalendarUI } from '@/components/ui/calendar';
import { Bell, CalendarIcon, AlertTriangle, Info, Clock, CheckCircle2, Box, Building2, PowerOff, Settings, Trash2, X } from 'lucide-react';
import { format, addDays, subDays, isSameDay, parseISO, startOfDay, endOfDay, differenceInMinutes } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export function NotificacoesBadge() {
  const { ordens } = useOrdens();
  const { data: paradas = [] } = trpc.paradas.listar.useQuery(undefined, { refetchInterval: 5000 });
  const { data: maquinas = [] } = trpc.maquinas.listar.useQuery();

  const [sheetOpen, setSheetOpen] = useState(false);
  const [sistemUpdateTrigger, setSistemUpdateTrigger] = useState(0);
  const [bigAlertOpen, setBigAlertOpen] = useState(false);
  const [filterMode, setFilterMode] = useState('dia'); // 'dia', '7d', '15d', '30d', '90d', 'tudo'
  const [selectedDate, setSelectedDate] = useState<Date>(new Date());
  const [bigAlertOrders, setBigAlertOrders] = useState<any[]>([]);
  const [dismissedNotifs, setDismissedNotifs] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('dismissed-notifs');
      return saved ? JSON.parse(saved) : [];
    }
    return [];
  });

  const handleDismiss = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const updated = [...dismissedNotifs, id];
    setDismissedNotifs(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('dismissed-notifs', JSON.stringify(updated));
    }
  };

  // Parse datas
  const ordensAgrupadas = React.useMemo(() => {
    const agrupadas = new Map<string, any>();
    ordens.forEach(o => {
      const key = o.op || o.id.toString();
      const b = { numero: o.numeroBoca, maquina: o.tearAtribuido || 'N/I' };
      if (!agrupadas.has(key)) {
        agrupadas.set(key, { ...o, metrosTotal: Number(o.metros) || 0, bocasEnvolvidas: [b] });
      } else {
        const g = agrupadas.get(key);
        g.metrosTotal += Number(o.metros) || 0;
        if (!g.bocasEnvolvidas.some((x: any) => x.numero === b.numero && x.maquina === b.maquina)) {
          g.bocasEnvolvidas.push(b);
        }
      }
    });

    return Array.from(agrupadas.values()).map(g => {
      const gObj = { ...g, metros: g.metrosTotal };
      // Agrupar bocas pela máquina para formatação luxuosa 
      const mapMaquinas = new Map<string, number[]>();
      g.bocasEnvolvidas.forEach((b: any) => {
        const mq = b.maquina?.replace('TEAR-', 'Tear ') || 'N/I';
        if (!mapMaquinas.has(mq)) mapMaquinas.set(mq, []);
        mapMaquinas.get(mq)!.push(Number(b.numero) || 0);
      });
      
      const textoBocas = Array.from(mapMaquinas.entries()).map(([mq, bocas]) => {
         const numsText = bocas.sort((a,b) => a-b).join(', ');
         const lbl = bocas.length > 1 ? 'Bocas' : 'Boca';
         return `${mq} (${lbl}: ${numsText})`;
      }).join(' • ');
      gObj.tearAtribuidoFormatado = textoBocas;
      return gObj;
    });
  }, [ordens]);

  const hoje = startOfDay(new Date());
  const amanha = addDays(hoje, 1);

  // Ordens Ativas e Reais (Filtra pendentes reais e agrupa por OP)
  const ordensAtivas = ordensAgrupadas.filter(o => {
    const isValida = o.status !== 'CONCLUÍDO' && o.status !== 'CANCELADA' && o.status !== 'FINALIZADO';
    const temMetros = o.metrosTotal && Number(o.metrosTotal) > 0;
    const maquinaValida = !o.maquinaId || maquinas.some(m => m.id === o.maquinaId);
    return isValida && temMetros && maquinaValida;
  });

  // Ordens a 1 dia da entrega (Entrega == Amanhã)
  const ordensEntregaAmanha = ordensAtivas.filter(o => {
    if (!o.dataEntrega) return false;
    try {
      const d = typeof o.dataEntrega === 'string' ? parseISO(o.dataEntrega) : new Date(o.dataEntrega);
      const entrega = startOfDay(d);
      return isSameDay(entrega, amanha);
    } catch (e) {
      return false;
    }
  });

  // Checagem pro Big Alert
  useEffect(() => {
    if (ordensEntregaAmanha.length > 0) {
      const alreadyNotified = sessionStorage.getItem('notified-due-tomorrow');
      if (!alreadyNotified) {
        setBigAlertOrders(ordensEntregaAmanha);
        setBigAlertOpen(true);
        sessionStorage.setItem('notified-due-tomorrow', 'true');
      }
    }
  }, [ordensEntregaAmanha]);

  // Listener de toasts do sistema
  useEffect(() => {
    const forceUpdate = () => setSistemUpdateTrigger(p => p + 1);
    window.addEventListener('new-system-toast', forceUpdate);
    return () => window.removeEventListener('new-system-toast', forceUpdate);
  }, []);

  // Função para derivar notificações da data ou período selecionado
  const getNotifications = (mode: string, date: Date) => {
    const list: any[] = [];
    const searchDate = startOfDay(date);
    let startInt = startOfDay(hoje);
    let endInt = endOfDay(hoje);

    if (mode === 'dia') {
      startInt = searchDate;
      endInt = endOfDay(searchDate);
    } else {
      endInt = endOfDay(hoje);
      if (mode === '7d') startInt = startOfDay(subDays(hoje, 7));
      else if (mode === '15d') startInt = startOfDay(subDays(hoje, 15));
      else if (mode === '30d') startInt = startOfDay(subDays(hoje, 30));
      else if (mode === '90d') startInt = startOfDay(subDays(hoje, 90));
      else if (mode === 'tudo') startInt = new Date(2000, 0, 1);
    }

    // 1. Notificações de ORDENS
    ordensAgrupadas.forEach(o => {
      if (!o.dataEntrega) return;
      if (!o.metros || Number(o.metros) <= 0) return;
      if (o.maquinaId && !maquinas.some(m => m.id === o.maquinaId)) return; // Exclui ordens de máquinas deletadas
      
      const d = typeof o.dataEntrega === 'string' ? parseISO(o.dataEntrega) : new Date(o.dataEntrega);
      const entrega = startOfDay(d);
      const isConcluido = o.status === 'CONCLUÍDO' || o.status === 'FINALIZADO' || o.status === 'CANCELADA';

      if (mode === 'dia') {
        if (isConcluido && searchDate > entrega) return;

        if (isSameDay(entrega, searchDate)) {
          list.push({ id: o.id + '-hoje', tipo: 'HOJE', knd: 'ORDEM', titulo: `Prazo de Entrega: Hoje!`, ordem: o, cor: 'text-rose-500', bg: 'bg-rose-500/10 border-rose-500/10', ts: entrega.getTime() });
        }
        const umDiaAntes = addDays(searchDate, 1);
        if (isSameDay(entrega, umDiaAntes)) {
          list.push({ id: o.id + '-1dia', tipo: '1_DIA', knd: 'ORDEM', titulo: `Atenção: Entrega amanhã`, ordem: o, cor: 'text-amber-500', bg: 'bg-amber-500/10 border-amber-500/10', ts: entrega.getTime() });
        }
        if (entrega < searchDate && !isConcluido) {
          list.push({ id: o.id + '-atraso', tipo: 'ATRASO', knd: 'ORDEM', titulo: `Ordem Atrasada`, ordem: o, cor: 'text-red-500', bg: 'bg-red-500/10 border-red-500/10', ts: entrega.getTime() });
        }
      } else {
        const isEntregaNoPeriodo = entrega >= startInt && entrega <= endInt;
        const isAtrasada = entrega < hoje && !isConcluido;
        
        if (isEntregaNoPeriodo) {
          if (isConcluido) {
             list.push({ id: o.id + '-concluido', tipo: 'OK', knd: 'ORDEM', titulo: `Concluída (${format(entrega, 'dd/MM/yy')})`, ordem: o, cor: 'text-emerald-500', bg: 'bg-emerald-500/10 border-emerald-500/10', ts: entrega.getTime() });
          } else if (entrega < hoje) {
             list.push({ id: o.id + '-atraso', tipo: 'ATRASO', knd: 'ORDEM', titulo: `Atrasada (${format(entrega, 'dd/MM/yy')})`, ordem: o, cor: 'text-red-500', bg: 'bg-red-500/10 border-red-500/10', ts: entrega.getTime() });
          } else if (isSameDay(entrega, hoje)) {
             list.push({ id: o.id + '-hoje', tipo: 'HOJE', knd: 'ORDEM', titulo: `Entrega Hoje!`, ordem: o, cor: 'text-rose-500', bg: 'bg-rose-500/10 border-rose-500/10', ts: entrega.getTime() });
          } else if (isSameDay(entrega, amanha)) {
             list.push({ id: o.id + '-1dia', tipo: '1_DIA', knd: 'ORDEM', titulo: `Atenção: Entrega amanhã`, ordem: o, cor: 'text-amber-500', bg: 'bg-amber-500/10 border-amber-500/10', ts: entrega.getTime() });
          } else {
             list.push({ id: o.id + '-prevista', tipo: 'INFO', knd: 'ORDEM', titulo: `Previsão: ${format(entrega, 'dd/MM/yy')}`, ordem: o, cor: 'text-blue-500', bg: 'bg-blue-500/10 border-blue-500/10', ts: entrega.getTime() });
          }
        } else if (isAtrasada) {
           list.push({ id: o.id + '-atraso-passado', tipo: 'ATRASO', knd: 'ORDEM', titulo: `Atrasada Antiga (${format(entrega, 'dd/MM/yy')})`, ordem: o, cor: 'text-red-500', bg: 'bg-red-500/10 border-red-500/10', ts: entrega.getTime() });
        }
      }
    });

    // 2. Notificações de PARADAS (OEE)
    paradas.forEach(p => {
      if (p.maquinaId && !maquinas.some(m => m.id === p.maquinaId)) return; // Exclui paradas de máquinas deletadas
      
      const inicio = startOfDay(new Date(p.inicio));
      const isOpen = !p.fim;
      const maquinaNome = maquinas.find(m => m.id === p.maquinaId)?.nome || `Máquina ${p.maquinaId}`;
      const timeStr = new Date(p.inicio).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
      let minutosPerdidos = differenceInMinutes(p.fim ? new Date(p.fim) : new Date(), new Date(p.inicio));

      if (mode === 'dia') {
        if (isSameDay(inicio, searchDate) || (isOpen && isSameDay(searchDate, hoje))) {
          list.push({
            id: 'parada-' + p.id + (isOpen ? '-active' : '-hist'),
            tipo: isOpen ? 'PARADA_ATIVA' : 'PARADA_RESOLVIDA',
            knd: 'PARADA',
            titulo: isOpen ? `Máquina Parada (${minutosPerdidos} min)` : `Produção Retomada (${minutosPerdidos} min de pausa)`,
            parada: { maquinaNome, motivo: p.motivo, inicioStr: timeStr, obs: p.observacoes || 'Sem observações' },
            cor: isOpen ? 'text-red-500' : 'text-emerald-500',
            bg: isOpen ? 'bg-red-500/10 border-red-500/15' : 'bg-emerald-500/10 border-emerald-500/15',
            ts: new Date(p.inicio).getTime()
          });
        }
      } else {
        const isInicioInPeriod = inicio >= startInt && inicio <= endInt;
        if (isInicioInPeriod || isOpen) {
          list.push({
            id: 'parada-' + p.id + (isOpen ? '-active' : '-hist'),
            tipo: isOpen ? 'PARADA_ATIVA' : 'PARADA_RESOLVIDA',
            knd: 'PARADA',
            titulo: isOpen ? `Máquina Parada (${minutosPerdidos} min)` : `Retomada em ${format(inicio, 'dd/MM')} (${minutosPerdidos} min de pausa)`,
            parada: { maquinaNome, motivo: p.motivo, inicioStr: timeStr, obs: p.observacoes || 'Sem observações' },
            cor: isOpen ? 'text-red-500' : 'text-emerald-500',
            bg: isOpen ? 'bg-red-500/10 border-red-500/15' : 'bg-emerald-500/10 border-emerald-500/15',
            ts: new Date(p.inicio).getTime()
          });
        }
      }
    });

    try {
      const systemToasts = JSON.parse(localStorage.getItem('system-toasts-history') || '[]');
      systemToasts.forEach((st: any) => {
        const ts = new Date(st.ts);
        const inScope = mode === 'dia' ? isSameDay(ts, searchDate) : (ts >= startInt && ts <= endInt);
        if (inScope) {
           list.push({
             id: 'toast-' + st.id, tipo: st.type, knd: 'SISTEMA', titulo: `Sistema: ${st.type === 'SUCCESS'? 'Sucesso' : st.type === 'ERROR' ? 'Erro' : 'Informação'}`, 
             msgSistema: st.message, cor: st.type === 'ERROR' ? 'text-red-500' : st.type === 'SUCCESS' ? 'text-emerald-500' : 'text-blue-500',
             bg: st.type === 'ERROR' ? 'bg-red-500/10 border-red-500/10' : st.type === 'SUCCESS' ? 'bg-emerald-500/10 border-emerald-500/10' : 'bg-blue-500/10 border-blue-500/10',
             ts: st.ts
           });
        }
      });
    } catch(e){}

    // Organizar cronologicamente (mais recentes e não resolvidas primeiro)
    return list.sort((a, b) => {
      if (a.tipo === 'ATRASO' && b.tipo !== 'ATRASO') return -1;
      if (a.tipo !== 'ATRASO' && b.tipo === 'ATRASO') return 1;
      if (a.tipo === 'PARADA_ATIVA' && b.tipo !== 'PARADA_ATIVA') return -1;
      if (a.tipo !== 'PARADA_ATIVA' && b.tipo === 'PARADA_ATIVA') return 1;
      return b.ts - a.ts;
    });
  };

  const [popupNotifs, setPopupNotifs] = useState<any[]>([]);
  const [popupProgress, setPopupProgress] = useState<Record<string, number>>({});
  const prevIdsRef = React.useRef<Set<string>>(new Set());
  const shownOnLoadRef = React.useRef(false);
  const POPUP_DURATION = 6000;
  // Só mostra popups ao carregar se o usuário ficou ≥30 min fora
  const POPUP_COOLDOWN_MS = 30 * 60 * 1000;
  const POPUP_TS_KEY = 'notif_last_shown_ts';

  const removePopup = React.useCallback((id: string) => {
    setPopupNotifs(prev => prev.filter(p => p.id !== id));
    setPopupProgress(prev => { const n = { ...prev }; delete n[id]; return n; });
  }, []);

  const addPopups = React.useCallback((notifs: any[]) => {
    if (notifs.length === 0) return;
    setPopupNotifs(prev => {
      const adding = notifs.filter(n => !prev.some(p => p.id === n.id));
      return [...adding, ...prev].slice(0, 3);
    });
    notifs.forEach(n => {
      setPopupProgress(prev => ({ ...prev, [n.id]: 100 }));
      const start = Date.now();
      const iv = setInterval(() => {
        const pct = Math.max(0, 100 - ((Date.now() - start) / POPUP_DURATION) * 100);
        setPopupProgress(prev => ({ ...prev, [n.id]: pct }));
        if (pct <= 0) clearInterval(iv);
      }, 50);
      setTimeout(() => removePopup(n.id), POPUP_DURATION);
    });
    // Registra momento em que os popups foram exibidos
    sessionStorage.setItem(POPUP_TS_KEY, String(Date.now()));
  }, [removePopup]);

  // Exibe notificações críticas somente na primeira carga E se ficou ≥30 min fora
  useEffect(() => {
    if (shownOnLoadRef.current || ordens.length === 0) return;
    shownOnLoadRef.current = true;

    const lastShown = parseInt(sessionStorage.getItem(POPUP_TS_KEY) || '0', 10);
    const minutesAway = (Date.now() - lastShown) / 1000 / 60;

    // Se a última exibição foi há menos de 30 min, não mostra novamente
    if (lastShown > 0 && minutesAway < 30) return;

    const allNotifs = getNotifications('tudo', new Date());
    const critical = allNotifs
      .filter(n => (n.tipo === 'ATRASO' || n.tipo === 'HOJE' || n.tipo === 'PARADA_ATIVA') && !dismissedNotifs.includes(n.id))
      .slice(0, 3);
    if (critical.length > 0) addPopups(critical);
  }, [ordens, paradas, maquinas]);

  // Track new notifications after initial load
  const allCurrentNotifIds = React.useMemo(() => {
    return getNotifications('tudo', new Date())
      .filter((n: any) => !dismissedNotifs.includes(n.id))
      .map((n: any) => n.id);
  }, [ordens, paradas, maquinas, dismissedNotifs]);

  useEffect(() => {
    if (prevIdsRef.current.size > 0) {
      const newIds = allCurrentNotifIds.filter(id => !prevIdsRef.current.has(id));
      if (newIds.length > 0) {
        const allNotifs = getNotifications('tudo', new Date());
        const newNotifs = allNotifs.filter((n: any) => newIds.includes(n.id));
        addPopups(newNotifs);
      }
    }
    prevIdsRef.current = new Set(allCurrentNotifIds);
  }, [allCurrentNotifIds]);

  let notificationsDoDia = getNotifications(filterMode, selectedDate);
  notificationsDoDia = notificationsDoDia.filter(n => !dismissedNotifs.includes(n.id + ''));

  const unreadOrdersCount = ordensEntregaAmanha.filter(o => !dismissedNotifs.includes(o.id + '-1dia')).length + ordensAtivas.filter(o => {
    if (!o.dataEntrega) return false;
    if (o.maquinaId && !maquinas.some(m => m.id === o.maquinaId)) return false;
    
    // Check if it's an 'ATRASO' alert
    try {
      const d = typeof o.dataEntrega === 'string' ? parseISO(o.dataEntrega) : new Date(o.dataEntrega);
      if (startOfDay(d) < hoje) {
        if (dismissedNotifs.includes(o.id + '-atraso') || dismissedNotifs.includes(o.id + '-atraso-passado')) return false;
        return true;
      }
    } catch (e) {}
    return false;
    return false;
  }).length;
  
  const activeStopsCount = paradas.filter(p => {
    if (p.maquinaId && !maquinas.some(m => m.id === p.maquinaId)) return false;
    if (p.fim) return false;
    if (dismissedNotifs.includes('parada-' + p.id + '-active')) return false;
    return true;
  }).length;
  const unreadCount = unreadOrdersCount + activeStopsCount;

  return (
    <>
      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <div className="relative flex items-center">
          <SheetTrigger asChild>
            <Button variant="outline" size="icon" className="relative bg-zinc-900/50 backdrop-blur-md border-zinc-700/50 hover:bg-zinc-800 text-zinc-200">
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-sm ring-2 ring-zinc-950">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </Button>
          </SheetTrigger>
        </div>
        <SheetContent className="w-full sm:max-w-md bg-zinc-950 border-zinc-800 p-0 flex flex-col">
          <SheetHeader className="p-6 pb-4 border-b border-zinc-800 shrink-0 z-10 bg-zinc-950">
            <SheetTitle className="text-xl font-bold flex items-center justify-between text-zinc-100">
              <span className="flex items-center gap-2">
                <Bell className="h-5 w-5 text-indigo-400" /> Notificações do Co-Piloto
              </span>
            </SheetTitle>
              <div className="pt-4 flex flex-col items-start gap-2">
              <Select value={filterMode} onValueChange={setFilterMode}>
                <SelectTrigger className="w-full bg-zinc-900 border-zinc-700 font-medium h-10">
                  <SelectValue placeholder="Selecione um Periodo" />
                </SelectTrigger>
                <SelectContent className="bg-zinc-900 border-zinc-700">
                  <SelectItem value="dia">Dia Específico (Calendário)</SelectItem>
                  <SelectItem value="7d">Últimos 7 Dias (Essa Semana)</SelectItem>
                  <SelectItem value="15d">Últimos 15 Dias</SelectItem>
                  <SelectItem value="30d">Últimos 30 Dias</SelectItem>
                  <SelectItem value="90d">Últimos 90 Dias</SelectItem>
                  <SelectItem value="tudo">Todo Período</SelectItem>
                </SelectContent>
              </Select>
              
              {filterMode === 'dia' && (
                <div className="flex items-center gap-2 w-full mt-1">
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-full justify-start text-left font-normal bg-zinc-900 border-zinc-700 hover:bg-zinc-800">
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {format(selectedDate, "dd 'de' MMMM, yyyy", { locale: ptBR })}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0 bg-zinc-900 border-zinc-800" align="start">
                      <CalendarUI
                        mode="single"
                        selected={selectedDate}
                        onSelect={(d) => d && setSelectedDate(d)}
                        initialFocus
                        className="p-3 pointer-events-auto"
                      />
                    </PopoverContent>
                  </Popover>
                </div>
              )}
            </div>
          </SheetHeader>
          
          <div className="flex-1 overflow-y-auto p-4 pt-6 space-y-4">
            {notificationsDoDia.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-48 text-zinc-500 space-y-3">
                <CheckCircle2 className="h-10 w-10 opacity-20" />
                <p>Nenhuma notificação para esta data.</p>
              </div>
            ) : (
              <div className="space-y-4 pb-12">
                {notificationsDoDia.map((n, i) => (
                  <div key={n.id + '-' + i} className={`p-5 rounded-sm border ${n.bg} transition-colors shadow-sm relative group`}>
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="absolute top-2 right-2 h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10"
                      onClick={(e) => handleDismiss(n.id + '', e)}
                      title="Ocultar notificação"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                    <div className="flex items-start gap-4">
                      <div className={`mt-0.5 ${n.cor} p-2 bg-zinc-900/40 rounded-sm shadow-inner`}>
                        {n.knd === 'ORDEM' && n.tipo === 'ATRASO' ? <AlertTriangle className="h-5 w-5" /> : 
                         n.knd === 'ORDEM' && n.tipo === '1_DIA' ? <Clock className="h-5 w-5" /> : 
                         n.knd === 'ORDEM' && n.tipo === 'OK' ? <CheckCircle2 className="h-5 w-5" /> : 
                         n.knd === 'PARADA' && n.tipo === 'PARADA_ATIVA' ? <PowerOff className="h-5 w-5" /> :
                         n.knd === 'PARADA' && n.tipo === 'PARADA_RESOLVIDA' ? <Settings className="h-5 w-5" /> :
                         <Info className="h-5 w-5" />}
                      </div>
                      
                      {n.knd === 'ORDEM' ? (
                        <div className="flex-1 space-y-2">
                          <p className={`text-sm font-bold tracking-wide uppercase ${n.cor}`}>{n.titulo}</p>
                          <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-xs text-zinc-300 mt-2">
                            <div className="bg-zinc-900/40 p-2 rounded-md"><span className="text-zinc-500 uppercase text-[10px] font-bold block mb-1">OP</span> <span className="font-semibold text-zinc-200">{n.ordem.op}</span></div>
                            <div className="bg-zinc-900/40 p-2 border-l border-amber-500/20 rounded-md col-span-1 min-w-0"><span className="text-zinc-500 uppercase text-[10px] font-bold block mb-1">Máquina(s)</span> <span className="font-semibold text-amber-400 text-[11px] leading-tight block break-words">{n.ordem.tearAtribuidoFormatado || (n.ordem.tearAtribuido?.replace('TEAR-', 'Tear ') + ' (Boca ' + n.ordem.numeroBoca + ')')}</span></div>
                            <div className="col-span-2 bg-zinc-900/40 p-2 rounded-md"><span className="text-zinc-500 uppercase text-[10px] font-bold block mb-1">Cliente / Destino</span> <span className="font-semibold text-zinc-200">{n.ordem.cliente || 'Consumo Interno'}</span></div>
                            <div className="bg-zinc-900/40 p-2 rounded-md"><span className="text-zinc-500 uppercase text-[10px] font-bold block mb-1">Referência</span> <span className="font-semibold text-zinc-200">{n.ordem.referencia || 'N/A'}</span></div>
                            <div className="bg-zinc-900/40 p-2 rounded-md"><span className="text-zinc-500 uppercase text-[10px] font-bold block mb-1">Cor</span> <span className="font-semibold flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full inline-block border border-zinc-600" style={{ backgroundColor: n.ordem.cor }}></span>{n.ordem.cor || 'N/A'}</span></div>
                            <div className="bg-zinc-900/40 p-2 rounded-md"><span className="text-zinc-500 uppercase text-[10px] font-bold block mb-1">Volume</span> <span className="text-rose-400 font-bold">{n.ordem.metros}m</span></div>
                            <div className="bg-zinc-900/40 p-2 rounded-md"><span className="text-zinc-500 uppercase text-[10px] font-bold block mb-1">Prazo Data</span> <span className="font-bold text-zinc-200">{n.ordem.dataEntrega ? format(new Date(n.ordem.dataEntrega), 'dd/MM/yyyy') : 'N/A'}</span></div>
                          </div>
                        </div>
                      ) : n.knd === 'PARADA' ? (
                        <div className="flex-1 space-y-2">
                          <p className={`text-sm font-bold tracking-wide uppercase ${n.cor}`}>{n.titulo}</p>
                          <div className="flex flex-col gap-2 text-xs text-zinc-300 mt-2">
                            <div className="bg-zinc-900/40 p-2 rounded-md"><span className="text-zinc-500 uppercase text-[10px] font-bold block mb-1">Tear</span> <span className="font-semibold text-zinc-200">{n.parada.maquinaNome}</span></div>
                            <div className="bg-zinc-900/40 p-2 rounded-md"><span className="text-zinc-500 uppercase text-[10px] font-bold block mb-1">Início da Parada</span> <span className="font-semibold text-zinc-200">{n.parada.inicioStr}</span></div>
                            <div className="bg-zinc-900/40 p-2 rounded-md"><span className="text-zinc-500 uppercase text-[10px] font-bold block mb-1">Causa Declarada</span> <span className="font-semibold text-zinc-200">{n.parada.motivo}</span></div>
                            <div className="bg-zinc-900/15 p-2 rounded-md border-l border-zinc-700 mt-1 italic text-zinc-400 text-[11px] leading-relaxed">
                              " {n.parada.obs} "
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex-1 space-y-2">
                          <p className={`text-sm font-bold tracking-wide uppercase ${n.cor}`}>{n.titulo}</p>
                          <div className="bg-zinc-900/40 p-3 mt-2 rounded-md font-medium text-sm text-zinc-200 border border-zinc-800/80">
                             {n.msgSistema}
                          </div>
                          <p className="text-[10px] text-zinc-500 mt-1 uppercase tracking-wider">{new Date(n.ts).toLocaleTimeString('pt-BR')}</p>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </SheetContent>
      </Sheet>

      {/* ── POPUP TOASTS — fixed bottom-right ───────────────────────────── */}
      {popupNotifs.length > 0 && (
        <div className="fixed bottom-6 right-6 flex flex-col-reverse gap-3 z-[9999] pointer-events-none" style={{ maxWidth: '360px', width: '90vw' }}>
          {popupNotifs.map((n) => {
            const isCritical = n.tipo === 'ATRASO' || n.tipo === 'PARADA_ATIVA' || n.tipo === 'HOJE';
            const progress = popupProgress[n.id] ?? 100;
            return (
              <div
                key={n.id}
                className="pointer-events-auto relative rounded-sm overflow-hidden shadow-sm border animate-in slide-in-from-bottom-4 fade-in duration-300"
                style={{
                  background: 'rgba(10,10,14,0.97)',
                  borderColor: isCritical ? 'rgba(239,68,68,0.35)' : 'rgba(71,85,105,0.5)',
                  boxShadow: isCritical
                    ? '0 8px 40px rgba(239,68,68,0.18), 0 2px 8px rgba(0,0,0,0.5)'
                    : '0 8px 32px rgba(0,0,0,0.4)',
                }}
              >
                {/* Barra de progresso */}
                <div className="absolute top-0 left-0 h-0.5 w-full bg-zinc-800">
                  <div
                    className="h-full"
                    style={{
                      width: `${progress}%`,
                      background: isCritical
                        ? 'linear-gradient(90deg,#ef4444,#f97316)'
                        : 'linear-gradient(90deg,#3b82f6,#6366f1)',
                      transition: 'none',
                    }}
                  />
                </div>
                <div className="flex items-start gap-3 p-4 pt-5">
                  <div className={`shrink-0 w-9 h-9 rounded-sm flex items-center justify-center ${n.bg}`}>
                    {n.knd === 'PARADA' || n.tipo === 'ATRASO' || n.tipo === 'HOJE'
                      ? <AlertTriangle className={`w-4 h-4 ${n.cor}`} />
                      : <Clock className={`w-4 h-4 ${n.cor}`} />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className={`text-xs font-black uppercase tracking-widest mb-0.5 ${n.cor}`}>{n.titulo}</p>
                    <p className="text-sm font-semibold text-zinc-200 truncate">
                      {n.knd === 'PARADA' ? n.parada.maquinaNome : n.ordem?.cliente || 'Sem cliente'}
                    </p>
                    <p className="text-xs text-zinc-500 mt-0.5 truncate">
                      {n.knd === 'PARADA'
                        ? `Motivo: ${n.parada.motivo}`
                        : `OP ${n.ordem?.op} · ${n.ordem?.tearAtribuidoFormatado || 'Sem MQ'} · ${n.ordem?.metros}m`}
                    </p>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); removePopup(n.id); handleDismiss(n.id, e); }}
                    className="shrink-0 mt-0.5 w-6 h-6 rounded-sm flex items-center justify-center text-zinc-600 hover:text-white hover:bg-zinc-700 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* BIG NOTIFICATION MODAL EXECUTIVO */}
      <Dialog open={bigAlertOpen} onOpenChange={setBigAlertOpen}>
        <DialogContent className="sm:max-w-3xl bg-[#0f1115] border-rose-600/15 shadow-[0_0_80px_rgba(225,29,72,0.15)] rounded-sm">
          <DialogHeader className="pt-2">
            <div className="mx-auto bg-rose-500/10 border border-rose-500/10 p-4 rounded-full mb-5 w-20 h-20 flex items-center justify-center">
              <AlertTriangle className="h-10 w-10 text-rose-500 drop-shadow-md" />
            </div>
            <DialogTitle className="text-2xl text-center font-bold text-zinc-100 tracking-tight">ALERTA DEADLINE P.C.P.</DialogTitle>
            <DialogDescription className="text-center text-zinc-400 mt-2 text-base">
              Identificamos ordens de produção reais com prazo de entrega finalizando <strong className="text-rose-400 font-semibold underline">AMANHÃ</strong>.
            </DialogDescription>
          </DialogHeader>
          
          <ScrollArea className="max-h-[55vh] mt-4 p-1 px-2">
            <div className="space-y-4">
              {bigAlertOrders.map(o => (
                <div key={o.id} className="bg-zinc-900/60 border border-zinc-800/80 rounded-sm p-5 flex flex-col sm:flex-row gap-5 justify-between items-start sm:items-center hover:bg-zinc-800/50 transition-colors shadow-sm">
                  
                  <div className="flex-1 space-y-3.5 text-sm w-full">
                    {/* Header da Card (OP + Ref) */}
                    <div className="flex items-center gap-3">
                      <span className="bg-indigo-500/15 border border-indigo-500/15 text-indigo-400 px-2.5 py-0.5 rounded-md text-xs font-bold tracking-wide">OP {o.op}</span>
                      <span className="text-zinc-100 font-semibold tracking-wide flex items-center gap-1.5 border-l border-zinc-700 pl-3">
                        <Box className="w-3.5 h-3.5 text-zinc-500" />
                        Ref: {o.referencia || 'Sem Ref.'}
                      </span>
                    </div>
                    
                    {/* Infos Principais */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-3 text-zinc-400 pt-1">
                      <div className="col-span-2 md:col-span-2 space-y-1">
                        <p className="flex items-center gap-1.5 text-xs uppercase tracking-wider font-bold text-zinc-600">Cliente</p>
                        <p className="flex items-center gap-1.5 text-zinc-300">
                          <Building2 className="w-3.5 h-3.5 text-zinc-500" />
                          <span className="truncate">{o.cliente || 'Consumo Interno / N/A'}</span>
                        </p>
                      </div>

                      <div className="space-y-1">
                        <p className="text-xs uppercase tracking-wider font-bold text-zinc-600">Cor</p>
                        <p className="flex items-center gap-2 text-zinc-300">
                          <span className="w-3 h-3 rounded-full border border-zinc-600 shrink-0" style={{ backgroundColor: o.cor }}></span>
                          <span className="truncate">{o.cor || 'N/I'}</span>
                        </p>
                      </div>

                      <div className="space-y-1">
                        <p className="text-xs uppercase tracking-wider font-bold text-zinc-600">Produção</p>
                        <p className="text-rose-400 font-semibold text-base">{o.metros} <span className="text-xs text-rose-500/70">metros</span></p>
                      </div>

                      <div className="col-span-2 border-t border-zinc-800/60 pt-3 flex gap-4">
                        <div className="text-zinc-300 w-full"><span className="text-zinc-500 uppercase text-[10px] font-bold block mb-1">Máquinas Atribuídas:</span> <span className="text-sm font-semibold">{o.tearAtribuidoFormatado || o.tearAtribuido}</span></div>
                      </div>
                    </div>
                  </div>

                  {/* Datas */}
                  <div className="text-right whitespace-nowrap bg-[#0a0a0c] px-5 py-4 rounded-sm border border-zinc-800/60 shadow-inner flex flex-col gap-3 relative overflow-hidden shrink-0 min-w-[140px]">
                    <div className="absolute top-0 left-0 w-1 h-full bg-rose-500/50"></div>
                    <div>
                      <p className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold mb-0.5">Data Pedido</p>
                      <p className="text-sm text-zinc-300 font-medium">{o.dataEntrada ? format(new Date(o.dataEntrada), 'dd/MM/yyyy') : 'N/A'}</p>
                    </div>
                    <div className="pt-2 mt-1 border-t border-zinc-800/60">
                      <p className="text-[10px] uppercase tracking-widest text-rose-500 font-bold mb-0.5">Data Entrega</p>
                      <p className="text-base font-bold text-zinc-100">{o.dataEntrega ? format(new Date(o.dataEntrega), 'dd/MM/yyyy') : 'N/A'}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </ScrollArea>
          
          <DialogFooter className="mt-6 border-t border-zinc-800/60 pt-5 sm:justify-center">
            <Button onClick={() => setBigAlertOpen(false)} size="lg" className="w-full sm:w-auto bg-rose-600 hover:bg-rose-700 text-white shadow-sm shadow-rose-900/10 font-bold tracking-wide transition-all h-12 px-10 rounded-sm">
              Entendido, prosseguir com PCP
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

