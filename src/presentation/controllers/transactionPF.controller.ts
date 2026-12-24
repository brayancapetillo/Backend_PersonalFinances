/**
 * @file transactionPF.controller.ts
 * @description Controller for transaction operations: creating one and
 * listing the ones that belong to the signed in user.
 * @module Controller/TransactionPF
 */

// -Library and tool imports
import { Request, Response } from 'express'

// -Entity's import
import { TransactionPF } from '@domain/entities/transactionPF.entity'

// -DTO's imports
import { createTransactionPFDTO } from '@application/dtos/TransactionPF/createTransactionPF.dto'
import { transactionFiltersDTO, transactionListItemDTO } from '@application/dtos/TransactionPF/transactionList.dto'
import { signInSummary } from '@application/dtos/auth/signIn.dto'

// -Use Case's imports
import { CreateTransactionPFUseCase } from '@application/use-cases/TransactionPF/createcreateTransactionPFUseCase'
import { GetTransactionsPFUseCase } from '@application/use-cases/TransactionPF/getTransactionsPFUseCase'

// -Utility imports for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { successStatusCodes } from '@shared/constants/http/successStatusCode'
import { successResponseHttp } from '@shared/utils/successResponseHttp'
import { errorResponseHttp } from '@shared/utils/errorResponseHttp'
import { HttpError } from '@shared/utils/error/httpError'

/** Rows returned when the caller does not ask for a specific amount. */
const DEFAULT_LIMIT: number = 50

/** Ceiling on how many rows one request can ask for. */
const MAX_LIMIT: number = 500

/**
 * @class TransactionPFController
 * @description Handles the transaction related processes.
 */
export class TransactionPFController {
  constructor (
    private readonly createTransactionPFUseCase: CreateTransactionPFUseCase,
    private readonly getTransactionsPFUseCase: GetTransactionsPFUseCase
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

      const resCreateTransactionPF: TransactionPF = await this.createTransactionPFUseCase.execute(createTransactionPFDTO)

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
      const authenticatedUser: signInSummary = req.user as signInSummary

      if (authenticatedUser?.id === undefined) {
        throw new HttpError(clientErrorStatusCodes.UNAUTHORIZED, 'invalid token')
      }

      const filters: transactionFiltersDTO = {
        from: typeof req.query.from === 'string' ? new Date(req.query.from) : undefined,
        to: typeof req.query.to === 'string' ? new Date(req.query.to) : undefined,
        limit: this.parseLimit(req.query.limit),
        order: req.query.order === 'asc' ? 'asc' : 'desc'
      }

      const transactions: transactionListItemDTO[] = await this.getTransactionsPFUseCase.execute(authenticatedUser.id, filters)

      successResponseHttp<transactionListItemDTO>(res, { statusCode: successStatusCodes.OK, data: transactions, message: 'return transactions of user' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Reads the requested page size, falling back to a default and refusing to
   * go past the ceiling so one request cannot pull the whole history.
   *
   * @param {unknown} raw - The raw query value.
   * @returns {number}
   */
  private parseLimit (raw: unknown): number {
    if (typeof raw !== 'string') return DEFAULT_LIMIT

    const parsed: number = Number(raw)

    if (!Number.isInteger(parsed) || parsed <= 0) return DEFAULT_LIMIT

    return Math.min(parsed, MAX_LIMIT)
  }
}
