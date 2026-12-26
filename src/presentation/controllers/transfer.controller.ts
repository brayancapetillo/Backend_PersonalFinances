/**
 * @file transfer.controller.ts
 * @description HTTP layer of the transfer module.
 * @module Controllers/Transfer
 */

// -DTO's imports
import { createTransferDTO, transferListItemDTO } from '@application/dtos/transfer/transfer.dto'

// -Use case's imports
import { CreateTransferUseCase } from '@application/use-cases/transfer/createTransferUseCase'
import { DeleteTransferUseCase } from '@application/use-cases/transfer/deleteTransferUseCase'
import { GetTransfersUseCase } from '@application/use-cases/transfer/getTransfersUseCase'

// -Constant's import
import { successStatusCodes } from '@shared/constants/http/successStatusCode'

// -Utility's imports
import { errorResponseHttp } from '@shared/utils/errorResponseHttp'
import { authenticatedUserId } from '@shared/utils/request/authenticatedUserId'
import { listFilters } from '@shared/utils/request/listFilters'
import { successResponseHttp } from '@shared/utils/successResponseHttp'

// -Express imports
import { Request, Response } from 'express'

export class TransferController {
  constructor (
    private readonly getTransfersUseCase: GetTransfersUseCase,
    private readonly createTransferUseCase: CreateTransferUseCase,
    private readonly deleteTransferUseCase: DeleteTransferUseCase
  ) {}

  /**
   * Transfers of the authenticated user.
   *
   * @param {Request} req - Carries the filters in its query.
   * @param {Response} res - The response.
   * @returns {Promise<void>}
   */
  public async getTransfers (req: Request, res: Response): Promise<void> {
    try {
      const transfers: transferListItemDTO[] = await this.getTransfersUseCase.execute(authenticatedUserId(req), listFilters(req))

      successResponseHttp<transferListItemDTO[]>(res, { statusCode: successStatusCodes.OK, data: transfers, message: 'transfers successfully returned' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Moves money between two accounts of the authenticated user.
   *
   * @param {Request} req - Carries the transfer in the body.
   * @param {Response} res - The response.
   * @returns {Promise<void>}
   */
  public async createTransfer (req: Request, res: Response): Promise<void> {
    try {
      const transfer: transferListItemDTO = await this.createTransferUseCase.execute(this.transferFrom(req), authenticatedUserId(req))

      successResponseHttp<transferListItemDTO>(res, { statusCode: successStatusCodes.CREATED, data: transfer, message: 'transfer successfully created' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Deletes a transfer of the authenticated user.
   *
   * @param {Request} req - Carries the identifier in the route.
   * @param {Response} res - The response.
   * @returns {Promise<void>}
   */
  public async deleteTransfer (req: Request, res: Response): Promise<void> {
    try {
      const transferId: number = Number(req.params.id)
      await this.deleteTransferUseCase.execute(transferId, authenticatedUserId(req))

      successResponseHttp<number>(res, { statusCode: successStatusCodes.NO_CONTENT, data: transferId, message: 'transfer successfully deleted' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * The transfer of a request, already validated by the schema. Field by field
   * on purpose: anything extra the body carried would be written too.
   *
   * @private
   * @param {Request} req - The request.
   * @returns {createTransferDTO}
   */
  private transferFrom (req: Request): createTransferDTO {
    return {
      idFromAccount: Number(req.body.idFromAccount),
      idToAccount: Number(req.body.idToAccount),
      amount: Number(req.body.amount),
      transferDate: new Date(req.body.transferDate),
      description: String(req.body.description).trim()
    }
  }
}
