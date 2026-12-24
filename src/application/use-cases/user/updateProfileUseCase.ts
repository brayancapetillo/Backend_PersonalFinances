/**
 * @file updateProfileUseCase.ts
 * @description This use case handles the logic for updating the signed in user's profile.
 *
 * @module UseCases/User
 */

// -DTO's import
import { profileDTO, updateProfileDTO } from '@application/dtos/userPF/profile.dto'

// -Use Case's import
import { toProfile } from '@application/use-cases/user/getProfileUseCase'

// -Entity's import
import { Sex } from '@domain/entities/sex.entity'
import { UserPF } from '@domain/entities/userPF.entity'

// -Repository's import
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Utility's import for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class UpdateProfileUseCase
 * @description Use case for updating the signed in user's profile.
 */
export class UpdateProfileUseCase {
  /**
   * @constructor
   * @param {UserPFPrismaRepository} userRepository - The repository for user data.
   */
  constructor (private readonly userRepository: UserPFPrismaRepository) {}

  /**
   * @method execute
   * @description Executes the use case to update a profile.
   *
   * @param {number} idUser - The caller, taken from the access token.
   * @param {updateProfileDTO} profile - The new values.
   * @returns {Promise<profileDTO>} A promise that resolves with the updated profile.
   * @throws {HttpError} When the user no longer exists, the birthday is in the
   * future, the sex is not in the catalogue, or the phone belongs to somebody else.
   */
  public async execute (idUser: number, profile: updateProfileDTO): Promise<profileDTO> {
    const user: UserPF | null = await this.userRepository.findById(idUser)
    if (user === null) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'user not found')

    if (profile.birthday !== null && profile.birthday.getTime() > Date.now()) {
      throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'birthday cannot be in the future')
    }

    // Same rule sign up applies, leaving out the user's own current number.
    if (profile.phone !== null && profile.phone !== user.phone) {
      const existPhone: UserPF | null = await this.userRepository.findByPhone(profile.phone)
      if (existPhone !== null) throw new HttpError(clientErrorStatusCodes.CONFLICT, 'phone number is already registered')
    }

    if (profile.idSex !== user.idSex) {
      const sexes: Sex[] = await this.userRepository.findSexes()
      if (!sexes.some((sex: Sex) => sex.id === profile.idSex)) throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'sex not found')
    }

    const updatedUser: UserPF = await this.userRepository.updateProfile(idUser, profile)

    return toProfile(updatedUser)
  }
}
