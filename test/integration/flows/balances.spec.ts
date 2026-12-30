// -Library and tool imports
import { expect } from 'chai'

// -Use case's and repository's imports
import { RunDueJobsUseCase } from '@application/use-cases/scheduledJob/runDueJobsUseCase'
import { ScheduledJobPrismaRepository } from '@infrastructure/repositories/prisma/scheduledJob/scheduledJobPrismaRepository'

// -Prisma client's import
import prisma from '@infrastructure/database/prisma/prismaClient'

// -Support's imports
import { answer, Client, resetLimits, signedIn } from 'test/support/client'
import { amountOf, createAccount, idOf } from 'test/support/finances'

describe('Balances 💰', (): void => {
  let client: Client
  let debit: number
  let card: number
  let expense: { idAccount: number, idCategory: number, idTransactionType: number, amount: number, transactionDate: string, thirdParties: boolean, description: string }
  let salary: number

  const amounts = async (): Promise<number[]> => [await amountOf(debit), await amountOf(card)]

  beforeEach(async (): Promise<void> => {
    await resetLimits()
    const session = await signedIn()
    client = session.client
    debit = (await createAccount(session.user.id, 'Debit', 1000)).id
    card = (await createAccount(session.user.id, 'Credit', 500)).id
    salary = await idOf('category', 'Salary')
    expense = {
      idAccount: debit,
      idCategory: await idOf('category', 'Food'),
      idTransactionType: await idOf('transactionType', 'required'),
      amount: 100.1,
      transactionDate: new Date().toISOString(),
      thirdParties: false,
      description: 'Despensa'
    }
  })

  it('should follow a transaction from the moment it is registered until it is deleted', async (): Promise<void> => {
    const { status, data } = await client.send('post', '/transaction', expense)
    expect(status).to.equal(201)
    expect(await amounts()).to.deep.equal([899.9, 500])

    await client.send('put', `/transaction/${String(data.id)}`, { ...expense, amount: 150 })
    expect(await amounts()).to.deep.equal([850, 500])

    await client.send('put', `/transaction/${String(data.id)}`, { ...expense, amount: 150, idAccount: card })
    expect(await amounts()).to.deep.equal([1000, 650])

    await client.send('put', `/transaction/${String(data.id)}`, { ...expense, amount: 150, idCategory: salary })
    expect(await amounts()).to.deep.equal([1150, 500])

    expect((await client.send('delete', `/transaction/${String(data.id)}`)).status).to.equal(204)
    expect((await client.send('delete', `/transaction/${String(data.id)}`)).status).to.equal(404)
    expect(await amounts()).to.deep.equal([1000, 500])
  })

  it('should not lose any of the movements registered at the same time', async (): Promise<void> => {
    const answers = await Promise.all(Array.from({ length: 8 }, async () => await client.send('post', '/transaction', { ...expense, amount: 10 })))

    expect(answers.map(({ status }) => status)).to.deep.equal(Array(8).fill(201))
    expect(await amountOf(debit)).to.equal(920)
  })

  it('should pay a card without counting it as an expense', async (): Promise<void> => {
    const transfer = { idFromAccount: debit, idToAccount: card, amount: 300, transferDate: new Date().toISOString(), description: '' }
    const { data } = await client.send('post', '/transfer', transfer)
    expect(data.isCardPayment).to.equal(true)
    expect(await amounts()).to.deep.equal([700, 200])

    const now: Date = new Date()
    const from: string = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
    const to: string = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString()
    expect((await client.send('get', `/summary?from=${from}&to=${to}`)).data.totals).to.include({ income: 0, expense: 0 })

    await client.send('delete', `/transfer/${String(data.id)}`)
    expect(await amounts()).to.deep.equal([1000, 500])
  })

  it('should refuse what makes no sense and leave the balances alone', async (): Promise<void> => {
    const tomorrow: string = new Date(Date.now() + 3 * 86400000).toISOString()

    expect((await client.send('post', '/transaction', { ...expense, amount: 0 })).status).to.equal(400)
    expect((await client.send('post', '/transaction', { ...expense, transactionDate: tomorrow })).status).to.equal(400)
    expect((await client.send('post', '/transaction', { ...expense, idCategory: 999999 })).status).to.equal(404)
    expect((await client.send('post', '/transfer', { idFromAccount: debit, idToAccount: debit, amount: 1, transferDate: expense.transactionDate, description: '' })).status).to.equal(400)
    expect(await amounts()).to.deep.equal([1000, 500])
  })

  it('should open an empty account and a card that owes nothing', async (): Promise<void> => {
    const values = { name: 'Nueva', idBank: await idOf('bank', 'Banorte'), balance: 0 }
    const empty = await client.send('post', '/account', { ...values, idAccountType: await idOf('accountType', 'Debit'), accountNumber: '8888888888888881' })
    const unused = await client.send('post', '/account', { ...values, idAccountType: await idOf('accountType', 'Credit'), accountNumber: '8888888888888882', creditUsed: 0, creditLimit: 5000 })

    expect([empty.status, unused.status]).to.deep.equal([201, 201])
    expect((await client.send('put', `/account/${debit}`, { balance: -1 })).status).to.equal(400)
  })

  it('should open the cash and the vouchers without a number', async (): Promise<void> => {
    const open = async (type: 'cash' | 'voucher' | 'Debit', bank: string, accountNumber?: string): Promise<answer> => await client.send('post', '/account', {
      name: type, balance: 100, idBank: await idOf('bank', bank), idAccountType: await idOf('accountType', type), accountNumber
    })

    const opened: answer[] = [await open('cash', 'Efectivo', '8888888888888883'), await open('cash', 'Efectivo'), await open('voucher', 'Edenred'), await open('voucher', 'Sí Vale', '8888888888888884')]
    expect(opened.map(({ status, data }) => [status, data.accountNumber])).to.deep.equal([[201, null], [201, null], [201, null], [201, '8888888888888884']])
    expect((await open('Debit', 'Banorte')).status).to.equal(400)
  })

  it('should not write back an old balance when the account is renamed', async (): Promise<void> => {
    await client.send('post', '/transaction', expense)
    expect((await client.send('put', `/account/${debit}`, { name: 'Nómina' })).data.name).to.equal('Nómina')

    expect(await amountOf(debit)).to.equal(899.9)
  })

  it('should correct the line and the dates of a card, and keep its type', async (): Promise<void> => {
    const changes = { creditUsed: 800, creditLimit: 45000, cutOffDate: '2027-01-10T06:00:00.000Z', paymentDueDate: '2027-01-28T06:00:00.000Z' }
    const { status, data } = await client.send('put', `/account/${card}`, changes)

    expect(status).to.equal(200)
    expect(data).to.include({ ...changes, name: 'Credit' })
    expect((await client.send('put', `/account/${card}`, { idAccountType: await idOf('accountType', 'Debit') })).status).to.equal(422)
    expect(await amountOf(card)).to.equal(800)
  })

  it('should register each payday once, although the server was off or runs it twice', async (): Promise<void> => {
    const { data, status } = await client.send('post', '/scheduledJob', {
      idAccount: debit,
      idCategory: salary,
      idTransactionType: expense.idTransactionType,
      name: 'Nómina',
      amount: 11980,
      frequency: 'semimonthly',
      dayOfMonth: null,
      startDate: '2026-01-15',
      advanceWeekend: false
    })
    expect(status).to.equal(201)
    await prisma.scheduledJob.update({ where: { id: data.id }, data: { nextRunDate: new Date('2026-01-15T00:00:00.000Z') } })

    const run = async (day: string): Promise<number> => await new RunDueJobsUseCase(new ScheduledJobPrismaRepository(prisma)).execute(new Date(`${day}T00:00:00.000Z`))
    const registered: number[] = await Promise.all([run('2026-02-15'), run('2026-02-15')])

    expect(registered[0] + registered[1]).to.equal(3)
    expect(await amountOf(debit)).to.equal(1000 + 3 * 11980)
  })
})
