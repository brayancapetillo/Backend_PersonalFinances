/**
 * @file receiptUseCase.ts
 * @description Reads, stores and removes the photo of the receipt of a transaction.
 * @module UseCases/Receipt
 */

// -Service's import
import { ownedTransaction } from '@application/services/movement/transactionAccess'

// -Repository's imports
import { ReceiptPrismaRepository } from '@infrastructure/repositories/prisma/receipt/receiptPrismaRepository'
import { TransactionPFPrismaRepository } from '@infrastructure/repositories/prisma/transactionPF/transactionPFPrismaRepository'

// -Utility's import for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class ReceiptUseCase
 * @description The photo of a transaction, always after checking whose it is.
 */
export class ReceiptUseCase {
  constructor (
    private readonly receiptRepository: ReceiptPrismaRepository,
    private readonly transactionRepository: TransactionPFPrismaRepository
  ) {}

  /**
   * @param {number} idTransaction - Transaction it belongs to.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<string>} The photo, as a data URL.
   * @throws {HttpError} When the transaction is not of the caller or has no photo.
   */
  public async get (idTransaction: number, idUser: number): Promise<string> {
    await ownedTransaction(this.transactionRepository, idTransaction, idUser)

    const image: string | null = await this.receiptRepository.find(idTransaction)
    if (image === null) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'receipt not found')

    return image
  }

  /**
   * @param {number} idTransaction - Transaction it belongs to.
   * @param {string} image - The photo, as a data URL.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<void>}
   * @throws {HttpError} When the transaction is not of the caller.
   */
  public async save (idTransaction: number, image: string, idUser: number): Promise<void> {
    await ownedTransaction(this.transactionRepository, idTransaction, idUser)
    await this.receiptRepository.save(idTransaction, image)
  }

  /**
   * @param {number} idTransaction - Transaction it belongs to.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<void>}
   * @throws {HttpError} When the transaction is not of the caller.
   */
  public async delete (idTransaction: number, idUser: number): Promise<void> {
    await ownedTransaction(this.transactionRepository, idTransaction, idUser)
    await this.receiptRepository.delete(idTransaction)
  }
}
