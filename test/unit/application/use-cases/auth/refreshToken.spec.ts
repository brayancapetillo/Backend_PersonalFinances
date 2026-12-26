/* eslint-disable @typescript-eslint/no-unused-expressions */
// -Library and tool imports
import { expect } from 'chai'
import Sinon from 'sinon'

// -DTO imports
import { refreshTokenDTO, refreshTokenPayload, tokenSummary } from '@application/dtos/auth/refreshToken.dto'

// -Use Case and domain entity imports
import { RefreshTokenUseCase } from '@application/use-cases/auth/refreshTokenUseCase'

// -Repositories imports
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Services imports
import { TokenService } from '@infrastructure/services/jwt/token.service'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

// -Mocks imports
import { tokenRefreshMock, tokenSummaryMock } from 'test/mocks/auth/tokenSummaryMock'
import { userPFMock } from 'test/mocks/userPF/userPFMock'

describe('refreshToken use case', (): void => {
  let refreshTokenUseCaseStub: RefreshTokenUseCase
  let tokenServiceStub: Sinon.SinonStubbedInstance<TokenService>
  let userRepositoryStub: Sinon.SinonStubbedInstance<UserPFPrismaRepository>

  /**
   * Mock DTO for tokenSummary
   *
   * @type {tokenSummary}
   */
  const tokenSummary: tokenSummary = tokenSummaryMock

  /**
   * Mock DTO for refresh token
   *
   * @type {refreshTokenDTO}
   */
  let refreshTokenDTO: refreshTokenDTO = tokenRefreshMock

  /**
   * What the refresh token says.
   *
   * @type {refreshTokenPayload}
   */
  const payload: refreshTokenPayload = { id: userPFMock.id, name: userPFMock.name, iat: 1000 }

  /**
   * Setup before each test case.
   */
  beforeEach((): void => {
    // Create TokenService
    tokenServiceStub = Sinon.createStubInstance(TokenService)

    // Create a stub for the UserPFPrismaRepository
    userRepositoryStub = Sinon.createStubInstance(UserPFPrismaRepository)
    userRepositoryStub.findById.resolves(userPFMock)

    // Instantiate the RefreshTokenUseCase use case with the stubbed token service
    refreshTokenUseCaseStub = new RefreshTokenUseCase(tokenServiceStub, userRepositoryStub)

    refreshTokenDTO = { ...tokenRefreshMock }
  })

  /**
   * Restore original funcionality after each test case.
   */
  afterEach((): void => {
    Sinon.restore()
  })

  /**
   * Test case to verify successful refresh tokens.
   *
   * It mocks the methods of token service to simulate generation of
   * access token and generation of refresh token.
   *
   * Verifies that the returned result in refreshToken matches to expected result of the mock tokens.
   *
   * @return {Promise<void>}
   */
  it('should successful refreshed tokens', async (): Promise<void> => {
    tokenServiceStub.generateAccessToken.returns(tokenSummary.accessToken)
    tokenServiceStub.generateRefreshToken.returns(tokenSummary.refreshToken)
    tokenServiceStub.verifyRefreshToken.returns(payload)

    const result: tokenSummary = await refreshTokenUseCaseStub.execute(refreshTokenDTO)
    const expectedResult: tokenSummary = tokenSummary

    expect(result).to.deep.equal(expectedResult)
    expect(tokenServiceStub.generateAccessToken.calledOnce).to.be.true
    expect(tokenServiceStub.generateRefreshToken.calledOnce).to.be.true
  })

  /**
   * test case to ensures an error is thrown if the refresh token invalid.
   *
   * Its mocks the token service methods to simulate error an invalid token refresh
   * and checks that an HttpError with the apropriate status and message in throw.
   *
   * @returns {Promise<void>}
   */
  it('should throw an error if the invalid refresh token', async (): Promise<void> => {
    tokenServiceStub.verifyRefreshToken.returns(null)

    try {
      await refreshTokenUseCaseStub.execute(refreshTokenDTO)
      expect(tokenServiceStub.verifyRefreshToken.calledOnce).to.be.true
      expect.fail('expected error not thrown')
    } catch (error: any) {
      expect(error).to.be.instanceOf(HttpError)
      expect((error as HttpError).status).to.be.equal(clientErrorStatusCodes.UNAUTHORIZED)
      expect((error as HttpError).message).to.be.equal('invalid refresh token')
    }
  })

  /**
   * Recovering the password closes the sessions that were open, and only those.
   *
   * @returns {Promise<void>}
   */
  it('should refuse the sessions opened before the password was recovered', async (): Promise<void> => {
    tokenServiceStub.verifyRefreshToken.returns(payload)
    const statusWith = async (sessionsValidFrom: Date): Promise<number | undefined> => {
      userRepositoryStub.findById.resolves({ ...userPFMock, sessionsValidFrom })

      return await refreshTokenUseCaseStub.execute(refreshTokenDTO).then(() => undefined, (error: HttpError) => error.status)
    }

    expect(await statusWith(new Date(1001 * 1000))).to.equal(clientErrorStatusCodes.UNAUTHORIZED)
    expect(await statusWith(new Date(1000 * 1000))).to.equal(undefined)
  })

  it('should refuse the session of a user that no longer exists', async (): Promise<void> => {
    tokenServiceStub.verifyRefreshToken.returns(payload)
    userRepositoryStub.findById.resolves(null)

    const status = await refreshTokenUseCaseStub.execute(refreshTokenDTO).then(() => undefined, (error: HttpError) => error.status)

    expect(status).to.equal(clientErrorStatusCodes.UNAUTHORIZED)
  })
})
