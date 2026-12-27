/**
 * Unit tests for the AuthController class.
 *
 * This file contains a suite of tests that verify the behavior of the 'signUp', 'signIn', and 'refreshToken'
 * methods in the AuthController class. The tests cover various scenarios, including successful operations,
 * handling of HttpErrors, and generic error handling.
 *
 * ### Test Scenarios:
 *
 * *signUp*
 * - Verifies successful sign-up response.
 * - Handles HttpErrors appropriately.
 * - Verifies generic error handling.
 *
 * *signIn*
 * - Verifies successful sign-in response.
 * - Handles HttpErrors appropriately.
 * - Verifies generic error handling.
 *
 * *refreshToken*
 * - Verifies successful refresh token response.
 * - Handles HttpErrors appropriately.
 * - Verifies generic error handling.
 *
 * The tests use Sinon for method stubbing and Chai's `expect` for assertions.
 * Both positive and negative outcomes are covered to ensure comprehensive testing.
 */

/* eslint-disable @typescript-eslint/no-unused-expressions */
// -Library's and tool's import
import { Request, Response } from 'express'
import { expect } from 'chai'
import chalk from 'chalk'
import Sinon from 'sinon'

// -DTO's import
import { refreshTokenDTO, tokenSummary } from '@application/dtos/auth/refreshToken.dto'
import { signInDTO } from '@application/dtos/auth/signIn.dto'
import { userSummaryDTO } from '@application/dtos/userPF/userSummary'
import { signUpDTO } from '@application/dtos/auth/signUp.dto'

// -Use Case's import
import { RefreshTokenUseCase } from '@application/use-cases/auth/refreshTokenUseCase'
import { SignUpUseCase } from '@application/use-cases/auth/signUpCaseUse'
import { ResetPasswordUseCase } from '@application/use-cases/auth/resetPasswordUseCase'
import { SendAccountLinkUseCase } from '@application/use-cases/auth/sendAccountLinkUseCase'
import { VerifyEmailUseCase } from '@application/use-cases/auth/verifyEmailUseCase'
import { SignInTwoFactorUseCase } from '@application/use-cases/auth/signInTwoFactorUseCase'
import { SignInUseCase } from '@application/use-cases/auth/signInUseCase'

// -Controller's import
import { AuthController } from '@presentation/controllers/auth.controller'

// -Utility's import for HTTP responses and error handling
import * as successResponseHttp from '@shared/utils/successResponseHttp'
import * as errorResponseHttp from '@shared/utils/errorResponseHttp'
import { HttpError } from '@shared/utils/error/httpError'

// -Constant's import for status codes
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { successStatusCodes } from '@shared/constants/http/successStatusCode'

// -Mock's import
import { tokenRefreshMock, tokenSummaryMock } from 'test/mocks/auth/tokenSummaryMock'
import { userSummaryMock } from 'test/mocks/userPF/userSummaryMock'
import { signUpMock } from 'test/mocks/auth/signUpMock'
import { signInMock } from 'test/mocks/auth/signInMock'

