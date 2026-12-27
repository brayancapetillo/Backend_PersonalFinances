/**
 * @file twoFactorChecker.ts
 * @description Checks the code of the second step, whichever kind it is, and uses it up.
 * @module Services/Auth
 */

// -Entity's import
import { UserPF } from '@domain/entities/userPF.entity'

// -Repository's import
import { TwoFactorPrismaRepository } from '@infrastructure/repositories/prisma/twoFactor/twoFactorPrismaRepository'

// -Service's import
import { TwoFactorService } from '@infrastructure/services/auth/twoFactor.service'

/** A code of the authenticator app. Anything else is taken as a recovery code. */
const APP_CODE: RegExp = /^\d{6}$/

/**
 * @class TwoFactorChecker
 * @description Tells whether a code opens an account.
 */
export class TwoFactorChecker {
  /**
   * @constructor
   * @param {TwoFactorPrismaRepository} twoFactorRepository - Where the codes are used up.
   * @param {TwoFactorService} twoFactorService - Calculates the codes.
   */
  constructor (
    private readonly twoFactorRepository: TwoFactorPrismaRepository,
    private readonly twoFactorService: TwoFactorService
  ) {}

  /**
   * Checks a code and uses it up: none works twice.
   *
   * @param {UserPF} user - Account it is for.
   * @param {string} code - Six digits of the app, or a recovery code.
   * @returns {Promise<boolean>}
   */
  public async check (user: UserPF, code: string): Promise<boolean> {
    // The apps show the digits in two groups
    const digits: string = code.replace(/\s/g, '')
    if (!APP_CODE.test(digits)) return await this.twoFactorRepository.useRecoveryCode(user.id, this.twoFactorService.hashRecoveryCode(code))

    if (user.twoFactorSecret === null) return false
    const step: number | null = this.twoFactorService.findStep(this.twoFactorService.decrypt(user.twoFactorSecret), digits)

    return step !== null && await this.twoFactorRepository.useStep(user.id, step)
  }
}
