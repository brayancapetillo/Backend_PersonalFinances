/**
 * @file updateAccountUseCase.ts
 * @description This use case handles the logic for updating an existing account.
 * It validates the account's existence, checks for conflicts, and applies updates.
 *
 * @module UseCases/Account
 */
// -DTO's import
import { updateAccountDTO } from '@application/dtos/account/updateAccount.dto'

// -Entity's import
import { Account } from '@domain/entities/account.entity'

// -Repositories imports
import { AccountPrismaRepository } from '@infrastructure/repositories/prisma/account/accountPrismaRepository'

// -Constant's import
import { canHaveNumber, needsNumber } from '@shared/constants/finance/accountType'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class UpdateAccountUseCase
 * @description Use case for updating an existing account by its ID.
 */
export class UpdateAccountUseCase {
  /**
   * @constructor
   * @param {AccountPrismaRepository} AccountRepository - The repository for account data.
   */
  constructor (private readonly AccountRepository: AccountPrismaRepository) {}

  /**
   * @method execute
   * @description Executes the use case to update an account.
   * Validates the account's existence and owner, checks for conflicts, and applies the updates.
   *
   * The type cannot change. Only what came in the request is written: the balance also changes with every
   * movement, and writing back the one just read would undo one made meanwhile.
   *
   * @param {number} accountId - The unique identifier of the account to be updated.
   * @param {number} idUser - The caller, taken from the access token.
   * @param {updateAccountDTO} updateAccountDTO - The data transfer object containing the account updates.
   * @returns {Promise<Account>} A promise that resolves with the updated account.
   * @throws {HttpError} Throws an error if the account is not found, belongs to somebody else, changes its type, is archived with scheduled movements, or if there are conflicts with the account number.
   */
  public async execute (accountId: number, idUser: number, updateAccountDTO: updateAccountDTO): Promise<Account> {
    const account: Account | null = await this.AccountRepository.findById(accountId)
    if (account === null) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'account not found')
    if (account.idUser !== idUser) throw new HttpError(clientErrorStatusCodes.FORBIDDEN, 'the account does not belong to the authenticated user')

    // What its movements did depends on the type: a card adds to its debt, the rest take from their balance
    if (updateAccountDTO.idAccountType !== undefined && updateAccountDTO.idAccountType !== account.idAccountType) {
      throw new HttpError(clientErrorStatusCodes.UNPROCESSABLE_ENTITY, 'the type of an account cannot be changed')
    }

    if (updateAccountDTO.accountNumber === null && needsNumber(account.accountType?.name)) {
      throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'accountNumber is required')
    }

    const accountNumber: string | null | undefined = canHaveNumber(account.accountType?.name) ? updateAccountDTO.accountNumber : undefined
    if (accountNumber != null) {
      const existAccountNumber: Account | null = await this.AccountRepository.findByAccountNumber(accountNumber)
      if (existAccountNumber !== null && existAccountNumber.id !== accountId) throw new HttpError(clientErrorStatusCodes.CONFLICT, 'account number is already registered')
    }

    // Its movements would go on arriving in an account nobody looks at
    if (updateAccountDTO.isArchived === true && !account.isArchived && await this.AccountRepository.hasUpcoming(accountId)) {
      throw new HttpError(clientErrorStatusCodes.CONFLICT, 'the account has scheduled movements')
    }

    const dataUpdateAccount: updateAccountDTO = {
      name: updateAccountDTO.name,
      idBank: updateAccountDTO.idBank,
      balance: updateAccountDTO.balance,
      accountNumber,
      creditUsed: updateAccountDTO.creditUsed,
      creditLimit: updateAccountDTO.creditLimit,
      cutOffDate: updateAccountDTO.cutOffDate,
      paymentDueDate: updateAccountDTO.paymentDueDate,
      isArchived: updateAccountDTO.isArchived,
      updatedAt: new Date()
    }

    const updateAccount: Account = await this.AccountRepository.update(account.id, dataUpdateAccount)

    return updateAccount
  }
}
