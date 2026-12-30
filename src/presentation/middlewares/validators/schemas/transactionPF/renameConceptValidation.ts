import { conceptName } from '@presentation/middlewares/validators/schemas/shared/movementFields'
import { z } from 'zod'

/** Concepts that are joined at once. */
const MAX_CONCEPTS: number = 100

const name = conceptName.min(1, 'concept cannot be empty')

/**
 * Schema to validate the new name of one or several concepts.
 */
export const renameConceptSchema = z.object({
  idCategory: z.number().int().positive('idCategory must be a positive integer'),
  concepts: z.array(name).min(1, 'concepts cannot be empty').max(MAX_CONCEPTS, `concepts cannot exceed ${MAX_CONCEPTS}`),
  concept: name
})
