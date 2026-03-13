const fs = require('fs');

function processMontagens() {
    let text = fs.readFileSync('client/src/pages/Montagens.tsx', 'utf8');
    let original = text;

    // Table wrapper
    text = text.replace(/className="overflow-x-auto border border-border\/30 montagens-print-container"/g, 'className="overflow-x-auto border-2 border-black montagens-print-container bg-white"');

    // TH
    text = text.replace(/<th className="border-2 border-border\/50/g, '<th className="border-2 border-black bg-gray-100 text-black');

    text = text.replace(
        /className=\{\`\$\{dragOverIdx === idx \? "bg-primary\\/30" : "hover: bg -\\[#192E40\\]\\/50"\}\n(.*)\$\{montagem\.status === "AGUARDANDO" \? "bg-\\[#0D0D0D\\]\\/50" : ""\}\$\{isTearDiferente \? " tear - separator" : ""\}\`\}/g,
    "className={`bg-white hover:bg-gray-100 transition-colors ${montagem.status === 'AGUARDANDO' ? 'text-blue-600 font-bold' : montagem.status === 'EM PRODUÇÃO' ? 'text-green-600 font-bold' : montagem.status === 'PAUSADO' ? 'text-orange-600 font-bold' : montagem.status === 'FINALIZADO' ? 'text-gray-500' : 'text-black'} ${dragOverIdx === idx ? 'bg-blue-50' : ''} ${isTearDiferente ? 'tear-separator border-t-2 border-black' : 'border-b border-gray-300'}`}"
    );

    // TD
    text = text.replace(/<td className="border-2 border-border\/30/g, '<td className="border border-black');
    text = text.replace(/<td className="border-2 border-gray-300/g, '<td className="border border-black');

    if (text !== original) {
        fs.writeFileSync('client/src/pages/Montagens.tsx', text);
        console.log('Fixed Montagens.tsx');
    }
}

function processProgramacaoDiaria() {
    let text = fs.readFileSync('client/src/pages/ProgramacaoDiaria.tsx', 'utf8');
    let original = text;

    text = text.replace(
        /className=\{\`border-2 border-border\/30 p-2 sm:p-4 transition-all duration-300\n\s*(\$\{.*?\})\`\}/g,
        "className={`border-2 border-black p-2 sm:p-4 transition-all duration-300 ${ordem.id === ordemEditando ? 'bg-blue-50 shadow-md transform scale-[1.01]' : 'bg-white hover:bg-gray-50'} ${ordem.status === 'AGUARDANDO' ? 'text-blue-600 font-bold' : ordem.status === 'EM PRODUÇÃO' ? 'text-green-600 font-bold' : ordem.status === 'PAUSADO' ? 'text-orange-600 font-bold' : ordem.status === 'FINALIZADO' ? 'text-gray-500 line-through' : 'text-black'}`}"
    );

    if (text !== original) {
        fs.writeFileSync('client/src/pages/ProgramacaoDiaria.tsx', text);
        console.log('Fixed ProgramacaoDiaria.tsx');
    }
}

function processNovaOrdem() {
    let text = fs.readFileSync('client/src/pages/NovaOrdem.tsx', 'utf8');
    let original = text;

    // space-y adjustments so that fields have margin around
    text = text.replace(/<div className="space-y-1">/g, '<div className="space-y-1 my-2 p-2 bg-[#192E40]/20 rounded-lg">');
    text = text.replace(/<div className="space-y-2">/g, '<div className="space-y-2 my-2 p-2 bg-[#192E40]/20 rounded-lg">');

    text = text.replace(/<table className="w-full text-xs font-mono border-collapse">/g, '<table className="w-full text-xs font-mono border-collapse bg-white text-black border-2 border-black">');
    text = text.replace(/<th className="border border-border\/30/g, '<th className="border border-black bg-gray-100');
    text = text.replace(/<td className="border border-border\/30/g, '<td className="border border-black');

    if (text !== original) {
        fs.writeFileSync('client/src/pages/NovaOrdem.tsx', text);
        console.log('Fixed NovaOrdem.tsx');
    }
}

function processRelatorioTDs() {
    let text = fs.readFileSync('client/src/pages/Relatorio.tsx', 'utf8');
    let original = text;

    // Let's make sure the tds inside the renderCelula have borders as black and no old classes
    // The TD render function is defined like this:
    text = text.replace(/<td className={`border-x border-border\/30/g, '<td className={`border border-black');

    if (text !== original) {
        fs.writeFileSync('client/src/pages/Relatorio.tsx', text);
        console.log('Fixed Relatorio.tsx TDs');
    }
}

processMontagens();
processProgramacaoDiaria();
processNovaOrdem();
processRelatorioTDs();
