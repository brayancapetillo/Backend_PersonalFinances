// -Library and tool imports
import { expect } from 'chai'
import sinon from 'sinon'

// -Use case's import
import { GetSummaryUseCase } from '@application/use-cases/summary/getSummaryUseCase'

// -Entity's import
import { TransactionPF } from '@domain/entities/transactionPF.entity'

// -Repository's import
import { TransactionPFPrismaRepository } from '@infrastructure/repositories/prisma/transactionPF/transactionPFPrismaRepository'

const from: Date = new Date(2026, 0, 1)
const to: Date = new Date(2026, 0, 31, 23, 59, 59, 999)

const movement = (transactionDate: Date, amount: number, idCategory: number, name: string, type: string): TransactionPF =>
  ({ transactionDate, amount, idCategory, category: { id: idCategory, name, idCategoryType: type === 'Income' ? 1 : 3, categoryType: { name: type } } }) as unknown as TransactionPF

describe('getSummary use case', (): void => {
  let transactions: sinon.SinonStubbedInstance<TransactionPFPrismaRepository>

  beforeEach((): void => { transactions = sinon.createStubInstance(TransactionPFPrismaRepository) })
  afterEach((): void => sinon.restore())

  it('should compare the month with the one before, also across the year', async (): Promise<void> => {
    transactions.findByUser.resolves([
      movement(new Date(2025, 11, 31, 23, 59), 500, 1, 'Salary', 'Income'),
      movement(new Date(2025, 11, 1), 80, 2, 'Food', 'Variable Expenses'),
      movement(from, 1000, 1, 'Salary', 'Income'),
      movement(new Date(2026, 0, 10), 0.1, 2, 'Food', 'Variable Expenses'),
      movement(new Date(2026, 0, 11), 0.2, 2, 'Food', 'Variable Expenses'),
      movement(to, 300, 3, 'Rent', 'Fixed Expenses')
    ])

    const { totals, byCategory, flow } = await new GetSummaryUseCase(transactions).execute(1, from, to)

    expect(totals).to.deep.equal({ income: 1000, expense: 300.3, net: 699.7, previousIncome: 500, previousExpense: 80 })
    expect(byCategory).to.deep.equal([{ idCategory: 3, name: 'Rent', isOwnCategory: false, idCategoryType: 3, amount: 300 }, { idCategory: 2, name: 'Food', isOwnCategory: false, idCategoryType: 3, amount: 0.3 }])
    expect(flow.map(({ month }) => month)).to.deep.equal(['2025-08', '2025-09', '2025-10', '2025-11', '2025-12', '2026-01'])
    expect(flow.slice(-2)).to.deep.equal([{ month: '2025-12', income: 500, expense: 80 }, { month: '2026-01', income: 1000, expense: 300.3 }])
  })

  it('should show every month as empty when there is nothing', async (): Promise<void> => {
    transactions.findByUser.resolves([])
    const { totals, byCategory, flow } = await new GetSummaryUseCase(transactions).execute(1, from, to)

    expect(totals.net).to.equal(0)
    expect(byCategory).to.deep.equal([])
    expect(flow.length).to.equal(6)
  })
})
