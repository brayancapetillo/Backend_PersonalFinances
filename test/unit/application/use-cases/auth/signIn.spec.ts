/* eslint-disable @typescript-eslint/no-unused-expressions */
// -Library and tool imports
import { expect } from 'chai'
import Sinon from 'sinon'

// -DTO imports
import { tokenSummary } from '@application/dtos/auth/refreshToken.dto'
import { signInDTO } from '@application/dtos/auth/signIn.dto'
import { twoFactorChallengeDTO } from '@application/dtos/auth/twoFactor.dto'

// -Use Case and domain entity imports
import { SignInUseCase } from '@application/use-cases/auth/signInUseCase'
import { UserPF } from '@domain/entities/userPF.entity'

// -Repositories imports
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Services imports
import { BcryptService } from '@infrastructure/services/auth/bcrypt.service'
import { SignInAttempts } from '@application/services/auth/signInAttempts'
import { TokenService } from '@infrastructure/services/jwt/token.service'

// -Constant's import
import { MAX_SIGN_IN_ATTEMPTS } from '@shared/constants/auth/security'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

// -Mocks imports
import { tokenSummaryMock } from 'test/mocks/auth/tokenSummaryMock'
import { signInMock } from 'test/mocks/auth/signInMock'
import { userPFMock } from 'test/mocks/userPF/userPFMock'

