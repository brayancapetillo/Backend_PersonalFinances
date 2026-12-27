// -Library and tool imports
import { expect } from 'chai'
import sinon from 'sinon'
import webPush from 'web-push'

// -Entity's import
import { PushSubscription } from '@domain/entities/pushSubscription.entity'

// -Service's import
import { pushNotice, PushService } from '@infrastructure/services/push/push.service'

// -Config's import
import { conenv } from '@shared/config/config'

const notice: pushNotice = { title: 'Pago próximo de Oro', body: 'Vence mañana.', path: '/dashboard/cards', tag: 'card-3' }

describe('PushService', (): void => {
  let service: PushService
  let subscription: PushSubscription
  let request: sinon.SinonStub

  beforeEach((): void => {
    const { publicKey, privateKey } = webPush.generateVAPIDKeys()
    Object.assign(conenv, { VAPID_PUBLIC_KEY: publicKey, VAPID_PRIVATE_KEY: privateKey })
    // A public key of the same curve is what a browser gives
    subscription = new PushSubscription(1, 'https://fcm.googleapis.com/fcm/send/a', webPush.generateVAPIDKeys().publicKey, 'a'.repeat(22), 'es', 'MXN')
    request = sinon.stub().resolves()
    service = new PushService(request)
  })

  afterEach((): void => {
    sinon.restore()
    Object.assign(conenv, { VAPID_PUBLIC_KEY: '', VAPID_PRIVATE_KEY: '' })
  })

  it('should be off without both keys', (): void => {
    expect(service.publicKey).to.equal(conenv.VAPID_PUBLIC_KEY)
    Object.assign(conenv, { VAPID_PRIVATE_KEY: '' })
    expect(service.publicKey).to.equal(null)
  })

  it('should send a notice that opens its page, with valid keys', async (): Promise<void> => {
    expect(await service.send(subscription, notice)).to.equal('sent')

    const [to, payload, options] = request.firstCall.args
    const { title, data } = JSON.parse(payload).notification
    expect([title, data.onActionClick.default.url]).to.deep.equal([notice.title, notice.path])
    // The library checks the keys and encrypts the notice before any request
    expect(webPush.generateRequestDetails(to, payload, options).endpoint).to.equal(subscription.endpoint)
  })

  it('should tell a browser that is gone from a failure', async (): Promise<void> => {
    sinon.stub(console, 'error')
    for (const [statusCode, result] of [[410, 'gone'], [404, 'gone'], [500, 'failed'], [undefined, 'failed']]) {
      request.rejects(Object.assign(new Error('no'), { statusCode }))
      expect(await service.send(subscription, notice)).to.equal(result)
    }
  })
})
