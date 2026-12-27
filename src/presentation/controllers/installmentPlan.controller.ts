/**
 * @file installmentPlan.controller.ts
 * @description HTTP layer of the purchases in installments.
 * @module Controllers/InstallmentPlan
 */

// -Express imports
import { Request, Response } from 'express'

// -DTO's import
import { installmentPlanListItemDTO } from '@application/dtos/installmentPlan/installmentPlan.dto'

// -Use Case's imports
import { CreateInstallmentPlanUseCase } from '@application/use-cases/installmentPlan/createInstallmentPlanUseCase'
import { DeleteInstallmentPlanUseCase } from '@application/use-cases/installmentPlan/deleteInstallmentPlanUseCase'
import { GetInstallmentPlansUseCase } from '@application/use-cases/installmentPlan/getInstallmentPlansUseCase'

// -Utility imports for HTTP responses and error handling
import { successStatusCodes } from '@shared/constants/http/successStatusCode'
import { errorResponseHttp } from '@shared/utils/errorResponseHttp'
import { authenticatedUserId } from '@shared/utils/request/authenticatedUserId'
import { successResponseHttp } from '@shared/utils/successResponseHttp'

/**
 * @class InstallmentPlanController
 * @description Handles the purchases in installments of the signed in user.
 */
export class InstallmentPlanController {
  constructor (
    private readonly getInstallmentPlansUseCase: GetInstallmentPlansUseCase,
    private readonly createInstallmentPlanUseCase: CreateInstallmentPlanUseCase,
    private readonly deleteInstallmentPlanUseCase: DeleteInstallmentPlanUseCase
  ) {}

  /**
   * Lists the purchases in installments.
   *
   * @param {Request} req - The HTTP request.
   * @param {Response} res - The HTTP response.
   */
  public async getInstallmentPlans (req: Request, res: Response): Promise<void> {
    try {
      const plans: installmentPlanListItemDTO[] = await this.getInstallmentPlansUseCase.execute(authenticatedUserId(req))

      successResponseHttp<installmentPlanListItemDTO[]>(res, { statusCode: successStatusCodes.OK, data: plans, message: 'installment plans successfully returned' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Registers a purchase in installments.
   *
   * @param {Request} req - Carries the purchase in the body.
   * @param {Response} res - The HTTP response.
   */
  public async createInstallmentPlan (req: Request, res: Response): Promise<void> {
    try {
      const plan: installmentPlanListItemDTO = await this.createInstallmentPlanUseCase.execute({
        idAccount: req.body.idAccount,
        idCategory: req.body.idCategory,
        idTransactionType: req.body.idTransactionType,
        description: String(req.body.description).trim(),
        totalAmount: req.body.totalAmount,
        months: req.body.months,
        purchaseDate: new Date(`${String(req.body.purchaseDate)}T00:00:00.000Z`),
        paidBefore: req.body.paidBefore
      }, authenticatedUserId(req))

      successResponseHttp<installmentPlanListItemDTO>(res, { statusCode: successStatusCodes.CREATED, data: plan, message: 'installment plan successfully created' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }

  /**
   * Removes a purchase in installments.
   *
   * @param {Request} req - Carries the identifier in the route.
   * @param {Response} res - The HTTP response.
   */
  public async deleteInstallmentPlan (req: Request, res: Response): Promise<void> {
    try {
      const id: number = Number(req.params.id)
      await this.deleteInstallmentPlanUseCase.execute(id, authenticatedUserId(req))

      successResponseHttp<number>(res, { statusCode: successStatusCodes.NO_CONTENT, data: id, message: 'installment plan successfully deleted' })
    } catch (error: any) {
      void errorResponseHttp(res, error)
    }
  }
}
