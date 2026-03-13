import { getPerfilEmpresa, upsertPerfilEmpresa } from './server/db.js';

async function main() {
    const userId = 1;
    const perfil = await upsertPerfilEmpresa({
        userId,
        nomeEmpresa: "Teste",
        metaProdutividadeDiaria: 8,
    });
    console.log("Upsert result:", perfil);

    const saved = await getPerfilEmpresa(userId);
    console.log("Retrieved:", saved);
    process.exit();
}

main().catch(console.error);
