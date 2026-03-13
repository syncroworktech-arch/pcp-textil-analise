import DashboardLayout from "@/components/DashboardLayout";

export default function Analise() {
  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto py-8">
        <h1 className="text-3xl font-bold mb-2">TUTORIAL DO SISTEMA</h1>
        <p className="text-muted-foreground mb-8">Aprenda como usar cada funcionalidade do PCP TEXTIL</p>

        <div className="space-y-8">
          {/* Seção 1 */}
          <div className="bg-[#192E40] border-2 border-border/30 p-6 rounded">
            <h2 className="text-xl font-bold mb-4">1. NOVA ORDEM</h2>
            <p className="mb-4">Crie uma nova ordem de produção:</p>
            <ol className="list-decimal list-inside space-y-2 ml-4">
              <li>Clique em "Nova Ordem" no menu</li>
              <li>Preencha dados do cliente e OP</li>
              <li>Selecione o produto (ou crie em Configurações)</li>
              <li>Defina quantidade em metros</li>
              <li>Selecione o tear (IA recomenda)</li>
              <li>Confirme a programação</li>
            </ol>
          </div>

          {/* Seção 2 */}
          <div className="bg-[#192E40] border-2 border-border/30 p-6 rounded">
            <h2 className="text-xl font-bold mb-4">2. PROGRAMAÇÃO DIÁRIA</h2>
            <p className="mb-4">Gerencie a produção diária:</p>
            <ol className="list-decimal list-inside space-y-2 ml-4">
              <li>Acesse "Programação Diária"</li>
              <li>Selecione uma máquina de produção</li>
              <li>Clique em qualquer célula para editar</li>
              <li>Mude status: EM PRODUÇÃO, AGUARDANDO, CONCLUÍDO</li>
              <li>Use drag-and-drop para reordenar</li>
              <li>Dados são salvos automaticamente</li>
            </ol>
          </div>

          {/* Seção 3 */}
          <div className="bg-[#192E40] border-2 border-border/30 p-6 rounded">
            <h2 className="text-xl font-bold mb-4">3. MONTAGENS</h2>
            <p className="mb-4">Controle todas as montagens:</p>
            <ol className="list-decimal list-inside space-y-2 ml-4">
              <li>Acesse "Montagens" no menu</li>
              <li>Veja todas as montagens da empresa</li>
              <li>Edite prioridade: 1° (urgente), 2°, 3°, 4°</li>
              <li>Tabela reordena por prioridade</li>
              <li>Exporte em PDF ou Excel</li>
              <li>Imprima diretamente</li>
            </ol>
          </div>

          {/* Seção 4 */}
          <div className="bg-[#192E40] border-2 border-border/30 p-6 rounded">
            <h2 className="text-xl font-bold mb-4">4. CONFIGURAÇÕES</h2>
            <p className="mb-4">Cadastre produtos:</p>
            <ol className="list-decimal list-inside space-y-2 ml-4">
              <li>Acesse "Configurações"</li>
              <li>Clique em "Cadastro de Produtos"</li>
              <li>Preencha: Referência, Nome, Metros/Hora</li>
              <li>Adicione Largura, Cor</li>
              <li>Se EL: adicione Cor da Borracha</li>
              <li>Clique "Salvar"</li>
            </ol>
          </div>

          {/* Seção 5 - Co-piloto */}
          <div className="bg-[#192E40] border-2 border-border/30 p-6 rounded">
            <h2 className="text-xl font-bold mb-4 text-purple-400">🤖 5. CO-PILOTO PCP (INTELIGÊNCIA ARTIFICIAL)</h2>
            <p className="mb-4 text-sm text-foreground">O <strong>Co-piloto PCP</strong> atua como um braço direito logístico podendo realizar ações em lote no sistema. Clique no botão roxo flutuante <strong className="text-purple-400">✨ Chat IA</strong>.</p>

            <div className="space-y-6 text-sm text-foreground">

              <div className="bg-[#0f1c26] p-4 rounded border border-border/20">
                <h3 className="font-bold mb-2 text-yellow-500 text-base">📊 1. Consultas, Análises e Lógica</h3>
                <p className="mb-2 text-muted-foreground">Deixe a IA varrer bancos de dados enormes instantaneamente para responder perguntas sobre o estado da fábrica.</p>
                <ul className="list-disc list-inside space-y-2 ml-2 text-gray-300">
                  <li className="italic border-l-2 border-purple-500 pl-2">"Analise a produção com os dados atuais e me mostre possíveis gargalos."</li>
                  <li className="italic border-l-2 border-purple-500 pl-2">"Mostre a quantidade exata de montagens ativas agora para o cliente Dakota."</li>
                  <li className="italic border-l-2 border-purple-500 pl-2">"Observe minha fila de produção atual e sugira qual máquina seria ideal para alocar um pedido de extrema urgência."</li>
                  <li className="italic border-l-2 border-purple-500 pl-2">"Temos alguma máquina parada neste exato momento?"</li>
                  <li className="italic border-l-2 border-purple-500 pl-2">"Me resuma como estão distribuídas as ordens pendentes nas máquinas de 1 a 5."</li>
                </ul>
              </div>

              <div className="bg-[#0f1c26] p-4 rounded border border-border/20">
                <h3 className="font-bold mb-2 text-yellow-500 text-base">⚡ 2. Quadro Global (Prioridades do Dia)</h3>
                <p className="mb-2 text-muted-foreground">O co-piloto interage diretamente com o painel central de layout visual na tela 'Prioridades'.</p>
                <ul className="list-disc list-inside space-y-2 ml-2 text-gray-300">
                  <li className="italic border-l-2 border-purple-500 pl-2">"Coloque a máquina 4 como URGENTE nas prioridades do dia para todos verem."</li>
                  <li className="italic border-l-2 border-purple-500 pl-2">"A máquina 8 quebrou, tire ela e exclua do quadro de prioridades do dia imediatamente."</li>
                  <li className="italic border-l-2 border-purple-500 pl-2">"Adicione o tear 1, tear 2 e tear 5 no quadro de prioridades do dia marcadas apenas como Prioridade."</li>
                  <li className="italic border-l-2 border-purple-500 pl-2">"Passe as máquinas 1, 3 e 4 do quadro de avisos para o status Urgente."</li>
                </ul>
              </div>

              <div className="bg-[#0f1c26] p-4 rounded border border-border/20">
                <h3 className="font-bold mb-2 text-yellow-500 text-base">🛑 3. Chão de Fábrica e OEE (Controle de Paradas)</h3>
                <p className="mb-2 text-muted-foreground">Dispensa navegação; registre eventos através de texto ou voz no exato momento que o rádio tocar ou o operador avisar.</p>
                <ul className="list-disc list-inside space-y-2 ml-2 text-gray-300">
                  <li className="italic border-l-2 border-purple-500 pl-2">"Atenção, registre uma parada na máquina 4 agora. Motivo: Falta de matéria-prima (Poliuretano)."</li>
                  <li className="italic border-l-2 border-purple-500 pl-2">"O motor do Tear 2 acabou de quebrar, registre uma parada por manutenção severa logada às pressas."</li>
                  <li className="italic border-l-2 border-purple-500 pl-2">"A Máquina 4 voltou a operar perfeitamente, registre a finalização da quebra para encerrar o indicador de falha."</li>
                  <li className="italic border-l-2 border-purple-500 pl-2">"Aviso: o tear 1 está parado de novo por falta de fios. Informe isso no sistema de paradas."</li>
                </ul>
              </div>

              <div className="bg-[#0f1c26] p-4 rounded border border-border/20">
                <h3 className="font-bold mb-2 text-yellow-500 text-base">🧬 4. Multiplicação e Injeção Instantânea (Clone de Lote)</h3>
                <p className="mb-2 text-muted-foreground">Mande o robô escrever dezenas de montagens no banco de dados com 1 comando, para evitar o trabalho manual de cadastro.</p>
                <ul className="list-disc list-inside space-y-2 ml-2 text-gray-300">
                  <li className="italic border-l-2 border-purple-500 pl-2">"Crie 5 montagens novas 100% iguais ao último pedido registrado do cliente Olympikus e instale todas na máquina 3."</li>
                  <li className="italic border-l-2 border-purple-500 pl-2">"A produção vai ser gigantesca. Duplique a OP 10459 exata 8 vezes seguidas e jogue todas as cópias pra máquina 1."</li>
                  <li className="italic border-l-2 border-purple-500 pl-2">"Faça 10 cópias da montagem do cliente Beira Rio e mande para a fila do Tear 4 rapidamente."</li>
                  <li className="italic border-l-2 border-purple-500 pl-2">"Preciso repetir o nosso último projeto da Puma 4 vezes seguidas na máquina 2 de forma idêntica."</li>
                </ul>
              </div>

              <div className="bg-[#0f1c26] p-4 rounded border border-border/20">
                <h3 className="font-bold mb-2 text-yellow-500 text-base">🏭 5. Deslocamentos e Cancelamentos Atômicos de Logística</h3>
                <p className="mb-2 text-muted-foreground">O super-poder máximo da IA: transferir ou alterar dezenas de filas da fábrica usando filtros e raciocínio com 1 única sentença humana.</p>
                <ul className="list-disc list-inside space-y-2 ml-2 text-gray-300">
                  <li className="italic border-l-2 border-purple-500 pl-2">"Transfira TODAS as montagens de todos os produtos que estão estacionadas na máquina 10 para a máquina 12, pois a máquina 10 vai entrar em manutenção mecânica."</li>
                  <li className="italic border-l-2 border-purple-500 pl-2">"Deu um problema crítico de carga. Pause imediatamente todas as ordens de produção referentes exclusivamente ao cliente Usaflex no sistema inteiro (Passe para AGUARDANDO)."</li>
                  <li className="italic border-l-2 border-purple-500 pl-2">"Mude o status na tabela das montagens 'Olympikus' ativas de '2°' e jogue as da 'Puma' para urgência máxima de '1°', cruzando pelo banco inteiro."</li>
                  <li className="italic border-l-2 border-purple-500 pl-2">"Localize a OP 1492 no sistema, preencha as observações alertando: 'Falta matéria-prima verde' e então pause a ordem."</li>
                  <li className="italic border-l-2 border-purple-500 pl-2">"Pegue todas as ordens estagnadas que estão na máquina 2 marcadas em azul como 'Aguardando' e inicie as produções de uma vez em lote para 'EM PRODUÇÃO'."</li>
                  <li className="italic border-l-2 border-purple-500 pl-2">"A diretoria mandou cancelar as operações. Varra as planilhas e triture/apague todas as linhas de montagens pendentes da OP 10459 sem deixar rastros."</li>
                  <li className="italic border-l-2 border-purple-500 pl-2">"Transfira todas as OPs ativas da Usaflex na Máquina 1 para a Máquina 3."</li>
                </ul>
              </div>

              <div className="bg-[#0f1c26] p-4 rounded border border-border/20">
                <h3 className="font-bold mb-2 text-yellow-500 text-base">📦 6. Malha Cadastral Administrativa</h3>
                <p className="mb-2 text-muted-foreground">Ideal para ajustar o maquinário do sistema ou criar componentes pelo atalho mais rápido existente.</p>
                <ul className="list-disc list-inside space-y-2 ml-2 text-gray-300">
                  <li className="italic border-l-2 border-purple-500 pl-2">"Crie silenciosamente um novo produto no servidor com a referência 'Suela Sport X', cliente 'Nike' e velocidade 20m/h ativado."</li>
                  <li className="italic border-l-2 border-purple-500 pl-2">"Corrija os atributos no banco. A largura padrão do produto referência EL1000 deve ser alterada para exatamente 16cm a partir de agora."</li>
                  <li className="italic border-l-2 border-purple-500 pl-2">"Apague a máquina 9 cadastrada, mandaram excluir do sistema."</li>
                  <li className="italic border-l-2 border-purple-500 pl-2">"Ache e atualize o produto Tiras Y para ter uma velocidade de metros/hora igual a 18 na nossa biblioteca."</li>
                </ul>
              </div>

            </div>
          </div>

          {/* Conceitos */}
          <div className="bg-[#192E40]/50 border-2 border-border/30 p-6 rounded">
            <h2 className="text-xl font-bold mb-4">CONCEITOS-CHAVE</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <h3 className="font-bold mb-2">REPOSIÇÃO</h3>
                <p className="text-sm">Produção normal para estoque. Aparece em Programação Diária.</p>
              </div>
              <div>
                <h3 className="font-bold mb-2">MONTAGEM</h3>
                <p className="text-sm">Kits e conjuntos. Aparece em Montagens com prioridades.</p>
              </div>
              <div>
                <h3 className="font-bold mb-2">BOCA</h3>
                <p className="text-sm">Posição no tear. Um tear tem 8 bocas produzindo simultaneamente.</p>
              </div>
              <div>
                <h3 className="font-bold mb-2">SEQUÊNCIA</h3>
                <p className="text-sm">Ordem de produção. Preto = atual, Azul = aguardando.</p>
              </div>
            </div>
          </div>

          {/* FAQ */}
          <div className="bg-[#192E40] border-2 border-border/30 p-6 rounded">
            <h2 className="text-xl font-bold mb-4">PERGUNTAS FREQUENTES</h2>
            <div className="space-y-4">
              <div>
                <h3 className="font-bold mb-1">Como a IA recomenda o tear?</h3>
                <p className="text-sm text-foreground">A IA analisa compatibilidade do produto com teares disponíveis e escolhe o com mais bocas livres.</p>
              </div>
              <div>
                <h3 className="font-bold mb-1">Como funciona a data de saída?</h3>
                <p className="text-sm text-foreground">Data saída = entrada + dias produção + 1 dia útil. Sistema pula sábado e domingo.</p>
              </div>
              <div>
                <h3 className="font-bold mb-1">Posso editar após confirmar?</h3>
                <p className="text-sm text-foreground">Sim! Na Programação Diária, clique em qualquer célula para editar.</p>
              </div>
              <div>
                <h3 className="font-bold mb-1">O que significa "AGUARDANDO"?</h3>
                <p className="text-sm text-foreground">Ordem na fila de espera. Será produzida após a ordem atual.</p>
              </div>
              <div>
                <h3 className="font-bold mb-1">Como remover uma ordem?</h3>
                <p className="text-sm text-foreground">Clique no botão "Remover" ou mude status para CANCELADA.</p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="text-center text-sm text-muted-foreground py-4">
            <p>Sistema PCP TEXTIL - Controle de Produção Integrado</p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
