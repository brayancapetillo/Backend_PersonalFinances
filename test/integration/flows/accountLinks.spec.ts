// -Library and tool imports
import { expect } from 'chai'
import Sinon from 'sinon'

// -Service's import
import { MailService } from '@infrastructure/services/mail/mail.service'

// -Prisma client's import
import prisma from '@infrastructure/database/prisma/prismaClient'

// -Mock's and support's imports
import { signUpMock } from 'test/mocks/auth/signUpMock'
import { answer, Client, createUser, PASSWORD, resetLimits } from 'test/support/client'

const NEW_PASSWORD: string = 'Nueva456#'

describe('Links sent by email 📬', (): void => {
  const client: Client = new Client()

  /**
   * Asks for a link and waits for its email, which goes out after the answer so
   * nobody can tell by the time it takes whether the account exists.
   */
  const tokenOf = async (path: string, body: object): Promise<string> => {
    const send = MailService.prototype.send as unknown as Sinon.SinonSpy
    const sent: number = send.callCount
    await client.send('post', path, body)
    while (send.callCount === sent) await new Promise((resolve) => setTimeout(resolve, 5))

    return send.lastCall.args[0].text.match(/token=([a-f\d]{64})/)[1]
  }

  /** Makes every link older than the wait between two of them. */
  const wait = async (): Promise<void> => { await prisma.emailToken.updateMany({ data: { createdAt: new Date(Date.now() - 120000) } }) }

  beforeEach(resetLimits)

  it('should not let in a new account until its email is confirmed', async (): Promise<void> => {
    const email: string = 'links@example.com'
    const token: string = await tokenOf('/auth/signUp', { ...signUpMock, email, phone: '5500000001' })
    expect((await client.signIn(email)).message).to.equal('email not verified')

    expect(await prisma.emailToken.count({ where: { tokenHash: token } })).to.equal(0)

    expect((await client.send('post', '/auth/verifyEmail', { token })).status).to.equal(200)
    expect((await client.signIn(email)).status).to.equal(200)
  })

  it('should accept only the last link', async (): Promise<void> => {
    const { email } = await createUser({ verify: false })
    const first: string = await tokenOf('/auth/resendVerification', { email })
    await wait()
    const last: string = await tokenOf('/auth/resendVerification', { email })

    expect((await client.send('post', '/auth/verifyEmail', { token: first })).status).to.equal(400)
    expect((await client.send('post', '/auth/verifyEmail', { token: last })).status).to.equal(200)
  })

  it('should answer the same whether the account exists or not', async (): Promise<void> => {
    const { email } = await createUser()
    const [known, unknown] = [await client.send('post', '/auth/forgotPassword', { email }), await client.send('post', '/auth/forgotPassword', { email: 'nobody@example.com' })]

    expect([known.status, known.message, known.data]).to.deep.equal([unknown.status, unknown.message, unknown.data])
  })

  it('should recover the password once and close the sessions that were open', async (): Promise<void> => {
    const { email } = await createUser()
    const session: Client = new Client()
    await session.signIn(email)

    const token: string = await tokenOf('/auth/forgotPassword', { email })

    // The sessions are dated in whole seconds
    await new Promise((resolve) => setTimeout(resolve, 1100))
    const answers: answer[] = await Promise.all([1, 2].map(async () => await client.send('post', '/auth/resetPassword', { token, password: NEW_PASSWORD })))
    expect(answers.map(({ status }: answer) => status)).to.have.members([200, 400])

    expect((await session.send('post', '/auth/refreshToken')).status).to.equal(401)
    expect((await client.send('post', '/auth/signIn', { email, password: PASSWORD })).status).to.equal(403)
    expect((await client.send('post', '/auth/signIn', { email, password: NEW_PASSWORD })).status).to.equal(200)
  })

  it('should not use a link for something else, nor after its time', async (): Promise<void> => {
    const { email } = await createUser({ verify: false })
    const token: string = await tokenOf('/auth/resendVerification', { email })
    expect((await client.send('post', '/auth/resetPassword', { token, password: NEW_PASSWORD })).status).to.equal(400)

    await prisma.emailToken.updateMany({ data: { expiresAt: new Date(0) } })
    expect((await client.send('post', '/auth/verifyEmail', { token })).status).to.equal(400)
  })
})
