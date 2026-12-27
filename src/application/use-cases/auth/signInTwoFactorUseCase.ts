/**
 * @file signInTwoFactorUseCase.ts
 * @description This use case handles the second step of signing in: the code of
 * the authenticator app, or a recovery code.
 *
 * @module UseCases/Auth
 */

// -DTO imports
import { tokenSummary } from '@application/dtos/auth/refreshToken.dto'
import { signInTwoFactorDTO, twoFactorTokenPayload } from '@application/dtos/auth/twoFactor.dto'

// -Entity's import
import { UserPF } from '@domain/entities/userPF.entity'

// -Repository's import
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Services imports
import { SignInAttempts } from '@application/services/auth/signInAttempts'
import { TwoFactorChecker } from '@application/services/auth/twoFactorChecker'
import { TokenService } from '@infrastructure/services/jwt/token.service'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class SignInTwoFactorUseCase
 * @description Use case for finishing a sign in with a code.
 */
export class SignInTwoFactorUseCase {
  /**
   * @constructor
   * @param {UserPFPrismaRepository} userRepository - The repository for user data.
   * @param {TokenService} tokenService - Reads the proof of the first step and opens the session.
   * @param {TwoFactorChecker} twoFactorChecker - Checks the code.
   * @param {SignInAttempts} attempts - Counts the wrong codes, together with the wrong passwords.
   */
  constructor (
    private readonly userRepository: UserPFPrismaRepository,
    private readonly tokenService: TokenService,
    private readonly twoFactorChecker: TwoFactorChecker,
    private readonly attempts: SignInAttempts
  ) {}

  /**
   * @method execute
   * @description Executes the use case to finish a sign in.
   *
   * @param {signInTwoFactorDTO} data - Proof of the first step and the code.
   * @returns {Promise<tokenSummary>} The session.
   * @throws {HttpError} When the first step is too old, the code is wrong or the account is locked.
   */
  public async execute ({ twoFactorToken, code }: signInTwoFactorDTO): Promise<tokenSummary> {
    const proof: twoFactorTokenPayload | null = this.tokenService.verifyTwoFactorToken(twoFactorToken)
    const user: UserPF | null = proof !== null ? await this.userRepository.findById(proof.id) : null

    // Recovering the password, or turning the second step off, also ends what was halfway
    const isClosed: boolean = user?.sessionsValidFrom != null && proof !== null && proof.iat * 1000 < user.sessionsValidFrom.getTime()
    if (proof === null || user === null || isClosed || !user.twoFactorEnabled) {
      throw new HttpError(clientErrorStatusCodes.UNAUTHORIZED, 'sign in again')
    }

    await this.attempts.count(user)
    if (!await this.twoFactorChecker.check(user, code)) return await this.attempts.fail(user, 'incorrect code')
    await this.attempts.clear(user)

    if (!user.verify) throw new HttpError(clientErrorStatusCodes.FORBIDDEN, 'email not verified')

    return this.tokenService.createSession(user, proof.isRemembered)
  }
}
