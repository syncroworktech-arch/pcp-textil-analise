const fs = require('fs');

function applyGlobalColors(filePath) {
    let content = fs.readFileSync(filePath, 'utf8');
    let original = content;

    // Relatorio.tsx e Montagens.tsx usam uma string parecida, vamos substituir globalmente.
    content = content.replace(/status === 'AGUARDANDO' \? '([^']+)' : .*status === 'EM PRODUÇÃO' \? '([^']+)' : .*status === 'PAUSADO' \? '([^']+)' : .*status === 'FINALIZADO' \? '([^']+)' : 'text-black'/g,
        "status === 'AGUARDANDO' ? 'text-blue-600 font-bold' : (status === 'EM PRODUÇÃO' ? 'text-black font-bold' : (status === 'PAUSADO' ? 'text-orange-600 font-bold' : ((status === 'FINALIZADO' || status === 'CONCLUÍDO') ? 'text-green-600 font-bold' : (status === 'CANCELADO' ? 'text-red-600 font-bold' : 'text-black'))))"
    );

    // Também considerando se for "montagem.status" ou "ordem.status"
    // Vou usar Regex customizado pra cada caso pra não errar.

    // No Montagens.tsx:
    content = content.replace(
        /montagem\.status === 'AGUARDANDO' \? 'text-blue-600 font-bold' : montagem\.status === 'EM PRODUÇÃO' \? 'text-green-600 font-bold' : montagem\.status === 'PAUSADO' \? 'text-orange-600 font-bold' : montagem\.status === 'FINALIZADO' \? 'text-gray-500 line-through' : 'text-black'/g,
        "montagem.status === 'AGUARDANDO' ? 'text-blue-600 font-bold' : montagem.status === 'EM PRODUÇÃO' ? 'text-black font-bold' : montagem.status === 'PAUSADO' ? 'text-orange-600 font-bold' : (montagem.status === 'FINALIZADO' || montagem.status === 'CONCLUÍDO') ? 'text-green-600 font-bold' : montagem.status === 'CANCELADO' ? 'text-red-600 font-bold' : 'text-black'"
    );

    // No Relatorio.tsx:
    content = content.replace(
        /ordem\.status === 'AGUARDANDO' \? 'text-blue-600 font-bold' : ordem\.status === 'EM PRODUÇÃO' \? 'text-green-600 font-bold' : ordem\.status === 'PAUSADO' \? 'text-orange-600 font-bold' : ordem\.status === 'FINALIZADO' \? 'text-gray-500 line-through' : 'text-black'/g,
        "ordem.status === 'AGUARDANDO' ? 'text-blue-600 font-bold' : ordem.status === 'EM PRODUÇÃO' ? 'text-black font-bold' : ordem.status === 'PAUSADO' ? 'text-orange-600 font-bold' : (ordem.status === 'FINALIZADO' || ordem.status === 'CONCLUÍDO') ? 'text-green-600 font-bold' : ordem.status === 'CANCELADO' ? 'text-red-600 font-bold' : 'text-black'"
    );

    // No ProgramacaoDiaria.tsx (linha 400+)
    content = content.replace(
        /ordem\.status === 'CONCLUÍDO'\n\s*\? 'text-gray-500 line-through'\n\s*: ordem\.status === 'EM PRODUÇÃO'\n\s*\? 'text-green-600 font-bold'\n\s*: ordem\.status === 'AGUARDANDO'\s*\n\s*\? 'text-blue-600 font-bold'\n\s*: ordem\.status === 'PAUSADO'\n\s*\? 'text-orange-600 font-bold'\n\s*: 'text-black'/g,
        "ordem.status === 'CONCLUÍDO' ? 'text-green-600 font-bold' : ordem.status === 'FINALIZADO' ? 'text-green-600 font-bold' : ordem.status === 'EM PRODUÇÃO' ? 'text-black font-bold' : ordem.status === 'AGUARDANDO' ? 'text-blue-600 font-bold' : ordem.status === 'CANCELADO' ? 'text-red-600 font-bold' : ordem.status === 'PAUSADO' ? 'text-orange-600 font-bold' : 'text-black'"
    );

    // As tags de mini-status (span dentro do card na Prog Diaria, linha 447)
    content = content.replace(
        /className=\{\`px-2 py-1 rounded text-xs font-bold \$\{ordem\.status === 'EM PRODUÇÃO'\n\s*\? 'bg-green-200 text-green-800'\n\s*: ordem\.status === 'AGUARDANDO'\n\s*\? 'bg-primary\/30 text-blue-800'\n\s*: ordem\.status === 'CONCLUÍDO'\n\s*\? 'bg-\\[#05F2DB\\]\/10 text-green-700 font-semibold'\n\s*: 'bg-red-200 text-red-800'\n\s*\}\`\}/g,
        "className={`px-2 py-1 rounded text-xs font-bold border ${ordem.status === 'EM PRODUÇÃO' ? 'bg-white text-black border-black' : ordem.status === 'AGUARDANDO' ? 'bg-blue-100/50 text-blue-600 border-blue-600' : (ordem.status === 'CONCLUÍDO' || ordem.status === 'FINALIZADO') ? 'bg-green-100/50 text-green-600 border-green-600' : (ordem.status === 'CANCELADO') ? 'bg-red-100/50 text-red-600 border-red-600' : 'bg-gray-100 text-black border-black'}`}"
    );

    if (content !== original) {
        fs.writeFileSync(filePath, content);
        console.log(`Updated status colors on ${filePath}`);
    }
}

const files = [
    'client/src/pages/Relatorio.tsx',
    'client/src/pages/Montagens.tsx',
    'client/src/pages/ProgramacaoDiaria.tsx',
    'client/src/pages/Prioridades.tsx',
    'client/src/pages/Dashboard.tsx'
];

files.forEach(f => {
    if (fs.existsSync(f)) applyGlobalColors(f);
});
