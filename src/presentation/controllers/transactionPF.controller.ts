/**
 * @file transactionPF.controller.ts
 * @description Controller for transaction operations: creating, editing and
 * deleting one, and listing the ones that belong to the signed in user.
 * @module Controller/TransactionPF
 */

// -Library and tool imports
import { Request, Response } from 'express'

// -Entity's import
import { TransactionPF } from '@domain/entities/transactionPF.entity'

// -DTO's imports
import { createTransactionPFDTO } from '@application/dtos/TransactionPF/createTransactionPF.dto'
import { transactionListItemDTO } from '@application/dtos/TransactionPF/transactionList.dto'

// -Use Case's imports
import { CreateTransactionPFUseCase } from '@application/use-cases/TransactionPF/createcreateTransactionPFUseCase'
import { DeleteTransactionPFUseCase } from '@application/use-cases/TransactionPF/deleteTransactionPFUseCase'
import { GetTransactionsPFUseCase } from '@application/use-cases/TransactionPF/getTransactionsPFUseCase'
import { UpdateTransactionPFUseCase } from '@application/use-cases/TransactionPF/updateTransactionPFUseCase'

// -Utility imports for HTTP responses and error handling
import { successStatusCodes } from '@shared/constants/http/successStatusCode'
import { successResponseHttp } from '@shared/utils/successResponseHttp'
import { errorResponseHttp } from '@shared/utils/errorResponseHttp'
import { authenticatedUserId } from '@shared/utils/request/authenticatedUserId'
import { listFilters } from '@shared/utils/request/listFilters'

/**
 * @class TransactionPFController
 * @description Handles the transaction related processes.
 */
export class TransactionPFController {
  constructor (
    private readonly createTransactionPFUseCase: CreateTransactionPFUseCase,
    private readonly getTransactionsPFUseCase: GetTransactionsPFUseCase,
    private readonly updateTransactionPFUseCase: UpdateTransactionPFUseCase,
    private readonly deleteTransactionPFUseCase: DeleteTransactionPFUseCase
  ) {}

  /**
   * Registers a new transaction.
   *
   * @param {Request} req - The HTTP request, carrying the transaction in its body.
   * @param {Response} res - The HTTP response.
   */
  public async createTransactionPF (req: Request, res: Response): Promise<void> {
    try {
      const createTransactionPFDTO: createTransactionPFDTO = req.body

      const resCreateTransactionPF: TransactionPF = await this.createTransactionPFUseCase.execute(createTransactionPFDTO, authenticatedUserId(req))

      successResponseHttp<TransactionPF>(res, { statusCode: successStatusCodes.CREATED, data: resCreateTransactionPF, message: 'transaction successfully created' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Lists the transactions of the signed in user.
   *
   * The owner is taken from the access token, never from the query string, so
   * there is no identifier a caller could change to read somebody else's
   * movements.
   *
   * @param {Request} req - The HTTP request, carrying the filters in its query.
   * @param {Response} res - The HTTP response.
   */
  public async getTransactions (req: Request, res: Response): Promise<void> {
    try {
      const transactions: transactionListItemDTO[] = await this.getTransactionsPFUseCase.execute(authenticatedUserId(req), listFilters(req))

      successResponseHttp<transactionListItemDTO>(res, { statusCode: successStatusCodes.OK, data: transactions, message: 'return transactions of user' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Replaces a transaction of the signed in user.
   *
   * @param {Request} req - Carries the identifier in the route and the transaction in the body.
   * @param {Response} res - The HTTP response.
   */
  public async updateTransactionPF (req: Request, res: Response): Promise<void> {
    try {
      const transaction: TransactionPF = await this.updateTransactionPFUseCase.execute(Number(req.params.id), req.body, authenticatedUserId(req))

      successResponseHttp<TransactionPF>(res, { statusCode: successStatusCodes.OK, data: transaction, message: 'transaction successfully updated' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Deletes a transaction of the signed in user.
   *
   * @param {Request} req - Carries the identifier in the route.
   * @param {Response} res - The HTTP response.
   */
  public async deleteTransactionPF (req: Request, res: Response): Promise<void> {
    try {
      const transactionId: number = Number(req.params.id)
      await this.deleteTransactionPFUseCase.execute(transactionId, authenticatedUserId(req))

      successResponseHttp<number>(res, { statusCode: successStatusCodes.NO_CONTENT, data: transactionId, message: 'transaction successfully deleted' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }
}
