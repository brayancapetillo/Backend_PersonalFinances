/**
 * @file signInUseCase.ts
 * @description This use case handles the user sign-in process, validating the user's credentials
 * and generating access and refresh tokens upon successful authentication.
 *
 * @module UseCases/Auth
 */

// -DTO imports
import { tokenSummary } from '@application/dtos/auth/refreshToken.dto'
import { signInDTO } from '@application/dtos/auth/signIn.dto'

// -Entity's import
import { UserPF } from '@domain/entities/userPF.entity'

// -Repositories imports
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Services imports
import { BcryptService } from '@infrastructure/services/auth/bcrypt.service'
import { TokenService } from '@infrastructure/services/jwt/token.service'

// -Constant's import
import { LOCK_MINUTES, MAX_SIGN_IN_ATTEMPTS, MS_PER_MINUTE } from '@shared/constants/auth/security'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * SignInUseCase class
 *
 * This class implements the logic for user sign-in. It validates the provided email and password,
 * and generates access and refresh tokens if the credentials are valid.
 *
 * After several wrong passwords in a row the account is locked for a while.
 */
export class SignInUseCase {
  /** Hash of a password nobody has, to compare against when the account does not exist. */
  private decoy: Promise<string> | null = null

  /**
   * Constructs a SignInUseCase instance.
   *
   * @param UserPFRepository - An instance of UserPFPrismaRepository for database operations.
   * @param bcryptService - An instance of BcryptService for password comparison.
   * @param tokenService - An instance of TokenService for token generation.
   */
  constructor (
    private readonly UserPFRepository: UserPFPrismaRepository,
    private readonly bcryptService: BcryptService,
    private readonly tokenService: TokenService
  ) {}

  /**
   * Executes the sign-in process.
   *
   * An email that does not exist and a wrong password get the same answer, and
   * take the same time: otherwise it would tell strangers who has an account.
   * That the email is not confirmed is said only to whoever knows the password.
   *
   * @param signInDTO - The data transfer object containing the user's sign-in credentials.
   * @returns A promise that resolves to a tokenSummary containing the access and refresh tokens.
   * @throws HttpError if the credentials are wrong, the account is locked or its email is not confirmed.
   */
  public async execute (signInDTO: signInDTO): Promise<tokenSummary> {
    const user: UserPF | null = await this.UserPFRepository.findByEmail(signInDTO.email)
    if (user === null) {
      this.decoy ??= this.bcryptService.hashPassword('nobody has this password')
      await this.bcryptService.comparePassword(signInDTO.password, await this.decoy)

      throw this.wrongCredentials()
    }

    if (user.lockedUntil !== null && user.lockedUntil > new Date()) throw this.tooManyAttempts()
    if (!await this.UserPFRepository.countSignInAttempt(user.id, MAX_SIGN_IN_ATTEMPTS)) return await this.lock(user)

    const isValidPassword: boolean = await this.bcryptService.comparePassword(signInDTO.password, user.password)
    if (!isValidPassword) {
      // This one was already counted in the database, but not in what was read before
      if (user.failedAttempts + 1 >= MAX_SIGN_IN_ATTEMPTS) return await this.lock(user)

      throw this.wrongCredentials()
    }

    await this.UserPFRepository.clearSignInAttempts(user.id)

    if (!user.verify) throw new HttpError(clientErrorStatusCodes.FORBIDDEN, 'email not verified')

    const accessToken: string = this.tokenService.generateAccessToken({ id: user.id, name: user.name })
    const refreshToken: string = this.tokenService.generateRefreshToken({ id: user.id, name: user.name })

    const tokens: tokenSummary = { accessToken, refreshToken }

    return tokens
  }

  /**
   * Locks an account and says so.
   *
   * @private
   * @param user - Account that ran out of tries.
   * @throws HttpError always.
   */
  private async lock (user: UserPF): Promise<never> {
    await this.UserPFRepository.lock(user.id, new Date(Date.now() + LOCK_MINUTES * MS_PER_MINUTE))

    throw this.tooManyAttempts()
  }

  private wrongCredentials (): HttpError {
    return new HttpError(clientErrorStatusCodes.FORBIDDEN, 'incorrect email or password')
  }

  private tooManyAttempts (): HttpError {
    return new HttpError(clientErrorStatusCodes.TOO_MANY_REQUESTS, 'too many attempts')
  }
}
