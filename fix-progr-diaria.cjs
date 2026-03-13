const fs = require('fs');

function fixProgramacaoDiaria() {
    let text = fs.readFileSync('client/src/pages/ProgramacaoDiaria.tsx', 'utf8');
    let original = text;

    // We want to make the table cards white with black border.
    // The cards are rendered around line 411:
    // className={`border-2 rounded-lg p-4 transition-all cursor-move ${isDragging
    // ? 'opacity-50 bg-yellow-100...'
    // : isAzul ? 'bg-...' : 'bg-[#192E40] ...' }`}

    text = text.replace(
        /className=\{\`border-2 rounded-lg p-4 transition-all cursor-move \$\{isDragging\n\s*\? 'opacity-50 bg-yellow-100 dark:bg-yellow-900\/20 border-yellow-500'\n\s*: ordem.status === 'CONCLUÍDO'\n\s*\? 'bg-\\[#05F2DB\\]\/10 dark:bg-green-950\/10 border-green-300 hover:border-green-500 text-green-700 dark:text-green-400'\n\s*: isAzul\n\s*\? 'bg-\\[#0D0D0D\\]\/50 dark:bg-blue-950\/10 border-primary\/50 hover:border-primary\/50'\n\s*: 'bg-\\[#192E40\\] dark:bg-background border-border\/30 hover:border-border\/50'\n\s*\}\`/g,
        "className={`border-2 border-black rounded-lg p-4 transition-all cursor-move ${isDragging ? 'opacity-50 bg-yellow-100 border-yellow-500' : 'bg-white hover:bg-gray-50'} ${ordem.status === 'AGUARDANDO' ? 'text-blue-600 font-bold' : ordem.status === 'EM PRODUÇÃO' ? 'text-green-600 font-bold' : ordem.status === 'PAUSADO' ? 'text-orange-600 font-bold' : ordem.status === 'CONCLUÍDO' ? 'text-gray-500 line-through' : 'text-black'}`"
    );

    if (text !== original) {
        fs.writeFileSync('client/src/pages/ProgramacaoDiaria.tsx', text);
        console.log('Fixed ProgramacaoDiaria');
    }
}

fixProgramacaoDiaria()
