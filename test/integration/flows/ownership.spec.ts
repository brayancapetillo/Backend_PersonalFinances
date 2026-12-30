// -Library and tool imports
import { expect } from 'chai'

// -Prisma client's import
import prisma from '@infrastructure/database/prisma/prismaClient'

// -Support's imports
import { Client, resetLimits, signedIn } from 'test/support/client'
import { amountOf, createAccount, idOf } from 'test/support/finances'

describe('What belongs to somebody else 🚧', (): void => {
  let owner: Client
  let stranger: Client
  let idOwner: number
  let account: number
  let own: number

  before(async (): Promise<void> => {
    await resetLimits()
    const [first, second] = [await signedIn(), await signedIn()]
    owner = first.client
    idOwner = first.user.id
    stranger = second.client
    account = (await createAccount(first.user.id, 'Debit', 1000)).id
    own = (await createAccount(second.user.id, 'Debit', 1000)).id
  })

  it('should not be read, changed or deleted by another user', async (): Promise<void> => {
    const [idCategory, idTransactionType] = [await idOf('category', 'Food'), await idOf('transactionType', 'required')]
    const [today, nextYear] = [new Date().toISOString(), new Date(Date.now() + 365 * 86400000).toISOString()]
    const movement = { idCategory, idTransactionType, amount: 10, transactionDate: today, thirdParties: false, description: '' }
    const job = { idCategory, idTransactionType, amount: 10, name: 'Renta', frequency: 'weekly', dayOfMonth: null, startDate: '2027-06-01', advanceWeekend: false }

    const transaction = await owner.send('post', '/transaction', { ...movement, idAccount: account })
    const scheduled = await owner.send('post', '/scheduledJob', { ...job, idAccount: account })
    const goal = await owner.send('post', '/goal', { name: 'Casa', targetAmount: 100, targetDate: nextYear })
    const budget = await owner.send('post', '/budget', { idCategory, amount: 100, startDate: today, endDate: nextYear })
    expect([transaction, scheduled, goal, budget].map(({ status }) => status)).to.deep.equal([201, 201, 201, 201])

    const attempts: Array<[Parameters<Client['send']>[0], string, object?]> = [
      ['get', `/account/${account}`],
      ['put', `/account/${account}`, { name: 'Robada' }],
      ['delete', `/account/${account}`],
      ['get', `/user/${idOwner}/accounts`],
      ['post', '/transaction', { ...movement, idAccount: account }],
      ['put', `/transaction/${String(transaction.data.id)}`, { ...movement, idAccount: own }],
      ['delete', `/transaction/${String(transaction.data.id)}`],
      ['post', '/transfer', { idFromAccount: account, idToAccount: own, amount: 10, transferDate: today, description: '' }],
      ['post', '/scheduledJob', { ...job, idAccount: account }],
      ['put', `/scheduledJob/${String(scheduled.data.id)}`, { ...job, idAccount: own }],
      ['put', `/scheduledJob/${String(scheduled.data.id)}/active`, { isActive: false }],
      ['delete', `/scheduledJob/${String(scheduled.data.id)}`],
      ['put', `/goal/${String(goal.data.id)}`, { name: 'Robada' }],
      ['post', `/goal/${String(goal.data.id)}/contribution`, { amount: 1 }],
      ['put', `/goal/${String(goal.data.id)}/contribution/1`, { amount: 1 }],
      ['delete', `/goal/${String(goal.data.id)}/contribution/1`],
      ['delete', `/goal/${String(goal.data.id)}`],
      ['put', `/budget/${String(budget.data.id)}`, { amount: 1 }],
      ['delete', `/budget/${String(budget.data.id)}`]
    ]
    for (const [method, path, body] of attempts) {
      expect((await stranger.send(method, path, body)).status, `${method} ${path}`).to.equal(403)
    }

    expect(await amountOf(account)).to.equal(990)
    expect(await amountOf(own)).to.equal(1000)
    expect((await prisma.account.findUniqueOrThrow({ where: { id: account } })).name).to.equal('Debit')
  })

  it('should not appear in the lists of another user', async (): Promise<void> => {
    for (const path of ['/transaction', '/transfer', '/scheduledJob', '/goal']) {
      expect((await stranger.send('get', path)).data, path).to.deep.equal([])
    }
  })

  it('should ask for a session', async (): Promise<void> => {
    for (const path of ['/transaction', '/transfer', '/scheduledJob', '/goal', '/user/profile', `/account/${account}`]) {
      expect((await new Client().send('get', path)).status, path).to.equal(401)
    }
  })
})
