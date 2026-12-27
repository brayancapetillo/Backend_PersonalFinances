/**
 * @file enableTwoFactorUseCase.ts
 * @description This use case handles the second half of turning the two-step
 * verification on: the first code of the authenticator app.
 *
 * @module UseCases/TwoFactor
 */

// -DTO's import
import { enableTwoFactorDTO, recoveryCodesDTO } from '@application/dtos/auth/twoFactor.dto'

// -Entity's import
import { UserPF } from '@domain/entities/userPF.entity'

// -Repositories imports
import { TwoFactorPrismaRepository } from '@infrastructure/repositories/prisma/twoFactor/twoFactorPrismaRepository'
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Service's import
import { TwoFactorService } from '@infrastructure/services/auth/twoFactor.service'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class EnableTwoFactorUseCase
 * @description Use case for turning the two-step verification on.
 */
export class EnableTwoFactorUseCase {
  /**
   * @constructor
   * @param {UserPFPrismaRepository} userRepository - The repository for user data.
   * @param {TwoFactorPrismaRepository} twoFactorRepository - Where it is turned on.
   * @param {TwoFactorService} twoFactorService - Checks the code and creates the recovery ones.
   */
  constructor (
    private readonly userRepository: UserPFPrismaRepository,
    private readonly twoFactorRepository: TwoFactorPrismaRepository,
    private readonly twoFactorService: TwoFactorService
  ) {}

  /**
   * @method execute
   * @description Executes the use case to turn the verification on.
   *
   * @param {number} idUser - The caller, taken from the access token.
   * @param {enableTwoFactorDTO} data - First code of the app.
   * @returns {Promise<recoveryCodesDTO>} The recovery codes, which cannot be read again.
   * @throws {HttpError} When the code is wrong, there was no secret to check it with, or it is already on.
   */
  public async execute (idUser: number, { code }: enableTwoFactorDTO): Promise<recoveryCodesDTO> {
    const user: UserPF | null = await this.userRepository.findById(idUser)
    if (user === null) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'user not found')

    if (user.twoFactorEnabled) throw new HttpError(clientErrorStatusCodes.CONFLICT, 'two-step verification is already on')

    const secret: string | null = user.twoFactorSecret
    const step: number | null = secret !== null ? this.twoFactorService.findStep(this.twoFactorService.decrypt(secret), code) : null
    if (secret === null || step === null) throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'incorrect code')

    const recoveryCodes: string[] = this.twoFactorService.createRecoveryCodes()
    const codeHashes: string[] = recoveryCodes.map((recoveryCode: string) => this.twoFactorService.hashRecoveryCode(recoveryCode))
    const isEnabled: boolean = await this.twoFactorRepository.enable(idUser, secret, step, codeHashes)
    if (!isEnabled) throw new HttpError(clientErrorStatusCodes.CONFLICT, 'two-step verification is already on')

    return { recoveryCodes }
  }
}
