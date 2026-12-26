/**
 * @file signInValidation.ts
 * @description Validation schema for user sign-in requests. The email follows
 * the rules of the sign-up; the password does not, because it was already chosen.
 *
 * @module Validators/Auth
 */

// -Zod schema import
import { z, ZodSchema } from 'zod'

// -Sign up schema import
import { signUpSchema } from './signUpValidation'

/**
 * Zod validation schema for user sign-in data.
 *
 * The rules of a password are for choosing one: applying them here would keep out
 * whoever chose theirs before the rules existed.
 */
export const signInSchema: ZodSchema = signUpSchema.pick({ email: true }).extend({
  password: z.string({ required_error: 'password is required', invalid_type_error: 'password must be string' }).nonempty('password cannot be empty'),
  remember: z.boolean({ invalid_type_error: 'remember must be boolean' }).optional()
})
