// -Library and tool imports
import { expect } from 'chai'
import sinon from 'sinon'

// -Service's and use case's imports
import { AccountMailer, hashToken } from '@application/services/auth/accountMailer'
import { ResetPasswordUseCase } from '@application/use-cases/auth/resetPasswordUseCase'
import { SendAccountLinkUseCase } from '@application/use-cases/auth/sendAccountLinkUseCase'
import { VerifyEmailUseCase } from '@application/use-cases/auth/verifyEmailUseCase'

// -Repository's imports
import { EmailTokenPrismaRepository } from '@infrastructure/repositories/prisma/emailToken/emailTokenPrismaRepository'
import { UserPFPrismaRepository } from '@infrastructure/repositories/prisma/userPF/userPFPrismaRepository'

// -Service's imports
import { BcryptService } from '@infrastructure/services/auth/bcrypt.service'
import { MailService } from '@infrastructure/services/mail/mail.service'
import { verifyEmailMail } from '@infrastructure/services/mail/templates'

// -Utility's import
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'

// -Mocks imports
import { userPFMock } from 'test/mocks/userPF/userPFMock'

const statusOf = async (action: Promise<unknown>): Promise<number | undefined> => await action.then(() => undefined, (error) => error.status)

describe('account links', (): void => {
  let tokens: sinon.SinonStubbedInstance<EmailTokenPrismaRepository>
  let users: sinon.SinonStubbedInstance<UserPFPrismaRepository>
  let mail: sinon.SinonStubbedInstance<MailService>
  let mailer: AccountMailer

  beforeEach((): void => {
    tokens = sinon.createStubInstance(EmailTokenPrismaRepository)
    users = sinon.createStubInstance(UserPFPrismaRepository)
    mail = sinon.createStubInstance(MailService)
    mailer = new AccountMailer(tokens, mail)
    tokens.wasSentSince.resolves(false)
    tokens.forget.resolves()
  })

  afterEach((): void => sinon.restore())

  it('should send the token and keep only its hash', async (): Promise<void> => {
    expect(await mailer.sendLink(userPFMock, 'verifyEmail')).to.equal(true)

    const token: string = mail.send.firstCall.args[0].text.match(/token=([a-f\d]{64})/)?.[1] ?? ''
    expect(tokens.replace.firstCall.args[2]).to.equal(hashToken(token))
    expect(tokens.replace.firstCall.args[2]).to.not.equal(token)
  })

  it('should not send another one right away', async (): Promise<void> => {
    tokens.wasSentSince.resolves(true)

    await mailer.sendLink(userPFMock, 'resetPassword')
    expect(mail.send.called).to.equal(false)
  })

  it('should not fail when the mail server does, nor make the next try wait', async (): Promise<void> => {
    sinon.stub(console, 'error')
    mail.send.rejects(new Error('mail server down'))

    expect(await mailer.sendLink(userPFMock, 'verifyEmail')).to.equal(false)
    expect(tokens.forget.calledOnceWithExactly(userPFMock.id, 'verifyEmail')).to.equal(true)
  })

  it('should not let a name write HTML in the email', (): void => {
    const { html } = verifyEmailMail('a@example.com', '<img src=x onerror="alert(1)">', 'https://example.com')

    expect(html).to.not.include('<img')
  })

  it('should answer the same for an account that does not exist', async (): Promise<void> => {
    const sendLink = sinon.stub(mailer, 'sendLink').resolves(true)
    const useCase: SendAccountLinkUseCase = new SendAccountLinkUseCase(users, mailer)

    users.findByEmail.resolves(null)
    expect(await statusOf(useCase.execute({ email: 'nobody@example.com' }, 'resetPassword'))).to.equal(undefined)
    expect(sendLink.called).to.equal(false)

    users.findByEmail.resolves({ ...userPFMock, verify: true })
    await useCase.execute({ email: userPFMock.email }, 'verifyEmail')
    expect(sendLink.called).to.equal(false)

    await useCase.execute({ email: userPFMock.email }, 'resetPassword')
    expect(sendLink.calledOnce).to.equal(true)
  })

  it('should confirm an email with a link in force, and say yes again if it is opened twice', async (): Promise<void> => {
    const useCase: VerifyEmailUseCase = new VerifyEmailUseCase(tokens)
    const link = { idUser: 1, expiresAt: new Date(Date.now() + 1000), isVerified: false }

    tokens.findVerification.resolves(link)
    await useCase.execute({ token: 'a' })
    expect(tokens.markVerified.calledOnceWithExactly(1)).to.equal(true)

    tokens.findVerification.resolves({ ...link, expiresAt: new Date(0), isVerified: true })
    expect(await statusOf(useCase.execute({ token: 'a' }))).to.equal(undefined)

    tokens.findVerification.resolves({ ...link, expiresAt: new Date(0) })
    expect(await statusOf(useCase.execute({ token: 'a' }))).to.equal(clientErrorStatusCodes.BAD_REQUEST)
  })

  it('should tell the owner when the password changes, and refuse a link that is not good', async (): Promise<void> => {
    const notice = sinon.stub(mailer, 'sendPasswordChanged').resolves()
    const useCase: ResetPasswordUseCase = new ResetPasswordUseCase(tokens, users, sinon.createStubInstance(BcryptService), mailer)
    users.findById.resolves(userPFMock)

    tokens.resetPassword.resolves(null)
    expect(await statusOf(useCase.execute({ token: 'a', password: 'Password123#' }))).to.equal(clientErrorStatusCodes.BAD_REQUEST)
    expect(notice.called).to.equal(false)

    tokens.resetPassword.resolves(1)
    await useCase.execute({ token: 'a', password: 'Password123#' })
    expect(notice.calledOnce).to.equal(true)
  })
})
