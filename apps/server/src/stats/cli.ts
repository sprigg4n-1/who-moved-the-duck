import { readFileSync } from 'node:fs'
import { parseReports, summarize } from './summarize.ts'

// Файл з логами або вставлений текст (кінець - Ctrl+D).
const path = process.argv[2]
const text = readFileSync(path ?? 0, 'utf8')
console.log(summarize(parseReports(text)))
