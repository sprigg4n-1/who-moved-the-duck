import type { HistoryGame, HistorySolo, Outcome, PlaceId, Role } from '@duck/shared'
import postgres from 'postgres'
import type { FeedbackStore } from '../feedback/handlers.ts'
import { type HistoryStore, toLeaderboard } from './history.ts'
import { type AccountStore, nameKey, type StoredAccount, toAccessory, toAvatar } from './store.ts'

/** Postgres повертає цей код, коли порушено унікальність. */
const UNIQUE_VIOLATION = '23505'

type Row = {
  id: string
  name: string
  avatar: string | null
  accessory: string | null
  password_hash: string
  solo_best: number
}

type GameRow = {
  played_at: Date
  role: Role
  outcome: Outcome
  players: number
  rounds: number
  correct: number
  correct_to_win: number
  caught_round: number | null
  places: PlaceId[]
}
type SoloRow = { played_at: Date; score: number; levels: number; passed: number }
type TeamStatsRow = {
  games: number
  wins: number
  thief_games: number
  thief_wins: number
  team_games: number
  team_wins: number
  caught: number
  correct: number
  rounds: number
}
type SoloStatsRow = { games: number; best: number; levels: number }
type LeaderboardRow = { place: number; user_id: string; name: string; avatar: string | null; score: number }

const toAccount = (row: Row | undefined): StoredAccount | null =>
  row
    ? {
        id: row.id,
        name: row.name,
        avatar: toAvatar(row.avatar),
        accessory: toAccessory(row.accessory),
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
export async function createPostgresStore(url: string): Promise<AccountStore & HistoryStore & FeedbackStore> {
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
  // Прикраса з наліпок з'явилася пізніше за таблицю.
  await sql`alter table users add column if not exists accessory text`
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
  // Відгуки з гри. Без зв'язку з акаунтом: хто написав, не зберігаємо.
  await sql`
    create table if not exists feedback (
      id bigint generated always as identity primary key,
      created_at timestamptz not null default now(),
      kind text not null,
      text text not null,
      contact text not null,
      screen text not null,
      look text not null,
      language text not null,
      viewport text not null,
      device text not null,
      version text not null
    )
  `
  // Публічні ролі Supabase не мають торкатися таблиць взагалі, навіть із RLS.
  // На звичайному Postgres таких ролей немає, тому забираємо права лише в наявних.
  await sql`
    do $$
    declare
      table_name text;
      role_name text;
    begin
      foreach table_name in array array['users', 'solo_games', 'team_games', 'feedback'] loop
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
    select id, name, avatar, accessory, password_hash,
      coalesce((select max(score) from solo_games where user_id = users.id), 0)::int as solo_best
    from users
  `

  return {
    saveFeedback: async ({ kind, text, contact, context, device, version }) => {
      await sql`
        insert into feedback (kind, text, contact, screen, look, language, viewport, device, version)
        values (${kind}, ${text}, ${contact}, ${context.screen}, ${context.look}, ${context.language},
          ${context.viewport}, ${device}, ${version})
      `
    },
    create: async (name, passwordHash) => {
      try {
        const [row] = await sql<Row[]>`
          insert into users (name, name_key, password_hash)
          values (${name}, ${nameKey(name)}, ${passwordHash})
          returning id, name, avatar, accessory, password_hash, 0 as solo_best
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
    setAccessory: async (id, accessory) => {
      await sql`update users set accessory = ${accessory} where id = ${id}`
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
    getHistory: async (id, limit) => {
      const games = await sql<GameRow[]>`
        select played_at, role, outcome, players, rounds, correct, correct_to_win, caught_round, places
        from team_games where user_id = ${id} order by played_at desc limit ${limit}
      `
      const solos = await sql<SoloRow[]>`
        select played_at, score, levels, passed
        from solo_games where user_id = ${id} order by played_at desc limit ${limit}
      `
      const [team] = await sql<TeamStatsRow[]>`
        select
          count(*)::int as games,
          count(*) filter (where outcome = 'win')::int as wins,
          count(*) filter (where role = 'thief')::int as thief_games,
          count(*) filter (where role = 'thief' and outcome = 'win')::int as thief_wins,
          count(*) filter (where role <> 'thief')::int as team_games,
          count(*) filter (where role <> 'thief' and outcome = 'win')::int as team_wins,
          count(*) filter (where role <> 'thief' and caught_round is not null)::int as caught,
          coalesce(sum(correct), 0)::int as correct,
          coalesce(sum(rounds), 0)::int as rounds
        from team_games where user_id = ${id}
      `
      const [solo] = await sql<SoloStatsRow[]>`
        select count(*)::int as games, coalesce(max(score), 0)::int as best, coalesce(sum(passed), 0)::int as levels
        from solo_games where user_id = ${id}
      `
      return {
        stats: {
          games: team.games,
          wins: team.wins,
          thiefGames: team.thief_games,
          thiefWins: team.thief_wins,
          teamGames: team.team_games,
          teamWins: team.team_wins,
          caught: team.caught,
          correct: team.correct,
          rounds: team.rounds,
          soloGames: solo.games,
          soloBest: solo.best,
          soloLevels: solo.levels,
        },
        games: games.map(
          (row): HistoryGame => ({
            at: row.played_at.toISOString(),
            role: row.role,
            outcome: row.outcome,
            players: row.players,
            rounds: row.rounds,
            correct: row.correct,
            correctToWin: row.correct_to_win,
            caughtRound: row.caught_round,
            places: row.places,
          }),
        ),
        solos: solos.map(
          (row): HistorySolo => ({ at: row.played_at.toISOString(), score: row.score, levels: row.levels, passed: row.passed }),
        ),
      }
    },
    getLeaderboard: async (query) => {
      const since = query.since === null ? sql`` : sql`and played_at >= ${query.since}`
      const mine = query.accountId === null ? sql`` : sql`or ranked.user_id = ${query.accountId}`
      const rows = await sql<LeaderboardRow[]>`
        with best as (
          select distinct on (user_id) user_id, score, played_at
          from solo_games
          where score > 0 ${since}
          order by user_id, score desc, played_at asc
        ),
        ranked as (
          select user_id, score, row_number() over (order by score desc, played_at asc)::int as place
          from best
        )
        select ranked.place, ranked.user_id, users.name, users.avatar, ranked.score
        from ranked join users on users.id = ranked.user_id
        where ranked.place <= ${query.size} ${mine}
        order by ranked.place
      `
      return toLeaderboard(
        rows.map((row) => ({
          place: row.place,
          accountId: row.user_id,
          name: row.name,
          avatar: toAvatar(row.avatar),
          score: row.score,
        })),
        query,
      )
    },
    saveSolo: async (id, result) => {
      await sql`
        insert into solo_games (user_id, played_at, score, levels, passed, ending)
        values (${id}, ${result.at}, ${result.score}, ${result.levels}, ${result.passed}, ${result.ending})
      `
    },
  }
}
