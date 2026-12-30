// -Library and tool imports
import { expect } from 'chai'
import sinon from 'sinon'

// -DTO's import
import { createTransactionPFDTO } from '@application/dtos/TransactionPF/createTransactionPF.dto'

// -Service's and use case's imports
import { MovementAccess } from '@application/services/movement/movementAccess'
import { CreateTransactionPFUseCase } from '@application/use-cases/TransactionPF/createcreateTransactionPFUseCase'
import { DeleteTransactionPFUseCase } from '@application/use-cases/TransactionPF/deleteTransactionPFUseCase'
import { UpdateTransactionPFUseCase } from '@application/use-cases/TransactionPF/updateTransactionPFUseCase'

// -Entity's imports
import { Category } from '@domain/entities/category.entity'
import { TransactionPF } from '@domain/entities/transactionPF.entity'

// -Repository's imports
import { AccountPrismaRepository } from '@infrastructure/repositories/prisma/account/accountPrismaRepository'
import { CategoryPrismaRepository } from '@infrastructure/repositories/prisma/category/categoryPrismaRepository'
import { TransactionPFPrismaRepository } from '@infrastructure/repositories/prisma/transactionPF/transactionPFPrismaRepository'
import { TransactionTypePrismaRepository } from '@infrastructure/repositories/prisma/transactionType/transactionTypePrismaRepository'

// -Utility's import
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'

// -Mocks imports
import { accountMock } from 'test/mocks/account/accountMock'

const OWNER: number = accountMock.idUser
const STRANGER: number = OWNER + 1

const values: createTransactionPFDTO = {
  idCategory: 1,
  idAccount: accountMock.id,
  amount: 100,
  transactionDate: new Date('2026-12-20T18:00:00.000Z'),
  idTransactionType: 1,
  thirdParties: false,
  concept: 'Rent',
  description: ''
}

const stored: TransactionPF = new TransactionPF(5, 1, accountMock.id, 100, values.transactionDate, 1, false, 'Rent', new Date(), undefined, accountMock)

const statusOf = async (action: Promise<unknown>): Promise<number | undefined> => await action.then(() => undefined, (error) => error.status)

describe('transactions use cases', (): void => {
  let repository: sinon.SinonStubbedInstance<TransactionPFPrismaRepository>
  let access: MovementAccess

  beforeEach((): void => {
    repository = sinon.createStubInstance(TransactionPFPrismaRepository)
    const accounts = sinon.createStubInstance(AccountPrismaRepository)
    const categories = sinon.createStubInstance(CategoryPrismaRepository)
    const types = sinon.createStubInstance(TransactionTypePrismaRepository)

    accounts.findById.resolves(accountMock)
    categories.getCategories.resolves([{ id: 1, name: 'Rent', idCategoryType: 6 } as unknown as Category])
    types.getTransactionsType.resolves([{ id: 1, name: 'required' }])
    repository.findById.resolves(stored)
    repository.create.resolves(stored)
    repository.update.resolves(stored)
    repository.delete.resolves(true)

    access = new MovementAccess(accounts, categories, types)
  })

  afterEach((): void => sinon.restore())

  it('should not register a transaction in the account of somebody else', async (): Promise<void> => {
    expect(await statusOf(new CreateTransactionPFUseCase(repository, access).execute(values, STRANGER))).to.equal(clientErrorStatusCodes.FORBIDDEN)
    expect(repository.create.called).to.equal(false)
  })

  it('should not register a transaction with a category that does not exist', async (): Promise<void> => {
    const action = new CreateTransactionPFUseCase(repository, access).execute({ ...values, idCategory: 99 }, OWNER)

    expect(await statusOf(action)).to.equal(clientErrorStatusCodes.NOT_FOUND)
  })

  it('should edit and delete only what belongs to the caller', async (): Promise<void> => {
    expect(await statusOf(new UpdateTransactionPFUseCase(repository, access).execute(5, values, STRANGER))).to.equal(clientErrorStatusCodes.FORBIDDEN)
    expect(await statusOf(new DeleteTransactionPFUseCase(repository).execute(5, STRANGER))).to.equal(clientErrorStatusCodes.FORBIDDEN)
    expect(repository.update.called || repository.delete.called).to.equal(false)

    expect(await new UpdateTransactionPFUseCase(repository, access).execute(5, values, OWNER)).to.equal(stored)
    expect(await statusOf(new DeleteTransactionPFUseCase(repository).execute(5, OWNER))).to.equal(undefined)
  })

  it('should say so when another request changed it first', async (): Promise<void> => {
    repository.update.resolves(null)
    repository.delete.resolves(false)

    expect(await statusOf(new UpdateTransactionPFUseCase(repository, access).execute(5, values, OWNER))).to.equal(clientErrorStatusCodes.CONFLICT)
    expect(await statusOf(new DeleteTransactionPFUseCase(repository).execute(5, OWNER))).to.equal(clientErrorStatusCodes.CONFLICT)
  })
})
