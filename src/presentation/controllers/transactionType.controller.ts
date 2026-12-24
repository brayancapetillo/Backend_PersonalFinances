/**
 * @file transactionType.controller.ts
 * @description Controller for handling transaction type-related operations such as retrieving the list of transaction types.
 * This controller interacts with the respective use cases to perform the necessary business logic and send responses to the client.
 *
 * @module Controller/TransactionType
 */

// -Library and tool imports
import { Request, Response } from 'express'

// -Entity's import
import { TransactionType } from '@domain/entities/transactionType'

// -Use Case's import
import { GetTransactionsTypeUseCase } from '@application/use-cases/transactionType/getTransactionsTypeUseCase'

// -Utility imports for HTTP responses and error handling
import { successStatusCodes } from '@shared/constants/http/successStatusCode'
import { successResponseHttp } from '@shared/utils/successResponseHttp'
import { errorResponseHttp } from '@shared/utils/errorResponseHttp'

/**
 * TransactionTypeController class handles the transaction type-related processes.
 * It contains methods for retrieving transaction type entities.
 */
export class TransactionTypeController {
  /**
   * Creates an instance of TransactionTypeController.
   * @param {GetTransactionsTypeUseCase} getTransactionsTypeUseCase - Use case for handling the retrieval of transaction types.
   */
  constructor (private readonly getTransactionsTypeUseCase: GetTransactionsTypeUseCase) {}

  /**
   * Handles requests to retrieve the list of transaction types.
   *
   * @param {Request} _req - The HTTP request object.
   * @param {Response} res - The HTTP response object to send the result.
   */
  public async getTransactionsType (_req: Request, res: Response): Promise<void> {
    try {
      const transactionsType: TransactionType[] = await this.getTransactionsTypeUseCase.execute()

      successResponseHttp<TransactionType[]>(res, { statusCode: successStatusCodes.OK, data: transactionsType, message: 'return all transaction types' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }
}
