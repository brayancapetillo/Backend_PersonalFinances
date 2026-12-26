/**
 * @file twoFactorValidation.ts
 * @description Validation schemas of the two-step verification requests.
 * @module Validators/Auth
 */

// -Zod schema import
import { z } from 'zod'

const requiredText = (field: string, maxLength: number): z.ZodString =>
  z.string({ required_error: `${field} is required`, invalid_type_error: `${field} must be string` })
    .min(1, `${field} cannot be empty`)
    .max(maxLength, `${field} is too long`)

const password = requiredText('password', 255)

/** Six digits, or a recovery code with its hyphen and the spaces it was pasted with. */
const code = requiredText('code', 20)

/** Body of POST /_api/v/auth/signInTwoFactor. */
export const signInTwoFactorSchema = z.object({ twoFactorToken: requiredText('twoFactorToken', 1000), code })

/** Body of POST /_api/v/twoFactor/setup. */
export const setupTwoFactorSchema = z.object({ password })

/** Body of POST /_api/v/twoFactor/enable. */
export const enableTwoFactorSchema = z.object({ code: code.regex(/^\d{6}$/, 'code must be 6 digits') })

/** Body of POST /_api/v/twoFactor/disable. */
export const disableTwoFactorSchema = z.object({ password, code })
