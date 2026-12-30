// -Library and tool imports
import { expect } from 'chai'

// -DTO's import
import { statementLineDTO } from '@application/dtos/TransactionPF/importTransactions.dto'

// -Utility's import
import { addDays, toDayString, today } from '@shared/utils/schedule/schedule'

// -Support's imports
import { answer, Client, resetLimits, signedIn } from 'test/support/client'
import { amountOf, createAccount, idOf } from 'test/support/finances'

/** A pixel, enough to be an image. */
const IMAGE: string = 'data:image/png;base64,iVBORw0KGgo='

const day = (daysAgo: number): string => toDayString(addDays(today(), -daysAgo))

describe('Bank statements and receipts 🧾', (): void => {
  let client: Client
  let account: number
  let cash: number
  let food: number
  let salary: number
  let idTransactionType: number

  const preview = async (lines: statementLineDTO[]): Promise<answer> => await client.send('post', '/transaction/import/preview', { idAccount: account, lines })
  const bring = async (lines: object[], movesBalance: boolean = true): Promise<answer> => await client.send('post', '/transaction/import', { idAccount: account, idTransactionType, movesBalance, lines })
  const register = async (idCategory: number, amount: number, daysAgo: number, description: string): Promise<answer> => await client.send('post', '/transaction', {
    idAccount: account, idCategory, amount, idTransactionType, transactionDate: `${day(daysAgo)}T18:00:00.000Z`, thirdParties: false, description
  })

  beforeEach(async (): Promise<void> => {
    await resetLimits()
    const { client: signed, user } = await signedIn()
    client = signed
    account = (await createAccount(user.id, 'Debit', 5000)).id
    cash = (await createAccount(user.id, 'cash', 100)).id
    food = await idOf('category', 'Food')
    salary = await idOf('category', 'Salary')
    idTransactionType = await idOf('transactionType', 'required')
  })

  it('should recognize what the account already has, once each', async (): Promise<void> => {
    await register(food, 45, 5, 'Café')
    await client.send('post', '/transfer', { idFromAccount: account, idToAccount: cash, amount: 300, transferDate: `${day(3)}T18:00:00.000Z`, description: '' })

    const { data } = await preview([
      { day: day(4), amount: -45, description: 'CAFE CENTRO' },
      { day: day(4), amount: -45, description: 'CAFE CENTRO' },
      { day: day(5), amount: 45, description: 'DEVOLUCION' },
      { day: day(1), amount: -45, description: 'CAFE CENTRO' },
      { day: day(3), amount: -300, description: 'RETIRO CAJERO' }
    ])
    expect(data.map(({ isDuplicate }: any) => isDuplicate)).to.deep.equal([true, false, false, false, true])
  })

  it('should suggest the category given before to the same description', async (): Promise<void> => {
    await register(food, 80, 20, 'Oxxo Reforma 1234')
    await register(salary, 900, 20, 'Pago nómina quincena')

    const { data } = await preview([
      { day: day(2), amount: -10, description: 'OXXO REFORMA 9981' },
      { day: day(2), amount: 950, description: 'PAGO NOMINA 0042' },
      { day: day(2), amount: -20, description: 'PAGO NOMINA 0042' },
      { day: day(2), amount: -20, description: '0001 22' }
    ])
    expect(data.map(({ idCategory }: any) => idCategory)).to.deep.equal([food, salary, null, null])
  })

  it('should remember the concept given to the same text of the bank', async (): Promise<void> => {
    await bring([{ day: day(20), amount: 80, description: 'REST TAQ 0231', concept: ' Tacos ', idCategory: food }])

    const { data } = await preview([{ day: day(2), amount: -95, description: 'REST TAQ 0588' }, { day: day(2), amount: -10, description: 'OTRA COSA' }])
    expect(data.map(({ concept }: any) => concept)).to.deep.equal(['Tacos', ''])
  })

  it('should register the lines and move the balance only when it is asked to', async (): Promise<void> => {
    const lines = [{ day: day(2), amount: 100.1, description: 'Uno', idCategory: food }, { day: day(1), amount: 500, description: 'Dos', idCategory: salary }]

    expect((await bring(lines, false)).data).to.equal(2)
    expect(await amountOf(account)).to.equal(5000)
    expect((await bring(lines)).status).to.equal(201)
    expect(await amountOf(account)).to.equal(5399.9)
    expect((await client.send('get', '/transaction')).data).to.have.length(4)
  })

  it('should bring a whole statement, or none of it', async (): Promise<void> => {
    const line = { day: day(1), amount: 1, description: 'Línea', idCategory: food }

    expect((await bring([...Array(449).fill(line), { ...line, idCategory: 999999 }])).status).to.be.oneOf([400, 404])
    expect((await client.send('get', '/transaction')).data).to.have.length(0)
    expect((await bring(Array(450).fill(line))).data).to.equal(450)
    expect(await amountOf(account)).to.equal(4550)
    expect((await bring(Array(501).fill(line))).status).to.equal(400)
    expect((await bring([{ ...line, day: day(-1) }])).status).to.equal(400)
  })

  it('should keep the photo of a receipt, only for its owner', async (): Promise<void> => {
    const { client: other } = await signedIn()
    const { data: { id } } = await register(food, 45, 1, 'Café')
    const path: string = `/transaction/${String(id)}/receipt`

    expect((await client.send('get', path)).status).to.equal(404)
    expect((await client.send('put', path, { image: IMAGE })).status).to.equal(200)
    expect((await client.send('get', path)).data).to.equal(IMAGE)
    expect((await client.send('get', '/transaction')).data[0].hasReceipt).to.equal(true)
    for (const method of ['get', 'delete'] as const) expect((await other.send(method, path)).status).to.be.oneOf([403, 404])
    expect((await client.send('put', path, { image: 'data:image/svg+xml;base64,PHN2Zz4=' })).status).to.equal(400)
    expect((await client.send('put', path, { image: `data:image/jpeg;base64,${'A'.repeat(600000)}` })).status).to.equal(200)

    expect((await client.send('delete', `/transaction/${String(id)}`)).status).to.be.oneOf([200, 204])
    expect((await client.send('get', path)).status).to.equal(404)
  })
})
