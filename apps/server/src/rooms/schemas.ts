import {
  AVATAR_IDS,
  CHAT_MAX_LENGTH,
  CODE_ALPHABET,
  CODE_LENGTH,
  COLS,
  ITEM_IDS,
  NAME_MAX,
  NAME_MIN,
  PLACE_CHOICES,
  ROWS,
  RULE_OPTIONS,
  SET_CHECK_SIZE,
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
export const PlaceChoiceSchema = z.object({ placeId: z.enum(PLACE_CHOICES) })
export const RulesSchema = z.object({
  lookSeconds: z.literal(RULE_OPTIONS.lookSeconds),
  rebuildMinutes: z.literal(RULE_OPTIONS.rebuildMinutes),
  extraItems: z.literal(RULE_OPTIONS.extraItems),
  correctToWin: z.literal(RULE_OPTIONS.correctToWin),
})
export const KickSchema = z.object({ playerId: z.uuid() })

const index = (count: number) => z.number().int().min(0).max(count - 1)

export const HoldSchema = z.object({ item: z.enum(ITEM_IDS).nullable() })
const CellSchema = z.object({
  col: index(COLS),
  row: index(ROWS),
  shelf: z.literal([0, 1]).optional(),
})

export const PlaceSchema = z.object({ cell: CellSchema })
export const TrickSchema = z.discriminatedUnion('kind', [
  z.object({
    kind: z.literal('change'),
    item: z.enum(ITEM_IDS).nullable(),
    cell: CellSchema.nullable(),
  }),
  z.object({ kind: z.literal('swap'), items: z.tuple([z.enum(ITEM_IDS), z.enum(ITEM_IDS)]) }),
  z.object({
    kind: z.literal('print'),
    print: z.enum(['big', 'small', 'odd', 'smudged']),
    cell: CellSchema,
  }),
  z.object({ kind: z.literal('bluff') }),
])
// Сирий текст може бути трохи довшим: пробіли на краях сервер прибирає сам.
export const ChatSchema = z.object({ text: z.string().max(CHAT_MAX_LENGTH * 2) })
export const DoneSchema = z.object({ isDone: z.boolean() })
export const VoteSchema = z.object({ playerId: z.uuid() })
export const CheckSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('item'), item: z.enum(ITEM_IDS) }),
  z.object({ kind: z.literal('set'), items: z.array(z.enum(ITEM_IDS)).length(SET_CHECK_SIZE) }),
])
