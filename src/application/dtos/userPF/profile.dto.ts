/**
 * @file profile.dto.ts
 * @description Data contracts of the signed in user's own profile.
 * @module DTOs/UserPF
 */

// -Entity's import
import { UserPF } from '@domain/entities/userPF.entity'

/** What the settings screen reads. Never carries the password hash. */
export type profileDTO = Pick<UserPF, 'id' | 'email' | 'photo' | 'twoFactorEnabled' | 'createdAt'> & updateProfileDTO

/**
 * Body accepted by `PUT /user/profile`.
 *
 * The email is left out on purpose: it is the sign in credential, and there is
 * no verification flow yet to prove the new address belongs to the user.
 */
export type updateProfileDTO = Pick<UserPF, 'name' | 'lastName' | 'birthday' | 'phone' | 'idSex' | 'street' | 'neighborhood' | 'city' | 'state' | 'zipCode'>

/** Body accepted by `PUT /user/photo`; null removes the picture. */
export interface updatePhotoDTO {
  photo: string | null
}

/** Body accepted by `PUT /user/password`. */
export interface changePasswordDTO {
  currentPassword: string
  newPassword: string
}
