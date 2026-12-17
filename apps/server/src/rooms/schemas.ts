import {
  AVATAR_IDS,
  CODE_ALPHABET,
  CODE_LENGTH,
  COLS,
  ITEM_IDS,
  NAME_MAX,
  NAME_MIN,
  ROWS,
} from '@duck/shared'
import { z } from 'zod'

// Клієнтові не віримо: усе, що він надсилає, проходить через ці схеми.
export const ProfileSchema = z.object({
  name: z.string().trim().min(NAME_MIN).max(NAME_MAX),
  avatar: z.enum(AVATAR_IDS),
})

const CodeSchema = z
  .string()
  .toUpperCase()
  .regex(new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`))

export const PeekSchema = z.object({ code: CodeSchema })
export const JoinSchema = z.object({ code: CodeSchema, profile: ProfileSchema })
export const ResumeSchema = z.object({ code: CodeSchema, token: z.uuid() })
export const ReadySchema = z.object({ isReady: z.boolean() })
export const KickSchema = z.object({ playerId: z.uuid() })

const index = (count: number) => z.number().int().min(0).max(count - 1)

export const HoldSchema = z.object({ item: z.enum(ITEM_IDS).nullable() })
const CellSchema = z.object({ col: index(COLS), row: index(ROWS) })

export const PlaceSchema = z.object({ cell: CellSchema })
export const TrickSchema = z.object({
  item: z.enum(ITEM_IDS).nullable(),
  cell: CellSchema.nullable(),
})
export const DoneSchema = z.object({ isDone: z.boolean() })
export const VoteSchema = z.object({ playerId: z.uuid() })
