import fs from 'fs';

const filePath = 'client/src/pages/Dashboard.tsx';

try {
    let content = fs.readFileSync(filePath, 'utf8');

    // Rename variables with accents back to safe versions
    content = content.split('listEmProdução').join('listEmProducao');
    content = content.split('emProdução').join('emProducao');

    // Fix the broken map call at around line 700
    // {ordensDetalhes.emProdução) => (  ->  {ordensDetalhes.emProducao.map((grupo) => (
    content = content.replace(/\{ordensDetalhes\.emProdução\)\s*=>\s*\(/g, '{ordensDetalhes.emProducao.map((grupo) => (');
    content = content.replace(/\{ordensDetalhes\.emProducao\)\s*=>\s*\(/g, '{ordensDetalhes.emProducao.map((grupo) => (');

    // Fix any other possible broken syntax from regex
    content = content.replace(/ordensDetalhes\.emProdução\.length/g, 'ordensDetalhes.emProducao.length');
    content = content.replace(/ordensDetalhes\.emProducao\.length/g, 'ordensDetalhes.emProducao.length');

    // Final checks for encoding in strings
    const fixes = [
        ['NAVEGAÇÃO', 'NAVEGAÇÃO'], // ensure it's correct
        ['ÃƒÂ¡', 'á'],
        ['ÃƒÂ©', 'é'],
        ['ÃƒÂ­', 'í'],
        ['ÃƒÂ³', 'ó'],
        ['ÃƒÂº', 'ú'],
        ['ÃƒÂ£', 'ã'],
        ['ÃƒÂ§', 'ç'],
        ['ÃƒÂª', 'ê']
    ];
    for (const [target, replacement] of fixes) {
        content = content.split(target).join(replacement);
    }
    
    // Check for "Produção" in strings vs property names
    // This is tricky. I'll just look for common mistakes.

    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Sucesso: Dashboard.tsx sintaxe e nomes de variaveis corrigidos.');
} catch (err) {
    console.error('Erro:', err);
}
