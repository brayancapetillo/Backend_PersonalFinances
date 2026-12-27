/**
 * @file movementAccess.ts
 * @description Checks shared by everything that moves money: transactions,
 * transfers and scheduled jobs.
 *
 * @module Services/Movement
 */

// -Entity's imports
import { Account } from '@domain/entities/account.entity'
import { Category } from '@domain/entities/category.entity'
import { TransactionType } from '@domain/entities/transactionType'

// -Repository's imports
import { AccountPrismaRepository } from '@infrastructure/repositories/prisma/account/accountPrismaRepository'
import { CategoryPrismaRepository } from '@infrastructure/repositories/prisma/category/categoryPrismaRepository'
import { TransactionTypePrismaRepository } from '@infrastructure/repositories/prisma/transactionType/transactionTypePrismaRepository'

// -Utility's import for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/** What a movement points at. */
export interface movementTarget {
  idAccount: number
  idCategory: number
  idTransactionType: number
}

/** What was found behind a movement. */
export interface movementReferences {
  account: Account
  category: Category
}

/**
 * @class MovementAccess
 * @description Guards what a movement points at before it is written.
 */
export class MovementAccess {
  constructor (
    private readonly accountRepository: AccountPrismaRepository,
    private readonly categoryRepository: CategoryPrismaRepository,
    private readonly transactionTypeRepository: TransactionTypePrismaRepository
  ) {}

  /**
   * An account, as long as it belongs to the caller. A valid token is not proof
   * that the account it names is theirs.
   *
   * @param {number} idAccount - Account to read.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<Account>}
   * @throws {HttpError} When it does not exist or belongs to somebody else.
   */
  public async ownedAccount (idAccount: number, idUser: number): Promise<Account> {
    const account: Account | null = await this.accountRepository.findById(idAccount)

    if (account === null) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'account not found')
    if (account.idUser !== idUser) throw new HttpError(clientErrorStatusCodes.FORBIDDEN, 'the account does not belong to the authenticated user')

    return account
  }

  /**
   * Checks the account, the category and the transaction type of a movement.
   *
   * @param {movementTarget} movement - Movement about to be saved.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<movementReferences>} What it points at, already read.
   * @throws {HttpError} When any of them does not exist, or the account belongs
   * to somebody else.
   */
  public async validate (movement: movementTarget, idUser: number): Promise<movementReferences> {
    const account: Account = await this.ownedAccount(movement.idAccount, idUser)

    const categories: Category[] = await this.categoryRepository.getCategories(idUser)
    const category: Category | undefined = categories.find((item: Category) => item.id === movement.idCategory)
    if (category === undefined) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'category not found')

    const types: TransactionType[] = await this.transactionTypeRepository.getTransactionsType()
    if (!types.some((type: TransactionType) => type.id === movement.idTransactionType)) {
      throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'transaction type not found')
    }

    return { account, category }
  }
}
