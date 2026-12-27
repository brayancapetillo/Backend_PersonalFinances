// -Library and tool imports
import { expect } from 'chai'
import sinon from 'sinon'

// -DTO's import
import { createTransferDTO } from '@application/dtos/transfer/transfer.dto'

// -Service's and use case's imports
import { MovementAccess } from '@application/services/movement/movementAccess'
import { CreateTransferUseCase } from '@application/use-cases/transfer/createTransferUseCase'
import { DeleteTransferUseCase } from '@application/use-cases/transfer/deleteTransferUseCase'

// -Entity's imports
import { Account } from '@domain/entities/account.entity'
import { Transfer } from '@domain/entities/transfer.entity'

// -Repository's imports
import { AccountPrismaRepository } from '@infrastructure/repositories/prisma/account/accountPrismaRepository'
import { CategoryPrismaRepository } from '@infrastructure/repositories/prisma/category/categoryPrismaRepository'
import { TransactionTypePrismaRepository } from '@infrastructure/repositories/prisma/transactionType/transactionTypePrismaRepository'
import { TransferPrismaRepository } from '@infrastructure/repositories/prisma/transfer/transferPrismaRepository'

// -Utility's import
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'

// -Mocks imports
import { accountMock, accountTwoMock } from 'test/mocks/account/accountMock'

const OWNER: number = accountMock.idUser

const card: Account = { ...accountTwoMock, accountType: { id: 2, name: 'Credit' } }
const foreign: Account = { ...accountTwoMock, idUser: OWNER + 1 }

const values: createTransferDTO = {
  idFromAccount: accountMock.id,
  idToAccount: accountTwoMock.id,
  amount: 300,
  transferDate: new Date('2026-12-20T18:00:00.000Z'),
  description: ''
}

const transferTo = (account: Account): Transfer => new Transfer(7, accountMock.id, account.id, 300, values.transferDate, '', new Date(), accountMock, account)

const statusOf = async (action: Promise<unknown>): Promise<number | undefined> => await action.then(() => undefined, (error) => error.status)

describe('transfers use cases', (): void => {
  let repository: sinon.SinonStubbedInstance<TransferPrismaRepository>
  let accounts: sinon.SinonStubbedInstance<AccountPrismaRepository>
  let createTransfer: CreateTransferUseCase

  beforeEach((): void => {
    repository = sinon.createStubInstance(TransferPrismaRepository)
    accounts = sinon.createStubInstance(AccountPrismaRepository)
    accounts.findById.withArgs(accountMock.id).resolves(accountMock)
    accounts.findById.withArgs(accountTwoMock.id).resolves(accountTwoMock)

    const access = new MovementAccess(
      accounts,
      sinon.createStubInstance(CategoryPrismaRepository),
      sinon.createStubInstance(TransactionTypePrismaRepository)
    )
    createTransfer = new CreateTransferUseCase(repository, access)
  })

  afterEach((): void => sinon.restore())

  it('should tell a payment of a card from the rest', async (): Promise<void> => {
    repository.create.onFirstCall().resolves(transferTo(card))
    repository.create.onSecondCall().resolves(transferTo(accountTwoMock))

    expect((await createTransfer.execute(values, OWNER)).isCardPayment).to.equal(true)
    expect((await createTransfer.execute(values, OWNER)).isCardPayment).to.equal(false)
  })

  it('should not move money from an account to itself', async (): Promise<void> => {
    expect(await statusOf(createTransfer.execute({ ...values, idToAccount: accountMock.id }, OWNER))).to.equal(clientErrorStatusCodes.BAD_REQUEST)
    expect(repository.create.called).to.equal(false)
  })

  it('should not move money to or from the account of somebody else', async (): Promise<void> => {
    accounts.findById.withArgs(accountTwoMock.id).resolves(foreign)

    expect(await statusOf(createTransfer.execute(values, OWNER))).to.equal(clientErrorStatusCodes.FORBIDDEN)
    expect(await statusOf(createTransfer.execute({ ...values, idFromAccount: foreign.id, idToAccount: accountMock.id }, OWNER))).to.equal(clientErrorStatusCodes.FORBIDDEN)
    expect(repository.create.called).to.equal(false)
  })

  it('should delete only the transfers of the caller', async (): Promise<void> => {
    repository.findById.resolves(transferTo(accountTwoMock))
    repository.delete.resolves(true)

    expect(await statusOf(new DeleteTransferUseCase(repository).execute(7, OWNER + 1))).to.equal(clientErrorStatusCodes.FORBIDDEN)
    expect(repository.delete.called).to.equal(false)
    expect(await statusOf(new DeleteTransferUseCase(repository).execute(7, OWNER))).to.equal(undefined)
  })
})
