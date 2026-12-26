// -Library and tool imports
import { expect } from 'chai'

// -Support's imports
import { answer, Client, resetLimits, signedIn } from 'test/support/client'
import { createAccount, idOf } from 'test/support/finances'

const now: Date = new Date()
const startDate: string = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
const endDate: string = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString()

describe('Budgets and goals 🎯', (): void => {
  let client: Client
  let account: number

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
    const { status, data } = await client.send('post', '/goal', { name: 'Viaje', targetAmount: 100, targetDate: new Date(now.getFullYear() + 1, 0, 1).toISOString() })
    expect(status).to.equal(201)

    const answers: answer[] = await Promise.all([1, 2].map(async () => await client.send('post', `/goal/${String(data.id)}/contribution`, { amount: 60 })))
    expect(answers.map((item: answer) => item.status)).to.have.members([200, 400])

    expect((await client.send('get', '/goal')).data[0].currentAmount).to.equal(60)
    expect((await client.send('put', `/goal/${String(data.id)}`, { targetAmount: 50 })).status).to.equal(400)
  })
})
