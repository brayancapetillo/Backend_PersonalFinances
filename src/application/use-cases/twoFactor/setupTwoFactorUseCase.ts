/**
 * @file setupTwoFactorUseCase.ts
 * @description This use case handles the first half of turning the two-step
 * verification on: the secret the authenticator app needs.
 *
 * @module UseCases/TwoFactor
 */

// -DTO's import
import { setupTwoFactorDTO, twoFactorSetupDTO } from '@application/dtos/auth/twoFactor.dto'

// -Entity's import
import { UserPF } from '@domain/entities/userPF.entity'

// -Repositories imports
import { TwoFactorPrismaRepository } from '@infrastructure/repositories/prisma/twoFactor/twoFactorPrismaRepository'
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Services imports
import { BcryptService } from '@infrastructure/services/auth/bcrypt.service'
import { TwoFactorService } from '@infrastructure/services/auth/twoFactor.service'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class SetupTwoFactorUseCase
 * @description Use case for sharing a secret with an authenticator app.
 */
export class SetupTwoFactorUseCase {
  /**
   * @constructor
   * @param {UserPFPrismaRepository} userRepository - The repository for user data.
   * @param {TwoFactorPrismaRepository} twoFactorRepository - Where the secret is kept.
   * @param {TwoFactorService} twoFactorService - Creates the secret.
   * @param {BcryptService} bcryptService - Compares the password.
   */
  constructor (
    private readonly userRepository: UserPFPrismaRepository,
    private readonly twoFactorRepository: TwoFactorPrismaRepository,
    private readonly twoFactorService: TwoFactorService,
    private readonly bcryptService: BcryptService
  ) {}

  /**
   * @method execute
   * @description Executes the use case to share a secret. Nothing changes for the
   * user until a code proves that the app has it.
   *
   * The password is asked for because a session left open must not be enough to
   * tie the account to the phone of somebody else.
   *
   * @param {number} idUser - The caller, taken from the access token.
   * @param {setupTwoFactorDTO} data - The password.
   * @returns {Promise<twoFactorSetupDTO>} The secret and its QR code.
   * @throws {HttpError} When the password is wrong or the verification is already on.
   */
  public async execute (idUser: number, { password }: setupTwoFactorDTO): Promise<twoFactorSetupDTO> {
    const user: UserPF | null = await this.userRepository.findById(idUser)
    if (user === null) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'user not found')

    // 400 and not 401, which the client reads as an expired token
    if (!await this.bcryptService.comparePassword(password, user.password)) {
      throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'current password is incorrect')
    }

    const secret: string = this.twoFactorService.createSecret()
    const isSaved: boolean = await this.twoFactorRepository.savePending(idUser, this.twoFactorService.encrypt(secret))
    if (!isSaved) throw new HttpError(clientErrorStatusCodes.CONFLICT, 'two-step verification is already on')

    return { secret, qrCode: await this.twoFactorService.createQrCode(user.email, secret) }
  }
}
