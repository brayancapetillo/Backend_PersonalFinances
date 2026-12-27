// -Library and tool imports
import { expect } from 'chai'

// -Utility's import
import { toDayString, today } from '@shared/utils/schedule/schedule'

// -Support's imports
import { answer, Client, resetLimits, signedIn } from 'test/support/client'
import { amountOf, createAccount, idOf } from 'test/support/finances'

/** The first of the month, some months ago: it exists in every month. */
const firstOfMonth = (monthsAgo: number): string => {
  const day: Date = today()

  return toDayString(new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() - monthsAgo, 1)))
}

describe('Purchases in installments 💳', (): void => {
  let client: Client
  let card: number
  let idUser: number

  const buy = async (changes: object = {}): Promise<answer> => await client.send('post', '/installmentPlan', {
    idAccount: card,
    idCategory: await idOf('category', 'Food'),
    idTransactionType: await idOf('transactionType', 'required'),
    description: 'Refrigerador',
    totalAmount: 1000,
    months: 3,
    purchaseDate: firstOfMonth(0),
    paidBefore: 0,
    ...changes
  })
  const transactions = async (): Promise<any[]> => (await client.send('get', '/transaction')).data

  beforeEach(async (): Promise<void> => {
    await resetLimits()
    const session = await signedIn()
    client = session.client
    idUser = session.user.id
    card = (await createAccount(idUser, 'Credit', 200)).id
  })

  it('should owe the whole purchase and register one installment a month', async (): Promise<void> => {
    const { status, data } = await buy({ purchaseDate: firstOfMonth(1) })

    expect(status).to.equal(201)
    expect(data).to.include({ chargedCount: 2, remainingAmount: 333.34 })
    expect(await amountOf(card)).to.equal(1200)
    expect((await transactions()).map(({ amount, installment }: any) => ({ amount, number: installment.number }))).to.have.deep.members([{ amount: 333.33, number: 1 }, { amount: 333.33, number: 2 }])
  })

  it('should finish with the exact amount', async (): Promise<void> => {
    const { data } = await buy({ purchaseDate: firstOfMonth(5) })

    expect(data).to.include({ chargedCount: 3, remainingAmount: 0, nextChargeDate: null })
    expect((await transactions()).reduce((total: number, { amount }: any) => total + Math.round(amount * 100), 0)).to.equal(100000)
  })

  it('should only owe what is left of a purchase that was already being paid', async (): Promise<void> => {
    const { data } = await buy({ totalAmount: 1200, months: 12, purchaseDate: firstOfMonth(4), paidBefore: 4 })

    expect(data).to.include({ chargedCount: 5, remainingAmount: 700 })
    expect(await amountOf(card)).to.equal(200 + 800)
    expect(await transactions()).to.have.length(1)
  })

  it('should leave everything as it was when it is deleted', async (): Promise<void> => {
    const { data: { id } } = await buy({ purchaseDate: firstOfMonth(1) })
    const [payment] = await transactions()

    expect((await client.send('delete', `/transaction/${String(payment.id)}`)).status).to.equal(409)
    expect((await client.send('delete', `/installmentPlan/${String(id)}`)).status).to.be.oneOf([200, 204])
    expect(await amountOf(card)).to.equal(200)
    expect(await transactions()).to.have.length(0)
  })

  it('should need a credit card, an expense and an owner', async (): Promise<void> => {
    const { client: other } = await signedIn()
    const { data: { id } } = await buy()

    expect((await buy({ idAccount: (await createAccount(idUser, 'Debit', 100)).id })).status).to.equal(400)
    expect((await buy({ idCategory: await idOf('category', 'Salary') })).status).to.equal(400)
    expect((await buy({ paidBefore: 3 })).status).to.equal(400)
    expect((await other.send('delete', `/installmentPlan/${String(id)}`)).status).to.be.oneOf([403, 404])
    expect((await other.send('get', '/installmentPlan')).data).to.deep.equal([])
  })
})
