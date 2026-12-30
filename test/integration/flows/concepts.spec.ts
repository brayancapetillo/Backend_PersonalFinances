// -Library and tool imports
import { expect } from 'chai'

// -DTO's import
import { transactionListItemDTO } from '@application/dtos/TransactionPF/transactionList.dto'

// -Support's imports
import { answer, Client, resetLimits, signedIn } from 'test/support/client'
import { amountOf, createAccount, idOf } from 'test/support/finances'

describe('Concepts of the movements 🌮', (): void => {
  let client: Client
  let account: number
  let food: number
  let clothing: number
  let idTransactionType: number

  const register = async (concept: string | undefined, idCategory: number = food, as: Client = client, idAccount: number = account): Promise<answer> => await as.send('post', '/transaction', {
    idAccount, idCategory, idTransactionType, amount: 100, transactionDate: new Date().toISOString(), thirdParties: false, concept, description: 'con Juan'
  })
  const conceptsOf = async (idCategory: number, as: Client = client): Promise<string[]> => (await as.send('get', '/transaction')).data
    .filter((item: transactionListItemDTO) => item.idCategory === idCategory).map((item: transactionListItemDTO) => item.concept).sort()

  beforeEach(async (): Promise<void> => {
    await resetLimits()
    const { client: signed, user } = await signedIn()
    client = signed
    account = (await createAccount(user.id, 'Debit', 5000)).id
    food = await idOf('category', 'Food')
    clothing = await idOf('category', 'Clothing')
    idTransactionType = await idOf('transactionType', 'required')
  })

  it('should keep the concept apart from the note, and let it be missing', async (): Promise<void> => {
    const { data: { id } } = await register('  Tacos   al pastor ')
    expect((await register(undefined)).status).to.equal(201)

    const { data } = await client.send('get', '/transaction')
    expect(data.map((item: transactionListItemDTO) => [item.concept, item.description])).to.deep.include.members([['Tacos al pastor', 'con Juan'], ['', 'con Juan']])

    const changes = { idAccount: account, idCategory: food, idTransactionType, amount: 80, transactionDate: new Date().toISOString(), thirdParties: false, concept: 'Tortas', description: '' }
    expect((await client.send('put', `/transaction/${String(id)}`, changes)).status).to.equal(200)
    expect(await conceptsOf(food)).to.deep.equal(['', 'Tortas'])
    expect((await register('x'.repeat(101))).status).to.equal(400)
  })

  it('should join the concepts of one category under one name, without moving money', async (): Promise<void> => {
    for (const concept of ['Taco', 'tacos', 'TÁCOS ', 'Pizza', '']) await register(concept)
    await register('Taco', clothing)
    const balance: number = await amountOf(account)

    const { status, data } = await client.send('put', '/transaction/concept', { idCategory: food, concepts: ['taco'], concept: ' Tacos ' })
    expect(status).to.equal(200)
    expect(data).to.equal(3)
    expect(await conceptsOf(food)).to.deep.equal(['', 'Pizza', 'Tacos', 'Tacos', 'Tacos'])
    expect(await conceptsOf(clothing)).to.deep.equal(['Taco'])
    expect(await amountOf(account)).to.equal(balance)
  })

  it('should offer each concept once in its category, the most used first', async (): Promise<void> => {
    for (const concept of ['Pizza', 'tacos', 'Tacos', 'Tacos', '']) await register(concept)
    await register('Tacos', clothing)

    const { data } = await client.send('get', '/transaction/concept')
    expect(data.map(({ idCategory, concept, uses }: any) => [idCategory, concept, uses])).to.have.deep.members([[food, 'Tacos', 3], [food, 'Pizza', 1], [clothing, 'Tacos', 1]])
    expect(data[0]).to.include({ idCategory: food, concept: 'Tacos' })
    expect((await (await signedIn()).client.send('get', '/transaction/concept')).data).to.deep.equal([])
  })

  it('should never touch the concepts of somebody else', async (): Promise<void> => {
    const { client: other, user } = await signedIn()
    const theirs: number = (await createAccount(user.id, 'Debit', 5000)).id
    await register('Taco', food, other, theirs)

    expect((await client.send('put', '/transaction/concept', { idCategory: food, concepts: ['Taco'], concept: 'Tacos' })).status).to.equal(404)
    expect(await conceptsOf(food, other)).to.deep.equal(['Taco'])
  })

  it('should refuse a concept without a name', async (): Promise<void> => {
    expect((await client.send('put', '/transaction/concept', { idCategory: food, concepts: ['Taco'], concept: '  ' })).status).to.equal(400)
    expect((await client.send('put', '/transaction/concept', { idCategory: food, concepts: [], concept: 'Tacos' })).status).to.equal(400)
  })

  it('should rename the scheduled movements too, so the old name does not come back', async (): Promise<void> => {
    const tomorrow: string = new Date(Date.now() + 86400000 * 2).toISOString().slice(0, 10)
    const job = await client.send('post', '/scheduledJob', {
      idAccount: account, idCategory: food, idTransactionType, name: 'Despensa', amount: 500, frequency: 'monthly', dayOfMonth: 1, advanceWeekend: false, startDate: tomorrow
    })
    expect(job.status).to.equal(201)
    await register('Despensa')

    await client.send('put', '/transaction/concept', { idCategory: food, concepts: ['Despensa'], concept: 'Súper' })
    expect((await client.send('get', '/scheduledJob')).data.map(({ name }: any) => name)).to.deep.equal(['Súper'])
  })
})
