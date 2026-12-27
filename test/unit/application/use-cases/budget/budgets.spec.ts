// -Library and tool imports
import { expect } from 'chai'
import sinon from 'sinon'

// -Use case's imports
import { CreateBudgetUseCase } from '@application/use-cases/budget/createBudgetUseCase'
import { DeleteBudgetUseCase } from '@application/use-cases/budget/deleteBudgetUseCase'
import { GetBudgetOverviewUseCase } from '@application/use-cases/budget/getBudgetOverviewUseCase'
import { UpdateBudgetUseCase } from '@application/use-cases/budget/updateBudgetUseCase'

// -Entity's imports
import { Budget } from '@domain/entities/budget.entity'
import { Category } from '@domain/entities/category.entity'

// -Repository's imports
import { BudgetPrismaRepository } from '@infrastructure/repositories/prisma/budget/budgetPrismaRepository'
import { CategoryPrismaRepository } from '@infrastructure/repositories/prisma/category/categoryPrismaRepository'
import { TransactionPFPrismaRepository } from '@infrastructure/repositories/prisma/transactionPF/transactionPFPrismaRepository'

// -Support's import
import { resultOf } from 'test/support/resultOf'

const OWNER: number = 1
const from: Date = new Date(2026, 11, 1)
const to: Date = new Date(2026, 11, 31)

const category = (id: number, name: string, type: string): Category => ({ id, name, idCategoryType: id, categoryType: { id, name: type } }) as unknown as Category
const food: Category = category(1, 'Food', 'Variable Expenses')
const clothing: Category = category(2, 'Clothing', 'Variable Expenses')
const salary: Category = category(3, 'Salary', 'Income')
const budget: Budget = new Budget(7, OWNER, food.id, 1000, from, to, new Date(), food)

describe('budget use cases', (): void => {
  let budgets: sinon.SinonStubbedInstance<BudgetPrismaRepository>
  let categories: sinon.SinonStubbedInstance<CategoryPrismaRepository>

  beforeEach((): void => {
    budgets = sinon.createStubInstance(BudgetPrismaRepository)
    budgets.findById.resolves(null)
    budgets.findById.withArgs(budget.id).resolves(budget)
    budgets.findOverlapping.resolves(null)
    categories = sinon.createStubInstance(CategoryPrismaRepository)
    categories.getCategories.resolves([food, clothing, salary])
  })

  afterEach((): void => sinon.restore())

  it('should create a budget only for an expense, once for each period', async (): Promise<void> => {
    const useCase = new CreateBudgetUseCase(budgets, categories)
    const values = { idUser: OWNER, idCategory: food.id, amount: 1000, startDate: from, endDate: to }

    expect(await resultOf(useCase.execute(values))).to.equal('done')
    expect(await resultOf(useCase.execute({ ...values, startDate: to, endDate: from }))).to.equal('400 startDate must be before endDate')
    expect(await resultOf(useCase.execute({ ...values, idCategory: 99 }))).to.equal('404 category not found')
    expect(await resultOf(useCase.execute({ ...values, idCategory: salary.id }))).to.equal('400 an income category cannot be budgeted')

    budgets.findOverlapping.resolves(budget)
    expect(await resultOf(useCase.execute(values))).to.equal('409 category is already budgeted for that period')
    expect(budgets.create.callCount).to.equal(1)
  })

  it('should change and delete only the budgets of the user', async (): Promise<void> => {
    const [update, remove] = [new UpdateBudgetUseCase(budgets), new DeleteBudgetUseCase(budgets)]

    for (const action of [async (id: number, user: number) => await update.execute(id, user, { amount: 5 }), async (id: number, user: number) => await remove.execute(id, user)]) {
      expect(await resultOf(action(99, OWNER))).to.equal('404 budget not found')
      expect(await resultOf(action(budget.id, OWNER + 1))).to.equal('403 budget does not belong to the user')
      expect(await resultOf(action(budget.id, OWNER))).to.equal('done')
    }
  })

  it('should not find a budget in its own way when its dates change', async (): Promise<void> => {
    await new UpdateBudgetUseCase(budgets).execute(budget.id, OWNER, { endDate: to })

    expect(budgets.findOverlapping.firstCall.args).to.deep.equal([OWNER, food.id, from, to, budget.id])
  })

  it('should suggest the average of the last three months, or what was spent when there is no history', async (): Promise<void> => {
    const transactions = sinon.createStubInstance(TransactionPFPrismaRepository)
    budgets.findByUserInRange.resolves([budget])
    transactions.sumExpensesByCategory.onFirstCall().resolves([{ idCategory: food.id, total: 250.005 }, { idCategory: clothing.id, total: 400 }, { idCategory: 99, total: 900 }])
    transactions.sumExpensesByCategory.onSecondCall().resolves([{ idCategory: clothing.id, total: 1000 }])

    const overview = await new GetBudgetOverviewUseCase(budgets, transactions, categories).execute(OWNER, from, to)

    expect(overview.budgets[0]).to.include({ categoryName: 'Food', amount: 1000, spent: 250.01 })
    expect(overview.unbudgeted).to.deep.equal([
      { idCategory: 99, categoryName: '—', isOwnCategory: false, idCategoryType: 0, spent: 900, suggested: 900 },
      { idCategory: clothing.id, categoryName: 'Clothing', isOwnCategory: false, idCategoryType: clothing.idCategoryType, spent: 400, suggested: 333.33 }
    ])
    expect(transactions.sumExpensesByCategory.secondCall.args).to.deep.equal([OWNER, new Date(2026, 8, 1), from])
  })
})
