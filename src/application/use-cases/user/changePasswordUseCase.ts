/**
 * @file changePasswordUseCase.ts
 * @description This use case handles the logic for changing the signed in user's password.
 *
 * @module UseCases/User
 */

// -DTO's import
import { changePasswordDTO } from '@application/dtos/userPF/profile.dto'

// -Entity's import
import { UserPF } from '@domain/entities/userPF.entity'

// -Repository's import
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Service's import
import { BcryptService } from '@infrastructure/services/auth/bcrypt.service'

// -Utility's import for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class ChangePasswordUseCase
 * @description Use case for changing the signed in user's password.
 */
export class ChangePasswordUseCase {
  /**
   * @constructor
   * @param {UserPFPrismaRepository} userRepository - The repository for user data.
   * @param {BcryptService} bcryptService - Compares and hashes the passwords.
   */
  constructor (
    private readonly userRepository: UserPFPrismaRepository,
    private readonly bcryptService: BcryptService
  ) {}

  /**
   * @method execute
   * @description Executes the use case to change a password.
   *
   * The current password is asked for even though the caller holds a valid
   * token: a session left open must not be enough to lock the owner out.
   *
   * A wrong one answers 400 and not 401, because the client reads a 401 as an
   * expired token and would try to refresh the session and repeat the request.
   *
   * @param {number} idUser - The caller, taken from the access token.
   * @param {changePasswordDTO} passwords - The current password and the new one.
   * @returns {Promise<void>}
   * @throws {HttpError} When the user no longer exists, the current password is
   * wrong, or the new one is the same.
   */
  public async execute (idUser: number, passwords: changePasswordDTO): Promise<void> {
    const user: UserPF | null = await this.userRepository.findById(idUser)
    if (user === null) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'user not found')

    const isCurrentPassword: boolean = await this.bcryptService.comparePassword(passwords.currentPassword, user.password)
    if (!isCurrentPassword) throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'current password is incorrect')

    if (passwords.currentPassword === passwords.newPassword) {
      throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'new password must be different')
    }

    const hashedPassword: string = await this.bcryptService.hashPassword(passwords.newPassword)
    await this.userRepository.updatePassword(idUser, hashedPassword)
  }
}
