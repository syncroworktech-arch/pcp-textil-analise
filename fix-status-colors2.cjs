const fs = require('fs');

function fixBugs() {
    let relatorio = fs.readFileSync('client/src/pages/Relatorio.tsx', 'utf8');
    relatorio = relatorio.replace(/\(status ===/g, '(ordem.status ===');
    relatorio = relatorio.replace(/ordem\.ordem\.status/g, 'ordem.status');
    relatorio = relatorio.replace(/CANCELADO/g, 'CANCELADA');
    fs.writeFileSync('client/src/pages/Relatorio.tsx', relatorio);

    let montagens = fs.readFileSync('client/src/pages/Montagens.tsx', 'utf8');
    montagens = montagens.replace(/\(status ===/g, '(montagem.status ===');
    montagens = montagens.replace(/montagem\.montagem\.status/g, 'montagem.status');
    montagens = montagens.replace(/CANCELADO/g, 'CANCELADA');
    fs.writeFileSync('client/src/pages/Montagens.tsx', montagens);

    let programacao = fs.readFileSync('client/src/pages/ProgramacaoDiaria.tsx', 'utf8');
    programacao = programacao.replace(/CANCELADO/g, 'CANCELADA');
    fs.writeFileSync('client/src/pages/ProgramacaoDiaria.tsx', programacao);
}

fixBugs();
