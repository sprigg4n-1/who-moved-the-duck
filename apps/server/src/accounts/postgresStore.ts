import postgres from 'postgres'
import type { HistoryStore } from './history.ts'
import { type AccountStore, nameKey, type StoredAccount, toAvatar } from './store.ts'

/** Postgres повертає цей код, коли порушено унікальність. */
const UNIQUE_VIOLATION = '23505'

type Row = { id: string; name: string; avatar: string | null; password_hash: string; solo_best: number }

const toAccount = (row: Row | undefined): StoredAccount | null =>
  row
    ? {
        id: row.id,
        name: row.name,
        avatar: toAvatar(row.avatar),
        passwordHash: row.password_hash,
        soloBest: row.solo_best,
      }
    : null

/**
 * Акаунти й історія ігор у Postgres (у нас - Supabase). Таблиці створює сам сервер під час
 * запуску. RLS увімкнено, правил немає, а права публічних ролей забрано: публічний ключ
 * Supabase таблиць не бачить. Сервер заходить власником бази, і RLS його не стосується.
 * Видалення акаунта стирає і його історію (on delete cascade).
 */
export async function createPostgresStore(url: string): Promise<AccountStore & HistoryStore> {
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
  await sql`
    create table if not exists solo_games (
      id bigint generated always as identity primary key,
      user_id uuid not null references users (id) on delete cascade,
      played_at timestamptz not null,
      score integer not null,
      levels integer not null,
      passed integer not null,
      ending text not null
    )
  `
  await sql`create index if not exists solo_games_by_user on solo_games (user_id, played_at desc)`
  await sql`
    create table if not exists team_games (
      id bigint generated always as identity primary key,
      user_id uuid not null references users (id) on delete cascade,
      played_at timestamptz not null,
      role text not null,
      outcome text not null,
      ending text not null,
      players integer not null,
      rounds integer not null,
      correct integer not null,
      correct_to_win integer not null,
      caught_round integer,
      places text[] not null
    )
  `
  await sql`create index if not exists team_games_by_user on team_games (user_id, played_at desc)`
  // Публічні ролі Supabase не мають торкатися таблиць взагалі, навіть із RLS.
  // На звичайному Postgres таких ролей немає, тому забираємо права лише в наявних.
  await sql`
    do $$
    declare
      table_name text;
      role_name text;
    begin
      foreach table_name in array array['users', 'solo_games', 'team_games'] loop
        execute format('alter table %I enable row level security', table_name);
        foreach role_name in array array['anon', 'authenticated'] loop
          if exists (select 1 from pg_roles where rolname = role_name) then
            execute format('revoke all on table %I from %I', table_name, role_name);
          end if;
        end loop;
      end loop;
    end $$
  `

  const select = sql`
    select id, name, avatar, password_hash,
      coalesce((select max(score) from solo_games where user_id = users.id), 0)::int as solo_best
    from users
  `

  return {
    create: async (name, passwordHash) => {
      try {
        const [row] = await sql<Row[]>`
          insert into users (name, name_key, password_hash)
          values (${name}, ${nameKey(name)}, ${passwordHash})
          returning id, name, avatar, password_hash, 0 as solo_best
        `
        return toAccount(row) ?? 'taken'
      } catch (error) {
        if ((error as { code?: string }).code === UNIQUE_VIOLATION) return 'taken'
        throw error
      }
    },
    findByName: async (name) => {
      const [row] = await sql<Row[]>`${select} where name_key = ${nameKey(name)}`
      return toAccount(row)
    },
    findById: async (id) => {
      const [row] = await sql<Row[]>`${select} where id = ${id}`
      return toAccount(row)
    },
    setAvatar: async (id, avatar) => {
      await sql`update users set avatar = ${avatar} where id = ${id}`
    },
    remove: async (id) => {
      await sql`delete from users where id = ${id}`
    },
    saveGame: async (id, result) => {
      await sql`
        insert into team_games
          (user_id, played_at, role, outcome, ending, players, rounds, correct, correct_to_win, caught_round, places)
        values (${id}, ${result.at}, ${result.role}, ${result.outcome}, ${result.ending}, ${result.players},
          ${result.rounds}, ${result.correct}, ${result.correctToWin}, ${result.caughtRound}, ${result.places})
      `
    },
    saveSolo: async (id, result) => {
      await sql`
        insert into solo_games (user_id, played_at, score, levels, passed, ending)
        values (${id}, ${result.at}, ${result.score}, ${result.levels}, ${result.passed}, ${result.ending})
      `
    },
  }
}
