const fs = require('fs');
const path = require('path');

const filePath = 'client/src/pages/Dashboard.tsx';

try {
    let content = fs.readFileSync(filePath, 'utf8');

    const replacements = [
        ['ÃƒÂ­', 'í'],
        ['ÃƒÂª', 'ê'],
        ['ÃƒÂ©', 'é'],
        ['ÃƒÂ¡', 'á'],
        ['ÃƒÂ£', 'ã'],
        ['ÃƒÂ§', 'ç'],
        ['ÃƒÂ³', 'ó'],
        ['ÃƒÂº', 'ú'],
        ['Ãƒâ€¡', 'Ç'],
        ['ÃƒÆ’', 'Ã'],
        ['ÃƒÂ ', 'á'], // Space after RÃƒÂ
        ['ÃƒÂ', 'á'],
        ['ÃÂ­', 'í'],
        ['ÃÂª', 'ê'],
        ['ÃÂ©', 'é'],
        ['ÃÂ¡', 'á'],
        ['ÃÂ£', 'ã'],
        ['ÃÂ§', 'ç'],
        ['ÃÂ³', 'ó'],
        ['ÃÂº', 'ú'],
        ['ÃÂ ', 'á'],
        ['ÃÂ', 'á'],
        ['Ã­', 'í'],
        ['Ãª', 'ê'],
        ['Ã©', 'é'],
        ['Ã¡', 'á'],
        ['Ã£', 'ã'],
        ['Ã§', 'ç'],
        ['Ã³', 'ó'],
        ['Ãº', 'ú'],
        ['Ã ', 'á'],
        ['GestÃÂªo', 'Gestão'],
        ['ProduÃÂ§ÃÂªo', 'Produção'],
        ['MÃÂªBÂ¡quin', 'Máquina'],
        ['ConcluÃÂ­das', 'Concluídas'],
        ['MÃÂ¡quinas', 'Máquinas']
    ];

    // Sort by length of target string descending
    replacements.sort((a, b) => b[0].length - a[0].length);

    for (const [target, replacement] of replacements) {
        content = content.split(target).join(replacement);
    }

    // Manual cleanup for common words that might still be broken
    content = content.replace(/Gest[ÃÂ]?[ÃÂ]?o/g, 'Gestão');
    content = content.replace(/Produ[ÃÂ]?[ÃÂ]?o/g, 'Produção');
    content = content.replace(/M[ÃÂ]?[ÃÂ]?quinas/g, 'Máquinas');
    content = content.replace(/Conclu[ÃÂ]?[ÃÂ]?das/g, 'Concluídas');
    content = content.replace(/Manuten[ÃÂ]?[ÃÂ]?o/g, 'Manutenção');
    content = content.replace(/Opera[ÃÂ]?[ÃÂ]?o/g, 'Operação');
    content = content.replace(/Programa[ÃÂ]?[ÃÂ]?o/g, 'Programação');
    content = content.replace(/In[ÃÂ]?[ÃÂ]?cio/g, 'Início');
    content = content.replace(/per[ÃÂ]?[ÃÂ]?odo/g, 'período');
    content = content.replace(/M[ÃÂ]?[ÃÂ]?s/g, 'Mês');
    content = content.replace(/Relat[ÃÂ]?[ÃÂ]?rio/g, 'Relatório');

    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Sucesso: Dashboard.tsx corrigido.');
} catch (err) {
    console.error('Erro:', err);
}
