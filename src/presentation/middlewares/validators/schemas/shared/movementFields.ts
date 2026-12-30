// -Constant's import
import { MAX_AMOUNT, MIN_AMOUNT } from '@shared/constants/finance/amount'

// -Zod's import
import { z } from 'zod'

/** Milliseconds in a day. */
const MS_PER_DAY: number = 86400000

/** Amount of anything that moves money. */
export const movementAmount = z.number().min(MIN_AMOUNT, 'amount must be a positive decimal').max(MAX_AMOUNT, `amount cannot exceed ${MAX_AMOUNT}`)

/** Name of a concept. */
export const conceptName = z.string().trim().max(100, 'concept cannot exceed 100 characters')

/** What a movement was spent on. It can be missing, as in the changes a device kept before there were concepts. */
export const concept = conceptName.optional()

/**
 * Moment of something that already moved money. The balance changes right away,
 * so what has not happened yet is a scheduled job. A day of margin covers the
 * time zones, and the scheduled jobs, which are dated at noon.
 *
 * @param {string} field - Name of the field, for the messages.
 */
export const pastMoment = (field: string): z.ZodType<string> => z.string({ required_error: `${field} is required` })
  .refine((value: string) => !isNaN(Date.parse(value)), { message: `${field} must be a valid date` })
  .refine((value: string) => !(Date.parse(value) > Date.now() + MS_PER_DAY), { message: `${field} cannot be in the future` })
