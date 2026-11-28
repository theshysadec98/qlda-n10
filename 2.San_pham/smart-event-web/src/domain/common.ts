import { z } from 'zod'

/** ISO-8601 date-time string (offset allowed). Format with date-fns in the UI. */
export const isoDate = z.string().datetime({ offset: true })

/** Entity id (string). */
export const id = z.string().min(1)

/** Money in integer VND. */
export const vnd = z.number().int().nonnegative()

/** Non-negative integer count. */
export const count = z.number().int().nonnegative()
