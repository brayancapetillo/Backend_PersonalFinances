/**
 * @file auth.controller.ts
 * @description Controller for handling authentication-related operations such as user sign-Up,
 * sing-In, and token refresh. This controller interacts with to respective use cases to perform
 * the necessary business logic and send responses to the client.
 *
 * @module Controller/Auth
 */

// -Library and tool imports
import { Request, Response } from 'express'

// -DTO import
import { sessionDTO, tokenSummary } from '@application/dtos/auth/refreshToken.dto'
import { signInDTO } from '@application/dtos/auth/signIn.dto'
import { twoFactorChallengeDTO } from '@application/dtos/auth/twoFactor.dto'
import { signUpDTO, signUpResultDTO } from '@application/dtos/auth/signUp.dto'

// -Use Case's import
import { RefreshTokenUseCase } from '@application/use-cases/auth/refreshTokenUseCase'
import { SignInTwoFactorUseCase } from '@application/use-cases/auth/signInTwoFactorUseCase'
import { SignInUseCase } from '@application/use-cases/auth/signInUseCase'
import { SignUpUseCase } from '@application/use-cases/auth/signUpCaseUse'
import { ResetPasswordUseCase } from '@application/use-cases/auth/resetPasswordUseCase'
import { SendAccountLinkUseCase } from '@application/use-cases/auth/sendAccountLinkUseCase'
import { VerifyEmailUseCase } from '@application/use-cases/auth/verifyEmailUseCase'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { successStatusCodes } from '@shared/constants/http/successStatusCode'
import { HttpError } from '@shared/utils/error/httpError'
import { clearSessionCookie, readSessionCookie, setSessionCookie } from '@shared/utils/http/sessionCookie'
import { successResponseHttp } from '@shared/utils/successResponseHttp'
import { errorResponseHttp } from '@shared/utils/errorResponseHttp'

/**
 * AuthController class handles the authentication processes.
 * It contains methods for user registration, login, and refreshing tokens.
 */
export class AuthController {
  /**
   * Creates an instance of AuthController.
   * @param signUpUseCase - Use case for handling user sign-up.
   * @param signInUseCase - Use case for handling user sign-in.
   * @param refreshTokenUseCase - Use case for handling refresh token operations.
   * @param sendAccountLinkUseCase - Use case for sending the links of an account.
   * @param verifyEmailUseCase - Use case for confirming an email.
   * @param resetPasswordUseCase - Use case for setting a new password with a link.
   * @param signInTwoFactorUseCase - Use case for finishing a sign-in with a code.
   */
  constructor (
    private readonly signUpUseCase: SignUpUseCase,
    private readonly signInUseCase: SignInUseCase,
    private readonly refreshTokenUseCase: RefreshTokenUseCase,
    private readonly sendAccountLinkUseCase: SendAccountLinkUseCase,
    private readonly verifyEmailUseCase: VerifyEmailUseCase,
    private readonly resetPasswordUseCase: ResetPasswordUseCase,
    private readonly signInTwoFactorUseCase: SignInTwoFactorUseCase
  ) {}

