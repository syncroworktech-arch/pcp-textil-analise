const fs = require('fs');

let relatorio = fs.readFileSync('client/src/pages/Relatorio.tsx', 'utf8');
relatorio = relatorio.replace(/status === 'CONCLUÍDO'/g, "ordem.status === 'CONCLUÍDO'");
fs.writeFileSync('client/src/pages/Relatorio.tsx', relatorio);

let montagens = fs.readFileSync('client/src/pages/Montagens.tsx', 'utf8');
montagens = montagens.replace(/status === 'CONCLUÍDO'/g, "montagem.status === 'CONCLUÍDO'");
fs.writeFileSync('client/src/pages/Montagens.tsx', montagens);
