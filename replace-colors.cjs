const fs = require('fs');
const path = require('path');

const dir = 'c:/Users/aliss/OneDrive/Área de Trabalho/sistema pqp antigravity/client/src/pages';
const files = fs.readdirSync(dir).filter(f => f.endsWith('.tsx'));

const replacements = [
    { from: /bg-white/g, to: 'bg-[#192E40]' },
    { from: /text-gray-500/g, to: 'text-muted-foreground' },
    { from: /text-gray-600/g, to: 'text-muted-foreground' },
    { from: /text-gray-700/g, to: 'text-foreground' },
    { from: /text-gray-800/g, to: 'text-foreground' },
    { from: /text-gray-900/g, to: 'text-foreground' },
    { from: /border-gray-300/g, to: 'border-border/30' },
    { from: /border-gray-400/g, to: 'border-border/40' },
    { from: /border-gray-500/g, to: 'border-border/50' },
    { from: /bg-gray-100/g, to: 'bg-[#192E40]/50' },
    { from: /bg-gray-200/g, to: 'bg-[#192E40]/80' },
    { from: /bg-gray-50/g, to: 'bg-[#192E40]/30' },
    { from: /text-black/g, to: 'text-foreground' },
];

for (const file of files) {
    // Ignore Inicio and public facing stuff so we don't break landing page
    if (file === 'Inicio.tsx') continue;

    const filepath = path.join(dir, file);
    let content = fs.readFileSync(filepath, 'utf8');
    let original = content;

    for (const r of replacements) {
        content = content.replace(r.from, r.to);
    }

    if (original !== content) {
        fs.writeFileSync(filepath, content);
        console.log(`Updated ${file}`);
    }
}
