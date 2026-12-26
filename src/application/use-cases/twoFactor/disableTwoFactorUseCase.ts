/**
 * @file disableTwoFactorUseCase.ts
 * @description This use case handles the logic for turning the two-step verification off.
 *
 * @module UseCases/TwoFactor
 */

// -DTO's import
import { disableTwoFactorDTO } from '@application/dtos/auth/twoFactor.dto'

// -Entity's import
import { UserPF } from '@domain/entities/userPF.entity'

// -Repositories imports
import { TwoFactorPrismaRepository } from '@infrastructure/repositories/prisma/twoFactor/twoFactorPrismaRepository'
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Services imports
import { TwoFactorChecker } from '@application/services/auth/twoFactorChecker'
import { BcryptService } from '@infrastructure/services/auth/bcrypt.service'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class DisableTwoFactorUseCase
 * @description Use case for turning the two-step verification off.
 */
export class DisableTwoFactorUseCase {
  /**
   * @constructor
   * @param {UserPFPrismaRepository} userRepository - The repository for user data.
   * @param {TwoFactorPrismaRepository} twoFactorRepository - Where it is turned off.
   * @param {TwoFactorChecker} twoFactorChecker - Checks the code.
   * @param {BcryptService} bcryptService - Compares the password.
   */
  constructor (
    private readonly userRepository: UserPFPrismaRepository,
    private readonly twoFactorRepository: TwoFactorPrismaRepository,
    private readonly twoFactorChecker: TwoFactorChecker,
    private readonly bcryptService: BcryptService
  ) {}

  /**
   * @method execute
   * @description Executes the use case to turn the verification off. It asks for
   * the same as signing in: whoever cannot get in cannot remove the lock either.
   *
   * @param {number} idUser - The caller, taken from the access token.
   * @param {disableTwoFactorDTO} data - The password and a code.
   * @returns {Promise<void>}
   * @throws {HttpError} When the password or the code are wrong, or it is not on.
   */
  public async execute (idUser: number, { password, code }: disableTwoFactorDTO): Promise<void> {
    const user: UserPF | null = await this.userRepository.findById(idUser)
    if (user === null) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'user not found')

    if (!user.twoFactorEnabled) throw new HttpError(clientErrorStatusCodes.CONFLICT, 'two-step verification is not on')

    if (!await this.bcryptService.comparePassword(password, user.password)) {
      throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'current password is incorrect')
    }
    if (!await this.twoFactorChecker.check(user, code)) throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'incorrect code')

    await this.twoFactorRepository.disable(idUser)
  }
}
