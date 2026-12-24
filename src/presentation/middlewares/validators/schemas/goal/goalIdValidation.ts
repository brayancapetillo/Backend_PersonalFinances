import { ZodSchema } from 'zod'
import { goalSchema } from './goalValidation'

export const goalIdSchema: ZodSchema = goalSchema.pick({ id: true })
