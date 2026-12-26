/**
 * @file getProfileUseCase.ts
 * @description This use case handles the logic for reading the signed in user's profile.
 *
 * @module UseCases/User
 */

// -DTO's import
import { profileDTO } from '@application/dtos/userPF/profile.dto'

// -Entity's import
import { UserPF } from '@domain/entities/userPF.entity'

// -Repository's import
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Utility's import for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * Shapes a user as a profile.
 *
 * Every field is listed by hand so the password hash cannot slip through when
 * the entity grows.
 *
 * @param {UserPF} user - The user to shape.
 * @returns {profileDTO} The profile, without the password.
 */
export const toProfile = (user: UserPF): profileDTO => ({
  id: user.id,
  email: user.email,
  name: user.name,
  lastName: user.lastName,
  birthday: user.birthday,
  phone: user.phone,
  idSex: user.idSex,
  street: user.street,
  neighborhood: user.neighborhood,
  city: user.city,
  state: user.state,
  zipCode: user.zipCode,
  photo: user.photo,
  twoFactorEnabled: user.twoFactorEnabled,
  createdAt: user.createdAt
})

/**
 * @class GetProfileUseCase
 * @description Use case for reading the signed in user's profile.
 */
export class GetProfileUseCase {
  /**
   * @constructor
   * @param {UserPFPrismaRepository} userRepository - The repository for user data.
   */
  constructor (private readonly userRepository: UserPFPrismaRepository) {}

  /**
   * @method execute
   * @description Executes the use case to read a profile.
   *
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<profileDTO>} A promise that resolves with the profile.
   * @throws {HttpError} When the user no longer exists.
   */
  public async execute (idUser: number): Promise<profileDTO> {
    const user: UserPF | null = await this.userRepository.findById(idUser)
    if (user === null) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'user not found')

    return toProfile(user)
  }
}
