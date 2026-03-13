import "dotenv/config";
import { getDb, removerMaquina } from "./server/db.js";

async function run() {
    try {
        const db = await getDb();
        await removerMaquina(1);
        console.log("Deleted.");
    } catch (e) {
        console.error("Error:", e);
    } finally {
        process.exit(0);
    }
}
run();
