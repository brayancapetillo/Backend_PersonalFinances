import { z } from 'zod'

/** The pattern the sign up form enforces, applied here too so the API does not depend on the client. */
const passwordPattern: RegExp = /^(?=.*[A-Z])(?=.*[a-z])(?=.*\d)(?=.*[@$!%*?&^#_+=~.-])[A-Za-z\d@$!%*?&^#_+=~.-]{8,}$/

export const changePasswordSchema = z.object({
  currentPassword: z.string({ required_error: 'currentPassword is required' }).min(1, 'currentPassword cannot be empty'),
  newPassword: z.string({ required_error: 'newPassword is required' }).max(72, 'newPassword cannot exceed 72 characters').regex(passwordPattern, 'newPassword does not meet the requirements')
})
