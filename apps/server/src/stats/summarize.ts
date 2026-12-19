import { getChangedRules } from '@duck/shared'
import { type GameReport, REPORT_MARK } from '../game/report.ts'

const RULE_NAMES = {
  lookSeconds: (value: number) => `погляд ${value} с`,
  rebuildMinutes: (value: number) => `відновлення ${value} хв`,
  extraItems: (value: number) => `зайвих ${value}`,
  correctToWin: (value: number) => `перемога ${value}`,
}

/** Дістає підсумки з рядків логу. Решту рядків, зокрема префікси Render, пропускає. */
export function parseReports(text: string): GameReport[] {
  const reports: GameReport[] = []
  for (const line of text.split('\n')) {
    const start = line.indexOf(`${REPORT_MARK} {`)
    if (start === -1) continue
    try {
      reports.push(JSON.parse(line.slice(start + REPORT_MARK.length + 1)))
    } catch {
      // Обрізаний рядок: пропускаємо.
    }
  }
  return reports
}

const percent = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : '-')
const average = (values: number[]) =>
  values.length ? (values.reduce((sum, value) => sum + value, 0) / values.length).toFixed(1) : '-'

function rulesLabel(report: GameReport): string {
  const changed = getChangedRules(report.rules)
  return changed.length ? changed.map((id) => RULE_NAMES[id](report.rules[id])).join(', ') : 'стандартні'
}

/** Перемоги злодія в групі ігор, які дограли до кінця. */
function thiefShare(group: GameReport[]): string {
  const thief = group.filter((report) => report.ending === 'thief').length
  return `${thief} з ${group.length} (${percent(thief, group.length)})`
}

function byKey(reports: GameReport[], key: (report: GameReport) => string): string[] {
  const groups = new Map<string, GameReport[]>()
  for (const report of reports) groups.set(key(report), [...(groups.get(key(report)) ?? []), report])
  return [...groups].map(([name, group]) => `  ${name}: злодій виграв ${thiefShare(group)}`)
}

/** Короткий звіт для балансу: ціль - злодій виграє 40-50% ігор. */
export function summarize(reports: GameReport[]): string {
  if (reports.length === 0) return 'Підсумків ігор не знайдено. Шукайте в логах рядки з game:end.'
  const finished = reports.filter((report) => report.ending === 'team' || report.ending === 'thief')
  const count = (ending: GameReport['ending']) => reports.filter((report) => report.ending === ending).length
  const rounds = finished.flatMap((report) => report.rounds)
  const tricks = new Map<string, number>()
  for (const { trick } of rounds) tricks.set(trick, (tricks.get(trick) ?? 0) + 1)
  const caught = [1, 2, 3].map((round) => finished.filter((report) => report.caughtRound === round).length)
  const notCaught = finished.filter((report) => report.caughtRound === null)
  const voted = rounds.filter((round) => round.voters > 0)

  return [
    `Ігор: ${reports.length}. Дограли: ${finished.length}, покинули: ${count('abandoned')}, злодій вийшов: ${count('thiefLeft')}.`,
    `Злодій виграв: ${thiefShare(finished)}. Ціль - 40-50%.`,
    `Викрили злодія в раунді 1/2/3: ${caught.join(' / ')}. Не викрили: ${notCaught.length}.`,
    `Правильно за гру, коли не викрили: в середньому ${average(notCaught.map((report) => report.rounds.reduce((sum, round) => sum + round.correct, 0)))} з ${average(notCaught.map((report) => report.rounds.reduce((sum, round) => sum + round.possible, 0)))}.`,
    `Частка голосів за злодія: ${percent(
      voted.reduce((sum, round) => sum + round.thiefVotes, 0),
      voted.reduce((sum, round) => sum + round.voters, 0),
    )}.`,
    `Дії злодія: ${[...tricks].map(([trick, times]) => `${trick} ${times}`).join(', ') || '-'}.`,
    'За кількістю гравців:',
    ...byKey(finished, (report) => `${report.players}`),
    'З детективом і без:',
    ...byKey(finished, (report) => (report.hasDetective ? 'з детективом' : 'без детектива')),
    'За правилами:',
    ...byKey(finished, rulesLabel),
    'За місцем, яке обрав ведучий:',
    ...byKey(finished, (report) => report.choice),
  ].join('\n')
}
