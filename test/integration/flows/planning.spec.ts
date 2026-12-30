// -Library and tool imports
import { expect } from 'chai'

// -Support's imports
import { answer, Client, resetLimits, signedIn } from 'test/support/client'
import { createAccount, idOf } from 'test/support/finances'

const now: Date = new Date()
const startDate: string = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
const nextYear: string = new Date(now.getFullYear() + 1, 0, 1).toISOString()
const endDate: string = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString()

describe('Budgets and goals 🎯', (): void => {
  let client: Client
  let account: number

  /** What the only goal of the user holds, and its movements. */
  const saved = async (): Promise<[number, number[]]> => {
    const [goal] = (await client.send('get', '/goal')).data
    return [goal.currentAmount, goal.movements.map(({ amount }: { amount: number }) => amount)]
  }

  beforeEach(async (): Promise<void> => {
    await resetLimits()
    const session = await signedIn()
    client = session.client
    account = (await createAccount(session.user.id, 'Debit', 5000)).id
  })

  it('should show what was spent of a budget, and suggest one for the rest', async (): Promise<void> => {
    const [food, clothing] = [await idOf('category', 'Food'), await idOf('category', 'Clothing')]
    const spend = async (idCategory: number, amount: number): Promise<answer> => await client.send('post', '/transaction', {
      idAccount: account, idCategory, amount, idTransactionType: await idOf('transactionType', 'required'), transactionDate: now.toISOString(), thirdParties: false, description: ''
    })
    const budget = { idCategory: food, amount: 1000, startDate, endDate }

    expect((await client.send('post', '/budget', budget)).status).to.equal(201)
    expect((await client.send('post', '/budget', budget)).status).to.equal(409)
    expect((await client.send('post', '/budget', { ...budget, idCategory: await idOf('category', 'Salary') })).status).to.equal(400)
    await spend(food, 250)
    await spend(food, 50.5)
    await spend(clothing, 400)

    const { data } = await client.send('get', `/budget?from=${startDate}&to=${endDate}`)
    expect(data.budgets.map(({ idCategory, amount, spent }: any) => ({ idCategory, amount, spent }))).to.deep.equal([{ idCategory: food, amount: 1000, spent: 300.5 }])
    expect(data.unbudgeted.map(({ idCategory, spent }: any) => ({ idCategory, spent }))).to.deep.equal([{ idCategory: clothing, spent: 400 }])
  })

  it('should not save more than a goal needs, even with two contributions at once', async (): Promise<void> => {
    const { status, data } = await client.send('post', '/goal', { name: 'Viaje', targetAmount: 100, targetDate: nextYear })
    expect(status).to.equal(201)

    const answers: answer[] = await Promise.all([1, 2].map(async () => await client.send('post', `/goal/${String(data.id)}/contribution`, { amount: 60 })))
    expect(answers.map((item: answer) => item.status)).to.have.members([200, 400])

    expect((await client.send('get', '/goal')).data[0].currentAmount).to.equal(60)
    expect((await client.send('put', `/goal/${String(data.id)}`, { targetAmount: 50 })).status).to.equal(400)
  })

  it('should keep what goes in and out of a goal, and let it be corrected', async (): Promise<void> => {
    const { data: goal } = await client.send('post', '/goal', { name: 'Viaje', targetAmount: 1000, currentAmount: 300, targetDate: nextYear })
    const path: string = `/goal/${String(goal.id)}/contribution`

    expect((await client.send('post', path, { amount: -50 })).status).to.equal(400)
    const { data: withdrawal } = await client.send('post', path, { amount: -50, note: 'Se ponchó una llanta' })
    const { data: deposit } = await client.send('post', path, { amount: 200, movementDate: startDate })
    expect(await saved()).to.deep.equal([450, [-50, 300, 200]])

    expect((await client.send('put', `${path}/${String(withdrawal.id)}`, { amount: -120.5, note: 'Dos llantas' })).status).to.equal(200)
    expect((await client.send('put', `${path}/${String(deposit.id)}`, { amount: 5000 })).status).to.equal(400)
    expect(await saved()).to.deep.equal([379.5, [-120.5, 300, 200]])

    expect((await client.send('delete', `${path}/${String(deposit.id)}`)).status).to.equal(204)
    // Without what it had there would be nothing to take the withdrawal from
    expect((await client.send('delete', `${path}/${String(goal.movements[0].id)}`)).status).to.equal(400)
    expect((await client.send('delete', `${path}/${String(deposit.id)}`)).status).to.equal(404)
    expect(await saved()).to.deep.equal([179.5, [-120.5, 300]])
  })

  it('should follow the balance of an account, and keep it when it stops', async (): Promise<void> => {
    const { data: goal } = await client.send('post', '/goal', { name: 'Casa', targetAmount: 50000, targetDate: nextYear, idAccount: account })
    expect(await saved()).to.deep.equal([5000, []])
    expect((await client.send('post', `/goal/${String(goal.id)}/contribution`, { amount: 10 })).status).to.equal(409)

    await client.send('post', '/transaction', {
      idAccount: account, idCategory: await idOf('category', 'Food'), amount: 1200, idTransactionType: await idOf('transactionType', 'required'), transactionDate: now.toISOString(), thirdParties: false, description: ''
    })
    expect(await saved()).to.deep.equal([3800, []])

    expect((await client.send('put', `/goal/${String(goal.id)}`, { idAccount: null })).status).to.equal(200)
    expect(await saved()).to.deep.equal([3800, [3800]])
  })

  it('should keep what the account had when the account is deleted', async (): Promise<void> => {
    await client.send('post', '/goal', { name: 'Casa', targetAmount: 1000, targetDate: nextYear, idAccount: account })
    expect(await saved()).to.deep.equal([5000, []])

    expect((await client.send('delete', `/account/${String(account)}`)).status).to.equal(204)
    expect(await saved()).to.deep.equal([1000, [1000]])
  })
})
