import { z, ZodNullable, ZodString } from 'zod'

const optionalText = (field: string, max: number): ZodNullable<ZodString> =>
  z.string({ required_error: `${field} is required` }).trim().min(1, `${field} cannot be empty`).max(max, `${field} cannot exceed ${max} characters`).nullable()

/** Same rules as sign up. Optional data is sent as null, never as an empty string. */
export const updateProfileSchema = z.object({
  name: z.string({ required_error: 'name is required' }).trim().min(3, 'name must be at least 3 characters long').max(255, 'name cannot exceed 255 characters'),
  lastName: z.string({ required_error: 'lastName is required' }).trim().min(3, 'lastName must be at least 3 characters long').max(255, 'lastName cannot exceed 255 characters').nullable(),
  birthday: z.string({ required_error: 'birthday is required' }).date('birthday must be date').nullable(),
  phone: z.string({ required_error: 'phone is required' }).regex(/^\d{10}$/, 'phone must be exactly 10 digits long').nullable(),
  idSex: z.number({ required_error: 'idSex is required' }).int().positive('idSex must be a positive integer'),
  street: optionalText('street', 150),
  neighborhood: optionalText('neighborhood', 100),
  city: optionalText('city', 100),
  state: optionalText('state', 100),
  zipCode: z.string({ required_error: 'zipCode is required' }).regex(/^\d{5}$/, 'zipCode must be exactly 5 digits long').nullable()
})
