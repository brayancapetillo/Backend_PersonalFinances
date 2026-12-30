/**
 * @file transactionPF.controller.ts
 * @description Controller for transaction operations: creating, editing and
 * deleting one, bringing a bank statement, the photo of its receipt, and listing the ones that belong to the signed in user.
 * @module Controller/TransactionPF
 */

// -Library and tool imports
import { Request, Response } from 'express'

// -Entity's import
import { TransactionPF } from '@domain/entities/transactionPF.entity'

// -DTO's imports
import { conceptUseDTO } from '@application/dtos/TransactionPF/conceptUse.dto'
import { createTransactionPFDTO } from '@application/dtos/TransactionPF/createTransactionPF.dto'
import { statementHintDTO } from '@application/dtos/TransactionPF/importTransactions.dto'
import { transactionListItemDTO } from '@application/dtos/TransactionPF/transactionList.dto'

// -Use Case's imports
import { CreateTransactionPFUseCase } from '@application/use-cases/TransactionPF/createcreateTransactionPFUseCase'
import { DeleteTransactionPFUseCase } from '@application/use-cases/TransactionPF/deleteTransactionPFUseCase'
import { GetConceptsUseCase } from '@application/use-cases/TransactionPF/getConceptsUseCase'
import { GetTransactionsPFUseCase } from '@application/use-cases/TransactionPF/getTransactionsPFUseCase'
import { ImportTransactionsUseCase } from '@application/use-cases/TransactionPF/importTransactionsUseCase'
import { PreviewImportUseCase } from '@application/use-cases/TransactionPF/previewImportUseCase'
import { ReceiptUseCase } from '@application/use-cases/receipt/receiptUseCase'
import { RenameConceptUseCase } from '@application/use-cases/TransactionPF/renameConceptUseCase'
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
    private readonly deleteTransactionPFUseCase: DeleteTransactionPFUseCase,
    private readonly previewImportUseCase: PreviewImportUseCase,
    private readonly importTransactionsUseCase: ImportTransactionsUseCase,
    private readonly receiptUseCase: ReceiptUseCase,
    private readonly getConceptsUseCase: GetConceptsUseCase,
    private readonly renameConceptUseCase: RenameConceptUseCase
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
   * Lists the concepts of the signed in user.
   *
   * @param {Request} req - The HTTP request.
   * @param {Response} res - The HTTP response.
   */
  public async getConcepts (req: Request, res: Response): Promise<void> {
    try {
      const concepts: conceptUseDTO[] = await this.getConceptsUseCase.execute(authenticatedUserId(req))

      successResponseHttp<conceptUseDTO>(res, { statusCode: successStatusCodes.OK, data: concepts, message: 'return concepts of user' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Renames a concept of the signed in user, or joins several.
   *
   * @param {Request} req - Carries the concepts and their new name in the body.
   * @param {Response} res - The HTTP response.
   */
  public async renameConcept (req: Request, res: Response): Promise<void> {
    try {
      const changed: number = await this.renameConceptUseCase.execute(req.body, authenticatedUserId(req))

      successResponseHttp<number>(res, { statusCode: successStatusCodes.OK, data: changed, message: 'concept successfully renamed' })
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

  /**
   * Compares a bank statement with what the account already has.
   *
   * @param {Request} req - Carries the account and the lines in the body.
   * @param {Response} res - The HTTP response.
   */
  public async previewImport (req: Request, res: Response): Promise<void> {
    try {
      const hints: statementHintDTO[] = await this.previewImportUseCase.execute(req.body.idAccount, req.body.lines, authenticatedUserId(req))

      successResponseHttp<statementHintDTO[]>(res, { statusCode: successStatusCodes.OK, data: hints, message: 'statement successfully compared' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Registers the lines of a bank statement.
   *
   * @param {Request} req - Carries the account and the confirmed lines in the body.
   * @param {Response} res - The HTTP response.
   */
  public async importTransactions (req: Request, res: Response): Promise<void> {
    try {
      const count: number = await this.importTransactionsUseCase.execute(req.body, authenticatedUserId(req))

      successResponseHttp<number>(res, { statusCode: successStatusCodes.CREATED, data: count, message: 'transactions successfully imported' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Photo of the receipt of a transaction.
   *
   * @param {Request} req - Carries the identifier in the route.
   * @param {Response} res - The HTTP response.
   */
  public async getReceipt (req: Request, res: Response): Promise<void> {
    try {
      const image: string = await this.receiptUseCase.get(Number(req.params.id), authenticatedUserId(req))

      successResponseHttp<string>(res, { statusCode: successStatusCodes.OK, data: image, message: 'receipt successfully returned' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Stores the photo of the receipt of a transaction.
   *
   * @param {Request} req - Carries the identifier in the route and the photo in the body.
   * @param {Response} res - The HTTP response.
   */
  public async saveReceipt (req: Request, res: Response): Promise<void> {
    try {
      await this.receiptUseCase.save(Number(req.params.id), req.body.image, authenticatedUserId(req))

      successResponseHttp<null>(res, { statusCode: successStatusCodes.OK, data: null, message: 'receipt successfully saved' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Removes the photo of the receipt of a transaction.
   *
   * @param {Request} req - Carries the identifier in the route.
   * @param {Response} res - The HTTP response.
   */
  public async deleteReceipt (req: Request, res: Response): Promise<void> {
    try {
      await this.receiptUseCase.delete(Number(req.params.id), authenticatedUserId(req))

      successResponseHttp<null>(res, { statusCode: successStatusCodes.NO_CONTENT, data: null, message: 'receipt successfully deleted' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }
}
