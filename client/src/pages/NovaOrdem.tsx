import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useOrdens } from '@/contexts/OrdensContext';
import { useProdutos } from '@/contexts/ProdutosContext';
import { calcularDataSaidaPorHoras } from '@/lib/dateUtils';
import { getTodosTeares, calcularTempoProducao } from "@/data/teares";
import { AlertCircle, Camera, CheckCircle2, ChevronDown, GraduationCap, History, Loader2, Plus, ScanLine, Search, Upload, X, Zap, RotateCcw, Lightbulb } from "lucide-react";
import { useState, useRef, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { calcularDistribuicaoBocas, dividirMetrosPorBocas } from "@/lib/bocasDistribution";
import { recomendarTearInteligente } from "@/lib/recomendadorInteligente";
import { aprenderComPcp, preferenciaParaOrdem, MINIMO_PARA_APRENDER } from "@/lib/aprendizadoPcp";
import { prepararArquivoParaLeitura } from "@/lib/arquivoParaLeitura";
import { parseInstrucoesBocas, aplicarInstrucoesBocas } from "@/lib/instrucoesBocasParser";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";

export default function NovaOrdem() {
  const { adicionarOrdem, ordens } = useOrdens();
  const { produtos, obterProduto, adicionarProduto } = useProdutos();
  const criarMontagemMutation = trpc.montagens.criar.useMutation();
  const registrarDecisaoMutation = trpc.ia.registrarDecisao.useMutation();
  const utilsTrpc = trpc.useUtils();
  const { data: historico } = trpc.programacoes.listar.useQuery(undefined, { refetchInterval: 15000 });
  // Aprendizado: o que a IA sugeriu x o que o PCP deixou valendo em cada programação
  const { data: observacoesPcp } = trpc.programacoes.observacoes.useQuery(undefined, { refetchInterval: 30000 });
  const aprendizado = useMemo(() => aprenderComPcp((observacoesPcp || []) as any), [observacoesPcp]);
  const criarProgramacaoMutation = trpc.programacoes.criar.useMutation({
    onSuccess: () => { utilsTrpc.programacoes.listar.invalidate(); utilsTrpc.programacoes.observacoes.invalidate(); },
    onError: (e) => toast.error(`A ordem foi lançada, mas o histórico não foi salvo: ${e.message}`),
  });
  const [historicoAberto, setHistoricoAberto] = useState<number | null>(null);
  const { data: padroesIA } = trpc.ia.buscarPadroes.useQuery({ referencia: undefined });
  const { data: estatisticasIA } = trpc.ia.estatisticas.useQuery();
  const { data: perfilEmpresa } = trpc.empresa.getPerfil.useQuery();

  // Buscar TODAS as ordens do banco (incluindo manuais) para recomendação inteligente
  const { data: ordensDB } = trpc.ordens.listar.useQuery();

  // Buscar máquinas do banco de dados (fonte de verdade)
  const { data: maquinasDB } = trpc.maquinas.listar.useQuery();

  const [formData, setFormData] = useState({
    op: '',
    cliente: '',
    referencia: '',
    largura: '',
    cor: '',
    metros: '',
    dataEntrada: '',
    dataEntrega: '',
    observacoes: '',
  });

  const [tipoProducao, setTipoProducao] = useState<'REPOSICAO' | 'MONTAGEM'>('REPOSICAO');

  const [dataSaidaCalculada, setDataSaidaCalculada] = useState<string>('');
  const [recomendacao, setRecomendacao] = useState<any>(null);
  const [erro, setErro] = useState('');
  const [ordemConfirmada, setOrdemConfirmada] = useState(false);

  // Estados para adicionar novos produtos
  const [novoReferencia, setNovoReferencia] = useState('');
  const [novoNome, setNovoNome] = useState('');
  const [novaVelocidade, setNovaVelocidade] = useState('');
  const [novaLargura, setNovaLargura] = useState('');
  const [novaCor, setNovaCor] = useState('');
  const [novaCorBorracha, setNovaCorBorracha] = useState('');
  const [corBorrachaFormData, setCorBorrachaFormData] = useState('');

  // Estados para pesquisa de referência
  const [refSearchTerm, setRefSearchTerm] = useState('');
  const [refSearchOpen, setRefSearchOpen] = useState(false);
  const refSearchInputRef = useRef<HTMLInputElement>(null);
  const refDropdownRef = useRef<HTMLDivElement>(null);

  // Estados para editar tear e bocas
  const [tearEditado, setTearEditado] = useState<string | null>(null);
  const [bocasEditadas, setBocasEditadas] = useState<number | null>(null);
  const [horasProducao, setHorasProducao] = useState<number>(0);
  const [previewEdicao, setPreviewEdicao] = useState<Map<string, any>>(new Map());
  const [previewEditando, setPreviewEditando] = useState<string | null>(null);

  // Usar máquinas do banco de dados, convertidas para formato Tear
  const todasTeares = useMemo(() => {
    if (!maquinasDB || maquinasDB.length === 0) return getTodosTeares();
    return maquinasDB.map((m: any) => ({
      id: `TEAR-${String(m.id).padStart(2, '0')}`,
      numero: m.id,
      tipo: m.tipo || 'TEAR',
      bocas: m.bocas || 8,
      larguraMaxima: m.larguraMaxima || 55,
      alimentador: m.alimentador || 'COM',
      produtosCompatíveis: m.produtosCompativeis ? m.produtosCompativeis.split(',').map((p: string) => p.trim()) : [],
      velocidadeMedia: m.velocidadeMedia || 25,
      status: 'ATIVO' as const,
      descricao: m.descricao || `Máquina ${m.id}`,
      nome: m.nome,
    }));
  }, [maquinasDB]);
  const produtoSelecionado = produtos[formData.referencia];

  // Filtrar produtos pela pesquisa
  const produtosFiltrados = useMemo(() => {
    const termo = refSearchTerm.toLowerCase().trim();
    return Object.entries(produtos)
      .filter(([ref, prod]: [string, any]) => {
        if (!prod || !prod.nome) return false;
        if (!termo) return true;
        return (
          ref.toLowerCase().includes(termo) ||
          (prod.nome && prod.nome.toLowerCase().includes(termo)) ||
          (prod.largura && String(prod.largura).includes(termo)) ||
          (prod.cor && prod.cor.toLowerCase().includes(termo))
        );
      });
  }, [produtos, refSearchTerm]);

  // ── DRAFT PERSISTENCE ────────────────────────────────────────────────────
  const DRAFT_KEY = 'nova_ordem_draft';

  // Restaurar rascunho ao montar
  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(DRAFT_KEY);
      if (!raw) return;
      const draft = JSON.parse(raw);
      if (draft.formData) setFormData(draft.formData);
      if (draft.tipoProducao) setTipoProducao(draft.tipoProducao);
      if (draft.tearEditado) setTearEditado(draft.tearEditado);
      if (draft.bocasEditadas !== undefined) setBocasEditadas(draft.bocasEditadas);
      if (draft.corBorrachaFormData) setCorBorrachaFormData(draft.corBorrachaFormData);
      if (draft.dataSaidaCalculada) setDataSaidaCalculada(draft.dataSaidaCalculada);
    } catch (_) {}
  }, []);

  // Salvar rascunho sempre que os estados mudarem
  useEffect(() => {
    try {
      if (ordemConfirmada) return; // não salva depois de confirmar
      sessionStorage.setItem(DRAFT_KEY, JSON.stringify({
        formData,
        tipoProducao,
        tearEditado,
        bocasEditadas,
        corBorrachaFormData,
        dataSaidaCalculada,
      }));
    } catch (_) {}
  }, [formData, tipoProducao, tearEditado, bocasEditadas, corBorrachaFormData, dataSaidaCalculada, ordemConfirmada]);

  const resetForm = () => {
    setFormData({ op: '', cliente: '', referencia: '', largura: '', cor: '', metros: '', dataEntrada: '', dataEntrega: '', observacoes: '' });
    setDataSaidaCalculada('');
    setCorBorrachaFormData('');
    setRecomendacao(null);
    setTearEditado(null);
    setBocasEditadas(null);
    escolhaManual.current = { tear: false, bocas: false, chave: '' };
    setAjusteMantido(null);
    setLeitura({ estado: 'ocioso' });
    setItensLidos(null);
    setItemAplicado(null);
    setAnalisarAposLeitura(false);
    setOrdemConfirmada(false);
    setHorasProducao(0);
    setPreviewEdicao(new Map());
    setPreviewEditando(null);
    sessionStorage.removeItem(DRAFT_KEY);
    toast.info('Formulário limpo. Pronto para nova programação.');
  };
  // ─────────────────────────────────────────────────────────────────────────

  // Fechar dropdown ao clicar fora
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        refDropdownRef.current && !refDropdownRef.current.contains(event.target as Node) &&
        refSearchInputRef.current && !refSearchInputRef.current.contains(event.target as Node)
      ) {
        setRefSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handlePreviewCellChange = (cellKey: string, field: string, value: string) => {
    const currentData = previewEdicao.get(cellKey) || {};
    setPreviewEdicao(new Map(previewEdicao).set(cellKey, { ...currentData, [field]: value }));
  };

  const getPreviewCellValue = (cellKey: string, field: string, defaultValue: string) => {
    const editData = previewEdicao.get(cellKey) || {};
    return editData[field] !== undefined ? editData[field] : defaultValue;
  };

  const handleFormChange = (field: string, value: string) => {
    // Quando seleciona um produto, preencher automaticamente largura, cor e corBorracha
    if (field === 'referencia') {
      const produto = obterProduto(value);
      if (produto) {
        setFormData(prev => ({
          ...prev,
          referencia: value,
          largura: produto.largura || '',
          cor: produto.cor || '',
        }));
        // Preencher cor da borracha se for produto EL
        if (value.startsWith('EL') && produto.corBorracha) {
          setCorBorrachaFormData(produto.corBorracha);
        } else {
          setCorBorrachaFormData('');
        }
      }
    } else {
      setFormData(prev => ({ ...prev, [field]: value }));
    }

    if (field === 'metros' || field === 'dataEntrada') {
      calcularDataSaida();
    }
  };

  const calcularDataSaida = () => {
    if (!formData.dataEntrada || !formData.metros || !formData.referencia) return;

    const produto = obterProduto(formData.referencia);
    if (!produto || !produto.velocidadeProducao) return;

    const bocas = bocasEditadas || 1;
    const horasNecessarias = parseFloat(formData.metros) / (produto.velocidadeProducao * bocas);
    const horasPorDia = perfilEmpresa?.metaProdutividadeDiaria || 12;
    const diasNecessarios = Math.ceil(horasNecessarias / horasPorDia);

    // Calcular data de saída adicionando dias à data de entrada
    // Usar UTC para evitar problemas de timezone
    const [anoE, mesE, diaE] = formData.dataEntrada.split('-').map(Number);
    const dataSaida = new Date(Date.UTC(anoE, mesE - 1, diaE + diasNecessarios));

    const ano = dataSaida.getUTCFullYear();
    const mes = String(dataSaida.getUTCMonth() + 1).padStart(2, '0');
    const dia = String(dataSaida.getUTCDate()).padStart(2, '0');
    setDataSaidaCalculada(`${ano}-${mes}-${dia}`);
    setHorasProducao(horasNecessarias);
  };

  // O que o usuário ajustou à mão depois da análise. Analisar de novo a MESMA
  // ordem (mesma referência, largura e tipo) mantém esses ajustes, para os
  // metros por boca não mudarem sozinhos.
  const escolhaManual = useRef<{ tear: boolean; bocas: boolean; chave: string }>({ tear: false, bocas: false, chave: '' });
  const [ajusteMantido, setAjusteMantido] = useState<string | null>(null);

  const handleBocasChange = (novasBocas: number) => {
    escolhaManual.current.bocas = true;
    setBocasEditadas(novasBocas);
    calcularDataSaidaComBocas(novasBocas);
  };

  const calcularDataSaidaComBocas = (bocas: number) => {
    if (!formData.dataEntrada || !formData.metros || !formData.referencia) return;

    const produto = obterProduto(formData.referencia);
    if (!produto || !produto.velocidadeProducao) return;

    const horasPorDia = perfilEmpresa?.metaProdutividadeDiaria || 12;
    const horasNecessarias = parseFloat(formData.metros) / (produto.velocidadeProducao * bocas);
    const dataSaidaComDiaUtil = calcularDataSaidaPorHoras(formData.dataEntrada, horasNecessarias, horasPorDia);

    setDataSaidaCalculada(dataSaidaComDiaUtil);
    setHorasProducao(horasNecessarias);
  };

  const bocasDistribuidasEfetivas = useMemo(() => {
    if (!tearEditado || !bocasEditadas) return [];

    const instrucoes = parseInstrucoesBocas(formData.observacoes);
    const tear = todasTeares.find(t => t.id === tearEditado);
    if (!tear) return [];

    const usarAgrupamento = recomendacao?.ordemSimilar && recomendacao?.bocaSugerida && bocasEditadas === 1;

    // REPOSIÇÃO no tear sugerido: usa as bocas que já estão com o produto,
    // na ordem em que liberam. Instruções escritas pelo usuário têm prioridade.
    const bocasDoProduto: number[] | undefined = recomendacao?.bocasReposicao;
    const reposicaoNoTearSugerido = tipoProducao === 'REPOSICAO' && !instrucoes
      && bocasDoProduto && bocasDoProduto.length > 0 && recomendacao?.tear?.id === tearEditado;

    if (reposicaoNoTearSugerido) {
      const escolhidas = bocasDoProduto!.slice(0, bocasEditadas);
      if (escolhidas.length < bocasEditadas) {
        // Pediu mais bocas do que as que têm o produto: completa com as demais
        const extras = calcularDistribuicaoBocas(tear.bocas, tear.bocas)
          .filter(b => !escolhidas.includes(b))
          .slice(0, bocasEditadas - escolhidas.length);
        escolhidas.push(...extras);
      }
      return escolhidas.sort((a, b) => a - b);
    } else if (usarAgrupamento) {
      return [recomendacao.bocaSugerida!];
    } else if (instrucoes) {
      return aplicarInstrucoesBocas(
        Array.from({ length: tear.bocas }, (_, i) => i + 1),
        bocasEditadas,
        instrucoes,
        tear.bocas
      ).sort((a, b) => a - b);
    } else {
      return calcularDistribuicaoBocas(tear.bocas, bocasEditadas).sort((a, b) => a - b);
    }
  }, [tearEditado, bocasEditadas, formData.observacoes, recomendacao, todasTeares, tipoProducao]);

  // Metros por boca em números inteiros, com a soma igual ao total digitado
  const totalMetrosDigitado = Math.round(parseFloat(formData.metros) || 0);
  const metrosDivididos = useMemo(
    () => dividirMetrosPorBocas(totalMetrosDigitado, bocasDistribuidasEfetivas.length),
    [totalMetrosDigitado, bocasDistribuidasEfetivas.length]
  );

  // Soma do que será lançado, já contando ajustes manuais feitos na prévia
  const somaDasBocas = bocasDistribuidasEfetivas.reduce((soma, boca, index) => {
    const manual = previewEdicao.get(`boca-${boca}`)?.metros;
    const valorManual = manual !== undefined && manual !== '' ? parseFloat(manual) : NaN;
    return soma + Math.round(Number.isFinite(valorManual) ? valorManual : (metrosDivididos[index] ?? 0));
  }, 0);
  const somaDiferenteDoTotal = bocasDistribuidasEfetivas.length > 0 && somaDasBocas !== totalMetrosDigitado;

  // Um ajuste manual de metros só vale para a divisão em que foi feito: se o
  // total, o tear ou as bocas mudarem, ele é descartado para não ficar preso.
  const chaveDaDivisao = `${totalMetrosDigitado}|${tearEditado}|${bocasDistribuidasEfetivas.join(',')}`;
  useEffect(() => {
    setPreviewEdicao(anterior => {
      let mudou = false;
      const novo = new Map<string, any>();
      anterior.forEach((dados, chave) => {
        if (dados && dados.metros !== undefined) {
          const { metros: _descartado, ...resto } = dados;
          novo.set(chave, resto);
          mudou = true;
        } else {
          novo.set(chave, dados);
        }
      });
      return mudou ? novo : anterior;
    });
  }, [chaveDaDivisao]);

  useEffect(() => {
    if (bocasDistribuidasEfetivas.length > 0) {
      // O campo "Bocas a usar" mostra sempre as bocas que estão de fato na prévia
      // (instruções de programação podem fixar uma quantidade diferente da digitada)
      if (bocasEditadas !== bocasDistribuidasEfetivas.length) {
        setBocasEditadas(bocasDistribuidasEfetivas.length);
      }
      calcularDataSaidaComBocas(bocasDistribuidasEfetivas.length);
    }
  }, [bocasDistribuidasEfetivas.length, bocasEditadas, formData.metros, formData.dataEntrada, formData.referencia]);

  const adicionarNovoProduto = () => {
    if (!novoReferencia || !novoNome || !novaVelocidade) {
      toast.error('Preencha referência, nome e produção por hora');
      return;
    }

    const novoProduto = {
      referencia: novoReferencia,
      nome: novoNome,
      larguras: novaLargura ? [parseFloat(novaLargura)] : [],
      cores: novaCor ? [novaCor] : [],
      velocidadeProducao: parseFloat(novaVelocidade),
      corBorracha: novoReferencia.startsWith('EL') ? novaCorBorracha : undefined,
    };

    adicionarProduto(novoProduto);
    toast.success(`Produto ${novoReferencia} adicionado!`);

    setNovoReferencia('');
    setNovoNome('');
    setNovaVelocidade('');
    setNovaLargura('');
    setNovaCor('');
    setNovaCorBorracha('');
  };

  const analisarOrdem = (tipoForcado?: 'REPOSICAO' | 'MONTAGEM', usarSugestaoDaIA = false) => {
    const tipoDaAnalise = tipoForcado ?? tipoProducao;
    if (!formData.op || !formData.cliente || !formData.referencia || !formData.largura || !formData.cor || !formData.metros || !formData.dataEntrada || !formData.dataEntrega) {
      setErro('Preencha todos os campos obrigatórios');
      return;
    }

    const produto = obterProduto(formData.referencia);
    if (!produto) {
      setErro('Produto não encontrado');
      return;
    }

    // Os teares e as ordens vêm do banco: sem eles a análise sairia errada
    if (maquinasDB === undefined || ordensDB === undefined) {
      setErro('Os teares e as ordens ainda estão carregando. Tente de novo em alguns segundos.');
      return;
    }

    // Usar recomendador inteligente com padrões aprendidos pela IA
    const padroesAprendidos = padroesIA?.map(p => ({
      referencia: p.referencia,
      maquinaId: p.maquinaId,
      tearNome: p.tearNome,
      scoreTotal: p.scoreTotal,
      totalAlocacoes: p.totalAlocacoes,
    }));

    // Usar ordensDB (do banco) ao invés de ordens (context) para incluir ordens manuais
    // Mapear ordensDB para formato OrdemProducao esperado pelo recomendador
    const ordensParaRecomendacao = ordensDB ? ordensDB.map(o => ({
      id: o.id,
      op: o.op,
      cliente: o.cliente || '',
      referencia: o.referencia || '',
      largura: parseFloat(o.largura || '0'),
      cor: o.cor || '',
      corBorracha: o.corBorracha || undefined,
      metros: o.metros || 0,
      dataEntrega: o.dataEntrega ? new Date(o.dataEntrega).toISOString().split('T')[0] : '',
      tearAtribuido: `TEAR-${String(o.maquinaId).padStart(2, '0')}`,
      maquinaId: o.maquinaId,
      bocasUtilizadas: o.bocasUtilizadas || 0,
      tempoProducaoMinutos: 0, // Não usado pelo recomendador
      status: (o.status as any) || 'AGUARDANDO',
      dataLancamento: o.createdAt ? new Date(o.createdAt).toISOString().split('T')[0] : '',
      dataUltimaAlteracao: o.updatedAt ? new Date(o.updatedAt).toISOString() : undefined,
      observacoes: o.observacoes || '',
      sequencia: o.sequencia || 0,
      dataEntrada: o.dataEntrada ? new Date(o.dataEntrada).toISOString().split('T')[0] : '',
      dataSaida: o.dataSaida ? new Date(o.dataSaida).toISOString().split('T')[0] : '',
      numeroBoca: o.boca || 0,
      metrosPorHora: o.metrosPorHora || 0,
      tipoProducao: (o.tipoProducao as "REPOSICAO" | "MONTAGEM") || 'REPOSICAO',
      prioridade: undefined,
    })) : ordens;

    const recomendacaoIA = recomendarTearInteligente(
      formData.referencia,
      parseFloat(formData.largura),
      formData.cor,
      corBorrachaFormData,
      parseFloat(formData.metros),
      formData.cliente,
      ordensParaRecomendacao,
      padroesAprendidos,
      todasTeares, // Passar máquinas do banco ao recomendador
      {
        tipoProducao: tipoDaAnalise,
        dataEntrada: formData.dataEntrada,
        dataEntrega: formData.dataEntrega,
        metrosPorHoraPorBoca: produto.velocidadeProducao || undefined,
        horasPorDia: perfilEmpresa?.metaProdutividadeDiaria || 12,
        aprendizado: preferenciaParaOrdem(aprendizado, formData.referencia),
      }
    );

    if (!recomendacaoIA) {
      // Fallback: se mesmo assim não encontrou, usar primeira máquina disponível
      if (todasTeares.length > 0) {
        const tearFallback = todasTeares[0];
        setRecomendacao({
          tear: tearFallback,
          bocas: 1,
          score: 1,
          motivo: `Melhor opção disponível (${tearFallback.tipo} ${tearFallback.numero})`,
          motivosDetalhados: ['Sistema escolheu a melhor máquina disponível'],
          filaProducao: false,
          bocasRecomendadas: [1],
          confianca: 10,
        });
        setTearEditado(tearFallback.id);
        setBocasEditadas(1);
        setErro('');
        toast.info('Sistema escolheu a melhor máquina disponível');
        calcularDataSaidaComBocas(1);
        return;
      }
      setErro('Nenhuma máquina cadastrada no sistema. Cadastre máquinas em Configurações.');
      return;
    }

    // Mesma ordem analisada de novo: mantém o tear e as bocas que o usuário escolheu.
    // Se mudou referência, largura ou tipo, vale a nova sugestão da IA.
    const chaveDaOrdem = `${formData.referencia}|${formData.largura}|${tipoDaAnalise}`;
    const manual = escolhaManual.current;
    if (manual.chave !== chaveDaOrdem || usarSugestaoDaIA) {
      manual.tear = false;
      manual.bocas = false;
    }
    manual.chave = chaveDaOrdem;

    const tearManual = manual.tear ? todasTeares.find(t => t.id === tearEditado) : undefined;
    const tearFinal: any = tearManual || recomendacaoIA.tear;
    const bocasFinal = manual.bocas && bocasEditadas
      ? Math.max(1, Math.min(bocasEditadas, tearFinal.bocas || bocasEditadas))
      : recomendacaoIA.bocas;

    const mantidos: string[] = [];
    if (tearManual && tearManual.id !== recomendacaoIA.tear.id) {
      mantidos.push(`o tear ${(tearManual as any).nome || tearManual.id} (a IA sugere ${recomendacaoIA.tear.nome || recomendacaoIA.tear.id})`);
    }
    if (manual.bocas && bocasFinal !== recomendacaoIA.bocas) {
      mantidos.push(`${bocasFinal} boca(s) (a IA sugere ${recomendacaoIA.bocas})`);
    }
    setAjusteMantido(mantidos.length > 0 ? `Mantive o seu ajuste: ${mantidos.join(' e ')}.` : null);

    setRecomendacao(recomendacaoIA);
    setTearEditado(tearFinal.id);
    setBocasEditadas(bocasFinal);
    setErro('');
    calcularDataSaidaComBocas(bocasFinal);
  };

  // ── LEITURA DA ORDEM POR ARQUIVO OU FOTO ─────────────────────────────────
  type ItemLido = {
    op: string | null; cliente: string | null; referencia: string | null; referenciaCadastrada: boolean;
    largura: number | null; cor: string | null; corBorracha: string | null; metros: number | null;
    dataEntrada: string | null; dataEntrega: string | null; observacoes: string | null;
    camposFaltando: string[]; avisos: string[];
  };
  const inputArquivoRef = useRef<HTMLInputElement>(null);
  const inputFotoRef = useRef<HTMLInputElement>(null);
  const lerOrdemMutation = trpc.ai.lerOrdem.useMutation();
  const [leitura, setLeitura] = useState<{ estado: 'ocioso' | 'lendo' | 'erro'; erro?: string; nome?: string; previa?: string }>({ estado: 'ocioso' });
  const [itensLidos, setItensLidos] = useState<ItemLido[] | null>(null);
  const [itemAplicado, setItemAplicado] = useState<ItemLido | null>(null);
  const [analisarAposLeitura, setAnalisarAposLeitura] = useState(false);

  const aplicarItemLido = (item: ItemLido) => {
    // Nova ordem: descarta a análise e os ajustes da ordem anterior
    setRecomendacao(null);
    setTearEditado(null);
    setBocasEditadas(null);
    setPreviewEdicao(new Map());
    setPreviewEditando(null);
    setOrdemConfirmada(false);
    setAjusteMantido(null);
    escolhaManual.current = { tear: false, bocas: false, chave: '' };
    setErro('');

    setFormData(anterior => ({
      ...anterior,
      op: item.op || '',
      cliente: item.cliente || '',
      referencia: item.referencia || '',
      largura: item.largura !== null ? String(item.largura) : '',
      cor: item.cor || '',
      metros: item.metros !== null ? String(item.metros) : '',
      dataEntrada: item.dataEntrada || '',
      dataEntrega: item.dataEntrega || '',
    }));
    setCorBorrachaFormData(item.corBorracha || '');
    setItemAplicado(item);

    // Só analisa sozinho quando a leitura veio completa e o produto existe no cadastro
    setAnalisarAposLeitura(item.camposFaltando.length === 0 && item.referenciaCadastrada);
  };

  const lerArquivoDaOrdem = async (arquivo: File) => {
    setItensLidos(null);
    setItemAplicado(null);
    setLeitura({ estado: 'lendo', nome: arquivo.name });
    try {
      const preparado = await prepararArquivoParaLeitura(arquivo);
      setLeitura({ estado: 'lendo', nome: arquivo.name, previa: preparado.previa });
      const agora = new Date();
      const hoje = `${agora.getFullYear()}-${String(agora.getMonth() + 1).padStart(2, '0')}-${String(agora.getDate()).padStart(2, '0')}`;
      const resultado = await lerOrdemMutation.mutateAsync({
        arquivoBase64: preparado.arquivoBase64,
        tipoMime: preparado.tipoMime,
        nomeArquivo: preparado.nomeArquivo,
        hoje,
      });
      if (!resultado.legivel || resultado.itens.length === 0) {
        setLeitura({ estado: 'erro', erro: resultado.motivoIlegivel || 'Não encontrei uma ordem de produção neste arquivo.', previa: preparado.previa });
        return;
      }
      setLeitura({ estado: 'ocioso', nome: arquivo.name, previa: preparado.previa });
      setItensLidos(resultado.itens);
      if (resultado.itens.length === 1) aplicarItemLido(resultado.itens[0]);
    } catch (e: any) {
      setLeitura({ estado: 'erro', erro: e?.message || 'Não foi possível ler a ordem. Tente de novo.' });
    }
  };

  // Depois que os campos lidos entram no formulário, roda a análise sozinho
  useEffect(() => {
    if (!analisarAposLeitura || !itemAplicado) return;
    if (formData.op !== (itemAplicado.op || '') || formData.referencia !== (itemAplicado.referencia || '')) return;
    if (maquinasDB === undefined || ordensDB === undefined || !obterProduto(formData.referencia)) return;
    setAnalisarAposLeitura(false);
    analisarOrdem();
  }, [analisarAposLeitura, itemAplicado, formData, maquinasDB, ordensDB, produtos]);
  // ─────────────────────────────────────────────────────────────────────────

  const handleTearChange = (novoTearId: string) => {
    escolhaManual.current.tear = true;
    setTearEditado(novoTearId);
    const novoTear = todasTeares.find(t => t.id === novoTearId);
    if (novoTear && bocasEditadas) {
      // Manter o número de bocas se possível
      if (bocasEditadas <= novoTear.bocas) {
        calcularDataSaidaComBocas(bocasEditadas);
      } else {
        // Se o novo tear tem menos bocas, ajustar
        setBocasEditadas(novoTear.bocas);
        calcularDataSaidaComBocas(novoTear.bocas);
      }
    }
  };

  const confirmarProgramacao = async () => {
    if (!recomendacao || !tearEditado || !bocasEditadas) {
      toast.error('Erro ao confirmar programação');
      return;
    }

    // AGRUPAMENTO INTELIGENTE: Se encontrou ordem similar, usar mesma boca e sequência
    // MAS: Respeitar escolha explícita do usuário quando seleciona múltiplas bocas
    const usarAgrupamento = (recomendacao.ordemSimilar && recomendacao.bocaSugerida && recomendacao.sequenciaSugerida) && bocasEditadas === 1;

    // Calcular distribuição de bocas
    let bocasDistribuidas = bocasDistribuidasEfetivas;
    let sequenciaBase = 999;

    if (usarAgrupamento) {
      sequenciaBase = recomendacao.sequenciaSugerida!;
      toast.info(`🎯 Agrupando com OP ${recomendacao.ordemSimilar!.op} na Boca ${recomendacao.bocaSugerida}`);
    } else if (formData.observacoes) {
      toast.success(`🤖 IA aplicou instruções de programação!`);
    }

    const metrosPorBoca = parseFloat(formData.metros) / bocasDistribuidas.length;
    const idsCriados: number[] = [];

    console.log('=== DEBUG CRIAÇÃO DE ORDENS ===');
    console.log('bocasDistribuidas:', bocasDistribuidas);
    console.log('bocasDistribuidas.length:', bocasDistribuidas.length);
    console.log('bocasEditadas (input):', bocasEditadas);

    // Usar for...of ao invés de forEach para aguardar cada Promise
    for (let index = 0; index < bocasDistribuidas.length; index++) {
      console.log(`Criando ordem ${index + 1}/${bocasDistribuidas.length} para boca ${bocasDistribuidas[index]}...`);
      const boca = bocasDistribuidas[index];
      const cellKey = `boca-${boca}`;
      const editData = previewEdicao.get(cellKey) || {};
      // Sem ajuste manual, usa a divisão exata (a soma das bocas fecha com o total)
      const metrosManuais = editData.metros !== undefined && editData.metros !== '' ? parseFloat(editData.metros) : NaN;
      const metrosEditados = Number.isFinite(metrosManuais) ? metrosManuais : (metrosDivididos[index] ?? 0);

      // CÁLCULO DE SEQUÊNCIA INTELIGENTE
      // Para REPOSIÇÃO: intercalar boca por boca (M→R→M→R)
      // Para MONTAGEM: sequência normal
      let sequenciaOrdem: number;

      if (tipoProducao === 'REPOSICAO' && !usarAgrupamento) {
        // Buscar última ordem na mesma boca da mesma máquina
        const ordensNaBoca = ordens.filter(
          o => o.tearAtribuido === tearEditado && o.numeroBoca === boca
        );

        if (ordensNaBoca.length > 0) {
          // Encontrar a maior sequência nesta boca
          const maxSequencia = Math.max(...ordensNaBoca.map(o => o.sequencia || 0));
          // Inserir logo após a última ordem (incremento de 1 para intercalar como inteiro, evitando erros do PostgreSQL)
          sequenciaOrdem = Math.floor(maxSequencia) + 1;
          console.log(`[REPOSIÇÃO] Boca ${boca}: inserindo após sequência ${maxSequencia} → nova sequência ${sequenciaOrdem}`);
        } else {
          // Nenhuma ordem nesta boca ainda, usar sequência base
          sequenciaOrdem = sequenciaBase + index;
          console.log(`[REPOSIÇÃO] Boca ${boca}: primeira ordem → sequência ${sequenciaOrdem}`);
        }
      } else {
        // MONTAGEM ou agrupamento: usar sequência normal
        sequenciaOrdem = sequenciaBase + index;
      }

      // Resolver o maquinaId REAL do banco usando todasTeares (que vem de maquinasDB)
      const tearEncontrado = todasTeares.find(t => t.id === tearEditado);
      const maquinaIdReal = tearEncontrado?.numero ?? parseInt(tearEditado?.replace('TEAR-', '') || '1');

      const prioridadeOrdem = (editData.montagemPrioridade || '3°') as any;

      const novaOrdem = {
        op: editData.op || formData.op,
        cliente: editData.cliente || formData.cliente,
        referencia: formData.referencia,
        largura: parseFloat(formData.largura),
        cor: editData.cor || formData.cor,
        corBorracha: editData.corBorracha || corBorrachaFormData,
        metros: Math.round(metrosEditados),
        dataEntrega: formData.dataEntrega,
        tearAtribuido: tearEditado,
        maquinaId: maquinaIdReal, // ID real do banco
        bocasUtilizadas: 1,
        tempoProducaoMinutos: Math.round(calcularTempoProducao(metrosPorBoca, formData.referencia, 1)),
        status: 'AGUARDANDO' as const,
        observacoes: '', // Campo vazio para anotações manuais
        instrucoesProgramacao: formData.observacoes, // Instruções apenas para IA
        sequencia: sequenciaOrdem,
        dataEntrada: formData.dataEntrada,
        dataSaida: dataSaidaCalculada,
        numeroBoca: boca,
        metrosPorHora: Math.round(obterProduto(formData.referencia)?.velocidadeProducao || 16),
        tipoProducao: tipoProducao,
        prioridade: prioridadeOrdem,
      };

      const idCriado = await adicionarOrdem(novaOrdem);
      if (typeof idCriado === 'number') idsCriados.push(idCriado);
    }

    // HISTÓRICO: guarda o que foi preenchido, o que a IA sugeriu e o que foi lançado
    const nomeDoTear = (id: string | null | undefined) => {
      const t: any = todasTeares.find(x => x.id === id);
      return t?.nome || id || '-';
    };
    const aceitou = tearEditado === recomendacao.tear.id;
    const houveAjusteManual = Array.from(previewEdicao.values()).some(v => v && Object.keys(v).length > 0);
    const partesResumo = [
      recomendacao.semTearParaReposicao
        ? `Nenhum tear estava com o produto montado; a IA indicou o ${nomeDoTear(recomendacao.tear.id)}.`
        : `A IA sugeriu o ${nomeDoTear(recomendacao.tear.id)} com ${recomendacao.bocas} boca(s).`,
      aceitou
        ? 'A sugestão de tear foi aceita.'
        : `O tear foi trocado manualmente para o ${nomeDoTear(tearEditado)}.`,
      bocasDistribuidas.length !== recomendacao.bocas
        ? `A quantidade de bocas foi alterada para ${bocasDistribuidas.length}.`
        : '',
      `Lançada como ${tipoProducao === 'REPOSICAO' ? 'reposição' : 'montagem'} em ${bocasDistribuidas.length} boca(s) (${bocasDistribuidas.join(', ')}), cerca de ${Math.round(metrosPorBoca)} m por boca.`,
      dataSaidaCalculada ? `Saída prevista: ${dataSaidaCalculada.split('-').reverse().join('/')}.` : '',
      formData.observacoes ? 'As instruções de programação foram aplicadas na distribuição das bocas.' : '',
      houveAjusteManual ? 'Houve ajuste manual de valores na prévia antes de lançar.' : '',
      recomendacao.prazoAtendido === false ? 'Atenção: a IA avisou que as bocas disponíveis não cumprem a data de entrega.' : '',
    ].filter(Boolean);

    if (idsCriados.length > 0) {
      const tearHist = todasTeares.find(t => t.id === tearEditado);
      criarProgramacaoMutation.mutate({
        op: formData.op,
        cliente: formData.cliente,
        referencia: formData.referencia,
        largura: String(formData.largura),
        cor: formData.cor,
        corBorracha: corBorrachaFormData || undefined,
        metros: parseFloat(formData.metros),
        tipoProducao,
        dataEntrada: formData.dataEntrada,
        dataEntrega: formData.dataEntrega,
        dataSaida: dataSaidaCalculada || undefined,
        instrucoes: formData.observacoes || undefined,
        maquinaId: tearHist?.numero ?? parseInt(tearEditado?.replace('TEAR-', '') || '1'),
        tearNome: nomeDoTear(tearEditado),
        tearSugerido: nomeDoTear(recomendacao.tear.id),
        aceitouSugestao: aceitou,
        bocas: bocasDistribuidas,
        motivo: recomendacao.motivo,
        motivosDetalhados: recomendacao.motivosDetalhados || [],
        resumo: partesResumo.join(' '),
        ordemIds: idsCriados,
        bocasSugeridas: recomendacao.bocas,
        metrosPorHora: obterProduto(formData.referencia)?.velocidadeProducao || undefined,
      });
    }

    // REGISTRAR DECISÃO NA IA para aprendizado
    const tearEncontradoIA = todasTeares.find(t => t.id === tearEditado);
    const maquinaIdNum = tearEncontradoIA?.numero ?? parseInt(tearEditado?.replace('TEAR-', '') || '1');
    const ordensNoTear = ordens.filter(o => o.tearAtribuido === tearEditado);
    const referenciasVizinhas = Array.from(new Set(ordensNoTear.map(o => o.referencia).filter(Boolean)));
    const larguraVizinhas = Array.from(new Set(ordensNoTear.map(o => String(o.largura)).filter(Boolean)));
    const coresVizinhas = Array.from(new Set(ordensNoTear.map(o => o.cor).filter(Boolean)));
    const corBorrachaVizinhas = Array.from(new Set(ordensNoTear.map(o => o.corBorracha || '').filter(Boolean)));

    registrarDecisaoMutation.mutate({
      maquinaId: maquinaIdNum,
      tearNome: tearEditado || '',
      bocaAtribuida: bocasDistribuidas[0],
      totalBocasMaquina: todasTeares.find(t => t.id === tearEditado)?.bocas || 1,
      referencia: formData.referencia,
      largura: formData.largura,
      cor: formData.cor,
      corBorracha: corBorrachaFormData || undefined,
      metros: parseFloat(formData.metros),
      cliente: formData.cliente,
      tipoProducao: tipoProducao,
      foiSugestaoIA: true,
      usuarioAceitouSugestao: tearEditado === recomendacao.tear.id,
      tearSugeridoPelaIA: recomendacao.tear.id,
      bocaSugeridaPelaIA: recomendacao.bocaSugerida || bocasDistribuidas[0],
      referenciasVizinhas: JSON.stringify(referenciasVizinhas),
      larguraVizinhas: JSON.stringify(larguraVizinhas),
      coresVizinhas: JSON.stringify(coresVizinhas),
      corBorrachaVizinhas: JSON.stringify(corBorrachaVizinhas),
    });

    toast.success(`Ordem lançada em ${bocasDistribuidas.length} boca(s) no ${tearEditado}!`);

    setTimeout(() => {
      resetForm();
    }, 2000);
  };

  const tearSelecionado = tearEditado ? todasTeares.find(t => t.id === tearEditado) : null;

  return (
    <DashboardLayout>
      <div className="min-h-screen bg-background p-4 md:p-8">
        <div className="max-w-7xl mx-auto mb-6">
          <h1 className="text-2xl md:text-[28px] font-bold tracking-tight text-white">Nova ordem de produção</h1>
          <p className="mt-1 text-sm text-zinc-400">Preencha os dados da OP e a IA indica o melhor tear e as bocas para programar.</p>
        </div>
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
          {/* Formulário */}
          <div className="lg:col-span-2 space-y-4">
            <Card className="border border-zinc-800 bg-[#0d0e11] gap-0 py-0 overflow-hidden">
              <CardHeader className="border-b border-zinc-800 px-5 py-4 md:px-6">
                <div className="flex items-center justify-between gap-3">
                  <CardTitle className="text-[15px] font-semibold text-white">Dados da ordem</CardTitle>
                  <button
                    onClick={resetForm}
                    title="Limpar e iniciar nova programação"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold text-zinc-400 hover:text-white hover:bg-zinc-800 border border-zinc-700/70 hover:border-zinc-500 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Limpar
                  </button>
                </div>
              </CardHeader>
              <CardContent className="space-y-5 p-5 md:p-6">
                {/* Preencher pela ordem de produção (arquivo ou foto) */}
                <div className="rounded-lg border border-sky-500/30 bg-sky-500/[0.06] p-4">
                  <div className="flex items-start gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-sky-500/30 bg-sky-500/10 text-sky-400">
                      <ScanLine className="h-[18px] w-[18px]" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white">Preencher pela ordem de produção</p>
                      <p className="mt-0.5 text-[13px] leading-snug text-zinc-400">Envie o PDF ou uma foto da OP. O sistema lê, preenche os campos e já analisa. Você confere e confirma.</p>
                    </div>
                  </div>

                  <input
                    ref={inputArquivoRef}
                    type="file"
                    accept="image/*,application/pdf"
                    className="hidden"
                    onChange={(e) => { const arq = e.target.files?.[0]; e.target.value = ''; if (arq) lerArquivoDaOrdem(arq); }}
                  />
                  <input
                    ref={inputFotoRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    className="hidden"
                    onChange={(e) => { const arq = e.target.files?.[0]; e.target.value = ''; if (arq) lerArquivoDaOrdem(arq); }}
                  />

                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={leitura.estado === 'lendo'}
                      onClick={() => inputArquivoRef.current?.click()}
                      className="flex h-11 items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-[#0a0a0b] text-sm font-semibold text-zinc-100 transition-colors hover:border-sky-500/60 hover:text-white disabled:opacity-50"
                    >
                      <Upload className="h-4 w-4" /> Enviar arquivo
                    </button>
                    <button
                      type="button"
                      disabled={leitura.estado === 'lendo'}
                      onClick={() => inputFotoRef.current?.click()}
                      className="flex h-11 items-center justify-center gap-2 rounded-lg border border-zinc-700 bg-[#0a0a0b] text-sm font-semibold text-zinc-100 transition-colors hover:border-sky-500/60 hover:text-white disabled:opacity-50"
                    >
                      <Camera className="h-4 w-4" /> Tirar foto
                    </button>
                  </div>

                  <div aria-live="polite">
                    {leitura.estado === 'lendo' && (
                      <div className="mt-3 flex items-center gap-3 text-sm text-sky-100">
                        {leitura.previa && <img src={leitura.previa} alt="" className="h-12 w-12 rounded-md border border-zinc-700 object-cover" />}
                        <Loader2 className="h-4 w-4 shrink-0 animate-spin text-sky-400" />
                        <span>Lendo {leitura.nome || 'a ordem'}... leva alguns segundos.</span>
                      </div>
                    )}

                    {leitura.estado === 'erro' && (
                      <div role="alert" className="mt-3 flex gap-2.5 rounded-lg border border-rose-500/40 bg-rose-500/10 p-3">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                        <p className="text-sm text-rose-100">{leitura.erro}</p>
                      </div>
                    )}

                    {/* Ordem com várias linhas de produto: o PCP escolhe qual carregar */}
                    {itensLidos && itensLidos.length > 1 && (
                      <div className="mt-3">
                        <p className="text-sm text-zinc-200">Esta ordem tem {itensLidos.length} produtos. Escolha qual programar agora:</p>
                        <ul className="mt-2 space-y-1.5">
                          {itensLidos.map((item, i) => (
                            <li key={i}>
                              <button
                                type="button"
                                onClick={() => aplicarItemLido(item)}
                                className={`w-full rounded-lg border px-3 py-2.5 text-left text-sm transition-colors ${itemAplicado === item ? 'border-sky-500/70 bg-sky-500/10 text-white' : 'border-zinc-800 bg-[#0a0a0b] text-zinc-200 hover:border-sky-500/50'}`}
                              >
                                <span className="font-semibold">{item.referencia || 'Sem referência'}</span>
                                <span className="text-zinc-400"> · {item.largura ? `${item.largura} mm` : 'largura ?'} · {item.cor || 'cor ?'} · {item.metros ? `${item.metros.toLocaleString('pt-BR')} m` : 'metros ?'}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {itemAplicado && (
                      <div className="mt-3 space-y-2">
                        <div className="flex items-start gap-3 rounded-lg border border-emerald-500/40 bg-emerald-500/10 p-3">
                          {leitura.previa && <img src={leitura.previa} alt="Ordem enviada" className="h-12 w-12 shrink-0 rounded-md border border-zinc-700 object-cover" />}
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-emerald-100">Campos preenchidos pela leitura</p>
                            <p className="mt-0.5 text-[13px] text-emerald-200/90">Confira com o documento antes de confirmar a programação. Nada é lançado sozinho.</p>
                          </div>
                        </div>

                        {itemAplicado.camposFaltando.length > 0 && (
                          <div role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 p-3">
                            <p className="text-sm font-semibold text-rose-100">Não encontrei no documento: {itemAplicado.camposFaltando.join(', ')}</p>
                            <p className="mt-0.5 text-[13px] text-rose-200/90">Preencha esses campos e clique em Analisar ordem.</p>
                          </div>
                        )}

                        {itemAplicado.avisos.length > 0 && (
                          <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3">
                            <p className="text-sm font-semibold text-amber-100">Para conferir</p>
                            <ul className="mt-1 space-y-1">
                              {itemAplicado.avisos.map((a, i) => (
                                <li key={i} className="flex gap-2 text-[13px] text-amber-100/90"><span>•</span><span>{a}</span></li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {itemAplicado.observacoes && (
                          <p className="rounded-lg border border-zinc-800 bg-[#0a0a0b] p-3 text-[13px] text-zinc-300">
                            <span className="font-semibold text-zinc-200">Observações da ordem:</span> {itemAplicado.observacoes}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* OP e Cliente */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-[12px] font-semibold uppercase tracking-wider text-zinc-400">OP*</Label>
                    <Input
                      placeholder="Número OP"
                      value={formData.op}
                      onChange={(e) => handleFormChange('op', e.target.value)}
                      className="brutalist-input text-sm mt-1.5 h-11"
                    />
                  </div>
                  <div>
                    <Label className="text-[12px] font-semibold uppercase tracking-wider text-zinc-400">CLIENTE*</Label>
                    <Input
                      placeholder="Nome do cliente"
                      value={formData.cliente}
                      onChange={(e) => handleFormChange('cliente', e.target.value)}
                      className="brutalist-input text-sm mt-1.5 h-11"
                    />
                  </div>
                </div>

                {/* Produto - Campo de pesquisa com lupa */}
                <div className="relative">
                  <div className="flex items-center justify-between">
                    <Label className="text-[12px] font-semibold uppercase tracking-wider text-zinc-400">REFERÊNCIA*</Label>
                    <Link href="/config#produtos" className="text-[11px] flex items-center gap-1 font-semibold text-sky-400 hover:text-sky-300 transition-colors">
                      <Plus className="w-3 h-3" /> Novo produto
                    </Link>
                  </div>
                  <div className="relative mt-1.5">
                    <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none z-10" />
                    <Input
                      ref={refSearchInputRef}
                      type="search"
                      name="ref-search-field-no-autofill"
                      id="ref-search-field-no-autofill"
                      placeholder="Pesquisar referência ou nome..."
                      value={refSearchOpen ? refSearchTerm : (formData.referencia ? `${formData.referencia}${produtoSelecionado ? ` - ${produtoSelecionado.nome}` : ''}` : '')}
                      onChange={(e) => {
                        setRefSearchTerm(e.target.value);
                        if (!refSearchOpen) setRefSearchOpen(true);
                      }}
                      onFocus={() => {
                        setRefSearchOpen(true);
                        setRefSearchTerm('');
                      }}
                      className="brutalist-input text-sm pl-9 pr-8 h-11"
                      autoComplete="off"
                    />
                    {formData.referencia && !refSearchOpen && (
                      <button
                        type="button"
                        onClick={() => {
                          handleFormChange('referencia', '');
                          setRefSearchTerm('');
                          setRefSearchOpen(true);
                          setTimeout(() => refSearchInputRef.current?.focus(), 50);
                        }}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground z-10"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                  {refSearchOpen && (
                    <div
                      ref={refDropdownRef}
                      className="absolute z-50 w-full mt-1 bg-popover border-2 border-border shadow-sm max-h-60 overflow-y-auto"
                    >
                      {produtosFiltrados.length === 0 ? (
                        <div className="p-3 text-sm text-muted-foreground font-mono text-center">
                          Nenhum produto encontrado
                        </div>
                      ) : (
                        produtosFiltrados.map(([ref, prod]) => (
                          <button
                            key={ref}
                            type="button"
                            onClick={() => {
                              handleFormChange('referencia', ref);
                              setRefSearchOpen(false);
                              setRefSearchTerm('');
                            }}
                            className={`w-full text-left px-3 py-2 text-sm font-mono hover:bg-accent hover:text-accent-foreground transition-colors border-b border-border/50 last:border-b-0 ${formData.referencia === ref ? 'bg-primary/10 text-primary font-bold' : ''
                              }`}
                          >
                            <span className="font-bold">{ref}</span>
                            <span className="text-muted-foreground"> - {prod.nome}</span>
                            {prod.largura && <span className="text-xs text-muted-foreground ml-2">({prod.largura}mm)</span>}
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>

                {/* Largura e Cor */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-[12px] font-semibold uppercase tracking-wider text-zinc-400">LARGURA (MM)*</Label>
                    <Input
                      type="number"
                      placeholder="Largura"
                      value={formData.largura}
                      onChange={(e) => handleFormChange('largura', e.target.value)}
                      className="brutalist-input text-sm mt-1.5 h-11"
                    />
                  </div>
                  <div>
                    <Label className="text-[12px] font-semibold uppercase tracking-wider text-zinc-400">COR*</Label>
                    <Input
                      placeholder="Cor"
                      value={formData.cor}
                      onChange={(e) => handleFormChange('cor', e.target.value)}
                      className="brutalist-input text-sm mt-1.5 h-11"
                    />
                  </div>
                </div>

                {/* Cor Borracha para EL */}
                {formData.referencia.startsWith('EL') && (
                  <div>
                    <Label className="text-[12px] font-semibold uppercase tracking-wider text-zinc-400">COR BORRACHA*</Label>
                    <Input
                      placeholder="Cor da borracha"
                      value={corBorrachaFormData}
                      onChange={(e) => setCorBorrachaFormData(e.target.value)}
                      className="brutalist-input text-sm mt-1.5 h-11 border-2 border-yellow-400"
                    />
                  </div>
                )}

                {/* Metros */}
                <div>
                  <Label className="text-[12px] font-semibold uppercase tracking-wider text-zinc-400">QUANTIDADE (METROS)*</Label>
                  <Input
                    type="number"
                    placeholder="Metros"
                    value={formData.metros}
                    onChange={(e) => handleFormChange('metros', e.target.value)}
                    className="brutalist-input text-sm mt-1.5 h-11"
                  />
                </div>

                {/* Datas */}

                {/* Tipo de Produção */}
                <div>
                  <Label className="text-[12px] font-semibold uppercase tracking-wider text-zinc-400">TIPO DE PRODUÇÃO*</Label>
                  <Select
                    value={tipoProducao}
                    onValueChange={(value) => {
                      setTipoProducao(value as 'REPOSICAO' | 'MONTAGEM');
                      // A regra de escolha do tear muda com o tipo: refaz a análise se já havia uma
                      if (recomendacao) analisarOrdem(value as 'REPOSICAO' | 'MONTAGEM');
                    }}
                  >
                    <SelectTrigger className="brutalist-input text-sm mt-1.5 !h-11 w-full">
                      <SelectValue placeholder="Selecione o tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="REPOSICAO">REPOSIÇÃO</SelectItem>
                      <SelectItem value="MONTAGEM">MONTAGEM</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-[12px] font-semibold uppercase tracking-wider text-zinc-400">DATA ENTRADA*</Label>
                    <Input
                      type="date"
                      value={formData.dataEntrada}
                      onChange={(e) => handleFormChange('dataEntrada', e.target.value)}
                      className="brutalist-input text-sm mt-1.5 h-11"
                    />
                  </div>
                  <div>
                    <Label className="text-[12px] font-semibold uppercase tracking-wider text-zinc-400">DATA ENTREGA*</Label>
                    <Input
                      type="date"
                      value={formData.dataEntrega}
                      onChange={(e) => handleFormChange('dataEntrega', e.target.value)}
                      className="brutalist-input text-sm mt-1.5 h-11"
                    />
                  </div>
                </div>

                {/* Instruções de Programação */}
                <div>
                  <Label className="text-[12px] font-semibold uppercase tracking-wider text-zinc-400">INSTRUÇÕES DE PROGRAMAÇÃO</Label>
                  <Textarea
                    placeholder="Ex: programar da boca 1 à boca 5, deixar bocas 6-10 livres"
                    value={formData.observacoes}
                    onChange={(e) => handleFormChange('observacoes', e.target.value)}
                    className="brutalist-input text-sm mt-1.5 min-h-24"
                  />
                  <p className="text-xs text-zinc-500 mt-1.5">
                    Opcional. A IA segue essas instruções ao distribuir as bocas.
                  </p>
                </div>

                {erro && (
                  <div role="alert" className="flex gap-2.5 p-3 bg-rose-500/10 border border-rose-500/40 rounded-lg">
                    <AlertCircle className="h-5 w-5 text-rose-400 flex-shrink-0 mt-0.5" />
                    <span className="text-sm text-rose-200">{erro}</span>
                  </div>
                )}

                <button
                  onClick={() => analisarOrdem()}
                  className="w-full h-12 rounded-lg bg-sky-500 hover:bg-sky-400 active:scale-[0.99] text-white text-[15px] font-semibold flex items-center justify-center gap-2 transition-all shadow-[0_6px_24px_-8px_rgba(14,165,233,0.6)]"
                >
                  <Zap className="h-4 w-4" />
                  <span>Analisar ordem</span>
                </button>
              </CardContent>
            </Card>
          </div>

          {/* Recomendação e Edição */}
          {!recomendacao && (
            <div className="lg:col-span-3 hidden lg:flex flex-col rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 p-8 md:p-10 min-h-[420px] justify-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-lg border border-sky-500/30 bg-sky-500/10 text-sky-400">
                <Zap className="h-5 w-5" />
              </span>
              <h2 className="mt-5 text-xl font-bold tracking-tight text-white">A recomendação aparece aqui</h2>
              <p className="mt-2 max-w-md text-sm leading-relaxed text-zinc-400">
                Depois de analisar, você vê o tear sugerido, o motivo da escolha e as bocas, e pode ajustar tudo antes de lançar.
              </p>
              <ol className="mt-8 space-y-4">
                {[
                  ["Preencha a ordem", "OP, cliente, referência, metros e datas."],
                  ["Analise", "A IA compara largura, cor e ocupação dos teares."],
                  ["Revise e lance", "Troque o tear ou as bocas se precisar e confirme."],
                ].map(([titulo, texto], i) => (
                  <li key={titulo} className="flex gap-4">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-zinc-700 text-[12px] font-bold text-zinc-300">{i + 1}</span>
                    <div>
                      <p className="text-sm font-semibold text-zinc-100">{titulo}</p>
                      <p className="text-sm text-zinc-500">{texto}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}
          {recomendacao && (
            <div className="lg:col-span-3 space-y-4">
              {/* Tear Recomendado */}
              <Card className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950/60 p-0 gap-0 shadow-sm">
                <CardHeader className="flex flex-row items-center gap-3 border-b border-zinc-800 bg-zinc-900/50 p-4 sm:px-6">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-500/15 ring-1 ring-emerald-500/30">
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Tear recomendado</p>
                    <CardTitle className="truncate text-lg font-bold leading-tight text-zinc-100 sm:text-xl">
                      {tearSelecionado ? ((tearSelecionado as any).nome || `Tear ${(tearSelecionado as any).numero}`) : 'Escolha um tear'}
                    </CardTitle>
                  </div>
                  {recomendacao.confianca !== undefined && (
                    <div className="ml-auto shrink-0 text-right">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Confiança</p>
                      <p className="text-lg font-bold leading-tight text-zinc-100">{recomendacao.confianca}%</p>
                    </div>
                  )}
                </CardHeader>
                <CardContent className="space-y-5 p-4 sm:p-6">
                  {/* Reposição sem tear com o produto montado */}
                  {recomendacao.semTearParaReposicao && tipoProducao === 'REPOSICAO' && (
                    <div role="alert" className="rounded-lg border border-amber-500/40 border-l-4 border-l-amber-500 bg-amber-500/10 p-4">
                      <div className="flex gap-3">
                        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-amber-300">Não há onde repor este produto</p>
                          <p className="mt-1 text-sm leading-relaxed text-zinc-300">
                            Nenhum tear está com <strong className="font-semibold text-zinc-100">{formData.referencia}</strong> na largura <strong className="font-semibold text-zinc-100">{formData.largura} mm</strong> montado.
                            Reposição só entra em tear que já está com a mesma referência e largura. O tear abaixo é a melhor opção para montar.
                          </p>
                          <button
                            type="button"
                            onClick={() => { setTipoProducao('MONTAGEM'); analisarOrdem('MONTAGEM'); }}
                            className="mt-3 inline-flex h-10 w-full items-center justify-center rounded-md bg-amber-500 px-4 text-sm font-semibold text-black transition-colors hover:bg-amber-400 sm:w-auto"
                          >
                            Mudar para montagem
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Reposição que não cumpre o prazo */}
                  {recomendacao.prazoAtendido === false && tipoProducao === 'REPOSICAO' && (
                    <div role="alert" className="flex gap-3 rounded-lg border border-rose-500/40 border-l-4 border-l-rose-500 bg-rose-500/10 p-4">
                      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
                      <p className="text-sm leading-relaxed text-zinc-300">
                        <span className="font-semibold text-rose-300">A data de entrega não fecha.</span> Mesmo usando todas as bocas que estão com o produto, não dá para terminar antes da entrega. Veja o detalhe abaixo.
                      </p>
                    </div>
                  )}

                  {/* Produção acima de 6 horas com as bocas escolhidas */}
                  {horasProducao > 6.01 && (
                    <div role="alert" className="flex gap-3 rounded-lg border border-amber-500/40 border-l-4 border-l-amber-500 bg-amber-500/10 p-4">
                      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                      <p className="text-sm leading-relaxed text-zinc-300">
                        <span className="font-semibold text-amber-300">Produção de {horasProducao.toFixed(1).replace('.', ',')} horas.</span>{' '}
                        A meta é de 3 a 6 horas por programação.{' '}
                        {recomendacao.horasForaDaFaixa
                          ? 'Não há bocas suficientes neste tear para chegar na meta.'
                          : 'Aumente as bocas a usar para reduzir o tempo.'}
                      </p>
                    </div>
                  )}

                  {/* Motivo da Recomendação */}
                  <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-4">
                    <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-wider text-sky-400">
                      <Lightbulb className="h-4 w-4" /> Por que este tear
                    </p>
                    <p className="mt-2 text-sm font-medium leading-relaxed text-zinc-100">{recomendacao.motivo}</p>
                    {recomendacao.motivosDetalhados && recomendacao.motivosDetalhados.length > 1 && (
                      <ul className="mt-3 space-y-1.5">
                        {recomendacao.motivosDetalhados.slice(1).map((m: string, i: number) => (
                          <li key={i} className="flex gap-2 text-[13px] leading-snug text-zinc-400">
                            <span className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-zinc-500" />
                            <span>{m}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {(recomendacao.sequenciaRecomendada || (recomendacao.bocasRecomendadas && recomendacao.bocasRecomendadas.length > 0)) && (
                      <div className="mt-3 flex flex-wrap gap-2 border-t border-zinc-800 pt-3">
                        {recomendacao.sequenciaRecomendada && (
                          <span className="rounded-md border border-zinc-800 bg-zinc-950/60 px-2.5 py-1 text-xs font-medium text-zinc-300">
                            {recomendacao.sequenciaRecomendada}
                          </span>
                        )}
                        {recomendacao.bocasRecomendadas && recomendacao.bocasRecomendadas.length > 0 && (
                          <span className="rounded-md border border-zinc-800 bg-zinc-950/60 px-2.5 py-1 text-xs font-medium text-zinc-300">
                            Bocas (do meio para fora): <strong className="font-semibold text-zinc-100">{recomendacao.bocasRecomendadas.join(' → ')}</strong>
                          </span>
                        )}
                      </div>
                    )}
                    {recomendacao.confianca !== undefined && (
                      <div className="mt-3 flex items-center gap-3">
                        <span className="text-xs text-zinc-500">Confiança da IA</span>
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-800">
                          <div className="h-full rounded-full bg-sky-500" style={{ width: `${Math.max(0, Math.min(100, recomendacao.confianca))}%` }} />
                        </div>
                        <span className="text-xs font-semibold text-zinc-300">{recomendacao.confianca}%</span>
                      </div>
                    )}
                  </div>

                  {/* Seleção de Tear */}
                  <div>
                    <Label className="text-[12px] font-semibold uppercase tracking-wider text-zinc-400">SELECIONAR TEAR</Label>
                    <Select value={tearEditado || ''} onValueChange={handleTearChange}>
                      <SelectTrigger className="brutalist-input text-sm mt-1.5 !h-11 w-full">
                        <SelectValue placeholder="Selecione um tear" />
                      </SelectTrigger>
                      <SelectContent>
                        {todasTeares.map(tear => (
                          <SelectItem key={tear.id} value={tear.id}>
                            {(tear as any).nome || `TEAR ${tear.numero}`} ({tear.bocas} bocas)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Informações do Tear */}
                  {tearSelecionado && (
                    <div className="grid grid-cols-2 gap-3 sm:gap-4">
                      <div>
                        <Label className="text-[12px] font-semibold uppercase tracking-wider text-zinc-400">BOCAS DISPONÍVEIS</Label>
                        <p className="mt-1.5 flex h-11 items-center rounded-sm border border-zinc-800 bg-zinc-900/50 px-3 text-base font-semibold text-zinc-100">{tearSelecionado.bocas}</p>
                      </div>
                      <div>
                        <Label className="text-[12px] font-semibold uppercase tracking-wider text-zinc-400">BOCAS A USAR</Label>
                        <Input
                          type="number"
                          min="1"
                          max={tearSelecionado.bocas}
                          value={bocasEditadas || ''}
                          onChange={(e) => handleBocasChange(parseInt(e.target.value) || 1)}
                          className="brutalist-input mt-1.5 !h-11 text-base"
                        />
                      </div>
                    </div>
                  )}

                  {/* Ajuste manual mantido na reanálise */}
                  {ajusteMantido && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-sky-500/40 bg-sky-500/10 px-4 py-3">
                      <p className="text-sm text-zinc-200">{ajusteMantido}</p>
                      <button
                        type="button"
                        onClick={() => analisarOrdem(undefined, true)}
                        className="rounded-md border border-sky-500/50 px-3 py-1.5 text-xs font-semibold text-sky-400 transition-colors hover:bg-sky-500/15"
                      >
                        Usar a sugestão da IA
                      </button>
                    </div>
                  )}

                  {/* Cálculos */}
                  <div className="grid grid-cols-2 gap-3 sm:gap-4">
                    <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-3 sm:p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Horas de produção</p>
                      <p className={`mt-1 text-lg font-bold xl:text-2xl ${horasProducao > 6.01 ? 'text-amber-300' : 'text-zinc-100'}`}>
                        {horasProducao.toFixed(2).replace('.', ',')} <span className="text-sm font-medium text-zinc-500">h</span>
                      </p>
                    </div>
                    <div className="rounded-lg border border-zinc-800 bg-zinc-900/50 p-3 sm:p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">Saída estimada</p>
                      <p className="mt-1 text-lg font-bold text-zinc-100 xl:text-2xl">
                        {dataSaidaCalculada ? dataSaidaCalculada.split('-').reverse().join('/') : 'Calculando...'}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={confirmarProgramacao}
                    disabled={ordemConfirmada}
                    className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-60 sm:text-base"
                  >
                    <CheckCircle2 className="h-5 w-5" />
                    {ordemConfirmada ? 'Programação confirmada' : 'Confirmar programação'}
                  </button>
                </CardContent>
              </Card>

              {/* Preview da Programação */}
              {tearSelecionado && bocasEditadas && (
                <Card className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950/60 p-0 gap-0 shadow-sm">
                  <CardHeader className="border-b border-zinc-800 bg-zinc-900/50 p-4 sm:px-6">
                    <CardTitle className="text-sm font-semibold uppercase tracking-wider text-zinc-200">Prévia · Programação da máquina</CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 sm:p-6">
                    <div className="overflow-x-auto">
                      <table className="paleta-original w-full text-xs font-mono border-collapse bg-white text-black border-2 border-black">
                        <thead>
                          <tr className="bg-primary/15 border-2 border-primary/50">
                            <th className="border-2 border-black bg-gray-100 font-bold p-2 text-left">BOCA</th>
                            <th className="border-2 border-black bg-gray-100 font-bold p-2 text-left">OP</th>
                            <th className="border-2 border-black bg-gray-100 font-bold p-2 text-left">CLIENTE</th>
                            <th className="border-2 border-black bg-gray-100 font-bold p-2 text-left">REF</th>
                            <th className="border-2 border-black bg-gray-100 font-bold p-2 text-left">LARGURA</th>
                            <th className="border-2 border-black bg-gray-100 font-bold p-2 text-left">COR</th>
                            {formData.referencia.startsWith('EL') && (
                              <th className="border-2 border-black bg-gray-100 font-bold p-2 text-left">COR BORRACHA</th>
                            )}
                            <th className="border-2 border-black bg-gray-100 font-bold p-2 text-right">METROS</th>
                            <th className="border-2 border-black bg-gray-100 font-bold p-2 text-right">HORAS</th>
                            <th className="border-2 border-black bg-gray-100 font-bold p-2 text-left">ENTRADA</th>
                            <th className="border-2 border-black bg-gray-100 font-bold p-2 text-left">SAÍDA</th>
                            <th className="border-2 border-black bg-gray-100 font-bold p-2 text-left">ENTREGA</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bocasDistribuidasEfetivas.map((boca, index) => {
                            const numBocas = bocasDistribuidasEfetivas.length;
                            const cellKey = `boca-${boca}`;
                            const metrosNestaBoca = metrosDivididos[index] ?? 0;
                            const produto = obterProduto(formData.referencia);
                            const velocidade = produto?.velocidadeProducao || 1;
                            const horasNestaBoca = metrosNestaBoca / velocidade;
                            const isEditingThisRow = previewEditando === cellKey;

                            return (
                              <tr key={boca} className="border-2 border-primary/50 hover:bg-primary/10 cursor-pointer" onClick={() => setPreviewEditando(cellKey)}>
                                <td className="border border-black p-2">{boca}</td>
                                <td className="border border-black p-2">
                                  {isEditingThisRow ? (
                                    <input type="text" value={getPreviewCellValue(cellKey, 'op', formData.op)} onChange={(e) => handlePreviewCellChange(cellKey, 'op', e.target.value)} className="w-full px-1 border border-border/40" />
                                  ) : getPreviewCellValue(cellKey, 'op', formData.op)}
                                </td>
                                <td className="border border-black p-2">
                                  {isEditingThisRow ? (
                                    <input type="text" value={getPreviewCellValue(cellKey, 'cliente', formData.cliente)} onChange={(e) => handlePreviewCellChange(cellKey, 'cliente', e.target.value)} className="w-full px-1 border border-border/40" />
                                  ) : getPreviewCellValue(cellKey, 'cliente', formData.cliente)}
                                </td>
                                <td className="border border-black p-2">{formData.referencia}</td>
                                <td className="border border-black p-2">{formData.largura}</td>
                                <td className="border border-black p-2">
                                  {isEditingThisRow ? (
                                    <input type="text" value={getPreviewCellValue(cellKey, 'cor', formData.cor)} onChange={(e) => handlePreviewCellChange(cellKey, 'cor', e.target.value)} className="w-full px-1 border border-border/40" />
                                  ) : getPreviewCellValue(cellKey, 'cor', formData.cor)}
                                </td>
                                {formData.referencia.startsWith('EL') && (
                                  <td className="border border-black p-2">
                                    {isEditingThisRow ? (
                                      <input type="text" value={getPreviewCellValue(cellKey, 'corBorracha', corBorrachaFormData)} onChange={(e) => handlePreviewCellChange(cellKey, 'corBorracha', e.target.value)} className="w-full px-1 border border-border/40" />
                                    ) : getPreviewCellValue(cellKey, 'corBorracha', corBorrachaFormData)}
                                  </td>
                                )}
                                <td className="border border-black p-2 text-right">
                                  {isEditingThisRow ? (
                                    <input type="number" value={getPreviewCellValue(cellKey, 'metros', String(metrosNestaBoca))} onChange={(e) => handlePreviewCellChange(cellKey, 'metros', e.target.value)} className="w-full px-1 border border-border/40 text-right" />
                                  ) : getPreviewCellValue(cellKey, 'metros', String(metrosNestaBoca))}
                                </td>
                                <td className="border border-black p-2 text-right">{horasNestaBoca.toFixed(2)}</td>
                                <td className="border border-black p-2">{formData.dataEntrada ? formData.dataEntrada.split('-').reverse().join('/') : ''}</td>
                                <td className="border border-black p-2">{dataSaidaCalculada ? dataSaidaCalculada.split('-').reverse().join('/') : ''}</td>
                                <td className="border border-black p-2">{formData.dataEntrega ? formData.dataEntrega.split('-').reverse().join('/') : ''}</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <div className="mt-4 rounded-lg border border-zinc-800 bg-zinc-900/50 p-3">
                      <p className="font-mono text-xs text-zinc-200">
                        <strong>RESUMO:</strong> {bocasDistribuidasEfetivas.length} boca(s) | {totalMetrosDigitado.toLocaleString('pt-BR')} metros | {horasProducao.toFixed(2)} horas | Saída: {dataSaidaCalculada ? dataSaidaCalculada.split('-').reverse().join('/') : ''}
                      </p>
                      <p className={`font-mono text-xs mt-1.5 ${somaDiferenteDoTotal ? 'text-amber-300 font-bold' : 'text-zinc-400'}`}>
                        Soma das bocas: {somaDasBocas.toLocaleString('pt-BR')} m
                        {somaDiferenteDoTotal
                          ? ` — diferente do total digitado (${totalMetrosDigitado.toLocaleString('pt-BR')} m) por causa de ajuste manual. Será lançado o que está na tabela.`
                          : ' — igual ao total digitado.'}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Preview da Montagem */}
              {tearSelecionado && bocasEditadas && tipoProducao === 'MONTAGEM' && (
                <Card className="overflow-hidden rounded-xl border border-zinc-800 bg-zinc-950/60 p-0 gap-0 shadow-sm mt-4">
                  <CardHeader className="border-b border-zinc-800 bg-zinc-900/50 p-4 sm:px-6">
                    <CardTitle className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-zinc-200"><span className="h-2 w-2 rounded-full bg-indigo-500" />Prévia · Planilha de montagem</CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 sm:p-6">
                    <div className="overflow-x-auto">
                      <table className="paleta-original w-full text-xs font-mono border-collapse bg-white text-black border-2 border-black">
                        <thead>
                          <tr className="bg-indigo-100 border-2 border-indigo-300">
                            <th className="border-2 border-black bg-indigo-200 font-bold p-2 text-left">TEAR</th>
                            <th className="border-2 border-black bg-indigo-200 font-bold p-2 text-left">
                              <select 
                                className="bg-transparent font-bold cursor-pointer outline-none appearance-none hover:text-indigo-700 transition"
                                onChange={(e) => {
                                  const val = e.target.value;
                                  if (!val) return;
                                  const novoMapa = new Map(previewEdicao);
                                  bocasDistribuidasEfetivas.forEach(b => {
                                    const k = `boca-${b}`;
                                    novoMapa.set(k, { ...(novoMapa.get(k) || {}), montagemPrioridade: val });
                                  });
                                  setPreviewEdicao(novoMapa);
                                  e.target.value = ""; // Resetar para mostrar "PRIORIDADE"
                                }}
                              >
                                <option value="" hidden>PRIORIDADE ▾</option>
                                <option value="1°">Mudar todas para 1°</option>
                                <option value="2°">Mudar todas para 2°</option>
                                <option value="3°">Mudar todas para 3°</option>
                              </select>
                            </th>
                            <th className="border-2 border-black bg-indigo-200 font-bold p-2 text-left">BOCA</th>
                            <th className="border-2 border-black bg-indigo-200 font-bold p-2 text-left">CLIENTE</th>
                            <th className="border-2 border-black bg-indigo-200 font-bold p-2 text-left">OP</th>
                            <th className="border-2 border-black bg-indigo-200 font-bold p-2 text-left">REFERÊNCIA</th>
                            <th className="border-2 border-black bg-indigo-200 font-bold p-2 text-left">LARGURA</th>
                            <th className="border-2 border-black bg-indigo-200 font-bold p-2 text-left">COR</th>
                            <th className="border-2 border-black bg-indigo-200 font-bold p-2 text-left">METROS</th>
                            <th className="border-2 border-black bg-indigo-200 font-bold p-2 text-left">ENTRADA</th>
                            <th className="border-2 border-black bg-indigo-200 font-bold p-2 text-left">SAÍDA</th>
                            <th className="border-2 border-black bg-indigo-200 font-bold p-2 text-left">ENTREGA</th>
                            <th className="border-2 border-black bg-indigo-200 font-bold p-2 text-left">ANOTAÇÕES</th>
                          </tr>
                        </thead>
                        <tbody>
                          {bocasDistribuidasEfetivas.map((boca, index) => {
                            const numBocas = bocasDistribuidasEfetivas.length;
                            const cellKey = `boca-${boca}`;
                            const isEditingThisRow = previewEditando === cellKey;
                            const metrosNestaBoca = metrosDivididos[index] ?? 0;

                            return (
                              <tr key={`montagem-${boca}`} className="border-2 border-indigo-500/50 hover:bg-indigo-500/10 cursor-pointer" onClick={() => setPreviewEditando(cellKey)}>
                                <td className="border border-black p-2 bg-indigo-50 font-bold">{(tearSelecionado as any).nome || tearSelecionado.numero}</td>
                                <td className="border border-black p-2 bg-yellow-100 font-bold">
                                  {isEditingThisRow ? (
                                    <select 
                                      value={getPreviewCellValue(cellKey, 'montagemPrioridade', '3°')} 
                                      onChange={(e) => handlePreviewCellChange(cellKey, 'montagemPrioridade', e.target.value)} 
                                      onClick={(e) => e.stopPropagation()}
                                      className="w-full px-1 flex-1 border border-indigo-300 bg-white"
                                    >
                                      <option value="1°">1°</option>
                                      <option value="2°">2°</option>
                                      <option value="3°">3°</option>
                                    </select>
                                  ) : getPreviewCellValue(cellKey, 'montagemPrioridade', '3°')}
                                </td>
                                <td className="border border-black p-2">{boca}</td>
                                <td className="border border-black p-2">
                                  {isEditingThisRow ? (
                                    <input type="text" value={getPreviewCellValue(cellKey, 'cliente', formData.cliente)} onChange={(e) => handlePreviewCellChange(cellKey, 'cliente', e.target.value)} className="w-full px-1 border border-indigo-300" />
                                  ) : getPreviewCellValue(cellKey, 'cliente', formData.cliente)}
                                </td>
                                <td className="border border-black p-2">
                                  {isEditingThisRow ? (
                                    <input type="text" value={getPreviewCellValue(cellKey, 'op', formData.op)} onChange={(e) => handlePreviewCellChange(cellKey, 'op', e.target.value)} className="w-full px-1 border border-indigo-300" />
                                  ) : getPreviewCellValue(cellKey, 'op', formData.op)}
                                </td>
                                <td className="border border-black p-2">{formData.referencia}</td>
                                <td className="border border-black p-2">{formData.largura}</td>
                                <td className="border border-black p-2">
                                  {isEditingThisRow ? (
                                    <input type="text" value={getPreviewCellValue(cellKey, 'cor', formData.cor)} onChange={(e) => handlePreviewCellChange(cellKey, 'cor', e.target.value)} className="w-full px-1 border border-indigo-300" />
                                  ) : getPreviewCellValue(cellKey, 'cor', formData.cor)}
                                </td>
                                <td className="border border-black p-2">
                                  {isEditingThisRow ? (
                                    <input type="number" value={getPreviewCellValue(cellKey, 'metros', String(metrosNestaBoca))} onChange={(e) => handlePreviewCellChange(cellKey, 'metros', e.target.value)} className="w-full px-1 border border-indigo-300" />
                                  ) : getPreviewCellValue(cellKey, 'metros', String(metrosNestaBoca))}
                                </td>
                                <td className="border border-black p-2">{formData.dataEntrada}</td>
                                <td className="border border-black p-2">{dataSaidaCalculada}</td>
                                <td className="border border-black p-2">{formData.dataEntrega}</td>
                                <td className="border border-black p-2">
                                  {isEditingThisRow ? (
                                    <input type="text" value={getPreviewCellValue(cellKey, 'anotacoes', '')} onChange={(e) => handlePreviewCellChange(cellKey, 'anotacoes', e.target.value)} className="w-full px-1 border border-indigo-300" />
                                  ) : getPreviewCellValue(cellKey, 'anotacoes', '')}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </div>

        {/* O que o sistema aprendeu observando o PCP */}
        <section className="max-w-7xl mx-auto mt-10" aria-labelledby="titulo-aprendizado">
          <h2 id="titulo-aprendizado" className="text-xl font-bold tracking-tight text-white flex items-center gap-2.5">
            <GraduationCap className="h-5 w-5 text-sky-400" />
            O que o sistema aprendeu com você
          </h2>
          <p className="mt-1 text-sm text-zinc-400">
            A cada programação lançada, o sistema compara o que sugeriu com o que você deixou valendo, inclusive trocas feitas depois. As mais recentes pesam mais.
          </p>

          {aprendizado.totalObservadas === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 p-6">
              <p className="text-sm font-semibold text-zinc-200">Ainda não há programações para aprender</p>
              <p className="mt-1 text-sm text-zinc-500">
                O aprendizado começa na primeira ordem lançada por esta tela. Com {MINIMO_PARA_APRENDER} programações da mesma referência, o sistema passa a sugerir o tear e o ritmo de horas que você costuma usar.
              </p>
            </div>
          ) : (
            <div className="mt-4 rounded-xl border border-zinc-800 bg-[#0d0e11] overflow-hidden">
              <dl className="grid grid-cols-2 lg:grid-cols-4 divide-x divide-y lg:divide-y-0 divide-zinc-800">
                {[
                  ['Programações observadas', String(aprendizado.totalObservadas), 'base do aprendizado'],
                  ['Tear sugerido mantido', aprendizado.acertoTear === null ? '-' : `${aprendizado.acertoTear}%`,
                    aprendizado.acertoTearRecente === null ? 'das programações' : `${aprendizado.acertoTearRecente}% nas 10 mais recentes`],
                  ['Bocas sugeridas mantidas', aprendizado.acertoBocas === null ? '-' : `${aprendizado.acertoBocas}%`, 'das programações'],
                  ['Seu ritmo de produção', aprendizado.horasHabituais === null ? '-' : `${aprendizado.horasHabituais.toFixed(1).replace('.', ',')} h`,
                    aprendizado.horasHabituais === null ? `a partir de ${MINIMO_PARA_APRENDER} programações` : 'por programação, em geral'],
                ].map(([rotulo, valor, apoio]) => (
                  <div key={rotulo} className="px-5 py-4">
                    <dt className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">{rotulo}</dt>
                    <dd className="mt-1.5 text-2xl font-bold text-white tabular-nums">{valor}</dd>
                    <p className="mt-0.5 text-xs text-zinc-500">{apoio}</p>
                  </div>
                ))}
              </dl>

              <div className="border-t border-zinc-800 overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead className="text-[11px] uppercase tracking-wider text-zinc-400">
                    <tr>
                      <th className="px-5 py-3 font-semibold whitespace-nowrap">Referência</th>
                      <th className="px-5 py-3 font-semibold whitespace-nowrap">Programações</th>
                      <th className="px-5 py-3 font-semibold whitespace-nowrap">Tear que você costuma usar</th>
                      <th className="px-5 py-3 font-semibold whitespace-nowrap">Bocas</th>
                      <th className="px-5 py-3 font-semibold whitespace-nowrap">Horas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-800/70">
                    {aprendizado.referencias.slice(0, 12).map(r => (
                      <tr key={r.referencia}>
                        <td className="px-5 py-3 font-medium text-white whitespace-nowrap">{r.referencia}</td>
                        <td className="px-5 py-3 text-zinc-300 tabular-nums">{r.total}</td>
                        <td className="px-5 py-3 text-zinc-300">
                          {r.tearPreferido
                            ? <span><span className="font-semibold text-sky-300">{r.tearPreferido.nome}</span> <span className="text-zinc-500">({r.tearPreferido.vezes} de {r.tearPreferido.total})</span></span>
                            : <span className="text-zinc-500">{r.total < MINIMO_PARA_APRENDER ? `Aprendendo (${r.total} de ${MINIMO_PARA_APRENDER})` : 'Sem tear fixo'}</span>}
                        </td>
                        <td className="px-5 py-3 text-zinc-300 tabular-nums">{r.bocasHabituais ?? <span className="text-zinc-500">-</span>}</td>
                        <td className="px-5 py-3 text-zinc-300 tabular-nums">{r.horasHabituais !== undefined ? `${r.horasHabituais.toFixed(1).replace('.', ',')} h` : <span className="text-zinc-500">-</span>}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </section>

        {/* Histórico de programações criadas nesta tela */}
        <section className="max-w-7xl mx-auto mt-10" aria-labelledby="titulo-historico">
          <div className="flex items-end justify-between gap-4 mb-4">
            <div>
              <h2 id="titulo-historico" className="text-xl font-bold tracking-tight text-white flex items-center gap-2.5">
                <History className="h-5 w-5 text-sky-400" />
                Histórico de programações
              </h2>
              <p className="mt-1 text-sm text-zinc-400">Tudo o que foi lançado por esta tela: dados da ordem, instruções, como a programação foi feita e o que mudou depois.</p>
            </div>
            {historico && historico.length > 0 && (
              <span className="shrink-0 text-xs text-zinc-500">{historico.length} mais recente(s)</span>
            )}
          </div>

          {!historico ? (
            <div className="rounded-xl border border-zinc-800 bg-[#0d0e11] p-6 text-sm text-zinc-500">Carregando histórico...</div>
          ) : historico.length === 0 ? (
            <div className="rounded-xl border border-dashed border-zinc-800 bg-zinc-900/20 p-8 text-center">
              <p className="text-sm font-semibold text-zinc-200">Nenhuma programação lançada ainda</p>
              <p className="mt-1 text-sm text-zinc-500">Quando você confirmar uma ordem nesta tela, ela aparece aqui.</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {historico.map((h: any) => {
                const aberto = historicoAberto === h.id;
                const dataBr = (d: any) => (d ? new Date(d).toISOString().slice(0, 10).split('-').reverse().join('/') : '-');
                const criadoEm = new Date(h.createdAt).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
                const alterada = h.alteracoes && h.alteracoes.length > 0;
                const campos: [string, string][] = [
                  ['OP', h.op],
                  ['Cliente', h.cliente || '-'],
                  ['Referência', h.referencia || '-'],
                  ['Largura', h.largura ? `${h.largura} mm` : '-'],
                  ['Cor', h.cor || '-'],
                  ...(h.corBorracha ? [['Cor da borracha', h.corBorracha] as [string, string]] : []),
                  ['Quantidade', `${(h.metros ?? 0).toLocaleString('pt-BR')} m`],
                  ['Tipo de produção', h.tipoProducao === 'MONTAGEM' ? 'Montagem' : 'Reposição'],
                  ['Data de entrada', dataBr(h.dataEntrada)],
                  ['Data de entrega', dataBr(h.dataEntrega)],
                  ['Saída prevista', dataBr(h.dataSaida)],
                ];
                return (
                  <li key={h.id} className="rounded-xl border border-zinc-800 bg-[#0d0e11] overflow-hidden">
                    <button
                      type="button"
                      aria-expanded={aberto}
                      onClick={() => setHistoricoAberto(aberto ? null : h.id)}
                      className="w-full flex flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4 text-left transition-colors hover:bg-zinc-900/60"
                    >
                      <div className="min-w-[150px]">
                        <p className="text-[15px] font-semibold text-white">OP {h.op}</p>
                        <p className="text-xs text-zinc-500">{criadoEm}</p>
                      </div>
                      <div className="min-w-[160px] flex-1">
                        <p className="text-sm text-zinc-200">{h.cliente || 'Sem cliente'}</p>
                        <p className="text-xs text-zinc-500">{h.referencia} · {h.largura} mm · {h.cor} · {(h.metros ?? 0).toLocaleString('pt-BR')} m</p>
                      </div>
                      <div className="min-w-[130px]">
                        <p className="text-sm text-zinc-200">{h.tearNome}</p>
                        <p className="text-xs text-zinc-500">{h.bocas.length} boca(s): {h.bocas.join(', ')}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`rounded-md px-2 py-1 text-[11px] font-semibold ${h.tipoProducao === 'MONTAGEM' ? 'bg-indigo-500/15 text-indigo-300' : 'bg-sky-500/15 text-sky-300'}`}>
                          {h.tipoProducao === 'MONTAGEM' ? 'Montagem' : 'Reposição'}
                        </span>
                        <span className={`rounded-md px-2 py-1 text-[11px] font-semibold ${alterada ? 'bg-amber-500/15 text-amber-300' : 'bg-zinc-800 text-zinc-400'}`}>
                          {alterada ? 'Alterada depois' : 'Sem alterações'}
                        </span>
                        <ChevronDown className={`h-4 w-4 text-zinc-500 transition-transform ${aberto ? 'rotate-180' : ''}`} />
                      </div>
                    </button>

                    {aberto && (
                      <div className="grid gap-6 border-t border-zinc-800 px-5 py-5 lg:grid-cols-2">
                        <div>
                          <h3 className="text-[12px] font-semibold uppercase tracking-wider text-zinc-400">Dados da ordem</h3>
                          <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-3">
                            {campos.map(([rotulo, valor]) => (
                              <div key={rotulo}>
                                <dt className="text-[11px] text-zinc-500">{rotulo}</dt>
                                <dd className="text-sm text-zinc-100 break-words">{valor}</dd>
                              </div>
                            ))}
                          </dl>

                          <h3 className="mt-6 text-[12px] font-semibold uppercase tracking-wider text-zinc-400">Instruções de programação</h3>
                          <p className={`mt-2 whitespace-pre-wrap rounded-lg border border-zinc-800 bg-[#0a0a0b] p-3 text-sm ${h.instrucoes ? 'text-zinc-200' : 'text-zinc-500'}`}>
                            {h.instrucoes || 'Nenhuma instrução foi escrita.'}
                          </p>
                        </div>

                        <div>
                          <h3 className="text-[12px] font-semibold uppercase tracking-wider text-zinc-400">Como a programação foi feita</h3>
                          <p className="mt-2 text-sm leading-relaxed text-zinc-200">{h.resumo || '-'}</p>
                          {h.motivosDetalhados && h.motivosDetalhados.length > 0 && (
                            <div className="mt-3 rounded-lg border border-zinc-800 bg-[#0a0a0b] p-3">
                              <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">O que a IA considerou</p>
                              <ul className="mt-2 space-y-1.5">
                                {h.motivosDetalhados.map((m: string, i: number) => (
                                  <li key={i} className="flex gap-2 text-[13px] text-zinc-300"><span className="text-sky-400">•</span><span>{m}</span></li>
                                ))}
                              </ul>
                            </div>
                          )}

                          <h3 className="mt-6 text-[12px] font-semibold uppercase tracking-wider text-zinc-400">Alterações depois do lançamento</h3>
                          {alterada ? (
                            <div className="mt-2 rounded-lg border border-amber-500/30 bg-amber-500/[0.06] p-3">
                              <ul className="space-y-1.5">
                                {h.alteracoes.map((a: string, i: number) => (
                                  <li key={i} className="text-[13px] text-amber-100">{a}</li>
                                ))}
                              </ul>
                              {h.ultimaAlteracao && (
                                <p className="mt-2 text-xs text-amber-200/70">
                                  Última alteração em {new Date(h.ultimaAlteracao).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                                </p>
                              )}
                            </div>
                          ) : (
                            <p className="mt-2 text-sm text-zinc-500">As ordens continuam como foram lançadas.</p>
                          )}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </DashboardLayout>
  );
}
