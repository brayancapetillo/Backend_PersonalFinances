/**
 * @file getTransfersUseCase.ts
 * @description This use case lists the transfers of the user.
 *
 * @module UseCases/Transfer
 */

// -DTO's imports
import { transactionFiltersDTO } from '@application/dtos/TransactionPF/transactionList.dto'
import { transferListItemDTO } from '@application/dtos/transfer/transfer.dto'

// -Service's import
import { toListItem } from '@application/services/transfer/toListItem'

// -Repository's import
import { TransferPrismaRepository } from '@infrastructure/repositories/prisma/transfer/transferPrismaRepository'

/**
 * @class GetTransfersUseCase
 * @description Use case for listing the transfers of the user.
 */
export class GetTransfersUseCase {
  constructor (private readonly transferRepository: TransferPrismaRepository) {}

  /**
   * @param {number} idUser - The caller, taken from the access token.
   * @param {transactionFiltersDTO} filters - Date range, size and order.
   * @returns {Promise<transferListItemDTO[]>}
   */
  public async execute (idUser: number, filters: transactionFiltersDTO): Promise<transferListItemDTO[]> {
    return (await this.transferRepository.findByUser(idUser, filters)).map(toListItem)
  }
}