describe('signIn use case', (): void => {
  let SignInUseCaseStub: SignInUseCase
  let bcryptServiceStub: Sinon.SinonStubbedInstance<BcryptService>
  let tokenServiceStub: Sinon.SinonStubbedInstance<TokenService>
  let userPFPrismaRepositoryStub: sinon.SinonStubbedInstance<UserPFPrismaRepository>

  /**
   * Mock instance of the `UserPF` entity.
   *
   * @type {UserPF}
   */
  const userInstance: UserPF = { ...userPFMock, verify: true }

  /**
   * Mock STO for sign in user.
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

  /**
   * Setup before each test case.
   */
  beforeEach((): void => {
    // Create a stub for the bcryptService.
    bcryptServiceStub = Sinon.createStubInstance(BcryptService)

    // Creata a stub for the tokenService.
    tokenServiceStub = Sinon.createStubInstance(TokenService)

    // Create a stub for the UserPFPrismaRepository
    userPFPrismaRepositoryStub = Sinon.createStubInstance(UserPFPrismaRepository)
    userPFPrismaRepositoryStub.countSignInAttempt.resolves(true)

    // Instantiate the signInUseCase use case with the stubbed repository, stubbed bcrypt service and token service
    SignInUseCaseStub = new SignInUseCase(userPFPrismaRepositoryStub, bcryptServiceStub, tokenServiceStub, new SignInAttempts(userPFPrismaRepositoryStub))
  })

  /**
   * Restore original funcionality after each test case.
   */
  afterEach((): void => {
    Sinon.restore()
  })

  /**
   * Test case to verify successful user sign in
   *
   * It mocks the repository methods to simulate a find user by email.
   * It mocks the methods bcrypt service to simulate compare Password.
   * It mocks the methods of token service to simulate a new session.
   *
   * Verifies that the returned result in signin matches to expected result of the mock tokens.
   *
   * @return {Promise<void>}
   */
  it('should successful sign in user', async (): Promise<void> => {
    userPFPrismaRepositoryStub.findByEmail.resolves(userInstance)

    bcryptServiceStub.comparePassword.resolves(true)

    tokenServiceStub.createSession.returns(tokenSummary)

    const result: tokenSummary | twoFactorChallengeDTO = await SignInUseCaseStub.execute(signInDTO)
    const expectedResult: tokenSummary = tokenSummary

    expect(result).to.deep.equal(expectedResult)
    expect(userPFPrismaRepositoryStub.findByEmail.calledOnce).to.be.true
    expect(bcryptServiceStub.comparePassword.calledOnce).to.be.true
    expect(tokenServiceStub.createSession.calledOnceWith(userInstance, false)).to.be.true
  })

  /**
   * Test case to ensure an error is thrown if the user is not found.
   *
   * It mocks the repository method to simulate an user not found and checks
   * that an HttpError with the apropriate status and message in thrown
   *
   * @return {Promise<void>}
   */
  it('should throw an error if the user is not found', async (): Promise<void> => {
    userPFPrismaRepositoryStub.findByEmail.resolves(null)

    try {
      await SignInUseCaseStub.execute(signInDTO)
      expect(userPFPrismaRepositoryStub.findByEmail.calledOnce).to.be.true
      expect.fail('Expected error not thrown')
    } catch (error: any) {
      expect(error).to.instanceOf(HttpError)
      expect((error as HttpError).status).to.be.equal(clientErrorStatusCodes.FORBIDDEN)
      expect((error as HttpError).message).to.be.equal('incorrect email or password')
    }
  })

  /**
   * Test case to ensures an error is thrown if the incorrect password.
   *
   * It mocks the bcrypt service methods to simulate error an incorrect password
   * and checks that an HttpError with the apropriate status and message in throw.
   *
   * @returns {Promise<void>}
   */
  it('should throw an error if the incorrect password', async (): Promise<void> => {
    userPFPrismaRepositoryStub.findByEmail.resolves(userInstance)
    bcryptServiceStub.comparePassword.resolves(false)

    try {
      await SignInUseCaseStub.execute(signInDTO)
      expect(userPFPrismaRepositoryStub.findByEmail.calledOnce).to.be.true
      expect(bcryptServiceStub.comparePassword.calledOnce).to.be.true
      expect.fail('Expected error not thrown')
    } catch (error: any) {
      expect(error).to.instanceOf(HttpError)
      expect((error as HttpError).status).to.be.equal(clientErrorStatusCodes.FORBIDDEN)
      expect((error as HttpError).message).to.be.equal('incorrect email or password')
    }
  })

  describe('attempts', (): void => {
    const signInAs = async (user: Partial<UserPF>, isRightPassword: boolean): Promise<string> => {
      userPFPrismaRepositoryStub.findByEmail.resolves({ ...userInstance, ...user } as unknown as UserPF)
      bcryptServiceStub.comparePassword.resolves(isRightPassword)

      return await SignInUseCaseStub.execute(signInDTO).then(() => 'in', (error: HttpError) => error.message)
    }

    it('should lock the account at the last wrong password, for a while', async (): Promise<void> => {
      expect(await signInAs({ failedAttempts: MAX_SIGN_IN_ATTEMPTS - 2 }, false)).to.equal('incorrect email or password')
      expect(userPFPrismaRepositoryStub.lock.called).to.be.false

      expect(await signInAs({ failedAttempts: MAX_SIGN_IN_ATTEMPTS - 1 }, false)).to.equal('too many attempts')
      expect(userPFPrismaRepositoryStub.lock.firstCall.args[1].getTime()).to.be.greaterThan(Date.now())
    })

    it('should not check the password of a locked account, and open it when the time is up', async (): Promise<void> => {
      expect(await signInAs({ lockedUntil: new Date(Date.now() + 1000) }, true)).to.equal('too many attempts')
      expect(bcryptServiceStub.comparePassword.called).to.be.false

      expect(await signInAs({ lockedUntil: new Date(Date.now() - 1000) }, true)).to.equal('in')
      expect(userPFPrismaRepositoryStub.clearSignInAttempts.calledOnce).to.be.true
    })

    it('should not check the password when many tries at once used them all', async (): Promise<void> => {
      userPFPrismaRepositoryStub.countSignInAttempt.resolves(false)

      expect(await signInAs({}, true)).to.equal('too many attempts')
      expect(bcryptServiceStub.comparePassword.called).to.be.false
    })

    it('should say that the email is not confirmed only with the right password', async (): Promise<void> => {
      expect(await signInAs({ verify: false }, false)).to.equal('incorrect email or password')
      expect(await signInAs({ verify: false }, true)).to.equal('email not verified')
    })

    it('should ask for a code instead of opening the session, without giving new tries', async (): Promise<void> => {
      userPFPrismaRepositoryStub.findByEmail.resolves({ ...userInstance, twoFactorEnabled: true } as unknown as UserPF)
      bcryptServiceStub.comparePassword.resolves(true)
      tokenServiceStub.generateTwoFactorToken.returns('proof')

      expect(await SignInUseCaseStub.execute({ ...signInDTO, remember: true })).to.deep.equal({ twoFactorToken: 'proof' })
      expect(tokenServiceStub.createSession.called).to.be.false
      expect(userPFPrismaRepositoryStub.clearSignInAttempts.called).to.be.false
      expect(userPFPrismaRepositoryStub.forgiveSignInAttempt.calledOnce).to.be.true
    })
  })
})
