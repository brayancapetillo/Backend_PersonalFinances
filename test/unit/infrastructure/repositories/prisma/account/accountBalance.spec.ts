// -Library and tool imports
import { expect } from 'chai'
import sinon from 'sinon'

// -Prisma's import
import { Prisma } from '@prisma/client'

// -Function to test
import { applyToBalances, balanceChange, changeOf, undo } from '@infrastructure/repositories/prisma/account/accountBalance'

const change = (idAccount: number, delta: number): balanceChange => ({ idAccount, delta: new Prisma.Decimal(delta) })

const transactionOf = (categoryType: string): any => ({ idAccount: 1, amount: new Prisma.Decimal(100), category: { categoryType: { name: categoryType } } })

describe('account balance', (): void => {
  let account: { findUniqueOrThrow: sinon.SinonStub, update: sinon.SinonStub, updateMany: sinon.SinonStub }

  const apply = async (accountType: string, changes: balanceChange[]): Promise<any[]> => {
    account.findUniqueOrThrow.resolves({ accountType: { name: accountType } })
    await applyToBalances({ account } as unknown as Prisma.TransactionClient, changes)

    return account.update.args.map(([{ where, data }]) => [where.id, JSON.parse(JSON.stringify(data))])
  }

  beforeEach((): void => {
    account = { findUniqueOrThrow: sinon.stub(), update: sinon.stub().resolves(), updateMany: sinon.stub().resolves() }
  })

  it('should add an income and take away an expense', (): void => {
    expect(changeOf(transactionOf('Income')).delta.toNumber()).to.equal(100)
    expect(changeOf(transactionOf('Home')).delta.toNumber()).to.equal(-100)
    expect(undo(changeOf(transactionOf('Home'))).delta.toNumber()).to.equal(100)
  })

  it('should move the balance of a debit account', async (): Promise<void> => {
    expect(await apply('Debit', [change(1, -100)])).to.deep.equal([[1, { balance: { increment: '-100' } }]])
  })

  it('should raise what is owed when a credit card spends, even if it had nothing written', async (): Promise<void> => {
    expect(await apply('Credit', [change(2, -100)])).to.deep.equal([[2, { creditUsed: { decrement: '-100' } }]])
    expect(account.updateMany.firstCall.args[0]).to.deep.equal({ where: { id: 2, creditUsed: null }, data: { creditUsed: 0 } })
  })

  it('should join the changes of one account and skip it when they cancel out', async (): Promise<void> => {
    expect(await apply('Debit', [change(1, 100), change(1, -150)])).to.deep.equal([[1, { balance: { increment: '-50' } }]])

    account.update.resetHistory()
    expect(await apply('Debit', [change(1, 100), change(1, -100)])).to.deep.equal([])
  })

  it('should always go through the accounts in the same order', async (): Promise<void> => {
    expect((await apply('Debit', [change(9, -1), change(3, 1)])).map(([id]) => id)).to.deep.equal([3, 9])
  })
})
