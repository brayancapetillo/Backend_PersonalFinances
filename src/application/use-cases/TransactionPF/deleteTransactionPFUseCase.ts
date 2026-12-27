/**
 * @file deleteTransactionPFUseCase.ts
 * @description This use case deletes a transaction and gives its account back what it moved.
 *
 * @module UseCases/TransactionPF
 */

// -Service's import
import { editableTransaction } from '@application/services/movement/transactionAccess'

// -Repository's import
import { TransactionPFPrismaRepository } from '@infrastructure/repositories/prisma/transactionPF/transactionPFPrismaRepository'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class DeleteTransactionPFUseCase
 * @description Use case for deleting a transaction.
 */
export class DeleteTransactionPFUseCase {
  constructor (private readonly transactionRepository: TransactionPFPrismaRepository) {}

  /**
   * @param {number} transactionId - Transaction to delete.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<void>}
   * @throws {HttpError} When it is not of the caller, or was changed meanwhile.
   */
  public async execute (transactionId: number, idUser: number): Promise<void> {
    await editableTransaction(this.transactionRepository, transactionId, idUser)

    if (!await this.transactionRepository.delete(transactionId)) {
      throw new HttpError(clientErrorStatusCodes.CONFLICT, 'the transaction was changed by another request')
    }
  }
}
