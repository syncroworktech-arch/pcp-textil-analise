import DashboardLayout from "@/components/DashboardLayout";

export default function Analise() {
  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto py-8">
        <h1 className="text-3xl font-bold mb-2">TUTORIAL DO SISTEMA</h1>
        <p className="text-gray-600 mb-8">Aprenda como usar cada funcionalidade do PCP TEXTIL</p>

        <div className="space-y-8">
          {/* Seção 1 */}
          <div className="bg-white border-2 border-gray-300 p-6 rounded">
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
          <div className="bg-white border-2 border-gray-300 p-6 rounded">
            <h2 className="text-xl font-bold mb-4">2. PROGRAMAÇÃO DIÁRIA</h2>
            <p className="mb-4">Gerencie a produção diária:</p>
            <ol className="list-decimal list-inside space-y-2 ml-4">
              <li>Acesse "Programação Diária"</li>
              <li>Selecione um tear (TEAR-01 a TEAR-16)</li>
              <li>Clique em qualquer célula para editar</li>
              <li>Mude status: EM PRODUÇÃO, AGUARDANDO, CONCLUÍDO</li>
              <li>Use drag-and-drop para reordenar</li>
              <li>Dados são salvos automaticamente</li>
            </ol>
          </div>

          {/* Seção 3 */}
          <div className="bg-white border-2 border-gray-300 p-6 rounded">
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
          <div className="bg-white border-2 border-gray-300 p-6 rounded">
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

          {/* Conceitos */}
          <div className="bg-gray-100 border-2 border-gray-300 p-6 rounded">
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
          <div className="bg-white border-2 border-gray-300 p-6 rounded">
            <h2 className="text-xl font-bold mb-4">PERGUNTAS FREQUENTES</h2>
            <div className="space-y-4">
              <div>
                <h3 className="font-bold mb-1">Como a IA recomenda o tear?</h3>
                <p className="text-sm text-gray-700">A IA analisa compatibilidade do produto com teares disponíveis e escolhe o com mais bocas livres.</p>
              </div>
              <div>
                <h3 className="font-bold mb-1">Como funciona a data de saída?</h3>
                <p className="text-sm text-gray-700">Data saída = entrada + dias produção + 1 dia útil. Sistema pula sábado e domingo.</p>
              </div>
              <div>
                <h3 className="font-bold mb-1">Posso editar após confirmar?</h3>
                <p className="text-sm text-gray-700">Sim! Na Programação Diária, clique em qualquer célula para editar.</p>
              </div>
              <div>
                <h3 className="font-bold mb-1">O que significa "AGUARDANDO"?</h3>
                <p className="text-sm text-gray-700">Ordem na fila de espera. Será produzida após a ordem atual.</p>
              </div>
              <div>
                <h3 className="font-bold mb-1">Como remover uma ordem?</h3>
                <p className="text-sm text-gray-700">Clique no botão "Remover" ou mude status para CANCELADA.</p>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="text-center text-sm text-gray-600 py-4">
            <p>Sistema PCP TEXTIL - Controle de Produção Integrado</p>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
