// -Library and tool imports
import { expect } from 'chai'
import sinon from 'sinon'

// -DTO's import
import { updateProfileDTO } from '@application/dtos/userPF/profile.dto'

// -Use case's imports
import { ChangePasswordUseCase } from '@application/use-cases/user/changePasswordUseCase'
import { GetProfileUseCase } from '@application/use-cases/user/getProfileUseCase'
import { UpdateProfileUseCase } from '@application/use-cases/user/updateProfileUseCase'

// -Entity's imports
import { Sex } from '@domain/entities/sex.entity'
import { UserPF } from '@domain/entities/userPF.entity'

// -Repository's and service's imports
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'
import { BcryptService } from '@infrastructure/services/auth/bcrypt.service'

// -Mock's and support's imports
import { userPFMock } from 'test/mocks/userPF/userPFMock'
import { resultOf } from 'test/support/resultOf'

const profile: updateProfileDTO = {
  name: 'Brayan', lastName: null, birthday: null, phone: userPFMock.phone, idSex: userPFMock.idSex, street: null, neighborhood: null, city: null, state: null, zipCode: null
}

describe('profile use cases', (): void => {
  let users: sinon.SinonStubbedInstance<UserPFPrismaRepository>
  let bcrypt: sinon.SinonStubbedInstance<BcryptService>

  beforeEach((): void => {
    users = sinon.createStubInstance(UserPFPrismaRepository)
    users.findById.withArgs(userPFMock.id).resolves(userPFMock)
    users.findSexes.resolves([new Sex(1, 'none'), new Sex(2, 'Male')] as Sex[])
    users.updateProfile.resolves(userPFMock)
    bcrypt = sinon.createStubInstance(BcryptService)
    bcrypt.hashPassword.resolves('hashed')
  })

  afterEach((): void => sinon.restore())

  it('should never carry what protects the account', async (): Promise<void> => {
    users.findById.resolves({ ...userPFMock, twoFactorSecret: 'secret' } as unknown as UserPF)
    const answer = await new GetProfileUseCase(users).execute(userPFMock.id)

    expect(answer).to.not.have.any.keys('password', 'twoFactorSecret', 'failedAttempts', 'lockedUntil', 'sessionsValidFrom')
    expect(JSON.stringify(answer)).to.not.include(userPFMock.password)
  })

  it('should not take the phone of somebody else, and let the user keep theirs', async (): Promise<void> => {
    users.findByPhone.resolves(userPFMock)
    const useCase = new UpdateProfileUseCase(users)

    expect(await resultOf(useCase.execute(userPFMock.id, profile))).to.equal('done')
    expect(await resultOf(useCase.execute(userPFMock.id, { ...profile, phone: '5500000000' }))).to.equal('409 phone number is already registered')
  })

  it('should refuse a birthday to come and a sex that does not exist', async (): Promise<void> => {
    const useCase = new UpdateProfileUseCase(users)

    expect(await resultOf(useCase.execute(userPFMock.id, { ...profile, birthday: new Date(Date.now() + 1000) }))).to.equal('400 birthday cannot be in the future')
    expect(await resultOf(useCase.execute(userPFMock.id, { ...profile, idSex: 9 }))).to.equal('400 sex not found')
    expect(await resultOf(useCase.execute(userPFMock.id, { ...profile, idSex: 2 }))).to.equal('done')
  })

  it('should ask for the current password to change it, and store only its hash', async (): Promise<void> => {
    const useCase = new ChangePasswordUseCase(users, bcrypt)

    bcrypt.comparePassword.resolves(false)
    expect(await resultOf(useCase.execute(userPFMock.id, { currentPassword: 'mala', newPassword: 'Nueva456#' }))).to.equal('400 current password is incorrect')

    bcrypt.comparePassword.resolves(true)
    expect(await resultOf(useCase.execute(userPFMock.id, { currentPassword: 'Nueva456#', newPassword: 'Nueva456#' }))).to.equal('400 new password must be different')
    expect(users.updatePassword.called).to.equal(false)

    await useCase.execute(userPFMock.id, { currentPassword: 'Password123#', newPassword: 'Nueva456#' })
    expect(users.updatePassword.firstCall.args).to.deep.equal([userPFMock.id, 'hashed'])
  })
})
