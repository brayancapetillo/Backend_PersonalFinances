// -Zod's import
import { z } from 'zod'

/** Longest password: bcrypt ignores whatever comes after. */
const MAX_LENGTH: number = 72

/** The pattern the forms enforce, applied here too so the API does not depend on the client. */
const PASSWORD_PATTERN: RegExp = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&^#_+=~.-])[A-Za-z\d@$!%*?&^#_+=~.-]{8,}$/

/**
 * A password that is being chosen.
 *
 * @param {string} field - Name of the field, for the messages.
 */
export const newPasswordField = (field: string): z.ZodString => z.string({ required_error: `${field} is required`, invalid_type_error: `${field} must be string` })
  .max(MAX_LENGTH, `${field} cannot exceed ${MAX_LENGTH} characters`)
  .regex(PASSWORD_PATTERN, `${field} does not meet the requirements`)