describe(chalk.hex('#c6a363').bold('Auth controller tests 🧑‍⚖️'), (): void => {
  let authController: AuthController
  let signUpUseCaseStub: Sinon.SinonStubbedInstance<SignUpUseCase>
  let signInUseCaseStub: Sinon.SinonStubbedInstance<SignInUseCase>
  let refreshTokenUseCaseStub: Sinon.SinonStubbedInstance<RefreshTokenUseCase>
  let sendAccountLinkUseCaseStub: Sinon.SinonStubbedInstance<SendAccountLinkUseCase>
  let verifyEmailUseCaseStub: Sinon.SinonStubbedInstance<VerifyEmailUseCase>
  let resetPasswordUseCaseStub: Sinon.SinonStubbedInstance<ResetPasswordUseCase>
  let signInTwoFactorUseCaseStub: Sinon.SinonStubbedInstance<SignInTwoFactorUseCase>
  let req: Partial<Request>
  let res: Partial<Response>
  let successResponseStub: Sinon.SinonStub
  let errorResponseStub: Sinon.SinonStub

  /**
   * Setup before each test case.
   */
  beforeEach((): void => {
    // Create stub for the signUpUseCase
    signUpUseCaseStub = Sinon.createStubInstance(SignUpUseCase)

    // Create stub for the signInUseCase
    signInUseCaseStub = Sinon.createStubInstance(SignInUseCase)

    // Create stub for the refreshTokenUseCase
    refreshTokenUseCaseStub = Sinon.createStubInstance(RefreshTokenUseCase)

    // Create stubs for the use cases of the links sent by email
    sendAccountLinkUseCaseStub = Sinon.createStubInstance(SendAccountLinkUseCase)
    verifyEmailUseCaseStub = Sinon.createStubInstance(VerifyEmailUseCase)
    resetPasswordUseCaseStub = Sinon.createStubInstance(ResetPasswordUseCase)
    signInTwoFactorUseCaseStub = Sinon.createStubInstance(SignInTwoFactorUseCase)

    // Create stub for success and error response handdles
    successResponseStub = Sinon.stub(successResponseHttp, 'successResponseHttp')
    errorResponseStub = Sinon.stub(errorResponseHttp, 'errorResponseHttp')

    // Create AuthController
    authController = new AuthController(signUpUseCaseStub, signInUseCaseStub, refreshTokenUseCaseStub, sendAccountLinkUseCaseStub, verifyEmailUseCaseStub, resetPasswordUseCaseStub, signInTwoFactorUseCaseStub)

    // Mock to response
    res = {
      status: Sinon.stub().returnsThis(),
      json: Sinon.stub().returnsThis(),
      send: Sinon.stub().returnsThis(),
      cookie: Sinon.stub().returnsThis(),
      clearCookie: Sinon.stub().returnsThis()
    }
  })

  /**
   * Restore the original state of mocks after each test.
   */
  afterEach((): void => {
    Sinon.restore()
  })

  describe('signUp', (): void => {
    /**
    * Mock DTO for sign up a user.
    *
    * @type {signUpDTO}
    */
    const signUpDTO: signUpDTO = signUpMock

    /**
     * Mock DTO for user summary.
     *
     * @type {userSummaryDTO}
     */
    const userSummary: userSummaryDTO = userSummaryMock

    /**
     * Setup before each test case.
     */
    beforeEach((): void => {
      // Mock to request
      req = {
        body: signUpDTO
      }
    })

    /**
     * Tests the scenario where the user sign up is successful.
     * Verifies that the correct status and user data are returned.
     *
     * @returns {Promise<void>}
     */
    it('should respond with status 201 and user data when sign up is successful', async (): Promise<void> => {
      signUpUseCaseStub.execute.resolves({ ...userSummary, emailSent: true })

      await authController.signUp(req as Request, res as Response)

      expect(signUpUseCaseStub.execute.calledOnceWith(req.body)).to.be.true
      expect(successResponseStub.calledOnce).to.be.true
      expect(successResponseStub.calledOnceWith(Sinon.match(res),
        {
          statusCode: successStatusCodes.CREATED,
          data: { ...userSummary, emailSent: true },
          message: 'user successfully created'
        }
      )).to.be.true
    })

    /**
     * Tests handling of business logic errors such as an email conflict.
     * Ensures that the correct error response is sent and the error is an instance of HttpError.
     *
     * @returns {Promise<void>}
     */
    it('should handle HttpError', async (): Promise<void> => {
      const error = new HttpError(clientErrorStatusCodes.CONFLICT, 'email address is already registered')
      signUpUseCaseStub.execute.rejects(error)

      await authController.signUp(req as Request, res as Response)

      expect(signUpUseCaseStub.execute.calledOnceWith(req.body)).to.be.true
      expect(successResponseStub.notCalled).to.be.true
      expect(errorResponseStub.calledOnce).to.be.true
      expect(errorResponseStub.calledOnceWith(Sinon.match(res), error)).to.be.true
    })

    /**
     * Test handling of generic error. Verifies that the error is handled
     * and appropriate response is sent to the client.
     *
     * @returns {Promise<void>}
     */
    it('should handle generic Error and respond with error message', async (): Promise<void> => {
      const error = new Error('internal server error for sign up')

      signUpUseCaseStub.execute.rejects(error)

      await authController.signUp(req as Request, res as Response)

      expect(signUpUseCaseStub.execute.calledOnceWith(req.body)).to.be.true
      expect(successResponseStub.notCalled).to.be.true
      expect(errorResponseStub.calledOnce).to.be.true
      expect(errorResponseStub.calledOnceWith(Sinon.match(res), error)).to.be.true
    })
  })

  describe('signIn', (): void => {
    /**
    * Mock DTO for sign in user.
    *
    * @type {signInDTO}
    */
    const signInDTO: signInDTO = signInMock

    /**
     * Mock DTO for tokenSummary
     *
     * @type {tokenSummary}
     */
    const tokenSummary: tokenSummary = tokenSummaryMock

    beforeEach((): void => {
      // Mock to request
      req = {
        body: signInDTO
      }
    })

    /**
     * Tests the scenario where the user sign in is successful.
     * Verifies that the correct status and returns access and refresh tokens.
     *
     * @returns {Promise<void>}
     */
    it('should respond with status 200 and tokens when sign in is successful', async (): Promise<void> => {
      signInUseCaseStub.execute.resolves(tokenSummary)

      await authController.signIn(req as Request, res as Response)

      expect(signInUseCaseStub.execute.calledOnceWith(req.body)).to.be.true
      expect(successResponseStub.calledOnce).to.be.true
      expect(successResponseStub.calledOnceWith(Sinon.match(res),
        {
          statusCode: successStatusCodes.OK,
          data: { accessToken: tokenSummaryMock.accessToken, expiresAt: tokenSummaryMock.expiresAt },
          message: 'successful signin'
        }
      )).to.be.true
    })

    it('should leave the refresh token in a cookie that the pages cannot read, and only there', async (): Promise<void> => {
      const { refreshToken, expiresAt } = tokenSummary
      signInUseCaseStub.execute.onFirstCall().resolves(tokenSummary)
      signInUseCaseStub.execute.onSecondCall().resolves({ ...tokenSummary, isRemembered: true })

      await authController.signIn(req as Request, res as Response)
      await authController.signIn(req as Request, res as Response)

      const [closed, remembered] = (res.cookie as Sinon.SinonStub).args
      expect(closed[1]).to.equal(refreshToken)
      expect(closed[2]).to.include({ httpOnly: true, sameSite: 'strict', expires: undefined })
      expect(remembered[2]).to.include({ expires: expiresAt })
      expect(JSON.stringify(successResponseStub.args[0][1])).to.not.include('refreshToken')
    })

    it('should not open the session while the code is missing', async (): Promise<void> => {
      signInUseCaseStub.execute.resolves({ twoFactorToken: 'proof' })

      await authController.signIn(req as Request, res as Response)

      expect((res.cookie as Sinon.SinonStub).called).to.be.false
      expect(successResponseStub.firstCall.args[1].data).to.deep.equal({ twoFactorToken: 'proof' })
    })

    /**
     * Tests handling of business logic errors such as an user not found.
     * Ensures that the correct error response is sent and the error is an instance of HttpError.
     *
     * @returns {Promise<void>}
     */
    it('should handle HttpError', async (): Promise<void> => {
      const error = new HttpError(clientErrorStatusCodes.UNAUTHORIZED, 'user not found')
      signInUseCaseStub.execute.rejects(error)

      await authController.signIn(req as Request, res as Response)

      expect(signInUseCaseStub.execute.calledOnceWith(req.body)).to.be.true
      expect(successResponseStub.notCalled).to.be.true
      expect(errorResponseStub.calledOnce).to.be.true
      expect(errorResponseStub.calledOnceWith(Sinon.match(res), error)).to.be.true
    })

    /**
     * Test handling of generic error. Verifies that the error is handled
     * and appropriate response is sent to the client.
     *
     * @returns {Promise<void>}
     */
    it('should handle generic Error and respond with error message', async (): Promise<void> => {
      const error = new Error('internal server error for sign in')

      signInUseCaseStub.execute.rejects(error)

      await authController.signIn(req as Request, res as Response)

      expect(signInUseCaseStub.execute.calledOnceWith(req.body)).to.be.true
      expect(successResponseStub.notCalled).to.be.true
      expect(errorResponseStub.calledOnce).to.be.true
      expect(errorResponseStub.calledOnceWith(Sinon.match(res), error)).to.be.true
    })
  })

  describe('refreshToken', (): void => {
    /**
     * Mock DTO for access and refresh tokens
     *
     * @type {tokenSummary}
     */
    const refreshTokensMock: tokenSummary = tokenSummaryMock

    /**
     * Mock DTO for refresh token
     *
     * @type {refreshTokenDTO}
     */
    const refreshTokenDTO: refreshTokenDTO = tokenRefreshMock

    /**
     * Setup before each test case
     */
    beforeEach((): void => {
      req = { cookies: { session: refreshTokenDTO.refreshToken } }
    })

    /**
     * Tests the scenario where the tokens refreshs sucessfull.
     * Verifies correct status and returns refreshed tokens.
     *
     * @returns {Promise<void>}
     */
    it('should respond with status 200 and return refresh tokens', async (): Promise<void> => {
      refreshTokenUseCaseStub.execute.resolves(refreshTokensMock)

      await authController.refreshToken(req as Request, res as Response)

      expect(refreshTokenUseCaseStub.execute.calledOnceWith({ refreshToken: refreshTokenDTO.refreshToken })).to.be.true
      expect(successResponseStub.calledOnce).to.be.true
      expect(successResponseStub.calledOnceWith(Sinon.match(res),
        {
          statusCode: successStatusCodes.OK,
          data: { accessToken: tokenSummaryMock.accessToken, expiresAt: tokenSummaryMock.expiresAt },
          message: 'token successfully refresh'
        }
      )).to.be.true
    })

    /**
     * Tests handling of business logic errors such as refresh token invalid.
     * Ensures that the correct error response is sent and the error is an instance of HttpError.
     *
     * @returns {Promise<void>}
     */
    it('should handle HttpError', async (): Promise<void> => {
      const error = new HttpError(clientErrorStatusCodes.UNAUTHORIZED, 'invalid refresh token')
      refreshTokenUseCaseStub.execute.throws(error)

      await authController.refreshToken(req as Request, res as Response)

      expect(refreshTokenUseCaseStub.execute.calledOnceWith({ refreshToken: refreshTokenDTO.refreshToken })).to.be.true
      expect(successResponseStub.notCalled).to.be.true
      expect(errorResponseStub.calledOnce).to.be.true
      expect(errorResponseStub.calledOnceWith(Sinon.match(res), error)).to.be.true
    })

    /**
     * Test handling of generic error. Verifies that the error is handled
     * and appropriate response is sent to the client.
     *
     * @returns {Promise<void>}
     */
    it('should handle generic Error and respond with error message', async (): Promise<void> => {
      const error = new Error('internal server error for refresh token')

      refreshTokenUseCaseStub.execute.throws(error)

      await authController.refreshToken(req as Request, res as Response)

      expect(refreshTokenUseCaseStub.execute.calledOnceWith({ refreshToken: refreshTokenDTO.refreshToken })).to.be.true
      expect(successResponseStub.notCalled).to.be.true
      expect(errorResponseStub.calledOnce).to.be.true
      expect(errorResponseStub.calledOnceWith(Sinon.match(res), error)).to.be.true
    })
  })

  it('should drop a session that is no longer good, and keep it when the server fails', async (): Promise<void> => {
    req = { cookies: {} }
    refreshTokenUseCaseStub.execute.onFirstCall().rejects(new Error('database is down'))
    refreshTokenUseCaseStub.execute.onSecondCall().rejects(new HttpError(clientErrorStatusCodes.UNAUTHORIZED, 'invalid refresh token'))

    await authController.refreshToken(req as Request, res as Response)
    expect((res.clearCookie as Sinon.SinonStub).called).to.be.false

    await authController.refreshToken(req as Request, res as Response)
    expect((res.clearCookie as Sinon.SinonStub).calledOnce).to.be.true
  })

  describe('links sent by email', (): void => {
    beforeEach((): void => {
      req = { body: { email: signUpMock.email } }
    })

    it('should send each link with its own type', async (): Promise<void> => {
      await authController.resendVerification(req as Request, res as Response)
      await authController.forgotPassword(req as Request, res as Response)

      expect(sendAccountLinkUseCaseStub.execute.args).to.deep.equal([[req.body, 'verifyEmail'], [req.body, 'resetPassword']])
      expect(successResponseStub.calledTwice).to.be.true
    })

    it('should answer with the error of a link that is not good', async (): Promise<void> => {
      const error = new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'invalid or expired link')
      verifyEmailUseCaseStub.execute.rejects(error)
      resetPasswordUseCaseStub.execute.rejects(error)

      await authController.verifyEmail(req as Request, res as Response)
      await authController.resetPassword(req as Request, res as Response)

      expect(errorResponseStub.alwaysCalledWith(Sinon.match(res), error)).to.be.true
      expect(errorResponseStub.calledTwice).to.be.true
    })
  })
})
