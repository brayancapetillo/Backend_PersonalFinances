/**
 * @file transactionAccess.ts
 * @description Reads a transaction only for its owner.
 *
 * @module Services/Movement
 */

// -Entity's import
import { TransactionPF } from '@domain/entities/transactionPF.entity'

// -Repository's import
import { TransactionPFPrismaRepository } from '@infrastructure/repositories/prisma/transactionPF/transactionPFPrismaRepository'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * A transaction, as long as it belongs to the caller.
 *
 * @param {TransactionPFPrismaRepository} repository - Where it is read from.
 * @param {number} transactionId - Transaction to read.
 * @param {number} idUser - The caller, taken from the access token.
 * @returns {Promise<TransactionPF>}
 * @throws {HttpError} When it does not exist or belongs to somebody else.
 */
export async function ownedTransaction (repository: TransactionPFPrismaRepository, transactionId: number, idUser: number): Promise<TransactionPF> {
  const transaction: TransactionPF | null = await repository.findById(transactionId)

  if (transaction === null) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'transaction not found')
  if (transaction.account?.idUser !== idUser) throw new HttpError(clientErrorStatusCodes.FORBIDDEN, 'the transaction does not belong to the authenticated user')

  return transaction
}
