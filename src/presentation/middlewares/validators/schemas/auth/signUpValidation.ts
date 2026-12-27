/**
 * @file signUpValidation.ts
 * @description Validation schema for user sign-up requests. This schema ensures that
 * the required fields are present and properly formatted during the sign-up process.
 *
 * @module Validators/Auth
 */

// -Shared field's import
import { newPasswordField } from '@presentation/middlewares/validators/schemas/shared/passwordField'

// -Zod schema import
import { z } from 'zod'

/**
 * Zod validation schema for user sign-up data.
 *
 * This schema validates the following fields:
 * - `email`: Must be a valid, non-empty string, and formatted as a valid email address.
 * - `name`: Must have between 3 and 255 characters, without counting the spaces around.
 * - `lastName`: Must be a string with at least 3 characters, but can be nullable.
 * - `birthday`: Must be a valid date string, non-empty, and can be nullable.
 * - `phone`: Must be a string, non-empty, exactly 10 characters long. It's optional and can be nullable.
 * - `idSex`: Must be a positive integer.
 * - `idLenguage`: Must be a positive integer.
 * - `password`: Must have 8 characters, an uppercase and a lowercase letter, a number and a symbol.
 */
export const signUpSchema = z.object({
  email: z.string({ required_error: 'email is required', invalid_type_error: 'email must be string' }).nonempty('email cannot be empty').email('email must be valid').max(255, 'email cannot exceed 255 characters'),
  name: z.string({ required_error: 'name is required', invalid_type_error: 'name must be string' }).trim().min(3, 'name must be at least 3 characters long').max(255, 'name cannot exceed 255 characters'),
  lastName: z.string({ required_error: 'lastName is required' }).min(3, 'lastName must be at least 3 characters long').nullable(),
  birthday: z.string({ required_error: 'birthday is required' }).date('birthday must be date').nonempty('birthday cannot be empty').nullable(),
  phone: z.string().nonempty('phone cannot be empty').length(10, 'phone must be exactly 10 characters long').nullable().optional(),
  idSex: z.number().int().positive('idSex must be a positive integer'),
  idLenguage: z.number().int().positive('idLenguage must be a positive integer'),
  password: newPasswordField('password')
})
