import { getOrdensPorUsuario, getMaquinasPorUsuario, listarParadas, registrarParada, finalizarParada, atualizarOrdem, criarOrdem, removerOrdem, getMontagensPorUsuario, removerMontagem, atualizarMontagem, criarMontagem, criarMaquina, atualizarMaquina, removerMaquina, criarProduto, atualizarProduto, removerProduto, criarPrioridade, atualizarPrioridade, removerPrioridade, getPrioridadesPorUsuario, limparPrioridadesDoDia, getOrdemById, getMaquinaById, getProdutoById, getMontagemById, getPrioridadeById } from "./db";

// Simulated OpenAI fetch call to avoid npm install issues
export async function invokeOpenAIChat(messages: any[], tools?: any[], maxTokens = 800) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
        throw new Error("OPENAI_API_KEY não configurada no .env. Por favor, adicione sua chave de API para habilitar o PCP OS.");
    }

    const response = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${apiKey}`
        },
        body: JSON.stringify({
            model: "gpt-4o-mini", // Using mini for speed and cost
            messages,
            tools,
            tool_choice: tools && tools.length > 0 ? "auto" : undefined,
            max_tokens: maxTokens,
            temperature: 0.3
        })
    });

    if (!response.ok) {
        const err = await response.text();
        console.error("OpenAI API Error:", err);
        throw new Error(`Erro na API da OpenAI: ${response.status} - JSON: ${err}`);
    }

    return response.json();
}

/**
 * Funções acessíveis pelo LLM
 */
export const openAiTools = [
    {
        type: "function",
        function: {
            name: "atualizar_status_ordem",
            description: "Atualiza o status de uma ordem de produção existente (ex: PAUSADO, CONCLUÍDO, AGUARDANDO, EM PRODUÇÃO)",
            parameters: {
                type: "object",
                properties: {
                    op_ou_id: { type: "string", description: "Obrigatório: NÚMERO DA OP ou ID real da ordem a ser atualizada" },
                    novoStatus: { type: "string", description: "Novo status da ordem", enum: ["EM PRODUÇÃO", "AGUARDANDO", "CONCLUÍDO", "CANCELADA"] }
                },
                required: ["op_ou_id", "novoStatus"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "mover_ordem_para_maquina",
            description: "Muda uma ordem de produção de uma máquina para outra, para evitar gargalos",
            parameters: {
                type: "object",
                properties: {
                    op_ou_id: { type: "string", description: "NÚMERO DA OP ou ID real da ordem" },
                    novaMaquinaTextoOuId: { type: "string", description: "O nome ou o ID da máquina de destino (ex: '1', '01', '3')." }
                },
                required: ["op_ou_id", "novaMaquinaTextoOuId"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "remover_montagem_por_op",
            description: "ATENÇÃO: Use SOMENTE se o usuário pedir para excluir da 'FILA' ou das 'MONTAGENS' e disser EXATAMENTE o número da OP. NUNCA use isso se ele pedir para excluir todas da máquina.",
            parameters: {
                type: "object",
                properties: {
                    op: { type: "string", description: "Número ou texto da OP a ser removida da FILA." },
                    boca: { type: "number", description: "Opcional: número da boca se for específico." }
                },
                required: ["op"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "mover_montagens_por_filtros",
            description: "Move VÁRIAS montagens para outra máquina baseando-se em filtros como (Cliente e/ou OP e/ou Referência).",
            parameters: {
                type: "object",
                properties: {
                    op: { type: "string", description: "Filtro Opcional: Número ou texto da OP." },
                    cliente: { type: "string", description: "Filtro Opcional: Nome do cliente (ex: 'usaflex', 'pelin')." },
                    referencia: { type: "string", description: "Filtro Opcional: Referência do produto." },
                    novaMaquinaTextoOuId: { type: "string", description: "Nome ou número da nova máquina de destino (ex: '1', '01', '3')." }
                },
                required: ["novaMaquinaTextoOuId"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "mover_todas_montagens_de_maquina",
            description: "ATENÇÃO: Use isso SOMENTE se o usuário pedir para mover itens da 'FILA' ou 'MONTAGENS'. Move TODAS as montagens de uma máquina para outra.",
            parameters: {
                type: "object",
                properties: {
                    maquinaOrigemTextoOuId: { type: "string", description: "Nome ou número da máquina de ORIGEM." },
                    maquinaDestinoTextoOuId: { type: "string", description: "Nome ou número da máquina de DESTINO." }
                },
                required: ["maquinaOrigemTextoOuId", "maquinaDestinoTextoOuId"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "mover_todas_ordens_de_maquina",
            description: "ATENÇÃO: Use isso SOMENTE para 'RELATÓRIO DIÁRIO', 'PRODUÇÃO' ou 'PLANILHA'. Transfere/Mova TODA A PRODUÇÃO ATIVA de uma máquina inteira para outra máquina (Ex: Move tudo da máquina 2 para máquina 3).",
            parameters: {
                type: "object",
                properties: {
                    maquinaOrigemTextoOuId: { type: "string", description: "Nome ou número da máquina de ORIGEM (Ex: '2', 'Tear 02')." },
                    maquinaDestinoTextoOuId: { type: "string", description: "Nome ou número da máquina de DESTINO (Ex: '3', 'Tear 03')." }
                },
                required: ["maquinaOrigemTextoOuId", "maquinaDestinoTextoOuId"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "atualizar_montagens_por_filtros",
            description: "SEMPRE USE ESTA FERRAMENTA para alterar a PRIORIDADE (Ex: '1°', '2°'), STATUS ou qualquer outro campo de montagens listadas. Esta é a ferramenta correta para 'mudar prioridade das montagens'",
            parameters: {
                type: "object",
                properties: {
                    op: { type: "string", description: "Filtro Opcional: Número ou texto da OP." },
                    cliente: { type: "string", description: "Filtro Opcional: Nome do cliente." },
                    referencia: { type: "string", description: "Filtro Opcional: Referência do produto." },
                    maquinaTextoOuId: { type: "string", description: "Filtro Opcional: Máquina da montagem (ex: '1', 'Tear 2')." },
                    campos: {
                        type: "object",
                        description: "Obrigatório: Objeto chave-valor das colunas a serem atualizados. Ex: { \"prioridade\": \"1°\", \"entrega\": \"2026-03-10\" }. Aceita os campos: entrada, saida, entrega, prioridade, status, etc. NUNCA preencha 'observacoes' ou 'anotacoes', deixados vazios para caneta.",
                        additionalProperties: true
                    }
                },
                required: ["campos"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "atualizar_ordens_por_filtros",
            description: "Atualiza campos de VÁRIAS ordens de produção ativas, baseando-se em filtros (Cliente e/ou OP e/ou Referência).",
            parameters: {
                type: "object",
                properties: {
                    op: { type: "string", description: "Filtro Opcional: Número ou texto da OP." },
                    cliente: { type: "string", description: "Filtro Opcional: Nome do cliente." },
                    referencia: { type: "string", description: "Filtro Opcional: Referência do produto." },
                    maquinaTextoOuId: { type: "string", description: "Filtro Opcional: Máquina da ordem (ex: '1')." },
                    campos: {
                        type: "object",
                        description: "Obrigatório: Objeto chave-valor das colunas a serem atualizados na ordem. Aceita campos como: dataEntrada, dataSaida, dataEntrega (no formato YYYY-MM-DD), status, op, etc. NUNCA preencha 'observacoes' ou 'anotacoes', pois são apenas para a caneta.",
                        additionalProperties: true
                    }
                },
                required: ["campos"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "gerenciar_dados_gerais",
            description: "Cria ou exclui itens em várias entidades do sistema (Máquina, Produto, Prioridade, Montagem, Ordem). Para atualizar, existem as outras ferramentas da OP, mas pode atualizar Produto, Prioridade e Maquina usando isso. Certifique-se de mandar o JSON e o ID correntamente em ações de criação e atualização. Excluir requer o ID.",
            parameters: {
                type: "object",
                properties: {
                    entidade: { type: "string", description: "Qual tipo de dado quer alterar", enum: ["maquina", "produto", "prioridade", "montagem", "ordem"] },
                    acao: { type: "string", description: "Ação a ser executada", enum: ["criar", "atualizar", "remover"] },
                    id: { type: "number", description: "Opcional: ID do registro a ser atualizado ou removido (int)." },
                    dados: { type: "object", description: "Obrigatório para CRIAR ou ATUALIZAR, objeto com as chaves (ex: nome, op, tearId, referencia, etc)", additionalProperties: true }
                },
                required: ["entidade", "acao"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "atualizar_status_prioridade_maquina",
            description: "Muda o status nas 'Prioridades do Dia' de uma máquina inteira (ex: mudar para 'urgente' ou 'prioridade').",
            parameters: {
                type: "object",
                properties: {
                    maquinaTextoOuId: { type: "string", description: "Nome ou número da Máquina." },
                    novoStatus: { type: "string", description: "Novo status desejado.", enum: ["urgente", "prioridade"] }
                },
                required: ["maquinaTextoOuId", "novoStatus"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "gerenciar_parada_maquina",
            description: "Registra ou finaliza uma parada de máquina com motivo específico (Ex: 'Máquina 1 quebrou' ou 'Máquina 1 voltou a funcionar').",
            parameters: {
                type: "object",
                properties: {
                    maquinaTextoOuId: { type: "string", description: "Nome ou número da Máquina." },
                    acao: { type: "string", description: "'iniciar' para registrar parada/quebra, 'finalizar' para marcar que voltou a rodar.", enum: ["iniciar", "finalizar"] },
                    motivo: { type: "string", description: "Opcional. Motivo da quebra/parada (ex: 'Falta de Fio', 'Manutenção')." }
                },
                required: ["maquinaTextoOuId", "acao"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "clonar_ordens_ou_montagens",
            description: "Cria cópias em lote idênticas de uma ordem recente de um cliente ou de uma OP exata. Se disser 'faça X cópias do pedido de Cliente' ele repetirá.",
            parameters: {
                type: "object",
                properties: {
                    vezes: { type: "number", description: "Quantas cópias exatas precisam ser criadas da ordem." },
                    tipo: { type: "string", description: "Se irá clonar 'ordem' ou 'montagem'.", enum: ["ordem", "montagem"] },
                    opBase: { type: "string", description: "Opcional. OP exata que deverá ser clonada." },
                    cliente: { type: "string", description: "Opcional. Busca a última OP desse cliente, clona as infos e repete." },
                    maquinaDestinoTextoOuId: { type: "string", description: "Opcional. Se quiser direconar para uma máquina em específico." },
                },
                required: ["vezes", "tipo"]
            }
        }
    },
    {
        type: "function",
        function: {
            name: "remover_montagens_por_filtros",
            description: "ATENÇÃO: Use isso SOMENTE se o usuário pedir para mexer nas 'MONTAGENS' ou 'FILA'. Exclui VÁRIAS montagens de uma vez baseadas em filtros fortes. Ideal para esvaziar a fila de espera de uma máquina.",
            parameters: {
                type: "object",
                properties: {
                    cliente: { type: "string", description: "Opcional. Nome do cliente." },
                    referencia: { type: "string", description: "Opcional. Referência do produto." },
                    cor: { type: "string", description: "Opcional. Cor do produto." },
                    maquinaTextoOuId: { type: "string", description: "Opcional. Nome da máquina se precisar apagar todas dessa máquina específica." }
                }
            }
        }
    },
    {
        type: "function",
        function: {
            name: "remover_ordens_por_filtros",
            description: "ATENÇÃO: ÚNICA TOOL A SER USADA se o usuário pedir para 'excluir a produção da máquina X'. Exclui do 'RELATÓRIO DIÁRIO', 'PLANILHA DE PRODUÇÃO' ou 'ORDENS'. Ideal para esvaziar o relatório diário de uma MÁQUINA inteira (use maquinaTextoOuId).",
            parameters: {
                type: "object",
                properties: {
                    cliente: { type: "string", description: "Opcional. Nome do cliente." },
                    referencia: { type: "string", description: "Opcional. Referência do produto." },
                    cor: { type: "string", description: "Opcional. Cor do produto." },
                    maquinaTextoOuId: { type: "string", description: "Opcional. Nome da máquina se precisar excluir todas dessa máquina específica." }
                }
            }
        }
    },
    {
        type: "function",
        function: {
            name: "limpar_prioridades_dia",
            description: "Remove todas as prioridades do quadro diário, zerando o dia para o usuário. Útil no 'fim de turno'.",
            parameters: {
                type: "object",
                properties: {}
            }
        }
    },
    {
        type: "function",
        function: {
            name: "realocar_todas_ordens_atrasadas",
            description: "Super Inteligência Analítica: Analisa toda a fila de montagens aguardando, identifica as que estão atrasadas (Data de Entrega vencida) e move-as automaticamente para a máquina que estiver com a MENOR carga de trabalho no momento, equilibrando o parque fabril ativamente.",
            parameters: {
                type: "object",
                properties: {}
            }
        }
    }
];

/**
 * Executor de ferramentas (Tool Call Handler)
 */
export async function executeToolCall(toolCall: any, userId: number) {
    const args = JSON.parse(toolCall.function.arguments);
    const name = toolCall.function.name;

    try {
        // Deixa a OP comparável: sem "OP", sem espaços, sem acento, minúscula
        const normalizarOp = (v: unknown) => String(v ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
            .toLowerCase().replace(/^\s*(op|ordem)\s*[:#nº°.-]*\s*/i, "").replace(/\s+/g, "").trim();
        const encerrada = (s: unknown) => ["CONCLUÍDO", "FINALIZADO", "CANCELADA"].includes(String(s || ""));

        const resolveOrdem = async (op_ou_id: string | number) => {
            if (!op_ou_id) return undefined;
            // Lê do banco NESTE instante: uma ordem programada há poucos segundos já aparece aqui
            const ordens = await getOrdensPorUsuario(userId);
            const str = String(op_ou_id).trim();
            const alvo = normalizarOp(str);

            // 1) OP igual (todas as bocas), ignorando maiúsculas, espaços e o prefixo "OP"
            let matching = ordens.filter(o => String(o.op) === str);
            if (matching.length === 0 && alvo) matching = ordens.filter(o => normalizarOp(o.op) === alvo);

            // 2) Id da linha
            if (matching.length === 0) {
                const byId = ordens.find(o => String(o.id) === str);
                if (byId) matching = [byId];
            }

            // 3) OP parecida (ex.: "18340" para "18340-A"), só se apontar para UMA única OP em aberto
            if (matching.length === 0 && alvo.length >= 3) {
                const parecidas = ordens.filter(o => !encerrada(o.status) && normalizarOp(o.op).includes(alvo));
                if (new Set(parecidas.map(o => normalizarOp(o.op))).size === 1) matching = parecidas;
            }

            return matching.length > 0 ? matching : undefined;
        };

        /** Quando a OP não é achada: devolve as OPs em aberto, para o assistente se corrigir em vez de desistir */
        const opsEmAberto = async () => {
            const [ordens, maquinas] = await Promise.all([getOrdensPorUsuario(userId), getMaquinasPorUsuario(userId)]);
            const vistas = new Map<string, string>();
            [...ordens].sort((a, b) => b.id - a.id).filter(o => !encerrada(o.status)).forEach(o => {
                const chave = `${o.op}|${o.maquinaId}`;
                if (!vistas.has(chave)) vistas.set(chave, `OP ${o.op} (${o.cliente || "-"}, ${maquinas.find(m => m.id === o.maquinaId)?.nome || "sem tear"}, ${o.status})`);
            });
            return Array.from(vistas.values()).slice(0, 40);
        };

        if (name === "atualizar_status_ordem") {
            const ordens = await resolveOrdem(args.op_ou_id || args.ordemId);
            if (!ordens) return {
                success: false,
                message: `Não existe OP '${args.op_ou_id || args.ordemId}' com esse número exato.`,
                opsEmAbertoAgora: await opsEmAberto(),
                instrucao: "Confira na lista acima (lida do banco agora) qual é a OP que o usuário quis dizer e tente de novo com o número exato. Só diga que não achou se ela realmente não estiver na lista.",
            };

            await Promise.all(ordens.map(o => atualizarOrdem(o.id, {
                status: args.novoStatus
            })));
            
            return { success: true, message: `O status da OP ${ordens[0].op} (todas as ${ordens.length} bocas) foi atualizado para ${args.novoStatus}.` };
        }

        const resolveMaquina = async (maquinaStr: string | number) => {
            const maquinas = await getMaquinasPorUsuario(userId);
            if (!maquinaStr) return undefined;
            const rawStr = String(maquinaStr).toLowerCase().trim();
            const strNumMatches = rawStr.match(/\d+/);
            const strNum = strNumMatches ? strNumMatches[0] : null;

            // Prioridade ABSOLUTA para o NOME ou NÚMERO NA TELA, ignorando o ID oculto do banco primeiro
            let maquina = maquinas.find(m => {
                const mNome = m.nome.toLowerCase();
                const numMatches = mNome.match(/\d+/);
                const mNum = numMatches ? numMatches[0] : null;

                // Match pelo Nome (ex: 'tear 03' == 'tear 03', ou contém)
                if (mNome === rawStr || rawStr.includes(mNome)) return true;

                // Match pelo Número em comum (Usuário fala '3', a máquina é 'Tear 03'. ParseInt(3) == ParseInt(03))
                if (strNum && mNum && parseInt(strNum) === parseInt(mNum)) return true;

                return false;
            });

            // Fallback (último recurso) -> Busca pelo ID numérico obscuro do Banco de Dados
            if (!maquina) {
                maquina = maquinas.find(m => m.id.toString() === rawStr);
            }

            return maquina;
        };

        if (name === "mover_ordem_para_maquina") {
            const maquina = await resolveMaquina(args.novaMaquinaTextoOuId);
            if (!maquina) return { success: false, message: `Não encontrei a máquina '${args.novaMaquinaTextoOuId}'.` };

            const ordens = await resolveOrdem(args.op_ou_id || args.ordemId);
            if (!ordens) return { success: false, message: `Ordem ou OP '${args.op_ou_id || args.ordemId}' não encontrada no sistema.` };

            await Promise.all(ordens.map(o => atualizarOrdem(o.id, {
                maquinaId: maquina.id
            })));
            return { success: true, message: `A OP ${ordens[0].op} (com todas as suas ${ordens.length} bocas) foi movida para ${maquina.nome}.` };
        }

        if (name === "atualizar_status_prioridade_maquina") {
            const maquina = await resolveMaquina(args.maquinaTextoOuId);
            if (!maquina) return { success: false, message: `Não achei a máquina '${args.maquinaTextoOuId}' no sistema.` };

            const prioridades = await getPrioridadesPorUsuario(userId);
            const alvo = prioridades.find(p => p.tearId === maquina.id);

            if (!alvo) {
                // Ao invés de falhar se não tiver na lista, tenta criar o card de prioridade pra ela
                await criarPrioridade({
                    userId,
                    tearId: maquina.id,
                    status: args.novoStatus,
                    ordem: prioridades.length + 1,
                    data: new Date()
                });
                return { success: true, message: `A Máquina ${maquina.nome} não estava na guia de Prioridades do Dia, mas eu a adicionei e marquei imediatamente como ${args.novoStatus}.` };
            }

            await atualizarPrioridade(alvo.id, { status: args.novoStatus });
            return { success: true, message: `O status da Máquina ${maquina.nome} nas Prioridades do Dia foi atualizado para ${args.novoStatus} com sucesso!` };
        }

        if (name === "gerenciar_parada_maquina") {
            const maquina = await resolveMaquina(args.maquinaTextoOuId);
            if (!maquina) return { success: false, message: `Não localizei a máquina '${args.maquinaTextoOuId}'.` };

            if (args.acao === "iniciar") {
                await registrarParada({
                    userId,
                    maquinaId: maquina.id,
                    motivo: args.motivo || "Parada Automática não especificada (Ação via IA)"
                });
                return { success: true, message: `Atenção: A parada da Máquina ${maquina.nome} foi informada ao Dashboard OEE com motivo: ${args.motivo || 'desconhecido'}.` };
            } else if (args.acao === "finalizar") {
                const paradasAtivas = await listarParadas(userId);
                const ultimasDessaMq = paradasAtivas.find(p => p.maquinaId === maquina.id && p.fim === null);

                if (ultimasDessaMq) {
                    await finalizarParada(ultimasDessaMq.id, { fim: new Date() });
                    return { success: true, message: `Excelente! A Máquina ${maquina.nome} está verde operando novamente. O Dashboard OEE foi notificado.` };
                } else {
                    return { success: true, message: `Não foi encontrada nenhuma parada com status de falha ativada para o botão na Máquina ${maquina.nome}. Ela estava trabalhando normal.` };
                }
            }
        }

        if (name === "clonar_ordens_ou_montagens") {
            const num = parseInt(args.vezes, 10);
            if (!num || num <= 0) return { success: false, message: "A quantidade de cópias deve ser maior que zero." };
            if (!args.cliente && !args.opBase) return { success: false, message: "É preciso fornecer um cliente ou uma OP como espelho de clonagem." };

            let listAll: any[] = args.tipo === "montagem" ? await getMontagensPorUsuario(userId) : await getOrdensPorUsuario(userId);

            if (args.opBase) {
                listAll = listAll.filter((i: any) => String(i.op) === String(args.opBase));
            } else if (args.cliente) {
                listAll = listAll.filter((i: any) => String(i.cliente || "").toLowerCase().includes(String(args.cliente).toLowerCase()));
            }

            if (listAll.length === 0) return { success: false, message: `Não encontrei nenhuma ${args.tipo} da OP ${args.opBase} ou Cliente ${args.cliente} na tela final.` };

            const amostra: any = listAll[listAll.length - 1]; // Pegamos a última ordem gerada como modelo
            const { id: _ignoreId, createdAt: _ignoreCriacao, updatedAt: _ignoreUp, ...dataClone } = amostra;

            let mqId = amostra.maquinaId;
            let mdNome = "";
            if (args.maquinaDestinoTextoOuId) {
                const md = await resolveMaquina(args.maquinaDestinoTextoOuId);
                if (md) {
                    mqId = md.id;
                    mdNome = md.nome;
                }
            } else {
                const mm = await getMaquinasPorUsuario(userId);
                mdNome = mm.find(f => f.id === mqId)?.nome || `m. ${mqId}`;
            }

            dataClone.maquinaId = mqId;
            dataClone.dataEntrada = new Date(); // Reset nas datas de prazo quando clonado

            await Promise.all(
                Array.from({ length: num }).map(() => 
                    args.tipo === "montagem" ? criarMontagem(dataClone) : criarOrdem(dataClone)
                )
            );

            return { success: true, message: `A ${args.tipo} espelho de '${amostra.cliente}' (Ref ${amostra.referencia}) foi clonada em alta velocidade e jorrou ${num} idênticas cadastradas para o tear de ${mdNome}.` };
        }

        if (name === "remover_montagem_por_op") {
            const montagens = await getMontagensPorUsuario(userId);
            const montagensParaRemover = montagens.filter(m =>
                String(m.op) === String(args.op) &&
                (args.boca === undefined || m.boca === args.boca)
            );

            if (montagensParaRemover.length > 0) {
                await Promise.all(montagensParaRemover.map(m => removerMontagem(m.id)));
                return { success: true, message: `Removidas ${montagensParaRemover.length} montagens da OP ${args.op} com sucesso.` };
            }
            return { success: false, message: `Não encontrei nenhuma montagem com a OP ${args.op}.` };
        }

        if (name === "mover_montagens_por_filtros") {
            const montagens = await getMontagensPorUsuario(userId);
            const { op, cliente, referencia, novaMaquinaTextoOuId } = args;

            let montagensParaMover = montagens;

            if (op) {
                montagensParaMover = montagensParaMover.filter(m => String(m.op) === String(op));
            }
            if (cliente) {
                montagensParaMover = montagensParaMover.filter(m => String(m.cliente || "").toLowerCase().includes(String(cliente).toLowerCase()));
            }
            if (referencia) {
                montagensParaMover = montagensParaMover.filter(m => String(m.referencia || "").toLowerCase().includes(String(referencia).toLowerCase()));
            }

            const maquina = await resolveMaquina(novaMaquinaTextoOuId);

            if (!maquina) return { success: false, message: `Não foi possível encontrar a máquina '${novaMaquinaTextoOuId}'.` };

            if (montagensParaMover.length > 0) {
                await Promise.all(montagensParaMover.map(m => atualizarMontagem(m.id, { maquinaId: maquina.id })));
                return { success: true, message: `Todas as ${montagensParaMover.length} montagens filtradas foram movidas para a máquina ${maquina.nome} (ID: ${maquina.id}).` };
            }
            return { success: false, message: `Não encontrei nenhuma montagem que corresponda aos filtros informados (OP: ${op}, Cliente: ${cliente}, Referência: ${referencia}).` };
        }

        if (name === "mover_todas_montagens_de_maquina") {
            const maquinaOrigem = await resolveMaquina(args.maquinaOrigemTextoOuId);
            const maquinaDestino = await resolveMaquina(args.maquinaDestinoTextoOuId);

            if (!maquinaOrigem) return { success: false, message: `Não achei a máquina de origem '${args.maquinaOrigemTextoOuId}'` };
            if (!maquinaDestino) return { success: false, message: `Não achei a máquina de destino '${args.maquinaDestinoTextoOuId}'` };

            const montagens = await getMontagensPorUsuario(userId);
            const montagensParaMover = montagens.filter(m => m.maquinaId === maquinaOrigem.id);

            if (montagensParaMover.length > 0) {
                await Promise.all(montagensParaMover.map(m => atualizarMontagem(m.id, { maquinaId: maquinaDestino.id })));
                return { success: true, message: `Ação confirmada: Todas as ${montagensParaMover.length} montagens foram movidas de ${maquinaOrigem.nome} para ${maquinaDestino.nome} com sucesso na Fila.` };
            }
            return { success: false, message: `A máquina ${maquinaOrigem.nome} já estava limpa. Não há montagens lá.` };
        }

        if (name === "mover_todas_ordens_de_maquina") {
            const maquinaOrigem = await resolveMaquina(args.maquinaOrigemTextoOuId);
            const maquinaDestino = await resolveMaquina(args.maquinaDestinoTextoOuId);

            if (!maquinaOrigem) return { success: false, message: `Máquina de origem não existe: '${args.maquinaOrigemTextoOuId}'` };
            if (!maquinaDestino) return { success: false, message: `Máquina destino não existe: '${args.maquinaDestinoTextoOuId}'` };

            const ordens = await getOrdensPorUsuario(userId);
            const ordensParaMover = ordens.filter(m => m.maquinaId === maquinaOrigem.id);

            if (ordensParaMover.length > 0) {
                await Promise.all(ordensParaMover.map(o => atualizarOrdem(o.id, { maquinaId: maquinaDestino.id })));
                return { success: true, message: `Toda a produção foi movida instantaneamente do ${maquinaOrigem.nome} para o ${maquinaDestino.nome} no Relatório Diário.` };
            }
            return { success: false, message: `Aviso: Nenhuma produção ativa rodando no ${maquinaOrigem.nome}.` };
        }

        if (name === "atualizar_montagens_por_filtros") {
            const montagens = await getMontagensPorUsuario(userId);
            const { op, cliente, referencia, maquinaTextoOuId, campos } = args;

            let montagensParaAtualizar = montagens;

            // Busca mais resiliente contra espaços extras
            if (op) {
                montagensParaAtualizar = montagensParaAtualizar.filter(m => String(m.op).trim() === String(op).trim());
            }
            if (cliente) {
                montagensParaAtualizar = montagensParaAtualizar.filter(m => String(m.cliente || "").toLowerCase().includes(String(cliente).toLowerCase().trim()));
            }
            if (referencia) {
                montagensParaAtualizar = montagensParaAtualizar.filter(m => String(m.referencia || "").toLowerCase().includes(String(referencia).toLowerCase().trim()));
            }
            if (maquinaTextoOuId) {
                const mq = await resolveMaquina(maquinaTextoOuId);
                if (mq) montagensParaAtualizar = montagensParaAtualizar.filter(m => m.maquinaId === mq.id);
            }

            // Normaliza a prioridade caso a IA escreva por extenso ou fora do padrão (º em vez de °)
            if (campos && campos.prioridade) {
                let p = String(campos.prioridade).toLowerCase().trim();
                const dict: Record<string, string> = {
                    "primeiro": "1°", "primeira": "1°", "1": "1°", "1º": "1°",
                    "segundo": "2°", "segunda": "2°", "2": "2°", "2º": "2°",
                    "terceiro": "3°", "terceira": "3°", "3": "3°", "3º": "3°",
                    "quarto": "4°", "quarta": "4°", "4": "4°", "4º": "4°",
                    "quinto": "5°", "quinta": "5°", "5": "5°", "5º": "5°",
                };

                if (dict[p]) {
                    campos.prioridade = dict[p];
                } else {
                    if (/^\d+$/.test(p)) p = `${p}°`;
                    campos.prioridade = p.replace("º", "°");
                }
            }

            // Trata eventuais datas, as planilhas suportam esses campos
            if (campos && typeof campos === 'object') {
                if (campos.entrada) campos.entrada = new Date(campos.entrada);
                if (campos.saida) campos.saida = new Date(campos.saida);
                if (campos.entrega) campos.entrega = new Date(campos.entrega);
                delete campos.observacoes; // Impede a IA de preencher o campo reservado para papel/caneta
                delete campos.anotacoes;
            }

            if (montagensParaAtualizar.length > 0) {
                await Promise.all(montagensParaAtualizar.map(m => atualizarMontagem(m.id, campos)));
                return { success: true, message: `Atualizados com sucesso os campos de ${montagensParaAtualizar.length} montagem(ns) filtrada(s). Campos alterados: ${JSON.stringify(campos)}` };
            }
            return { success: false, message: `Não foram encontradas montagens com os filtros informados (OP: ${op}, Cliente: ${cliente}, Ref: ${referencia}, Máquina: ${maquinaTextoOuId}).` };
        }

        if (name === "atualizar_ordens_por_filtros") {
            const ordens = await getOrdensPorUsuario(userId);
            const { op, cliente, referencia, maquinaTextoOuId, campos } = args;

            let ordensParaAtualizar = ordens;

            if (op) {
                ordensParaAtualizar = ordensParaAtualizar.filter(o => String(o.op) === String(op));
            }
            if (cliente) {
                ordensParaAtualizar = ordensParaAtualizar.filter(o => String(o.cliente || "").toLowerCase().includes(String(cliente).toLowerCase()));
            }
            if (referencia) {
                ordensParaAtualizar = ordensParaAtualizar.filter(o => String(o.referencia || "").toLowerCase().includes(String(referencia).toLowerCase()));
            }
            if (maquinaTextoOuId) {
                const mq = await resolveMaquina(maquinaTextoOuId);
                if (mq) ordensParaAtualizar = ordensParaAtualizar.filter(o => o.maquinaId === mq.id);
            }

            // Tratamentos formatando as datas se a IA as tiver sugerido modificar
            if (campos && typeof campos === 'object') {
                if (campos.dataEntrada) campos.dataEntrada = new Date(campos.dataEntrada);
                if (campos.dataSaida) campos.dataSaida = new Date(campos.dataSaida);
                if (campos.dataEntrega) campos.dataEntrega = new Date(campos.dataEntrega);
                delete campos.observacoes; // Impede a IA de preencher o campo de anotações manuais
                delete campos.anotacoes;
            }

            if (ordensParaAtualizar.length > 0) {
                for (const o of ordensParaAtualizar) {
                    await atualizarOrdem(o.id, campos);
                }
                return { success: true, message: `Atualizada com sucesso ${ordensParaAtualizar.length} ordem(ns). Campos alterados: ${JSON.stringify(campos)}` };
            }
            return { success: false, message: `Não foram encontradas ordens de produção ativas com os filtros informados (Máquina: ${maquinaTextoOuId}).` };
        }

        if (name === "remover_montagens_por_filtros") {
            const montagens = await getMontagensPorUsuario(userId);
            const { cliente, referencia, cor, maquinaTextoOuId } = args;

            let alvo = montagens;
            if (cliente) alvo = alvo.filter(m => String(m.cliente || "").toLowerCase().includes(String(cliente).toLowerCase()));
            if (referencia) alvo = alvo.filter(m => String(m.referencia || "").toLowerCase().includes(String(referencia).toLowerCase()));
            if (cor) alvo = alvo.filter(m => String(m.cor || "").toLowerCase().includes(String(cor).toLowerCase()));
            if (maquinaTextoOuId) {
                const mq = await resolveMaquina(maquinaTextoOuId);
                if (mq) {
                    alvo = alvo.filter(m => m.maquinaId === mq.id);
                } else {
                    return { success: false, message: `Abortado: Máquina identificada como '${maquinaTextoOuId}' não existe no sistema.` };
                }
            }

            if (alvo.length > 0) {
                for (const m of alvo) {
                    await removerMontagem(m.id);
                }
                return { success: true, message: `Canceladas: ${alvo.length} montagens da fila devido a operação em lote.` };
            }
            return { success: false, message: "Não achei nenhuma montagem com esses dados para excluir." };
        }

        if (name === "remover_ordens_por_filtros") {
            const ordens = await getOrdensPorUsuario(userId);
            const { cliente, referencia, cor, maquinaTextoOuId } = args;

            let alvo = ordens;
            if (cliente) alvo = alvo.filter(m => String(m.cliente || "").toLowerCase().includes(String(cliente).toLowerCase()));
            if (referencia) alvo = alvo.filter(m => String(m.referencia || "").toLowerCase().includes(String(referencia).toLowerCase()));
            if (cor) alvo = alvo.filter(m => String(m.cor || "").toLowerCase().includes(String(cor).toLowerCase()));
            if (maquinaTextoOuId) {
                const mq = await resolveMaquina(maquinaTextoOuId);
                if (mq) {
                    alvo = alvo.filter(m => m.maquinaId === mq.id);
                } else {
                    return { success: false, message: `Abortado: Máquina identificada como '${maquinaTextoOuId}' não existe no sistema.` };
                }
            }

            if (alvo.length > 0) {
                for (const m of alvo) {
                    await removerOrdem(m.id);
                }
                return { success: true, message: `Atividade cirúrgica: ${alvo.length} ordens foram removidas/canceladas de uma vez.` };
            }
            return { success: false, message: "Não achei nenhuma ordem para remover com esses filtros." };
        }

        if (name === "limpar_prioridades_dia") {
            await limparPrioridadesDoDia(userId);
            return { success: true, message: "O painel de Prioridades do Dia foi completamente limpo e zerado. Pronto para o próximo turno." };
        }

        if (name === "realocar_todas_ordens_atrasadas") {
            const montagens = await getMontagensPorUsuario(userId);
            const maquinas = await getMaquinasPorUsuario(userId);
            
            if (maquinas.length === 0) return { success: false, message: "Não há máquinas cadastradas no parque fabril para realizar balanceamento." };
            
            const hoje = new Date();
            hoje.setHours(0,0,0,0);

            // Identificar ordens atrasadas na fila
            const ordensAtrasadas = montagens.filter(m => 
                m.status !== "CONCLUÍDO" && 
                m.status !== "CANCELADA" && 
                m.entrega && new Date(m.entrega) < hoje
            );

            if (ordensAtrasadas.length === 0) {
                return { success: true, message: "A verificação neuro-analítica foi concluída. Não existem Ordens de Montagem em atraso na fila neste momento." };
            }

            // Descobrir a máquina mais ociosa (com menos ordens alocadas)
            const cargaPorMaquina: Record<number, number> = {};
            maquinas.forEach(m => cargaPorMaquina[m.id] = 0);
            
            montagens.forEach(m => {
                if (m.maquinaId && cargaPorMaquina[m.maquinaId] !== undefined && m.status !== "CONCLUÍDO") {
                    cargaPorMaquina[m.maquinaId]++;
                }
            });

            // Encontrar o ID da máquina com o menor valor
            let maquinaMaisOciosaId = maquinas[0].id;
            let menorCarga = cargaPorMaquina[maquinaMaisOciosaId];

            for (const [mId, carga] of Object.entries(cargaPorMaquina)) {
                if (carga < menorCarga) {
                    menorCarga = carga;
                    maquinaMaisOciosaId = parseInt(mId);
                }
            }

            const mqAlvo = maquinas.find(m => m.id === maquinaMaisOciosaId);

            // Transferir todas as atrasadas para essa máquina mais ociosa
            await Promise.all(ordensAtrasadas.map(m => atualizarMontagem(m.id, { maquinaId: maquinaMaisOciosaId, prioridade: "1°" })));

            return { 
                success: true, 
                message: `AUTOMAÇÃO DE CARGA CONCLUÍDA: Identifiquei ${ordensAtrasadas.length} OP(s) atrasadas espalhadas na fila. Para resolver o gargalo, movi todas simultaneamente para a máquina '${mqAlvo?.nome}' (que era a mais ociosa do parque) e elevei a prioridade delas para 1° lugar.` 
            };
        }

        if (name === "gerenciar_dados_gerais") {
            const { entidade, acao, id, dados } = args;

            const payload: any = dados ? { ...dados } : {};

            // Traduz a linguagem solta da IA para IDs rígidos obrigatórios do seu banco
            if (payload.maquina || payload.tear || payload.maquinaNome || payload.tearNome || payload.maquinaId || payload.tearId) {
                const targetStr = payload.maquina || payload.tear || payload.maquinaNome || payload.tearNome || payload.maquinaId || payload.tearId;
                const mResolved = await resolveMaquina(targetStr);

                if (mResolved) {
                    if (entidade === "prioridade") {
                        payload.tearId = mResolved.id;
                    } else {
                        payload.maquinaId = mResolved.id;
                    }
                }
                // Limpa as tentativas frustradas da IA pra não dar conflito nas colunas do banco
                delete payload.maquina; delete payload.tear; delete payload.maquinaNome; delete payload.tearNome;
            }

            const createPayload = { ...payload, userId };
            const updatePayload = { ...payload };
            let dataInfo = JSON.stringify(payload || {});

            // Defesa multi-tenant: editar/remover por ID só é permitido se o registro pertence ao usuário.
            if ((acao === "atualizar" || acao === "remover") && id) {
                const buscadorPorEntidade: Record<string, (i: number) => Promise<{ userId: number } | null>> = {
                    maquina: getMaquinaById,
                    produto: getProdutoById,
                    prioridade: getPrioridadeById,
                    montagem: getMontagemById,
                    ordem: getOrdemById,
                };
                const buscar = buscadorPorEntidade[entidade];
                if (buscar) {
                    const registro = await buscar(id);
                    if (!registro || registro.userId !== userId) {
                        return { success: false, message: `Registro de ${entidade} (ID ${id}) não encontrado ou sem permissão de acesso.` };
                    }
                }
            }

            switch (entidade) {
                case "maquina":
                    if (acao === "criar") await criarMaquina(createPayload);
                    if (acao === "atualizar" && id) await atualizarMaquina(id, updatePayload);
                    if (acao === "remover" && id) await removerMaquina(id);
                    break;
                case "produto":
                    if (acao === "criar") await criarProduto(createPayload);
                    if (acao === "atualizar" && id) await atualizarProduto(id, updatePayload);
                    if (acao === "remover" && id) await removerProduto(id);
                    break;
                case "prioridade":
                    if (acao === "criar") await criarPrioridade(createPayload);
                    if (acao === "atualizar" && id) await atualizarPrioridade(id, updatePayload);
                    if (acao === "remover" && id) await removerPrioridade(id);
                    break;
                case "montagem":
                    if (acao === "criar") await criarMontagem(createPayload);
                    if (acao === "atualizar" && id) await atualizarMontagem(id, updatePayload);
                    if (acao === "remover" && id) await removerMontagem(id);
                    break;
                case "ordem":
                    if (acao === "criar") await criarOrdem(createPayload);
                    if (acao === "atualizar" && id) await atualizarOrdem(id, updatePayload);
                    if (acao === "remover" && id) await removerOrdem(id);
                    break;
                default:
                    return { success: false, message: `Entidade ${entidade} não suportada.` };
            }

            return { success: true, message: `Ação ${acao} concluída com sucesso na entidade ${entidade}. (Dados: ${dataInfo})` };
        }

        return { error: "Função desconhecida" };
    } catch (error: any) {
        return { error: error.message };
    }
}
