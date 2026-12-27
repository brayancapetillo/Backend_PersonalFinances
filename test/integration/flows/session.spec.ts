// -Library and tool imports
import { expect } from 'chai'
import { Secret, TOTP } from 'otpauth'

// -Constant's import
import { MAX_SIGN_IN_ATTEMPTS } from '@shared/constants/auth/security'

// -Prisma client's imports
import prisma from '@infrastructure/database/prisma/prismaClient'
import { userPF } from '@prisma/client'

// -Support's import
import { answer, Client, createUser, PASSWORD, resetLimits, signedIn } from 'test/support/client'

describe('Sessions 🔐', (): void => {
  beforeEach(resetLimits)

  it('should keep what renews the session in a cookie that no page can read', async (): Promise<void> => {
    const { email } = await createUser()
    const { data, cookie } = await new Client().signIn(email)

    expect(data).to.have.all.keys('accessToken', 'expiresAt')
    expect(cookie).to.match(/^session=.+; Path=\/_api\/v\/auth; HttpOnly; SameSite=Strict$/)
  })

  it('should outlive the browser only when the user asks for it, also after renewing it', async (): Promise<void> => {
    const { email } = await createUser()
    const client: Client = new Client()

    for (const remember of [true, false]) {
      expect((await client.signIn(email, remember)).cookie?.includes('Expires')).to.equal(remember)
      expect((await client.send('post', '/auth/refreshToken')).cookie?.includes('Expires')).to.equal(remember)
    }
  })

  it('should not renew a session that was closed', async (): Promise<void> => {
    const { client } = await signedIn()
    await client.send('post', '/auth/signOut')

    expect((await client.send('post', '/auth/refreshToken')).status).to.equal(401)
  })

  it('should let in only the pages of the application', async (): Promise<void> => {
    const { headers } = await new Client().send('get', '/bank')

    expect(headers['access-control-allow-origin']).to.equal('http://localhost:4210')
    expect(headers['access-control-allow-credentials']).to.equal('true')
  })

  it('should lock the account after too many wrong passwords, even sent at once', async (): Promise<void> => {
    const { email } = await createUser()
    const client: Client = new Client()
    const tries: answer[] = await Promise.all(Array.from({ length: 10 }, async () => await client.send('post', '/auth/signIn', { email, password: 'wrong' })))

    expect(tries.filter(({ status }: answer) => status === 403).length).to.be.at.most(MAX_SIGN_IN_ATTEMPTS)
    expect((await client.signIn(email)).message).to.equal('too many attempts')
  })

  describe('two-step verification', (): void => {
    let user: userPF
    let client: Client
    let secret: string
    let recoveryCodes: string[]

    const codeIn = (periods: number): string => new TOTP({ secret: Secret.fromBase32(secret) }).generate({ timestamp: Date.now() + periods * 30000 })
    const finish = async (twoFactorToken: string, code: string): Promise<answer> => await client.send('post', '/auth/signInTwoFactor', { twoFactorToken, code })
    const firstStep = async (): Promise<string> => (await client.signIn(user.email)).data.twoFactorToken

    beforeEach(async (): Promise<void> => {
      ({ client, user } = await signedIn())
      secret = (await client.send('post', '/twoFactor/setup', { password: PASSWORD })).data.secret
      recoveryCodes = (await client.send('post', '/twoFactor/enable', { code: codeIn(-1) })).data.recoveryCodes
      client = new Client()
    })

    it('should not open the session with the password alone', async (): Promise<void> => {
      const { data, cookie } = await client.signIn(user.email)

      expect(data).to.have.all.keys('twoFactorToken')
      expect(cookie).to.equal(undefined)

      client.token = data.twoFactorToken
      expect((await client.send('get', '/user/profile')).status).to.equal(401)
    })

    it('should let each code in only once, even sent twice at the same time', async (): Promise<void> => {
      const proof: string = await firstStep()
      const code: string = codeIn(0)
      const answers: answer[] = await Promise.all([finish(proof, code), finish(proof, code)])

      expect(answers.map(({ status }: answer) => status)).to.have.members([200, 403])
    })

    it('should let each recovery code in only once', async (): Promise<void> => {
      const proof: string = await firstStep()

      expect((await finish(proof, recoveryCodes[0].toUpperCase())).status).to.equal(200)
      expect((await finish(proof, recoveryCodes[0])).status).to.equal(403)
    })

    it('should not give new tries for repeating the password', async (): Promise<void> => {
      const answers: number[] = []
      for (let index = 0; index < MAX_SIGN_IN_ATTEMPTS; index++) answers.push((await finish(await firstStep(), '000000')).status)

      expect(answers).to.deep.equal([403, 403, 403, 403, 429])
    })

    it('should forget everything when it is turned off', async (): Promise<void> => {
      client.token = (await finish(await firstStep(), codeIn(0))).data.accessToken
      expect((await client.send('post', '/twoFactor/disable', { password: PASSWORD, code: 'nothing' })).status).to.equal(400)
      expect((await client.send('post', '/twoFactor/disable', { password: PASSWORD, code: recoveryCodes[1] })).status).to.equal(200)

      expect(await prisma.recoveryCode.count({ where: { idUser: user.id } })).to.equal(0)
      expect((await client.signIn(user.email)).data).to.have.property('accessToken')
    })
  })
})
