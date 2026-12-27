/**
 * @file deleteInstallmentPlanUseCase.ts
 * @description Removes a purchase in installments, as if it had never been registered.
 * @module UseCases/InstallmentPlan
 */

// -Entity's import
import { InstallmentPlan } from '@domain/entities/installmentPlan.entity'

// -Repository's import
import { InstallmentPlanPrismaRepository } from '@infrastructure/repositories/prisma/installmentPlan/installmentPlanPrismaRepository'

// -Utility's import for HTTP responses and error handling
import { clientErrorStatusCodes } from '@shared/constants/http/clientErroStatusCode'
import { HttpError } from '@shared/utils/error/httpError'

/**
 * @class DeleteInstallmentPlanUseCase
 * @description Removes a purchase in installments, as if it had never been registered.
 */
export class DeleteInstallmentPlanUseCase {
  constructor (private readonly planRepository: InstallmentPlanPrismaRepository) {}

  /**
   * @param {number} id - Purchase to remove.
   * @param {number} idUser - The caller, taken from the access token.
   * @returns {Promise<void>}
   * @throws {HttpError} When it does not exist or belongs to somebody else.
   */
  public async execute (id: number, idUser: number): Promise<void> {
    const plan: InstallmentPlan | null = await this.planRepository.findById(id)

    if (plan === null) throw new HttpError(clientErrorStatusCodes.NOT_FOUND, 'installment plan not found')
    if (plan.account?.idUser !== idUser) throw new HttpError(clientErrorStatusCodes.FORBIDDEN, 'the installment plan does not belong to the authenticated user')

    await this.planRepository.delete(id)
  }
}
