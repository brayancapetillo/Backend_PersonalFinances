// -Library and tool imports
import { expect } from 'chai'
import { randomUUID } from 'crypto'
import Sinon from 'sinon'

// -Prisma client's import
import prisma from '@infrastructure/database/prisma/prismaClient'

// -Service's import
import { PushService } from '@infrastructure/services/push/push.service'

// -Support's imports
import { answer, Client, resetLimits, signedIn } from 'test/support/client'
import { amountOf, createAccount, idOf } from 'test/support/finances'

describe('Changes made without connection 📴', (): void => {
  let client: Client
  let idUser: number
  let debit: number
  let expense: object

  /** Sends a change with an identifier, as a device that recovers the connection does. */
  const sync = async (key: string, method: 'post' | 'put' | 'delete', path: string, body?: object, session: Client = client): Promise<answer> =>
    await session.send(method, path, body, { 'Idempotency-Key': key })

  beforeEach(async (): Promise<void> => {
    await resetLimits()
    const session = await signedIn()
    client = session.client
    idUser = session.user.id
    debit = (await createAccount(idUser, 'Debit', 1000)).id
    expense = {
      idAccount: debit,
      idCategory: await idOf('category', 'Food'),
      idTransactionType: await idOf('transactionType', 'required'),
      amount: 100,
      transactionDate: new Date().toISOString(),
      thirdParties: false,
      description: 'Tacos'
    }
  })

  it('should say whether the server and its database answer, without a session', async (): Promise<void> => {
    expect((await new Client().send('get', '/health')).status).to.equal(200)
  })

  it('should register a change once and repeat its answer', async (): Promise<void> => {
    const key: string = randomUUID()
    const first: answer = await sync(key, 'post', '/transaction', expense)
    const second: answer = await sync(key, 'post', '/transaction', expense)

    expect([first.status, second.status]).to.deep.equal([201, 201])
    expect(second.data).to.deep.equal(first.data)
    expect(await amountOf(debit)).to.equal(900)

    // The same expense twice on purpose is two expenses
    await sync(randomUUID(), 'post', '/transaction', expense)
    expect(await amountOf(debit)).to.equal(800)
  })

  it('should add a contribution once, and delete once', async (): Promise<void> => {
    const { data: goal } = await client.send('post', '/goal', { name: 'Viaje', targetAmount: 1000, targetDate: '2030-01-01T06:00:00.000Z' })
    const contribution: string = randomUUID()
    for (let time = 0; time < 3; time++) await sync(contribution, 'post', `/goal/${String(goal.id)}/contribution`, { amount: 100 })
    expect((await client.send('get', '/goal')).data[0].currentAmount).to.equal(100)

    const removal: string = randomUUID()
    expect((await sync(removal, 'delete', `/goal/${String(goal.id)}`)).status).to.equal(204)
    expect((await sync(removal, 'delete', `/goal/${String(goal.id)}`)).status).to.equal(204)
  })

  it('should let a refused change be sent again', async (): Promise<void> => {
    const key: string = randomUUID()
    expect((await sync(key, 'post', '/transaction', { ...expense, idAccount: 999999 })).status).to.equal(404)
    expect((await sync(key, 'post', '/transaction', expense)).status).to.equal(201)
    expect(await amountOf(debit)).to.equal(900)
  })

  it('should not guess when the first time was left halfway', async (): Promise<void> => {
    const key: string = randomUUID()
    await prisma.syncedOperation.create({ data: { idUser, key } })

    expect(await sync(key, 'post', '/transaction', expense)).to.include({ status: 409, message: 'the operation has no answer yet' })
    expect(await amountOf(debit)).to.equal(1000)
  })

  it('should keep the identifiers of each user apart, and accept only real ones', async (): Promise<void> => {
    const key: string = randomUUID()
    const { client: other } = await signedIn()
    const goal: object = { name: 'Casa', targetAmount: 10, targetDate: '2030-01-01T06:00:00.000Z' }

    expect((await sync(key, 'post', '/goal', goal)).status).to.equal(201)
    expect((await sync(key, 'post', '/goal', goal, other)).status).to.equal(201)
    expect((await other.send('get', '/goal')).data).to.have.length(1)
    expect((await sync('1', 'post', '/goal', goal)).status).to.equal(400)
  })

  it('should archive an account with movements, which cannot be deleted', async (): Promise<void> => {
    await client.send('post', '/transaction', expense)
    expect(await client.send('delete', `/account/${debit}`)).to.include({ status: 409, message: 'the account has movements' })

    const { data } = await client.send('put', `/account/${debit}`, { isArchived: true })
    expect(data.isArchived).to.equal(true)
    expect((await client.send('get', '/transaction')).data).to.have.length(1)
    expect((await client.send('get', '/summary/projection')).data.balance).to.equal(0)

    expect((await client.send('put', `/account/${debit}`, { isArchived: false })).data.isArchived).to.equal(false)
  })

  it('should not archive an account while something is scheduled in it', async (): Promise<void> => {
    const { data: job } = await client.send('post', '/scheduledJob', {
      idAccount: debit,
      idCategory: await idOf('category', 'Food'),
      idTransactionType: await idOf('transactionType', 'required'),
      name: 'Gimnasio',
      amount: 50,
      frequency: 'monthly',
      dayOfMonth: 5,
      startDate: '2030-01-01',
      advanceWeekend: false
    })
    expect(await client.send('put', `/account/${debit}`, { isArchived: true })).to.include({ status: 409, message: 'the account has scheduled movements' })

    await client.send('put', `/scheduledJob/${String(job.id)}/active`, { isActive: false })
    expect((await client.send('put', `/account/${debit}`, { isArchived: true })).status).to.equal(200)
  })

  it('should send a test notice to the browsers of the user', async (): Promise<void> => {
    const send = Sinon.stub(PushService.prototype, 'send').resolves('sent')
    try {
      expect((await client.send('post', '/push/test')).data).to.equal(0)
      await client.send('post', '/push/subscription', { endpoint: 'https://web.push.apple.com/abc', keys: { p256dh: 'B'.repeat(87), auth: 'a'.repeat(22) }, language: 'es', currency: 'MXN' })
      expect((await client.send('post', '/push/test')).data).to.equal(1)
      expect(send.firstCall.args[1].title).to.equal('Los avisos funcionan')
    } finally {
      send.restore()
    }
  })
})
