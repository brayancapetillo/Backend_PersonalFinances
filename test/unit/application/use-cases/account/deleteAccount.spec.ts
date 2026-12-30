/* eslint-disable @typescript-eslint/no-unused-expressions */
// -Library and tool imports
import { expect } from 'chai'
import sinon from 'sinon'

// -Use Case and domain entity imports
import { DeleteAccountUseCase } from '@application/use-cases/account/DeleteAccountUseCase'
import { Account } from '@domain/entities/account.entity'

// -Repositories imports
import { AccountPrismaRepository } from '@infrastructure/repositories/prisma/account/accountPrismaRepository'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

// -Mocks imports
import { accountMock } from 'test/mocks/account/accountMock'

describe('deleteAccount use case', (): void => {
  let deleteAccountUseCase: DeleteAccountUseCase
  let accountPrismaRepositoryStub: sinon.SinonStubbedInstance<AccountPrismaRepository>

  /**
   * Mock instance of the 'Account' entity.
   *
   * @type {Account}
   */
  const accountInstance: Account = accountMock

  /**
   * Setup before each test case.
   */
  beforeEach((): void => {
    // Create a stub for the accountPrismaRepositoryStub
    accountPrismaRepositoryStub = sinon.createStubInstance(AccountPrismaRepository)

    // Instantiate the createAccountUseCase use case with the stubbed repository, stubbed accountPrismaRepositoryStub
    deleteAccountUseCase = new DeleteAccountUseCase(accountPrismaRepositoryStub)
  })

  /**
   * Restore original funcionality after each test case.
   */
  afterEach((): void => {
    sinon.restore()
  })

  /**
   * Test case for verifying a successful account delete.
   *
   * This test simulate the account repository interactions:
   * - Retrieves the account by its id.
   *
   * The test verifies that the account was deleted.
   *
   * @returns {Promise<void>}
   */
  it('should delete an account successfully', async (): Promise<void> => {
    accountPrismaRepositoryStub.findById.resolves(accountInstance)
    accountPrismaRepositoryStub.delete.resolves()

    await deleteAccountUseCase.execute(accountInstance.id, accountInstance.idUser)

    expect(accountPrismaRepositoryStub.findById.calledOnce).to.be.true
    expect(accountPrismaRepositoryStub.delete.calledOnce).to.be.true
  })

  it('should keep an account that has movements', async (): Promise<void> => {
    accountPrismaRepositoryStub.findById.resolves(accountInstance)
    accountPrismaRepositoryStub.hasMovements.resolves(true)

    const error: HttpError = await deleteAccountUseCase.execute(accountInstance.id, accountInstance.idUser).then(() => expect.fail('Expected error not thrown'), (reason: HttpError) => reason)

    expect(error.status).to.equal(clientErrorStatusCodes.CONFLICT)
    expect(accountPrismaRepositoryStub.delete.called).to.be.false
  })

  /**
   * Test case to ensure an error is thrown when an account is not found.
   *
   * This test simulates the scenario where the `findById` method of the account repository
   * returns `null` when searching for an account by its id. It verifies that an `HttpError`
   * with the status code `NOT_FOUND` is thrown, along with the message `'account not found'`.
   *
   * @throws {HttpError} - If the account is not found
   * @returns {Promise<void>}
   */
  it('should throw an error if the account is not found', async (): Promise<void> => {
    accountPrismaRepositoryStub.findById.resolves(null)

    try {
      await deleteAccountUseCase.execute(accountInstance.id, accountInstance.idUser)
      expect(accountPrismaRepositoryStub.findById.calledOnce).to.be.true
      expect.fail('Expected error not thrown')
    } catch (error: any) {
      expect(error).to.be.instanceOf(HttpError)
      expect((error as HttpError).status).to.be.equal(clientErrorStatusCodes.NOT_FOUND)
      expect((error as HttpError).message).to.be.equal('account not found')
    }
  })

  /**
   * Test case to ensure an account cannot be reached by a user who does not own it.
   *
   * It verifies that an `HttpError` with the status code `FORBIDDEN` is thrown when
   * the account belongs to somebody else.
   *
   * @returns {Promise<void>}
   */
  it('should throw an error if the account belongs to another user', async (): Promise<void> => {
    accountPrismaRepositoryStub.findById.resolves(accountInstance)

    try {
      await deleteAccountUseCase.execute(accountInstance.id, accountInstance.idUser + 1)
      expect.fail('Expected error not thrown')
    } catch (error: any) {
      expect(error).to.be.instanceOf(HttpError)
      expect((error as HttpError).status).to.be.equal(clientErrorStatusCodes.FORBIDDEN)
      expect((error as HttpError).message).to.be.equal('the account does not belong to the authenticated user')
      expect(accountPrismaRepositoryStub.delete.notCalled).to.be.true
    }
  })
})
