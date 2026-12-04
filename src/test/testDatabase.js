// Postgres local (PGlite) com as migrações e a carga inicial aplicadas
import { readFileSync, readdirSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const root = new URL("../../", import.meta.url);

export const read = (path) => readFileSync(new URL(path, root), "utf8");

// Imita o que o Supabase já traz pronto, inclusive a concessão ampla padrão
const SUPABASE_STUB = `
  create role anon nologin;
  create role authenticated nologin;
  create schema auth;
  create table auth.users (id uuid primary key, email text, raw_user_meta_data jsonb);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.sub', true), '')::uuid $$;
  create schema storage;
  create table storage.buckets (id text primary key, name text, public boolean);
  create table storage.objects (id serial primary key, bucket_id text, name text);
  alter table storage.objects enable row level security;
  grant usage on schema public, auth, storage to anon, authenticated;
  grant all on storage.objects to anon, authenticated;
  grant usage on all sequences in schema storage to anon, authenticated;
  alter default privileges in schema public grant all on tables to anon, authenticated;
`;

export const createDatabase = async (users = []) => {
  const db = new PGlite();
  await db.exec(SUPABASE_STUB);
  for (const file of readdirSync(new URL("supabase/migrations/", root)).sort()) {
    await db.exec(read(`supabase/migrations/${file}`));
  }
  await db.exec(read("supabase/seed.sql"));

  for (const { id, email, role = "client" } of users) {
    await db.query("insert into auth.users values ($1, $2, $3)", [
      id,
      email,
      { name: email, role: "admin" },
    ]);
    await db.query("update public.profiles set role = $2 where id = $1", [id, role]);
  }

  // Executa como visitante (sem id) ou como usuário autenticado
  const as = async (userId, sql, params) => {
    await db.exec(`set role ${userId ? "authenticated" : "anon"}`);
    await db.query("select set_config('request.jwt.sub', $1, false)", [userId || ""]);
    try {
      return await db.query(sql, params);
    } finally {
      await db.exec("reset role");
    }
  };

  return { db, as };
};
