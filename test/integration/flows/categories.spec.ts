// -Library and tool imports
import { expect } from 'chai'

// -Prisma client's import
import prisma from '@infrastructure/database/prisma/prismaClient'

// -Support's imports
import { answer, Client, resetLimits, signedIn } from 'test/support/client'
import { createAccount, idOf } from 'test/support/finances'

describe('Categories of the user 🏷️', (): void => {
  let client: Client
  let account: number
  let expense: number
  let income: number

  const create = async (name: string, from: Client = client, idCategoryType: number = expense): Promise<answer> => await from.send('post', '/category', { name, idCategoryType })
  const namesOf = async (from: Client): Promise<string[]> => (await from.send('get', '/category')).data.map(({ name }: { name: string }) => name)

  beforeEach(async (): Promise<void> => {
    await resetLimits()
    const session = await signedIn()
    client = session.client
    account = (await createAccount(session.user.id, 'Debit', 5000)).id
    const types = await prisma.categoryType.findMany()
    income = types.find(({ name }) => name === 'Income')?.id as number
    expense = types.find(({ name }) => name === 'Pets')?.id as number
  })

  it('should return the types, not the categories', async (): Promise<void> => {
    expect((await client.send('get', '/categoryType')).data.map(({ name }: { name: string }) => name)).to.include('Pets').and.not.include('Food')
  })

  it('should show them only to their owner, next to the shared ones', async (): Promise<void> => {
    const { client: other } = await signedIn()
    expect((await create('Mascotas')).status).to.equal(201)

    expect(await namesOf(client)).to.include.members(['Food', 'Mascotas'])
    expect(await namesOf(other)).to.include('Food').and.not.include('Mascotas')
  })

  it('should not repeat a name, unless it belongs to somebody else', async (): Promise<void> => {
    const { client: other } = await signedIn()
    await create('Mascotas')

    expect((await create('mascotas')).status).to.equal(409)
    expect((await create('Mascotas', other)).status).to.equal(201)
  })

  it('should not let anybody use, change or delete the ones of somebody else', async (): Promise<void> => {
    const { client: other, user } = await signedIn()
    const { data: { id } } = await create('Mascotas')
    const movement = {
      idAccount: (await createAccount(user.id, 'Debit', 100)).id,
      idCategory: id,
      amount: 10,
      idTransactionType: await idOf('transactionType', 'required'),
      transactionDate: new Date().toISOString(),
      thirdParties: false,
      description: ''
    }

    expect((await other.send('put', `/category/${String(id)}`, { name: 'Mía', idCategoryType: expense })).status).to.be.oneOf([403, 404])
    expect((await other.send('delete', `/category/${String(id)}`)).status).to.be.oneOf([403, 404])
    expect((await other.send('post', '/transaction', movement)).status).to.be.oneOf([403, 404])
    expect((await client.send('delete', `/category/${await idOf('category', 'Food')}`)).status).to.be.oneOf([403, 404])
  })

  it('should keep the ones in use, and their side', async (): Promise<void> => {
    const { data: { id } } = await create('Mascotas')
    await client.send('post', '/transaction', {
      idAccount: account, idCategory: id, amount: 10, idTransactionType: await idOf('transactionType', 'required'), transactionDate: new Date().toISOString(), thirdParties: false, description: ''
    })

    expect((await client.send('put', `/category/${String(id)}`, { name: 'Perros', idCategoryType: income })).status).to.equal(409)
    expect((await client.send('put', `/category/${String(id)}`, { name: 'Perros', idCategoryType: expense })).status).to.equal(200)
    expect((await client.send('delete', `/category/${String(id)}`)).message).to.equal('the category is in use')

    const { data: { id: unused } } = await create('Plantas')
    expect((await client.send('delete', `/category/${String(unused)}`)).status).to.be.oneOf([200, 204])
  })
})
