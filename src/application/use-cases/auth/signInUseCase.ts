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
import { twoFactorChallengeDTO } from '@application/dtos/auth/twoFactor.dto'

// -Entity's import
import { UserPF } from '@domain/entities/userPF.entity'

// -Repositories imports
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Services imports
import { SignInAttempts } from '@application/services/auth/signInAttempts'
import { BcryptService } from '@infrastructure/services/auth/bcrypt.service'
import { TokenService } from '@infrastructure/services/jwt/token.service'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/** The same for an email that does not exist and for a wrong password. */
const WRONG_CREDENTIALS: string = 'incorrect email or password'

/**
 * SignInUseCase class
 *
 * This class implements the logic for user sign-in. It validates the provided email and password,
 * and opens a session if the credentials are valid. With the two-step verification on, it only
 * answers a token to come back with the code.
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
   * @param attempts - Counts the wrong passwords.
   */
  constructor (
    private readonly UserPFRepository: UserPFPrismaRepository,
    private readonly bcryptService: BcryptService,
    private readonly tokenService: TokenService,
    private readonly attempts: SignInAttempts
  ) {}

  /**
   * Executes the sign-in process.
   *
   * An email that does not exist and a wrong password get the same answer, and
   * take the same time: otherwise it would tell strangers who has an account.
   * That the email is not confirmed, or that a code is missing, is said only to
   * whoever knows the password.
   *
   * @param signInDTO - The data transfer object containing the user's sign-in credentials.
   * @returns The session, or what is needed to continue with the second step.
   * @throws HttpError if the credentials are wrong, the account is locked or its email is not confirmed.
   */
  public async execute ({ email, password, remember = false }: signInDTO): Promise<tokenSummary | twoFactorChallengeDTO> {
    const user: UserPF | null = await this.UserPFRepository.findByEmail(email)
    if (user === null) {
      this.decoy ??= this.bcryptService.hashPassword('nobody has this password')
      await this.bcryptService.comparePassword(password, await this.decoy)

      throw new HttpError(clientErrorStatusCodes.FORBIDDEN, WRONG_CREDENTIALS)
    }

    await this.attempts.count(user)

    const isValidPassword: boolean = await this.bcryptService.comparePassword(password, user.password)
    if (!isValidPassword) return await this.attempts.fail(user, WRONG_CREDENTIALS)

    if (user.twoFactorEnabled) {
      await this.attempts.forgive(user)

      return { twoFactorToken: this.tokenService.generateTwoFactorToken(user.id, remember) }
    }

    await this.attempts.clear(user)

    if (!user.verify) throw new HttpError(clientErrorStatusCodes.FORBIDDEN, 'email not verified')

    return this.tokenService.createSession(user, remember)
  }
}
