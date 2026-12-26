/**
 * @file deleteTransferUseCase.ts
 * @description This use case deletes a transfer and takes both accounts back to where they were.
 *
 * @module UseCases/Transfer
 */

// -Entity's import
import { Transfer } from '@domain/entities/transfer.entity'

// -Repository's import
import { TransferPrismaRepository } from '@infrastructure/repositories/prisma/transfer/transferPrismaRepository'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class DeleteTransferUseCase
 * @description Use case for deleting a transfer.
 */
export class DeleteTransferUseCase {
  constructor (private readonly transferRepository: TransferPrismaRepository) {}

  /**
   * @param {number} transferId - Transfer to delete.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<void>}
   * @throws {HttpError} When it does not exist or belongs to somebody else.
   */
  public async execute (transferId: number, idUser: number): Promise<void> {
    const transfer: Transfer | null = await this.transferRepository.findById(transferId)

    if (transfer === null) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'transfer not found')
    if (transfer.fromAccount?.idUser !== idUser) {
      throw new HttpError(clientErrorStatusCodes.FORBIDDEN, 'the transfer does not belong to the authenticated user')
    }

    if (!await this.transferRepository.delete(transferId)) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'transfer not found')
  }
}
