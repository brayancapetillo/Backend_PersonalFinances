/* eslint-disable @typescript-eslint/no-unused-expressions */
// -Library and tool imports
import { expect } from 'chai'
import Sinon from 'sinon'

// -Use Case and domain entity imports
import { SignInTwoFactorUseCase } from '@application/use-cases/auth/signInTwoFactorUseCase'
import { UserPF } from '@domain/entities/userPF.entity'

// -Repository's import
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Services imports
import { SignInAttempts } from '@application/services/auth/signInAttempts'
import { TwoFactorChecker } from '@application/services/auth/twoFactorChecker'
import { TokenService } from '@infrastructure/services/jwt/token.service'

// -Constant's import
import { MAX_SIGN_IN_ATTEMPTS } from '@shared/constants/auth/security'

// -Mocks imports
import { tokenSummaryMock } from 'test/mocks/auth/tokenSummaryMock'
import { userPFMock } from 'test/mocks/userPF/userPFMock'

describe('signInTwoFactor use case', (): void => {
  const proof = { id: userPFMock.id, isRemembered: true, iat: 1000 }

  let users: Sinon.SinonStubbedInstance<UserPFPrismaRepository>
  let tokens: Sinon.SinonStubbedInstance<TokenService>
  let checker: Sinon.SinonStubbedInstance<TwoFactorChecker>
  let useCase: SignInTwoFactorUseCase

  /** Signs in and says how it went. */
  const signInAs = async (user: Partial<UserPF>): Promise<string> => {
    users.findById.resolves({ ...userPFMock, verify: true, twoFactorEnabled: true, ...user } as unknown as UserPF)

    return await useCase.execute({ twoFactorToken: 'proof', code: '123456' }).then(() => 'in', (error: Error) => error.message)
  }

  beforeEach((): void => {
    users = Sinon.createStubInstance(UserPFPrismaRepository)
    users.countSignInAttempt.resolves(true)
    tokens = Sinon.createStubInstance(TokenService)
    tokens.verifyTwoFactorToken.returns(proof)
    tokens.createSession.returns(tokenSummaryMock)
    checker = Sinon.createStubInstance(TwoFactorChecker)
    checker.check.resolves(true)

    useCase = new SignInTwoFactorUseCase(users, tokens, checker, new SignInAttempts(users))
  })

  afterEach((): void => Sinon.restore())

  it('should open the session with the choice made in the first step', async (): Promise<void> => {
    expect(await signInAs({})).to.equal('in')
    expect(tokens.createSession.firstCall.args[1]).to.equal(proof.isRemembered)
    expect(users.clearSignInAttempts.calledOnce).to.be.true
  })

  it('should count the wrong codes and lock the account at the last one', async (): Promise<void> => {
    checker.check.resolves(false)

    expect(await signInAs({ failedAttempts: MAX_SIGN_IN_ATTEMPTS - 2 })).to.equal('incorrect code')
    expect(users.lock.called).to.be.false
    expect(await signInAs({ failedAttempts: MAX_SIGN_IN_ATTEMPTS - 1 })).to.equal('too many attempts')
    expect(users.lock.calledOnce).to.be.true
  })

  it('should not check the code of a locked account', async (): Promise<void> => {
    expect(await signInAs({ lockedUntil: new Date(Date.now() + 1000) })).to.equal('too many attempts')
    expect(checker.check.called).to.be.false
  })

  it('should start over when the first step is no longer good', async (): Promise<void> => {
    expect(await signInAs({ sessionsValidFrom: new Date(proof.iat * 1000 + 1000) })).to.equal('sign in again')
    expect(await signInAs({ twoFactorEnabled: false })).to.equal('sign in again')

    tokens.verifyTwoFactorToken.returns(null)
    expect(await signInAs({})).to.equal('sign in again')
    expect(checker.check.called).to.be.false
  })
})
