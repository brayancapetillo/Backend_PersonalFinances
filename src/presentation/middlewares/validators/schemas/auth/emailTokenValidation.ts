/**
 * @file emailTokenValidation.ts
 * @description Validation schemas of the requests that ask for a link by email and
 * of the ones that use it.
 *
 * @module Validators/Auth
 */

// -Sign up schema import
import { signUpSchema } from './signUpValidation'

// -Zod schema import
import { z } from 'zod'

/** The token of a link: 32 random bytes written in hexadecimal. */
const token = z.string({ required_error: 'token is required', invalid_type_error: 'token must be string' }).regex(/^[a-f\d]{64}$/, 'token is not valid')

/** Body of the requests that only name an account. */
export const emailSchema = signUpSchema.pick({ email: true })

/** Body of POST /_api/v/auth/verifyEmail. */
export const verifyEmailSchema = z.object({ token })

/** Body of POST /_api/v/auth/resetPassword. */
export const resetPasswordSchema = signUpSchema.pick({ password: true }).extend({ token })
