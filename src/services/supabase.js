import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Sem configuração o app roda em modo local (dados no navegador)
export const supabase = url && anonKey ? createClient(url, anonKey) : null;
export const isRemote = Boolean(supabase);
