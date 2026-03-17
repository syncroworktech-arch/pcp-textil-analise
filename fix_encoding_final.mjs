import fs from 'fs';

const filePath = 'client/src/pages/Dashboard.tsx';

try {
    const buffer = fs.readFileSync(filePath);
    let content = buffer.toString('utf8');

    // Patterns observed:
    // ã (c3 a3) -> Ã\x83Â£ (c3 83 c2 a3)
    // Here we use the actual characters that were resulting from the mess
    const replacements = [
        ['\u00c3\u0083\u00c2\u00ad', 'í'],
        ['\u00c3\u0083\u00c2\u00aa', 'ê'],
        ['\u00c3\u0083\u00c2\u00a9', 'é'],
        ['\u00c3\u0083\u00c2\u00a1', 'á'],
        ['\u00c3\u0083\u00c2\u00a3', 'ã'],
        ['\u00c3\u0083\u00c2\u00a7', 'ç'],
        ['\u00c3\u0083\u00c2\u00b3', 'ó'],
        ['\u00c3\u0083\u00c2\u00ba', 'ú'],
        ['\u00c3\u0083\u00c2\u0087', 'Ç'],
        ['\u00c3\u0083\u00c2\u0083', 'Ã'],
        ['\u00c3\u0083\u00c2\u008d', 'Í'],
        ['\u00c3\u0083\u00c2\u0081', 'Á'],
        ['\u00c3\u0083\u00c2\u0094', 'Ô'],
        // Double messes
        ['\u00c3\u0082\u00c2\u00ad', 'í'],
        ['\u00c3\u0082\u00c2\u00aa', 'ê'],
        ['\u00c3\u0082\u00c2\u00a9', 'é'],
        ['\u00c3\u0082\u00c2\u00a1', 'á'],
        ['\u00c3\u0082\u00c2\u00a3', 'ã'],
        ['\u00c3\u0082\u00c2\u00a7', 'ç'],
        ['\u00c3\u0082\u00c2\u00b3', 'ó']
    ];

    for (const [target, replacement] of replacements) {
        content = content.split(target).join(replacement);
    }
    
    // Also try simple interpretation fix
    // If we take the buffer as binary and convert to utf8 again
    // But that usually doesn't work if it was already saved as utf8 with the mess.

    // Second pass for strings like "NAVEGAÃƒâ€¡ÃƒÆ’O"
    // Ãƒâ€¡ -> Ç, ÃƒÆ’ -> Ã
    content = content.replace(/\u00c3\u0192\u00e2\u20ac\u00a1/g, 'Ç'); // Ãƒâ€¡
    content = content.replace(/\u00c3\u0192\u00c6\u2019/g, 'Ã'); // ÃƒÆ’
    
    // Final check for the specific words from image
    content = content.replace(/Gest[^\s]{2,4}o/g, (m) => m.includes('Gest') ? 'Gestão' : m);
    content = content.replace(/Produ[^\s]{4,8}o/g, (m) => m.includes('Produ') ? 'Produção' : m);
    content = content.replace(/M[^\s]{2,4}quina/g, 'Máquina');
    content = content.replace(/Conclu[^\s]{2,4}da/g, 'Concluída');

    fs.writeFileSync(filePath, content, 'utf8');
    console.log('Sucesso: Dashboard.tsx corrigido exaustivamente.');
} catch (err) {
    console.error('Erro:', err);
}
