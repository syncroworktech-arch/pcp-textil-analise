import fs from 'fs';

const filePath = 'client/src/pages/Dashboard.tsx';

try {
    let lines = fs.readFileSync(filePath, 'utf8').split('\n');

    // Manually fix lines by index (0-based) based on latest view_file
    // Line 470 (index 469)
    if (lines[469].includes('NAVEGA')) {
        lines[469] = '        {/* NAVEGAÇÃO RÁPIDA (TABs) */}';
    }
    // Line 487 (index 486)
    if (lines[486].includes('Card de Produ')) {
        lines[486] = '              {/* Card de Produção Consolidada - Design Executivo */}';
    }
    // Line 575 (index 574)
    if (lines[574].includes('Parque de M')) {
        lines[574] = '                     Parque de Máquinas';
    }
    // Line 678 (index 677)
    if (lines[677].includes('Gest')) {
        lines[677] = '                      <CardTitle className="text-xl font-bold text-white tracking-tight">Gestão de Ordens de Produção</CardTitle>';
    }

    // Global clean for any remaining obvious messes
    let content = lines.join('\n');
    content = content.replace(/ÃƒÂ­/g, 'í');
    content = content.replace(/ÃƒÂª/g, 'ê');
    content = content.replace(/ÃƒÂ©/g, 'é');
    content = content.replace(/ÃƒÂ¡/g, 'á');
    content = content.replace(/ÃƒÂ£/g, 'ã');
    content = content.replace(/ÃƒÂ§/g, 'ç');
    content = content.replace(/ÃƒÂ³/g, 'ó');
    content = content.replace(/ÃƒÂº/g, 'ú');
    
    // Catch common UI words that might be double-messy
    content = content.replace(/MÃ¡quinas/g, 'Máquinas');
    content = content.replace(/ProduÃ§Ã£o/g, 'Produção');
    content = content.replace(/GestÃ£o/g, 'Gestão');
    content = content.replace(/ConcluÃ­das/g, 'Concluídas');
    content = content.replace(/OperaÃ§Ã£o/g, 'Operação');
    content = content.replace(/ProgramaÃ§Ã£o/g, 'Programação');

    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Sucesso: Dashboard.tsx corrigido por index.');
} catch (err) {
    console.error('Erro:', err);
}