  /**
   * Handles user sign-up requests.
   * @param req - The HTTP request object containing the user sign-up data.
   * @param res - The HTTP response object to send the result.
   */
  public async signUp (req: Request, res: Response): Promise<void> {
    try {
      const signUpDTO: signUpDTO = req.body

      const resUserPF: signUpResultDTO = await this.signUpUseCase.execute(signUpDTO)

      successResponseHttp<signUpResultDTO>(res, { statusCode: successStatusCodes.CREATED, data: resUserPF, message: 'user successfully created' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Handles user sign-in requests. With the two-step verification on there is no session yet:
   * the answer carries what is needed to come back with the code.
   * @param req - The HTTP request object containing the user sign-in data.
   * @param res - The HTTP response object to send the result.
   */
  public async signIn (req: Request, res: Response): Promise<void> {
    try {
      const signIn: signInDTO = req.body

      const resSignIn: tokenSummary | twoFactorChallengeDTO = await this.signInUseCase.execute(signIn)

      if ('twoFactorToken' in resSignIn) {
        successResponseHttp<twoFactorChallengeDTO>(res, { statusCode: successStatusCodes.OK, data: resSignIn, message: 'code required' })
        return
      }

      this.sendSession(res, resSignIn, 'successful signin')
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Handles the second step of a sign-in.
   * @param req - The HTTP request object containing the code.
   * @param res - The HTTP response object to send the result.
   */
  public async signInTwoFactor (req: Request, res: Response): Promise<void> {
    try {
      this.sendSession(res, await this.signInTwoFactorUseCase.execute(req.body), 'successful signin')
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Takes the session out of the browser. A page cannot delete its cookie by itself.
   * @param _req - The HTTP request object.
   * @param res - The HTTP response object to send the result.
   */
  public signOut (_req: Request, res: Response): void {
    clearSessionCookie(res)
    successResponseHttp<null>(res, { statusCode: successStatusCodes.OK, data: null, message: 'successful signout' })
  }

  /**
   * Handles token refresh requests.
   * @param req - The HTTP request object, with the refresh token in its cookie.
   * @param res - The HTTP response object to send the result.
   */
  public async refreshToken (req: Request, res: Response): Promise<void> {
    try {
      const resRefreshToken: tokenSummary = await this.refreshTokenUseCase.execute({ refreshToken: readSessionCookie(req) })

      this.sendSession(res, resRefreshToken, 'token successfully refresh')
    } catch (error: any) {
      // A cookie that is no longer good is of no use; when the server fails it still is
      if (error instanceof HttpError && error.status === clientErrorStatusCodes.UNAUTHORIZED) clearSessionCookie(res)

      void errorResponseHttp(res, error)
    }
  }

  /**
   * Sends again the link that confirms an email. The answer never says whether the account exists.
   * @param req - The HTTP request object.
   * @param res - The HTTP response object to send the result.
   */
  public async resendVerification (req: Request, res: Response): Promise<void> {
    try {
      await this.sendAccountLinkUseCase.execute(req.body, 'verifyEmail')

      successResponseHttp<null>(res, { statusCode: successStatusCodes.OK, data: null, message: 'the link will arrive if the account needs it' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Sends the link that recovers a password. The answer never says whether the account exists.
   * @param req - The HTTP request object.
   * @param res - The HTTP response object to send the result.
   */
  public async forgotPassword (req: Request, res: Response): Promise<void> {
    try {
      await this.sendAccountLinkUseCase.execute(req.body, 'resetPassword')

      successResponseHttp<null>(res, { statusCode: successStatusCodes.OK, data: null, message: 'the link will arrive if the account exists' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Confirms an email with the token of its link.
   * @param req - The HTTP request object.
   * @param res - The HTTP response object to send the result.
   */
  public async verifyEmail (req: Request, res: Response): Promise<void> {
    try {
      await this.verifyEmailUseCase.execute(req.body)

      successResponseHttp<null>(res, { statusCode: successStatusCodes.OK, data: null, message: 'email successfully verified' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Sets a new password with the token of its link.
   * @param req - The HTTP request object.
   * @param res - The HTTP response object to send the result.
   */
  public async resetPassword (req: Request, res: Response): Promise<void> {
    try {
      await this.resetPasswordUseCase.execute(req.body)

      successResponseHttp<null>(res, { statusCode: successStatusCodes.OK, data: null, message: 'password successfully changed' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Leaves the refresh token in its cookie and answers the rest of the session.
   * @private
   * @param res - The HTTP response object to send the result.
   * @param session - Session that was opened or renewed.
   * @param message - What happened.
   */
  private sendSession (res: Response, session: tokenSummary, message: string): void {
    const { accessToken, expiresAt } = session

    setSessionCookie(res, session)
    successResponseHttp<sessionDTO>(res, { statusCode: successStatusCodes.OK, data: { accessToken, expiresAt }, message })
  }
}
