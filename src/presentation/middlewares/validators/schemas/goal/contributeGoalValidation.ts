import { z } from 'zod'

/**
 * A movement, not a balance. Zero is refused because it would be a write that
 * changes nothing, and a negative amount is allowed so money can be taken back
 * out of a goal.
 */
export const contributeGoalSchema = z.object({
  amount: z.number({ required_error: 'amount is required' }).refine((val) => val !== 0, { message: 'amount cannot be zero' })
})
