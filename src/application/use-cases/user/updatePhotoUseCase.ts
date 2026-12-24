/**
 * @file updatePhotoUseCase.ts
 * @description This use case handles the logic for changing the signed in user's picture.
 *
 * @module UseCases/User
 */

// -DTO's import
import { profileDTO } from '@application/dtos/userPF/profile.dto'

// -Use Case's import
import { toProfile } from '@application/use-cases/user/getProfileUseCase'

// -Entity's import
import { UserPF } from '@domain/entities/userPF.entity'

// -Repository's import
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Utility's import for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class UpdatePhotoUseCase
 * @description Use case for changing or removing the signed in user's picture.
 */
export class UpdatePhotoUseCase {
  /**
   * @constructor
   * @param {UserPFPrismaRepository} userRepository - The repository for user data.
   */
  constructor (private readonly userRepository: UserPFPrismaRepository) {}

  /**
   * @method execute
   * @description Executes the use case to change the picture.
   *
   * @param {number} idUser - The caller, taken from the access token.
   * @param {string | null} photo - The picture as a data URL, or null to remove it.
   * @returns {Promise<profileDTO>} A promise that resolves with the updated profile.
   * @throws {HttpError} When the user no longer exists.
   */
  public async execute (idUser: number, photo: string | null): Promise<profileDTO> {
    const user: UserPF | null = await this.userRepository.findById(idUser)
    if (user === null) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'user not found')

    return toProfile(await this.userRepository.updatePhoto(idUser, photo))
  }
}
