// -Library and tool imports
import { expect } from 'chai'

// -Prisma client's import
import prisma from '@infrastructure/database/prisma/prismaClient'

// -Support's import
import { Client, resetLimits, signedIn } from 'test/support/client'

const subscription = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/browser',
  keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) },
  language: 'es',
  currency: 'MXN'
}

describe('Browsers that accept the notices 🔔', (): void => {
  let client: Client

  beforeEach(async (): Promise<void> => {
    await resetLimits()
    client = (await signedIn()).client
  })

  it('should keep a browser once, for the last one who used it', async (): Promise<void> => {
    const { client: other, user } = await signedIn()
    for (const session of [client, client, other]) expect((await session.send('post', '/push/subscription', subscription)).status).to.equal(201)

    const rows = await prisma.pushSubscription.findMany({ where: { endpoint: subscription.endpoint } })
    expect(rows.map(({ idUser }) => idUser)).to.deep.equal([user.id])

    await client.send('post', '/push/unsubscription', { endpoint: subscription.endpoint })
    expect(await prisma.pushSubscription.count()).to.equal(1)
    await other.send('post', '/push/unsubscription', { endpoint: subscription.endpoint })
    expect(await prisma.pushSubscription.count()).to.equal(0)
  })

  it('should not send anything to an address that is not a push service', async (): Promise<void> => {
    for (const endpoint of ['http://fcm.googleapis.com/x', 'https://127.0.0.1/x', 'https://fcm.googleapis.com.evil.com/x', 'https://evilpush.apple.com/x', 'https://fcm.googleapis.com:8080/x']) {
      expect((await client.send('post', '/push/subscription', { ...subscription, endpoint })).status, endpoint).to.equal(400)
    }
  })

  it('should say there is no key while the notices are not set up', async (): Promise<void> => {
    expect(await client.send('get', '/push/key')).to.include({ status: 200, data: null })
  })
})
