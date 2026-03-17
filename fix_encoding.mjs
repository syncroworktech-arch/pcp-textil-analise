import fs from 'fs';

const filePath = 'client/src/pages/Dashboard.tsx';

try {
    let content = fs.readFileSync(filePath, 'utf8');

    const replacements = [
        ['ÃƒÂ­', 'í'],
        ['ÃƒÂª', 'ê'],
        ['ÃƒÂ©', 'é'],
        ['ÃƒÂ¡', 'á'],
        ['ÃƒÂ£', 'ã'],
        ['ÃƒÂç', 'ç'],
        ['ÃƒÂ§', 'ç'],
        ['ÃƒÂ³', 'ó'],
        ['ÃƒÂº', 'ú'],
        ['Ãƒâ€¡', 'Ç'],
        ['ÃƒÆ’', 'Ã'],
        ['ÃƒÂ ', 'á'],
        ['ÃƒÂ', 'á'],
        ['ÃÂ­', 'í'],
        ['ÃÂª', 'ê'],
        ['ÃÂ©', 'é'],
        ['ÃÂ¡', 'á'],
        ['ÃÂ£', 'ã'],
        ['ÃÂç', 'ç'],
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
        ['Ãç', 'ç'],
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

    replacements.sort((a, b) => b[0].length - a[0].length);

    for (const [target, replacement] of replacements) {
        content = content.split(target).join(replacement);
    }

    // Comprehensive Regex replacements for double/triple failures
    content = content.replace(/Gest[ÃÂÃƒÂâ€¡]+[£Âªe]+o/g, 'Gestão');
    content = content.replace(/Produ[ÃÂÃƒÂâ€¡]+[§Â§]+[ÃÂÃƒÂâ€¡]+[£Âªe]+o/g, 'Produção');
    content = content.replace(/M[ÃÂÃƒÂâ€¡]+[¡Â¡a]+quinas/g, 'Máquinas');
    content = content.replace(/Conclu[ÃÂÃƒÂâ€¡]+[­Â­i]+das/g, 'Concluídas');
    content = content.replace(/Manuten[ÃÂÃƒÂâ€¡]+[§Â§]+[ÃÂÃƒÂâ€¡]+[£Âªe]+o/g, 'Manutenção');
    content = content.replace(/Opera[ÃÂÃƒÂâ€¡]+[§Â§]+[ÃÂÃƒÂâ€¡]+[£Âªe]+o/g, 'Operação');
    content = content.replace(/Programa[ÃÂÃƒÂâ€¡]+[§Â§]+[ÃÂÃƒÂâ€¡]+[£Âªe]+o/g, 'Programação');
    content = content.replace(/In[ÃÂÃƒÂâ€¡]+[­Â­i]+cio/g, 'Início');
    content = content.replace(/per[ÃÂÃƒÂâ€¡]+[­Â­i]+odo/g, 'período');
    content = content.replace(/M[ÃÂÃƒÂâ€¡]+[ªÂªe]s/g, 'Mês');

    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Sucesso: Dashboard.tsx corrigido.');
} catch (err) {
    console.error('Erro:', err);
}
