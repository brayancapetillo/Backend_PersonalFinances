/**
 * @file signInAttempts.ts
 * @description Counts the wrong passwords and codes of an account, and locks it
 * for a while when there are too many. Both steps of signing in share the count.
 *
 * @module Services/Auth
 */

// -Entity's import
import { UserPF } from '@domain/entities/userPF.entity'

// -Repository's import
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Constant's import
import { LOCK_MINUTES, MAX_SIGN_IN_ATTEMPTS, MS_PER_MINUTE } from '@shared/constants/auth/security'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class SignInAttempts
 * @description Limits how many times somebody can try to get into an account.
 */
export class SignInAttempts {
  /**
   * @constructor
   * @param {UserPFPrismaRepository} userRepository - Where the tries are counted.
   */
  constructor (private readonly userRepository: UserPFPrismaRepository) {}

  /**
   * Counts a try before it is checked, so many sent at once cannot get past
   * the limit.
   *
   * @param {UserPF} user - Account being tried.
   * @returns {Promise<void>}
   * @throws {HttpError} When the account is locked or ran out of tries.
   */
  public async count (user: UserPF): Promise<void> {
    if (user.lockedUntil !== null && user.lockedUntil > new Date()) throw this.tooMany()
    if (!await this.userRepository.countSignInAttempt(user.id, MAX_SIGN_IN_ATTEMPTS)) await this.lock(user)
  }

  /**
   * What to answer to a wrong try. The last one locks the account.
   *
   * @param {UserPF} user - Account being tried, as it was read before counting.
   * @param {string} message - What was wrong.
   * @returns {Promise<never>}
   * @throws {HttpError} Always.
   */
  public async fail (user: UserPF, message: string): Promise<never> {
    if (user.failedAttempts + 1 >= MAX_SIGN_IN_ATTEMPTS) await this.lock(user)

    throw new HttpError(clientErrorStatusCodes.FORBIDDEN, message)
  }

  /**
   * Takes back a try that was right while there is still another step. The
   * wrong ones stay: otherwise repeating the password would give new tries to
   * guess the code.
   *
   * @param {UserPF} user - Account being tried.
   * @returns {Promise<void>}
   */
  public async forgive (user: UserPF): Promise<void> {
    await this.userRepository.forgiveSignInAttempt(user.id)
  }

  /**
   * Starts over, because the user got in.
   *
   * @param {UserPF} user - Account that was opened.
   * @returns {Promise<void>}
   */
  public async clear (user: UserPF): Promise<void> {
    await this.userRepository.clearSignInAttempts(user.id)
  }

  private async lock (user: UserPF): Promise<never> {
    await this.userRepository.lock(user.id, new Date(Date.now() + LOCK_MINUTES * MS_PER_MINUTE))

    throw this.tooMany()
  }

  private tooMany (): HttpError {
    return new HttpError(clientErrorStatusCodes.TOO_MANY_REQUESTS, 'too many attempts')
  }
}
