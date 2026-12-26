// -Library and tool imports
import { expect } from 'chai'
import sinon from 'sinon'

// -Service's imports
import { TwoFactorChecker } from '@application/services/auth/twoFactorChecker'
import { BcryptService } from '@infrastructure/services/auth/bcrypt.service'
import { TwoFactorService } from '@infrastructure/services/auth/twoFactor.service'

// -Use case's imports
import { DisableTwoFactorUseCase } from '@application/use-cases/twoFactor/disableTwoFactorUseCase'
import { EnableTwoFactorUseCase } from '@application/use-cases/twoFactor/enableTwoFactorUseCase'
import { SetupTwoFactorUseCase } from '@application/use-cases/twoFactor/setupTwoFactorUseCase'

// -Entity's import
import { UserPF } from '@domain/entities/userPF.entity'

// -Repository's imports
import { TwoFactorPrismaRepository } from '@infrastructure/repositories/prisma/twoFactor/twoFactorPrismaRepository'
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Mock's and support's imports
import { userPFMock } from 'test/mocks/userPF/userPFMock'
import { resultOf } from 'test/support/resultOf'

describe('two-step verification use cases', (): void => {
  let users: sinon.SinonStubbedInstance<UserPFPrismaRepository>
  let repository: sinon.SinonStubbedInstance<TwoFactorPrismaRepository>
  let service: sinon.SinonStubbedInstance<TwoFactorService>
  let bcrypt: sinon.SinonStubbedInstance<BcryptService>

  const { id } = userPFMock
  const userIs = (changes: Partial<UserPF>): void => { users.findById.resolves({ ...userPFMock, ...changes } as unknown as UserPF) }

  beforeEach((): void => {
    users = sinon.createStubInstance(UserPFPrismaRepository)
    repository = sinon.createStubInstance(TwoFactorPrismaRepository)
    service = sinon.createStubInstance(TwoFactorService)
    service.createSecret.returns('secret')
    service.encrypt.returns('encrypted')
    service.decrypt.returns('secret')
    service.createRecoveryCodes.returns(['one', 'two'])
    service.hashRecoveryCode.callsFake((code: string) => `hash of ${code}`)
    bcrypt = sinon.createStubInstance(BcryptService)
    bcrypt.comparePassword.resolves(true)
    userIs({})
  })

  afterEach((): void => sinon.restore())

  it('should share a secret only with whoever knows the password, and store it encrypted', async (): Promise<void> => {
    const useCase = new SetupTwoFactorUseCase(users, repository, service, bcrypt)

    repository.savePending.resolves(true)
    expect((await useCase.execute(id, { password: 'good' })).secret).to.equal('secret')
    expect(repository.savePending.firstCall.args).to.deep.equal([id, 'encrypted'])

    repository.savePending.resolves(false)
    expect(await resultOf(useCase.execute(id, { password: 'good' }))).to.equal('409 two-step verification is already on')

    bcrypt.comparePassword.resolves(false)
    expect(await resultOf(useCase.execute(id, { password: 'bad' }))).to.equal('400 current password is incorrect')
  })

  it('should be turned on only by a code of the secret that was shared', async (): Promise<void> => {
    const useCase = new EnableTwoFactorUseCase(users, repository, service)
    expect(await resultOf(useCase.execute(id, { code: '123456' }))).to.equal('400 incorrect code')

    userIs({ twoFactorSecret: 'encrypted' })
    service.findStep.returns(null)
    expect(await resultOf(useCase.execute(id, { code: '123456' }))).to.equal('400 incorrect code')
    expect(repository.enable.called).to.equal(false)

    service.findStep.returns(10)
    repository.enable.resolves(true)
    expect(await useCase.execute(id, { code: '123456' })).to.deep.equal({ recoveryCodes: ['one', 'two'] })
    expect(repository.enable.firstCall.args).to.deep.equal([id, 'encrypted', 10, ['hash of one', 'hash of two']])
  })

  it('should ask for the password and a code to be turned off', async (): Promise<void> => {
    const checker = sinon.createStubInstance(TwoFactorChecker)
    const useCase = new DisableTwoFactorUseCase(users, repository, checker, bcrypt)
    expect(await resultOf(useCase.execute(id, { password: 'good', code: '1' }))).to.equal('409 two-step verification is not on')

    userIs({ twoFactorEnabled: true })
    checker.check.resolves(false)
    expect(await resultOf(useCase.execute(id, { password: 'good', code: '1' }))).to.equal('400 incorrect code')
    expect(repository.disable.called).to.equal(false)

    checker.check.resolves(true)
    expect(await resultOf(useCase.execute(id, { password: 'good', code: '1' }))).to.equal('done')
    expect(repository.disable.calledOnceWith(id)).to.equal(true)
  })

  it('should tell a code of the app from a recovery one', async (): Promise<void> => {
    const checker = new TwoFactorChecker(repository, service)
    const user = { ...userPFMock, twoFactorSecret: 'encrypted' } as unknown as UserPF
    service.findStep.returns(10)
    repository.useStep.resolves(true)
    repository.useRecoveryCode.resolves(true)

    expect(await checker.check(user, '123 456')).to.equal(true)
    expect(service.findStep.firstCall.args[1]).to.equal('123456')
    expect(repository.useRecoveryCode.called).to.equal(false)

    expect(await checker.check(user, 'one')).to.equal(true)
    expect(repository.useRecoveryCode.firstCall.args).to.deep.equal([id, 'hash of one'])
  })
})
