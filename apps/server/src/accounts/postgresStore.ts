import postgres from 'postgres'
import { type AccountStore, nameKey, type StoredAccount, toAvatar } from './store.ts'

/** Postgres повертає цей код, коли порушено унікальність. */
const UNIQUE_VIOLATION = '23505'

type Row = { id: string; name: string; avatar: string | null; password_hash: string }

const toAccount = (row: Row | undefined): StoredAccount | null =>
  row ? { id: row.id, name: row.name, avatar: toAvatar(row.avatar), passwordHash: row.password_hash } : null

/**
 * Акаунти в Postgres (у нас - Supabase). Таблицю створює сам сервер під час запуску.
 * RLS увімкнено, правил немає, а права публічних ролей забрано: публічний ключ Supabase
 * таблицю не бачить. Сервер заходить власником бази, і RLS його не стосується.
 */
export async function createPostgresStore(url: string): Promise<AccountStore> {
  // prepare: false - щоб працював і пул з'єднань Supabase у режимі транзакцій.
  const sql = postgres(url, { prepare: false, max: 5, idle_timeout: 30, connect_timeout: 10, onnotice: () => {} })
  await sql`
    create table if not exists users (
      id uuid primary key default gen_random_uuid(),
      name text not null,
      name_key text not null unique,
      password_hash text not null,
      avatar text,
      created_at timestamptz not null default now()
    )
  `
  await sql`alter table users enable row level security`
  // Публічні ролі Supabase не мають торкатися таблиці взагалі, навіть із RLS.
  // На звичайному Postgres таких ролей немає, тому забираємо права лише в наявних.
  await sql`
    do $$
    declare role_name text;
    begin
      foreach role_name in array array['anon', 'authenticated'] loop
        if exists (select 1 from pg_roles where rolname = role_name) then
          execute format('revoke all on table users from %I', role_name);
        end if;
      end loop;
    end $$
  `

  return {
    create: async (name, passwordHash) => {
      try {
        const [row] = await sql<Row[]>`
          insert into users (name, name_key, password_hash)
          values (${name}, ${nameKey(name)}, ${passwordHash})
          returning id, name, avatar, password_hash
        `
        return toAccount(row) ?? 'taken'
      } catch (error) {
        if ((error as { code?: string }).code === UNIQUE_VIOLATION) return 'taken'
        throw error
      }
    },
    findByName: async (name) => {
      const [row] = await sql<Row[]>`
        select id, name, avatar, password_hash from users where name_key = ${nameKey(name)}
      `
      return toAccount(row)
    },
    findById: async (id) => {
      const [row] = await sql<Row[]>`select id, name, avatar, password_hash from users where id = ${id}`
      return toAccount(row)
    },
    setAvatar: async (id, avatar) => {
      await sql`update users set avatar = ${avatar} where id = ${id}`
    },
    remove: async (id) => {
      await sql`delete from users where id = ${id}`
    },
  }
}
