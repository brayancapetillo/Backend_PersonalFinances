// -Shared field's import
import { newPasswordField } from '@presentation/middlewares/validators/schemas/shared/passwordField'

// -Zod's import
import { z } from 'zod'

export const changePasswordSchema = z.object({
  currentPassword: z.string({ required_error: 'currentPassword is required' }).min(1, 'currentPassword cannot be empty'),
  newPassword: newPasswordField('newPassword')
})
