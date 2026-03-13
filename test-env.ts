import dotenv from "dotenv";
import fs from "fs";

const envStr = fs.readFileSync(".env", "utf8");
console.log("Raw env:", envStr);

const result = dotenv.config();
console.log("Dotenv result:", result);
console.log("process.env.DATABASE_URL:", process.env.DATABASE_URL);
