/**
 * @file updateTransactionPFUseCase.ts
 * @description This use case replaces a transaction and corrects the balances it touched.
 *
 * @module UseCases/TransactionPF
 */

// -DTO's import
import { createTransactionPFDTO } from '@application/dtos/TransactionPF/createTransactionPF.dto'

// -Entity's import
import { TransactionPF } from '@domain/entities/transactionPF.entity'

// -Service's imports
import { MovementAccess } from '@application/services/movement/movementAccess'
import { editableTransaction } from '@application/services/movement/transactionAccess'

// -Repository's import
import { TransactionPFPrismaRepository } from '@infrastructure/repositories/prisma/transactionPF/transactionPFPrismaRepository'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'
import { tidyConcept } from '@shared/utils/text/conceptKey'

/**
 * @class UpdateTransactionPFUseCase
 * @description Use case for editing a transaction.
 */
export class UpdateTransactionPFUseCase {
  constructor (
    private readonly transactionRepository: TransactionPFPrismaRepository,
    private readonly movementAccess: MovementAccess
  ) {}

  /**
   * Both ends are checked: the transaction being edited and the account it is
   * moved to.
   *
   * @param {number} transactionId - Transaction to edit.
   * @param {createTransactionPFDTO} changes - The new values.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<TransactionPF>}
   * @throws {HttpError} When something is not of the caller, does not exist, or
   * was changed meanwhile.
   */
  public async execute (transactionId: number, changes: createTransactionPFDTO, idUser: number): Promise<TransactionPF> {
    await editableTransaction(this.transactionRepository, transactionId, idUser)
    await this.movementAccess.validate(changes, idUser)

    const updated: TransactionPF | null = await this.transactionRepository.update(transactionId, {
      ...changes,
      concept: tidyConcept(changes.concept),
      transactionDate: new Date(changes.transactionDate)
    })
    if (updated === null) throw new HttpError(clientErrorStatusCodes.CONFLICT, 'the transaction was changed by another request')

    return updated
  }
}
