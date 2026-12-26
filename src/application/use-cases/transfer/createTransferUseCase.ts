/**
 * @file createTransferUseCase.ts
 * @description This use case moves money between two accounts of the user.
 *
 * @module UseCases/Transfer
 */

// -DTO's imports
import { createTransferDTO, transferListItemDTO } from '@application/dtos/transfer/transfer.dto'

// -Service's imports
import { MovementAccess } from '@application/services/movement/movementAccess'
import { toListItem } from '@application/services/transfer/toListItem'

// -Repository's import
import { TransferPrismaRepository } from '@infrastructure/repositories/prisma/transfer/transferPrismaRepository'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class CreateTransferUseCase
 * @description Use case for moving money between two accounts of the user.
 */
export class CreateTransferUseCase {
  constructor (
    private readonly transferRepository: TransferPrismaRepository,
    private readonly movementAccess: MovementAccess
  ) {}

  /**
   * It is not refused when the origin is left below zero: it records something
   * that already happened at the bank, and the bank is who allows it or not.
   *
   * @param {createTransferDTO} transfer - What the user decided.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<transferListItemDTO>}
   * @throws {HttpError} When both accounts are the same one, or any is not of
   * the caller.
   */
  public async execute (transfer: createTransferDTO, idUser: number): Promise<transferListItemDTO> {
    if (transfer.idFromAccount === transfer.idToAccount) {
      throw new HttpError(clientErrorStatusCodes.BAD_REQUEST, 'the accounts of a transfer must be different')
    }

    await this.movementAccess.ownedAccount(transfer.idFromAccount, idUser)
    await this.movementAccess.ownedAccount(transfer.idToAccount, idUser)

    return toListItem(await this.transferRepository.create(transfer))
  }
}
