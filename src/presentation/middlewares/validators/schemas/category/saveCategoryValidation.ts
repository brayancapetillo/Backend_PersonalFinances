import { z } from 'zod'

/**
 * Schema to validate a category of the user.
 */
export const saveCategorySchema = z.object({
  name: z.string({ required_error: 'name is required' }).trim().min(1, 'name cannot be empty').max(50, 'name cannot exceed 50 characters'),
  idCategoryType: z.number().int().positive('idCategoryType must be a positive integer')
})
