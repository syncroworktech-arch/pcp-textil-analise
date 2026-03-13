const fs = require('fs');

function beautifyNovaOrdem() {
    let content = fs.readFileSync('client/src/pages/NovaOrdem.tsx', 'utf8');
    let original = content;

    // Remove the ugly padding backgrounds from the form elements
    content = content.replace(/my-2 p-2 bg-\\[#192E40\\]\/10 rounded-lg/g, 'mt-1');

    // Fix the Recomendação Box Header (green-100 is light/ugly)
    content = content.replace(/<Card className="border-2 border-green-500 bg-\\[#05F2DB\\]\/10">/g, '<Card className="border-2 border-[#11AEBF] bg-[#192E40]/50 shadow-[0_0_15px_rgba(17,174,191,0.1)]">');
    content = content.replace(/<CardHeader className="bg-green-100 border-b-2 border-green-500">/g, '<CardHeader className="bg-[#11AEBF]/20 border-b-2 border-[#11AEBF] p-3 md:p-4">');
    content = content.replace(/<CardTitle className="font-mono text-base flex items-center gap-2">/g, '<CardTitle className="font-mono text-base md:text-lg text-[#05F2DB] flex items-center gap-2">');
    content = content.replace(/<CheckCircle2 className="h-5 w-5 text-green-600" \/>/g, '<CheckCircle2 className="h-5 w-5 text-[#05F2DB]" />');

    // Motivo box
    content = content.replace(/<div className="p-3 bg-\\[#0D0D0D\\]\/50 border-l-4 border-primary\/50 rounded">/g, '<div className="p-4 bg-[#0D0D0D]/80 border-l-4 border-[#05F2DB] rounded-lg shadow-inner">');
    content = content.replace(/<p className="font-mono text-sm text-blue-900">/g, '<p className="font-mono text-sm text-blue-300">');
    content = content.replace(/<p key={i} className="font-mono text-xs text-blue-700">/g, '<p key={i} className="font-mono text-xs text-blue-400">');

    // ESTATISTICAS DA IA (white box fix)
    content = content.replace(/<div className="p-3 bg-purple-50 border-l-4 border-purple-500 rounded">/g, '<div className="p-4 bg-purple-900/20 border-l-4 border-purple-500 rounded-lg shadow-inner">');
    content = content.replace(/<p className="font-mono text-xs text-purple-900 font-bold">🧠 INTELIGÊNCIA ARTIFICIAL<\/p>/g, '<p className="font-mono text-sm text-purple-400 font-bold flex items-center gap-2">🧠 INTELIGÊNCIA ARTIFICIAL</p>');

    // IA Stats colors
    content = content.replace(/text-purple-700/g, 'text-purple-300');
    content = content.replace(/text-purple-600/g, 'text-purple-400');

    // Resultados fields (HORAS DE PRODUÇÃO, etc)
    content = content.replace(/<p className="font-mono text-sm md:text-base bg-primary\/10 p-2 border border-primary\/50">/g, '<p className="font-mono text-sm md:text-base bg-[#0D0D0D]/50 text-[#05F2DB] font-bold p-3 rounded-lg border border-[#11AEBF]/30 shadow-inner">');
    content = content.replace(/<p className="font-mono text-sm md:text-base bg-yellow-100 p-2 border border-yellow-400">/g, '<p className="font-mono text-sm md:text-base bg-yellow-500/10 text-yellow-500 font-bold p-3 rounded-lg border border-yellow-500/30 shadow-inner">');

    // Confirm buttons and Analyse button
    content = content.replace(/bg-yellow-400 text-foreground font-mono font-bold text-sm md:text-base border-2 border-border\/50 hover:bg-yellow-300 transition h-12 md:h-10/g, 'brutalist-btn bg-gradient-to-r from-yellow-500 to-yellow-400 text-black border-none hover:shadow-[0_0_15px_rgba(234,179,8,0.6)] rounded-xl py-6');

    content = content.replace(/px-4 py-3 md:py-2 bg-\\[#05F2DB\\]\/100 text-white font-mono font-bold text-sm md:text-base border-2 border-green-700 hover:bg-green-600 transition disabled:opacity-50 h-12 md:h-10/g, 'brutalist-btn bg-gradient-to-r from-[#11AEBF] to-[#05F2DB] text-[#0D0D0D] border-none hover:shadow-[0_0_15px_rgba(5,242,219,0.5)] rounded-xl py-6');

    // Form left panel wrapper spacing
    content = content.replace(/<CardContent className="pt-4 md:pt-6 space-y-3 md:space-y-4 p-3 md:p-6">/g, '<CardContent className="pt-4 md:pt-6 space-y-5 md:space-y-6 p-4 md:p-8">');

    // Fix random classes inside the logic mapping
    // <div className="mt-1 relative">
    content = content.replace(/<div className="relative mt-1">/g, '<div className="relative mt-1">');
    content = content.replace(/<div className="mt-1">/g, '<div>'); // in textareas

    if (content !== original) {
        fs.writeFileSync('client/src/pages/NovaOrdem.tsx', content);
        console.log('Fixed aesthetics on NovaOrdem.tsx');
    }
}

beautifyNovaOrdem();
