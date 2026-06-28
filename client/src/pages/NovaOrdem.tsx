import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useOrdens } from '@/contexts/OrdensContext';
import { useProdutos } from '@/contexts/ProdutosContext';
import { calcularDataSaidaPorHoras } from '@/lib/dateUtils';
import { getTodosTeares, calcularTempoProducao } from "@/data/teares";
import { AlertCircle, CheckCircle2, Plus, Search, X, Zap, RotateCcw } from "lucide-react";
import { useState, useRef, useEffect, useMemo } from "react";
import { toast } from "sonner";
import { calcularDistribuicaoBocas } from "@/lib/bocasDistribution";
import { recomendarTearInteligente } from "@/lib/recomendadorInteligente";
import { parseInstrucoesBocas, aplicarInstrucoesBocas } from "@/lib/instrucoesBocasParser";
import DashboardLayout from "@/components/DashboardLayout";
import { trpc } from "@/lib/trpc";
import { Link } from "wouter";

export default function NovaOrdem() {
  const { adicionarOrdem, ordens } = useOrdens();
  const { produtos, obterProduto, adicionarProduto } = useProdutos();
  const criarMontagemMutation = trpc.montagens.criar.useMutation();
  const registrarDecisaoMutation = trpc.ia.registrarDecisao.useMutation();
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

  const handleBocasChange = (novasBocas: number) => {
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

    if (usarAgrupamento) {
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
  }, [tearEditado, bocasEditadas, formData.observacoes, recomendacao, todasTeares]);

  useEffect(() => {
    if (bocasDistribuidasEfetivas.length > 0) {
      setBocasEditadas(bocasDistribuidasEfetivas.length);
      calcularDataSaidaComBocas(bocasDistribuidasEfetivas.length);
    }
  }, [bocasDistribuidasEfetivas.length, formData.metros, formData.dataEntrada, formData.referencia]);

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

  const analisarOrdem = () => {
    if (!formData.op || !formData.cliente || !formData.referencia || !formData.largura || !formData.cor || !formData.metros || !formData.dataEntrada || !formData.dataEntrega) {
      setErro('Preencha todos os campos obrigatórios');
      return;
    }

    const produto = obterProduto(formData.referencia);
    if (!produto) {
      setErro('Produto não encontrado');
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
      todasTeares // Passar máquinas do banco ao recomendador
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

    setRecomendacao(recomendacaoIA);
    setTearEditado(recomendacaoIA.tear.id);
    setBocasEditadas(recomendacaoIA.bocas);
    setErro('');
    calcularDataSaidaComBocas(recomendacaoIA.bocas);
  };

  const handleTearChange = (novoTearId: string) => {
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
      const metrosEditados = editData.metros ? parseFloat(editData.metros) : (index === bocasDistribuidas.length - 1
        ? Math.round((parseFloat(formData.metros) - (metrosPorBoca * (bocasDistribuidas.length - 1))) * 100) / 100
        : Math.round(metrosPorBoca * 100) / 100);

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
        metrosPorHora: Math.round(16),
        tipoProducao: tipoProducao,
        prioridade: prioridadeOrdem,
      };

      await adicionarOrdem(novaOrdem);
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
      <div className="min-h-screen bg-background p-2 md:p-4">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
          {/* Formulário */}
          <div className="lg:col-span-1 space-y-3 md:space-y-4">
            <Card className="border-2 border-border">
              <CardHeader className="bg-secondary/50 border-b-2 border-border p-3 md:p-4">
                <div className="flex items-center justify-between">
                  <CardTitle className="font-mono text-sm md:text-base">NOVA ORDEM DE PRODUÇÃO</CardTitle>
                  <button
                    onClick={resetForm}
                    title="Limpar e iniciar nova programação"
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-bold font-mono text-zinc-400 hover:text-white hover:bg-zinc-700/60 border border-zinc-700/50 hover:border-zinc-500 transition-all"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    NOVA PROG.
                  </button>
                </div>
              </CardHeader>
              <CardContent className="pt-4 md:pt-6 space-y-5 md:space-y-6 p-4 md:p-8">
                {/* OP e Cliente */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 md:gap-3 my-2 p-2 bg-[#192E40]/10 rounded-sm">
                  <div>
                    <Label className="font-mono font-bold text-xs md:text-sm">OP*</Label>
                    <Input
                      placeholder="Número OP"
                      value={formData.op}
                      onChange={(e) => handleFormChange('op', e.target.value)}
                      className="brutalist-input text-sm md:text-base mt-1 h-10 md:h-9"
                    />
                  </div>
                  <div>
                    <Label className="font-mono font-bold text-xs md:text-sm">CLIENTE*</Label>
                    <Input
                      placeholder="Nome do cliente"
                      value={formData.cliente}
                      onChange={(e) => handleFormChange('cliente', e.target.value)}
                      className="brutalist-input text-sm md:text-base mt-1 h-10 md:h-9"
                    />
                  </div>
                </div>

                {/* Produto - Campo de pesquisa com lupa */}
                <div className="relative my-2 p-2 bg-[#192E40]/10 rounded-sm">
                  <div className="flex items-center justify-between">
                    <Label className="font-mono font-bold text-xs">REFERÊNCIA*</Label>
                    <Link href="/config#produtos" className="text-[10px] flex items-center gap-1 font-mono font-bold text-sky-400 hover:text-sky-300 bg-sky-500/10 hover:bg-zinc-800 border border-zinc-800 px-2 py-1 rounded transition-colors">
                      <Plus className="w-3 h-3" /> NOVO PRODUTO
                    </Link>
                  </div>
                  <div className="relative mt-1">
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
                      className="brutalist-input text-sm pl-9 pr-8 h-10 md:h-9"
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
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 md:gap-3 my-2 p-2 bg-[#192E40]/10 rounded-sm">
                  <div>
                    <Label className="font-mono font-bold text-xs md:text-sm">LARGURA (MM)*</Label>
                    <Input
                      type="number"
                      placeholder="Largura"
                      value={formData.largura}
                      onChange={(e) => handleFormChange('largura', e.target.value)}
                      className="brutalist-input text-sm md:text-base mt-1 h-10 md:h-9"
                    />
                  </div>
                  <div>
                    <Label className="font-mono font-bold text-xs md:text-sm">COR*</Label>
                    <Input
                      placeholder="Cor"
                      value={formData.cor}
                      onChange={(e) => handleFormChange('cor', e.target.value)}
                      className="brutalist-input text-sm md:text-base mt-1 h-10 md:h-9"
                    />
                  </div>
                </div>

                {/* Cor Borracha para EL */}
                {formData.referencia.startsWith('EL') && (
                  <div>
                    <Label className="font-mono font-bold text-xs md:text-sm">COR BORRACHA*</Label>
                    <Input
                      placeholder="Cor da borracha"
                      value={corBorrachaFormData}
                      onChange={(e) => setCorBorrachaFormData(e.target.value)}
                      className="brutalist-input text-sm md:text-base mt-1 h-10 md:h-9 border-2 border-yellow-400"
                    />
                  </div>
                )}

                {/* Metros */}
                <div>
                  <Label className="font-mono font-bold text-xs md:text-sm">QUANTIDADE (METROS)*</Label>
                  <Input
                    type="number"
                    placeholder="Metros"
                    value={formData.metros}
                    onChange={(e) => handleFormChange('metros', e.target.value)}
                    className="brutalist-input text-sm md:text-base mt-1 h-10 md:h-9"
                  />
                </div>

                {/* Datas */}

                {/* Tipo de Produção */}
                <div>
                  <Label className="font-mono font-bold text-xs md:text-sm">TIPO DE PRODUÇÃO*</Label>
                  <Select value={tipoProducao} onValueChange={(value) => setTipoProducao(value as 'REPOSICAO' | 'MONTAGEM')}>
                    <SelectTrigger className="brutalist-input text-sm md:text-base mt-1 h-10 md:h-9">
                      <SelectValue placeholder="Selecione o tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="REPOSICAO">REPOSIÇÃO</SelectItem>
                      <SelectItem value="MONTAGEM">MONTAGEM</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 md:gap-3 my-2 p-2 bg-[#192E40]/10 rounded-sm">
                  <div>
                    <Label className="font-mono font-bold text-xs md:text-sm">DATA ENTRADA*</Label>
                    <Input
                      type="date"
                      value={formData.dataEntrada}
                      onChange={(e) => handleFormChange('dataEntrada', e.target.value)}
                      className="brutalist-input text-sm md:text-base mt-1 h-10 md:h-9"
                    />
                  </div>
                  <div>
                    <Label className="font-mono font-bold text-xs md:text-sm">DATA ENTREGA*</Label>
                    <Input
                      type="date"
                      value={formData.dataEntrega}
                      onChange={(e) => handleFormChange('dataEntrega', e.target.value)}
                      className="brutalist-input text-sm md:text-base mt-1 h-10 md:h-9"
                    />
                  </div>
                </div>

                {/* Instruções de Programação */}
                <div>
                  <Label className="font-mono font-bold text-xs md:text-sm">INSTRUÇÕES DE PROGRAMAÇÃO</Label>
                  <Textarea
                    placeholder="Ex: programar da boca 1 à boca 5, deixar bocas 6-10 livres"
                    value={formData.observacoes}
                    onChange={(e) => handleFormChange('observacoes', e.target.value)}
                    className="brutalist-input text-sm md:text-base mt-1 min-h-20"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    🤖 A IA usará essas instruções para programar as bocas conforme especificado
                  </p>
                </div>

                {erro && (
                  <div className="flex gap-2 p-3 bg-destructive/10 border border-red-300 rounded">
                    <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <span className="text-sm text-red-700">{erro}</span>
                  </div>
                )}

                <button
                  onClick={analisarOrdem}
                  className="w-full px-4 py-3 md:py-2 brutalist-btn bg-amber-500 hover:bg-amber-600 text-black border-none rounded-sm py-6 flex items-center justify-center gap-2"
                >
                  <Zap className="h-5 w-5 md:h-4 md:w-4" />
                  <span>ANALISAR ORDEM</span>
                </button>
              </CardContent>
            </Card>
          </div>

          {/* Recomendação e Edição */}
          {recomendacao && (
            <div className="lg:col-span-2 space-y-4">
              {/* Tear Recomendado */}
              <Card className="border-2 border-green-500 bg-[#05F2DB]/10">
                <CardHeader className="bg-[#11AEBF]/10 border-b-2 border-[#11AEBF] p-3 md:p-4">
                  <CardTitle className="font-mono text-base md:text-lg text-[#05F2DB] flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-[#05F2DB]" />
                    TEAR RECOMENDADO
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-6 space-y-4">
                  {/* Motivo da Recomendação */}
                  {recomendacao && (
                    <div className="p-3 bg-[#0D0D0D]/50 border-l-4 border-primary/50 rounded">
                      <p className="font-mono text-sm text-blue-300">
                        <strong>💡 Por quê:</strong> {recomendacao.motivo}
                      </p>
                      {recomendacao.motivosDetalhados && recomendacao.motivosDetalhados.length > 1 && (
                        <div className="mt-2 space-y-1">
                          {recomendacao.motivosDetalhados.slice(1).map((m: string, i: number) => (
                            <p key={i} className="font-mono text-xs text-blue-400">• {m}</p>
                          ))}
                        </div>
                      )}
                      {recomendacao.sequenciaRecomendada && (
                        <p className="font-mono text-xs text-blue-700 mt-2">
                          📋 {recomendacao.sequenciaRecomendada}
                        </p>
                      )}
                      {recomendacao.confianca !== undefined && (
                        <div className="mt-2 flex items-center gap-2">
                          <span className="font-mono text-xs text-blue-700">Confiança IA:</span>
                          <div className="flex-1 bg-primary/15 rounded-full h-2 max-w-32">
                            <div className="bg-blue-600 h-2 rounded-full" style={{ width: `${Math.min(100, recomendacao.confianca)}%` }} />
                          </div>
                          <span className="font-mono text-xs font-bold text-blue-900">{recomendacao.confianca}%</span>
                        </div>
                      )}
                      {recomendacao.bocasRecomendadas && recomendacao.bocasRecomendadas.length > 0 && (
                        <p className="font-mono text-xs text-blue-700 mt-2">
                          🔧 Bocas (meio→fora): {recomendacao.bocasRecomendadas.join(' → ')}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Estatísticas da IA */}
                  {estatisticasIA && estatisticasIA.totalDecisoes > 0 && (
                    <div className="p-4 bg-purple-900/10 border-l-4 border-purple-500 rounded-sm shadow-inner">
                      <p className="font-mono text-sm text-purple-400 font-bold flex items-center gap-2">🧠 INTELIGÊNCIA ARTIFICIAL</p>
                      <div className="grid grid-cols-3 gap-2 mt-2">
                        <div className="text-center">
                          <p className="font-mono text-lg font-bold text-purple-300">{estatisticasIA.totalDecisoes}</p>
                          <p className="font-mono text-xs text-purple-400">Decisões</p>
                        </div>
                        <div className="text-center">
                          <p className="font-mono text-lg font-bold text-purple-300">{estatisticasIA.totalPadroes}</p>
                          <p className="font-mono text-xs text-purple-400">Padrões</p>
                        </div>
                        <div className="text-center">
                          <p className="font-mono text-lg font-bold text-purple-300">{estatisticasIA.aceitacaoIA}%</p>
                          <p className="font-mono text-xs text-purple-400">Aceitação</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Seleção de Tear */}
                  <div>
                    <Label className="font-mono font-bold text-xs md:text-sm">SELECIONAR TEAR</Label>
                    <Select value={tearEditado || ''} onValueChange={handleTearChange}>
                      <SelectTrigger className="brutalist-input text-sm md:text-base mt-1 h-10 md:h-9">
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
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <Label className="font-mono font-bold text-xs md:text-sm">BOCAS DISPONÍVEIS</Label>
                        <p className="font-mono text-lg md:text-base">{tearSelecionado.bocas}</p>
                      </div>
                      <div>
                        <Label className="font-mono font-bold text-xs md:text-sm">BOCAS A USAR</Label>
                        <Input
                          type="number"
                          min="1"
                          max={tearSelecionado.bocas}
                          value={bocasEditadas || ''}
                          onChange={(e) => handleBocasChange(parseInt(e.target.value) || 1)}
                          className="brutalist-input text-sm md:text-base h-10 md:h-9"
                        />
                      </div>
                    </div>
                  )}

                  {/* Cálculos */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <Label className="font-mono font-bold text-xs md:text-sm">HORAS DE PRODUÇÃO</Label>
                      <p className="font-mono text-sm md:text-base bg-[#0D0D0D]/50 text-[#05F2DB] font-bold p-3 rounded-sm border border-[#11AEBF]/15 shadow-inner">
                        {horasProducao.toFixed(2)} h
                      </p>
                    </div>
                    <div>
                      <Label className="font-mono font-bold text-xs md:text-sm">DATA SAÍDA ESTIMADA</Label>
                      <p className="font-mono text-sm md:text-base bg-yellow-500/10 text-yellow-500 font-bold p-3 rounded-sm border border-yellow-500/15 shadow-inner">
                        {dataSaidaCalculada ? dataSaidaCalculada.split('-').reverse().join('/') : 'Calculando...'}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={confirmarProgramacao}
                    disabled={ordemConfirmada}
                    className="w-full px-4 py-3 md:py-2 bg-[#05F2DB]/100 text-white font-mono font-bold text-sm md:text-base border-2 border-green-700 hover:bg-green-600 transition disabled:opacity-50 h-12 md:h-10 flex items-center justify-center"
                  >
                    {ordemConfirmada ? '✓ CONFIRMADA' : 'CONFIRMAR PROGRAMAÇÃO'}
                  </button>
                </CardContent>
              </Card>

              {/* Preview da Programação */}
              {tearSelecionado && bocasEditadas && (
                <Card className="border-2 border-primary/50 bg-[#0D0D0D]/50">
                  <CardHeader className="bg-primary/10 border-b-2 border-primary/50">
                    <CardTitle className="font-mono text-base">PREVIEW - PROGRAMAÇÃO DA MÁQUINA</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-6">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs font-mono border-collapse bg-white text-black border-2 border-black">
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
                            const metrosPorBoca = parseFloat(formData.metros) / numBocas;
                            const metrosNestaBoca = index === numBocas - 1
                              ? parseFloat(formData.metros) - (metrosPorBoca * (numBocas - 1))
                              : metrosPorBoca;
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
                                    <input type="number" value={getPreviewCellValue(cellKey, 'metros', metrosNestaBoca.toFixed(2))} onChange={(e) => handlePreviewCellChange(cellKey, 'metros', e.target.value)} className="w-full px-1 border border-border/40 text-right" />
                                  ) : getPreviewCellValue(cellKey, 'metros', metrosNestaBoca.toFixed(2))}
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
                    <div className="mt-4 p-3 bg-primary/10 border border-primary/50 rounded">
                      <p className="font-mono text-xs">
                        <strong>RESUMO:</strong> {bocasDistribuidasEfetivas.length} boca(s) | {formData.metros} metros | {horasProducao.toFixed(2)} horas | Saída: {dataSaidaCalculada ? dataSaidaCalculada.split('-').reverse().join('/') : ''}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Preview da Montagem */}
              {tearSelecionado && bocasEditadas && tipoProducao === 'MONTAGEM' && (
                <Card className="border-2 border-indigo-500/50 bg-[#0D0D0D]/50 mt-4">
                  <CardHeader className="bg-indigo-500/10 border-b-2 border-indigo-500/50">
                    <CardTitle className="font-mono text-base text-indigo-400">PREVIEW - PLANILHA DE MONTAGEM</CardTitle>
                  </CardHeader>
                  <CardContent className="pt-6">
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs font-mono border-collapse bg-white text-black border-2 border-black">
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
                            const metrosPorBoca = parseFloat(formData.metros) / numBocas;
                            const metrosNestaBoca = index === numBocas - 1
                              ? parseFloat(formData.metros) - (metrosPorBoca * (numBocas - 1))
                              : metrosPorBoca;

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
                                    <input type="number" value={getPreviewCellValue(cellKey, 'metros', metrosNestaBoca.toFixed(2))} onChange={(e) => handlePreviewCellChange(cellKey, 'metros', e.target.value)} className="w-full px-1 border border-indigo-300" />
                                  ) : getPreviewCellValue(cellKey, 'metros', metrosNestaBoca.toFixed(2))}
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
      </div>
    </DashboardLayout>
  );
}
