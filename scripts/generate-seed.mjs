import { writeFileSync } from "node:fs";
import { buildSeedSql } from "./catalog.mjs";

writeFileSync(new URL("../supabase/seed.sql", import.meta.url), buildSeedSql());
console.log("supabase/seed.sql atualizado");
