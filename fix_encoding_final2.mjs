import fs from 'fs';

const filePath = 'client/src/pages/Dashboard.tsx';

try {
    let content = fs.readFileSync(filePath, 'utf8');

    const fixes = [
        ['NAVEGA\u00c3\u0192\u00e2\u20ac\u00a1\u00c3\u0192\u00c6\u2019O', 'NAVEGAÇÃO'],
        ['EM PRODU\u00c3\u2021\u00c3\u0192O', 'EM PRODUÇÃO'],
        ['CONCLU\u00c3\u017d DO', 'CONCLUÍDO'],
        ['CONCLU\u00cd DO', 'CONCLUÍDO'],
        ['AGUARDANDO', 'AGUARDANDO'], // Usually fine
        ['PRODU\u00c3\u0192\u00e2\u20ac\u00a1\u00c3\u0192\u00a3O', 'PRODUÇÃO'],
        ['PRODU\u00c3\u0192\u00e2\u20ac\u00a1\u00c3\u0192\u00e2\u20ac\u00a0O', 'PRODUÇÃO'],
        ['Produ\u00c3\u0192\u00c2\u00a7\u00c3\u0192\u00c2\u00a3o', 'Produção'],
        // Generic fix for any remnant of the previous助理 attempt
        ['PRODU\u00c3\u2021\u00c3\u0192O', 'PRODUÇÃO'],
        ['NAVEGA\u00c3\u2021\u00c3\u0192O', 'NAVEGAÇÃO'],
        ['\u00c3\u0192\u00e2\u20ac\u00a1\u00c3\u0192\u00a3o', 'ção'],
        ['\u00c3\u0192\u00e2\u20ac\u00a1\u00c3\u0192\u0083o', 'ção'],
        ['\u00c3\u0192\u00e2\u20ac\u00a1\u00c3\u0192\u00c6\u2019o', 'ção']
    ];

    for (const [target, replacement] of fixes) {
        content = content.split(target).join(replacement);
    }
    
    // Regex for any Produ...o or Gest...o with messy chars in middle
    content = content.replace(/PRODU[^\']{2,15}O/g, (m) => m.startsWith('PRODU') && m.endsWith('O') ? 'PRODUÇÃO' : m);
    content = content.replace(/Produ[^\s\<]{2,15}o/g, (m) => m.startsWith('Produ') && m.endsWith('o') ? 'Produção' : m);
    content = content.replace(/Gest[^\s\<]{2,15}o/g, (m) => m.startsWith('Gest') && m.endsWith('o') ? 'Gestão' : m);
    content = content.replace(/CONCLU[^\']{2,10}DO/g, 'CONCLUÍDO');
    content = content.replace(/Conclu[^\s\<]{2,10}das/g, 'Concluídas');

    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Sucesso: Dashboard.tsx corrigido final 2.');
} catch (err) {
    console.error('Erro:', err);
}
