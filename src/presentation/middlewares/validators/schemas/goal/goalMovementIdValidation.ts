import { goalSchema } from './goalValidation'

export const goalMovementIdSchema = goalSchema.pick({ id: true }).extend({ idMovement: goalSchema.shape.id })
