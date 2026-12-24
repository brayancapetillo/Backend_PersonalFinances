/**
 * @file GetTransactionsTypeUseCase.ts
 * @description This use case handles the process of retrieving the list of transaction types from the database.
 *
 * @module UseCases/TransactionType
 */

// -Entity's import
import { TransactionType } from '@domain/entities/transactionType'

// -Repositories imports
import { TransactionTypePrismaRepository } from '@infrastructure/repositories/prisma/transactionType/transactionTypePrismaRepository'

/**
 * GetTransactionsTypeUseCase class
 *
 * This class implements the logic for retrieving the list of transaction types.
 */
export class GetTransactionsTypeUseCase {
  /**
   * Constructs a GetTransactionsTypeUseCase instance.
   *
   * @param {TransactionTypePrismaRepository} transactionTypeRepository - An instance of TransactionTypePrismaRepository for database operations.
   */
  constructor (private readonly transactionTypeRepository: TransactionTypePrismaRepository) {}

  /**
   * Executes the process of retrieving the list of transaction types.
   *
   * @returns {TransactionType[]} A promise that resolves to an array of TransactionType entities.
   */
  public async execute (): Promise<TransactionType[]> {
    return await this.transactionTypeRepository.getTransactionsType()
  }
}
